const sharp = require('sharp');

const width = 1290;
const height = 2796;

const svg = `
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${width}" height="${height}" fill="#1C1510"/>
  <text x="${width/2}" y="${height/2 - 40}"
    font-family="Arial" font-size="80" font-weight="bold"
    fill="#F5F0E8" text-anchor="middle">Thrive</text>
  <text x="${width/2}" y="${height/2 + 60}"
    font-family="Arial" font-size="40"
    fill="#D4521C" text-anchor="middle">Sport Motivation</text>
</svg>`;

sharp(Buffer.from(svg))
  .png()
  .toFile('screenshot-review.png')
  .then(() => console.log('Screenshot generado: screenshot-review.png'))
  .catch(console.error);
