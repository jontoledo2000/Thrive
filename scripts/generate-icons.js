const sharp = require("sharp");
const path = require("path");
const fs = require("fs");

const OUTPUT_DIR = path.join(__dirname, "../assets/icons");
if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const SIZE = 1024;

const icons = [
  {
    name: "icon-default",
    bg: "#1C1510",
    content: "T",
    textColor: "#D4521C",
    type: "letter",
  },
  {
    name: "icon-tierra",
    bg: "#8B5E3C",
    content: "T",
    textColor: "#F5F0E8",
    type: "letter",
  },
  {
    name: "icon-fuego",
    bg: "#D4521C",
    content: "T",
    textColor: "#F5F0E8",
    type: "letter",
  },
  {
    name: "icon-crema",
    bg: "#F5F0E8",
    content: "T",
    textColor: "#2D1F0E",
    type: "letter",
  },
  {
    name: "icon-noche",
    bg: "#0E0A06",
    content: "T",
    textColor: "#D4521C",
    type: "letter",
  },
  {
    name: "icon-thrive-oscuro",
    bg: "#1C1510",
    content: "Thrive",
    textColor: "#F5F0E8",
    type: "word",
  },
  {
    name: "icon-thrive-naranja",
    bg: "#D4521C",
    content: "Thrive",
    textColor: "#F5F0E8",
    type: "word",
  },
  {
    name: "icon-thrive-tierra",
    bg: "#8B5E3C",
    content: "Thrive",
    textColor: "#F5F0E8",
    type: "word",
  },
  {
    name: "icon-thrive-minimal",
    bg: "#F5F0E8",
    content: "Thrive",
    textColor: "#D4521C",
    type: "word",
  },
];

async function generateIcon(icon) {
  const fontSize = icon.type === "letter" ? 620 : 180;
  const fontWeight = 700;

  const svg = `
    <svg width="${SIZE}" height="${SIZE}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${SIZE}" height="${SIZE}" fill="${icon.bg}"/>
      <text
        x="512"
        y="512"
        font-family="Arial Black, Arial, sans-serif"
        font-size="${fontSize}"
        font-weight="${fontWeight}"
        fill="${icon.textColor}"
        text-anchor="middle"
        dominant-baseline="central"
      >${icon.content}</text>
    </svg>
  `;

  const outputPath = path.join(OUTPUT_DIR, `${icon.name}.png`);
  await sharp(Buffer.from(svg)).resize(SIZE, SIZE).png().toFile(outputPath);
  console.log(`✓ Generated: ${icon.name}.png`);
}

async function main() {
  console.log("Generating icons...\n");
  for (const icon of icons) {
    await generateIcon(icon);
  }
  console.log(`\n✅ All ${icons.length} icons generated in assets/icons/`);
}

main().catch(console.error);
