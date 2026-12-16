// Φτιάχνει όλα τα εικονίδια από ένα σχέδιο: δύο σπίτια (λευκό και sage) και το παιδί ανάμεσα τους.
// Τρέξιμο: node store-assets/icon-source/make-icons.js
const fs = require('fs');
const sharp = require('sharp');

const NAVY = '#152238';
const PAPER = '#faf8f4';
const SAGE = '#b0c8aa';

// Σχεδιασμένο σε καμβά 512x512, κεντραρισμένο, μέσα στην ασφαλή ζώνη των Android εικονιδίων.
const houses = `
  <g stroke-linejoin="round" stroke-width="24">
    <path d="M80 238 L142 176 L204 238 V360 H80 Z" fill="${PAPER}" stroke="${PAPER}"/>
    <path d="M308 238 L370 176 L432 238 V360 H308 Z" fill="${SAGE}" stroke="${SAGE}"/>
  </g>
  <circle cx="256" cy="282" r="28" fill="#e9b872"/>
  <path d="M224 372 V352 a32 32 0 0 1 64 0 v20 Z" fill="#e9b872"/>
`;

const svg = (inner, { background = null, radius = 0, scale = 1 } = {}) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 512 512">` +
      (background ? `<rect width="512" height="512" rx="${radius}" fill="${background}"/>` : '') +
      `<g transform="translate(256 262) scale(${scale}) translate(-256 -262)">${inner}</g></svg>`
  );

const png = (source, size, file) => sharp(source).resize(size, size).png().toFile(file);

(async () => {
  const square = svg(houses, { background: NAVY, scale: 1.08 });
  fs.writeFileSync('store-assets/icon-source/icon.svg', square);

  await png(square, 512, 'store-assets/icon-512.png');
  await png(square, 512, 'public/logo-icon.png');
  await png(square, 512, 'app/icon.png');
  await png(svg(houses, { background: NAVY, scale: 1.08 }), 180, 'app/apple-icon.png');

  const sizes = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [density, k] of Object.entries(sizes)) {
    const dir = `android/app/src/main/res/mipmap-${density}`;
    await png(svg(houses, { background: NAVY, radius: 96, scale: 1.08 }), 48 * k, `${dir}/ic_launcher.png`);
    await png(svg(houses, { background: NAVY, radius: 256, scale: 0.92 }), 48 * k, `${dir}/ic_launcher_round.png`);
    // Προσαρμοστικό εικονίδιο: το σύστημα κόβει τις άκρες, γι' αυτό το σχέδιο είναι μικρότερο.
    await png(svg(houses, { scale: 0.8 }), 108 * k, `${dir}/ic_launcher_foreground.png`);
  }

  // Οθόνη εκκίνησης: το εικονίδιο στο κέντρο, πάνω στο χρώμα της εφαρμογής.
  const res = 'android/app/src/main/res';
  for (const folder of fs.readdirSync(res).filter((d) => d.startsWith('drawable'))) {
    const file = `${res}/${folder}/splash.png`;
    if (!fs.existsSync(file)) continue;
    const { width, height } = await sharp(fs.readFileSync(file)).metadata();
    const size = Math.round(Math.min(width, height) * 0.3);
    const icon = await sharp(svg(houses, { background: NAVY, radius: 112, scale: 1.08 })).resize(size, size).png().toBuffer();
    await sharp({ create: { width, height, channels: 4, background: PAPER } }).composite([{ input: icon }]).png().toFile(file);
  }

  // favicon.ico: ένα PNG 48x48 μέσα σε περίβλημα ICO.
  const small = await sharp(svg(houses, { background: NAVY, radius: 96, scale: 1.2 })).resize(48, 48).png().toBuffer();
  const header = Buffer.alloc(22);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  header.writeUInt8(48, 6);
  header.writeUInt8(48, 7);
  header.writeUInt16LE(1, 10);
  header.writeUInt16LE(32, 12);
  header.writeUInt32LE(small.length, 14);
  header.writeUInt32LE(22, 18);
  fs.writeFileSync('app/favicon.ico', Buffer.concat([header, small]));

  // Προεπισκόπηση σε μεγάλο και μικρό μέγεθος.
  const big = await sharp(square).resize(384, 384).png().toBuffer();
  const mid = await sharp(svg(houses, { background: NAVY, radius: 256, scale: 0.92 })).resize(96, 96).png().toBuffer();
  const tiny = await sharp(svg(houses, { background: NAVY, radius: 96, scale: 1.08 })).resize(48, 48).png().toBuffer();
  await sharp({ create: { width: 640, height: 448, channels: 4, background: PAPER } })
    .composite([{ input: big, left: 32, top: 32 }, { input: mid, left: 480, top: 80 }, { input: tiny, left: 504, top: 240 }])
    .png()
    .toFile('store-assets/icon-source/preview.png');
})();
