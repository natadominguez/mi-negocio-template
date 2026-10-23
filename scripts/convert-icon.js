const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

async function convert() {
  const svg = fs.readFileSync(path.join(__dirname, "..", "icon.svg"));
  for (const size of [192, 512]) {
    await sharp(svg)
      .resize(size, size)
      .png()
      .toFile(path.join(__dirname, "..", `icon-${size}.png`));
    console.log(`✔ icon-${size}.png`);
  }
}
convert().catch(console.error);
