/**
 * Generates the Thrive app icon (1024×1024 PNG) and splash icon (512×512 PNG).
 *
 * Design:
 *  - Background: #1C1510
 *  - "T" letter centered, 55% of canvas size
 *    - Horizontal bar: #D4521C (fire orange)
 *    - Vertical stem:  #F5F0E8 (cream)
 *  - Three dots below the T: #3A3226
 *
 * Usage:
 *   node scripts/generate-icon.js
 */

const path = require("path");

async function run() {
  let sharp;
  try {
    sharp = require("sharp");
  } catch {
    console.error("sharp not found. Install it: npm install sharp");
    process.exit(1);
  }

  const SIZE = 1024;
  const SPLASH_SIZE = 512;
  const OUT_ICON = path.join(__dirname, "../assets/images/icon.png");
  const OUT_SPLASH = path.join(__dirname, "../assets/images/splash-icon.png");

  function buildSvg(size) {
    // T dimensions — 55% of canvas
    const T_HEIGHT = Math.round(size * 0.55);
    const BAR_THICKNESS = Math.round(T_HEIGHT * 0.18);
    const STEM_WIDTH = Math.round(T_HEIGHT * 0.18);
    const T_WIDTH = Math.round(size * 0.46);

    const cx = size / 2;
    const cy = size / 2;

    // Position the T slightly above center to leave room for dots
    const tTop = cy - T_HEIGHT / 2 - size * 0.03;

    // Horizontal bar (orange)
    const barX = cx - T_WIDTH / 2;
    const barY = tTop;

    // Vertical stem (cream) — starts from bottom of horizontal bar
    const stemX = cx - STEM_WIDTH / 2;
    const stemY = tTop + BAR_THICKNESS;
    const stemHeight = T_HEIGHT - BAR_THICKNESS;

    // Three dots below the T
    const dotR = Math.round(size * 0.012);
    const dotGap = Math.round(size * 0.035);
    const dotsY = tTop + T_HEIGHT + Math.round(size * 0.055);

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <!-- Background -->
  <rect width="${size}" height="${size}" fill="#1C1510"/>

  <!-- T horizontal bar — orange -->
  <rect x="${barX}" y="${barY}" width="${T_WIDTH}" height="${BAR_THICKNESS}" rx="${Math.round(BAR_THICKNESS * 0.25)}" fill="#D4521C"/>

  <!-- T vertical stem — cream -->
  <rect x="${stemX}" y="${stemY}" width="${STEM_WIDTH}" height="${stemHeight}" rx="${Math.round(STEM_WIDTH * 0.2)}" fill="#F5F0E8"/>

  <!-- Three dots -->
  <circle cx="${cx - dotGap}" cy="${dotsY}" r="${dotR}" fill="#3A3226"/>
  <circle cx="${cx}"           cy="${dotsY}" r="${dotR}" fill="#3A3226"/>
  <circle cx="${cx + dotGap}" cy="${dotsY}" r="${dotR}" fill="#3A3226"/>
</svg>`;
  }

  await sharp(Buffer.from(buildSvg(SIZE)))
    .png()
    .toFile(OUT_ICON);
  console.log(`✓ icon.png written (${SIZE}×${SIZE})`);

  await sharp(Buffer.from(buildSvg(SPLASH_SIZE)))
    .png()
    .toFile(OUT_SPLASH);
  console.log(`✓ splash-icon.png written (${SPLASH_SIZE}×${SPLASH_SIZE})`);
}

run();
