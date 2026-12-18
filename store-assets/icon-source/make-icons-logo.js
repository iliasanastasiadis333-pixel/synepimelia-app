// Φτιάχνει τα εικονίδια Play Store και Android από το λογότυπο logo-source.jpg.
// Δεν αγγίζει το site (public/, app/). Τρέξιμο: node store-assets/icon-source/make-icons-logo.js
const fs = require('fs');
const sharp = require('sharp');

const SRC = 'store-assets/icon-source/logo-source.jpg';
const PAPER = '#faf8f4';

const mask = (size, radiusRatio) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${size * radiusRatio}" fill="#fff"/></svg>`
  );

// Εικόνα με στρογγυλεμένες γωνίες (ratio 0.5 = κύκλος).
const rounded = async (size, ratio, zoom = 1) => {
  const inner = Math.round(size * zoom);
  const base = await sharp(SRC).resize(inner, inner).toBuffer();
  const canvas = await sharp(SRC).resize(size, size).blur(20).toBuffer();
  const img = await sharp(canvas).composite([{ input: base, gravity: 'centre' }]).png().toBuffer();
  return sharp(img).composite([{ input: mask(size, ratio), blend: 'dest-in' }]).png().toBuffer();
};

// Προσαρμοστικό εικονίδιο: το σύστημα κόβει τις άκρες, γι' αυτό το σχέδιο μπαίνει μικρότερο
// πάνω σε θολωμένη επέκταση του ίδιου φόντου.
const foreground = async (size, zoom) => {
  const inner = Math.round(size * zoom);
  const bg = await sharp(SRC).resize(size, size).blur(25).toBuffer();
  const pad = Math.round(inner * 0.06);
  const feather = await sharp(
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${inner}" height="${inner}"><rect width="${inner}" height="${inner}" fill="#000"/><rect x="${pad}" y="${pad}" width="${inner - 2 * pad}" height="${inner - 2 * pad}" fill="#fff"/></svg>`)
  ).blur(pad / 2).greyscale().raw().toBuffer();
  const soft = await sharp(await sharp(SRC).resize(inner, inner).removeAlpha().raw().toBuffer(), { raw: { width: inner, height: inner, channels: 3 } })
    .joinChannel(feather, { raw: { width: inner, height: inner, channels: 1 } })
    .png()
    .toBuffer();
  return sharp(bg).composite([{ input: soft, gravity: 'centre' }]).png().toBuffer();
};

(async () => {
  fs.writeFileSync('store-assets/icon-512.png', await sharp(SRC).resize(512, 512).png().toBuffer());

  const sizes = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [density, k] of Object.entries(sizes)) {
    const dir = `android/app/src/main/res/mipmap-${density}`;
    fs.writeFileSync(`${dir}/ic_launcher.png`, await rounded(48 * k, 0.2));
    fs.writeFileSync(`${dir}/ic_launcher_round.png`, await rounded(48 * k, 0.5, 0.94));
    fs.writeFileSync(`${dir}/ic_launcher_foreground.png`, await foreground(108 * k, 0.88));
  }

  // Οθόνη εκκίνησης: το λογότυπο στο κέντρο, πάνω στο χρώμα της εφαρμογής.
  const res = 'android/app/src/main/res';
  for (const folder of fs.readdirSync(res).filter((d) => d.startsWith('drawable'))) {
    const file = `${res}/${folder}/splash.png`;
    if (!fs.existsSync(file)) continue;
    const { width, height } = await sharp(fs.readFileSync(file)).metadata();
    const size = Math.round(Math.min(width, height) * 0.3);
    const icon = await rounded(size, 0.22);
    await sharp({ create: { width, height, channels: 4, background: PAPER } }).composite([{ input: icon }]).png().toFile(file);
  }

  // Προεπισκόπηση: Play Store, στρογγυλό, τετράγωνο μικρό και προσαρμοστικό με κύκλο.
  const big = await sharp(SRC).resize(384, 384).png().toBuffer();
  const round = await rounded(96, 0.5, 0.94);
  const tiny = await rounded(48, 0.2);
  const adaptive = await sharp(await foreground(216, 0.88)).composite([{ input: mask(216, 0.5), blend: 'dest-in' }]).png().toBuffer();
  await sharp({ create: { width: 700, height: 448, channels: 4, background: PAPER } })
    .composite([
      { input: big, left: 32, top: 32 },
      { input: round, left: 460, top: 60 },
      { input: tiny, left: 490, top: 190 },
      { input: adaptive, left: 440, top: 230 },
    ])
    .png()
    .toFile('store-assets/icon-source/preview-logo.png');
})();
