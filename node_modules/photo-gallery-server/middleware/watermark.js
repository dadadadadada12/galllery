const sharp = require('sharp');

const addWatermark = async (imageBuffer, text = '© PhotoGallery') => {
  const watermarkSvg = `<svg width="400" height="60">
    <text x="10" y="40" font-family="Arial" font-size="20" fill="rgba(255,255,255,0.5)">${text}</text>
  </svg>`;
  const watermarkBuffer = Buffer.from(watermarkSvg);
  return sharp(imageBuffer)
    .composite([{ input: watermarkBuffer, gravity: 'southeast' }])
    .toBuffer();
};

module.exports = { addWatermark };
