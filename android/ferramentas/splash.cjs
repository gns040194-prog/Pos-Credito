// Tela de abertura do app Android: símbolo oficial (simbolo.svg) centralizado, fundo transparente
// (a cor de fundo #0B0C10 vem do próprio app). Uso: node splash.cjs <pasta-bubblewrap> <simbolo.svg> <pasta-android>
const path = require('path'); const fs = require('fs');
const { Resvg } = require(path.join(process.argv[2], 'node_modules/@resvg/resvg-js'));
const svg = fs.readFileSync(process.argv[3], 'utf8'); const dest = process.argv[4];
const sizes = { mdpi: 300, hdpi: 450, xhdpi: 600, xxhdpi: 900, xxxhdpi: 1200 };
for (const [d, size] of Object.entries(sizes)) {
  const inner = Math.round(size * 0.6), off = Math.round((size - inner) / 2);
  const wrapped = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><image href="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" x="${off}" y="${off}" width="${inner}" height="${inner}"/></svg>`;
  const png = new Resvg(wrapped, { fitTo: { mode: 'original' } }).render().asPng();
  fs.writeFileSync(path.join(dest, `app/src/main/res/drawable-${d}/splash.png`), png);
}
console.log('ok');
