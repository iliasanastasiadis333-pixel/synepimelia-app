// Φτιάχνει τα εικονίδια του site (κεφαλίδα, favicon, Apple) από το logo-source.jpg.
// Τρέξιμο: node store-assets/icon-source/make-icons-site.js
const fs = require('fs');
const sharp = require('sharp');

const SRC = 'store-assets/icon-source/logo-source.jpg';
const png = (size) => sharp(SRC).resize(size, size).png().toBuffer();

(async () => {
  fs.writeFileSync('public/logo-icon.png', await png(512));
  fs.writeFileSync('app/icon.png', await png(512));
  fs.writeFileSync('app/apple-icon.png', await png(180));

  // favicon.ico: ένα PNG 48x48 με στρογγυλεμένες γωνίες μέσα σε περίβλημα ICO.
  const mask = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><rect width="48" height="48" rx="10" fill="#fff"/></svg>');
  const small = await sharp(await png(48)).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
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
})();
