// Dibuja los iconos de Dialy a partir de src/app/logo.svg: npm run iconos
// Al encoger el logo, por debajo de 40 píxeles los ojos y la sonrisa se emborronan. Por eso esos
// tamaños llevan el mismo dibujo con la D algo más grande y encajada en los píxeles de la pantalla.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const APP = path.join(__dirname, '..', 'src', 'app');
const LOGO = fs.readFileSync(path.join(APP, 'logo.svg'), 'utf8');

// Medidas en píxeles. d: izquierda, arriba, tramo recto y radio de la D. ojos: x de cada uno, y, ancho y alto.
const PEQUENOS = {
  16: { rx: 3.5, d: [3, 2, 4, 6], ojos: [5, 9, 5, 1, 2], boca: '<path d="M5 9h1v1h3v-1h1v1h-1v1h-3v-1h-1z" fill="#FFF"/>' },
  20: { rx: 4.5, d: [4, 3, 5, 7], ojos: [6, 11, 6, 2, 2], boca: '<path d="M6 11h1v1h5v-1h1v1h-1v1h-5v-1h-1z" fill="#FFF"/>' },
  24: { rx: 5.5, d: [5, 4, 6, 8], ojos: [8, 13, 8, 2, 3], boca: curva(8, 15, 13.5, 3, 1.8) },
  28: { rx: 6.5, d: [6, 4, 7, 10], ojos: [9, 15, 9, 3, 3], boca: curva(9.5, 17.5, 16, 3.5, 2) },
  32: { rx: 7.5, d: [7, 5, 8, 11], ojos: [11, 17, 11, 3, 3], boca: curva(11, 20, 18, 4.5, 2) }
};
const TAMANOS = [16, 20, 24, 28, 32, 40, 48, 64, 128, 256];

function curva(x1, x2, y, baja, grosor) {
  return `<path d="M${x1} ${y}q${(x2 - x1) / 2} ${baja} ${x2 - x1} 0" stroke="#FFF" stroke-width="${grosor}" stroke-linecap="round" fill="none"/>`;
}

function dibujo(t) {
  const p = PEQUENOS[t];
  if (!p) return LOGO;
  const [x, y, recto, r] = p.d;
  const [x1, x2, oy, w, h] = p.ojos;
  const ojo = (ox) => `<rect x="${ox}" y="${oy}" width="${w}" height="${h}" rx="${t < 24 ? 0 : w / 2}" fill="#FFF"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${t}"><rect width="${t}" height="${t}" rx="${p.rx}" fill="#FFE9A3"/>`
    + `<path d="M${x} ${y}h${recto}a${r} ${r} 0 0 1 0 ${2 * r}H${x}z" fill="#2447D8"/>${ojo(x1)}${ojo(x2)}${p.boca}</svg>`;
}

function ico(pngs) {
  const cab = Buffer.alloc(6 + 16 * pngs.length);
  cab.writeUInt16LE(1, 2);
  cab.writeUInt16LE(pngs.length, 4);
  let pos = cab.length;
  pngs.forEach(({ t, png }, i) => {
    const e = 6 + 16 * i;
    cab[e] = cab[e + 1] = t % 256; // 256 se escribe como 0.
    cab.writeUInt16LE(1, e + 4);
    cab.writeUInt16LE(32, e + 6);
    cab.writeUInt32LE(png.length, e + 8);
    cab.writeUInt32LE(pos, e + 12);
    pos += png.length;
  });
  return Buffer.concat([cab, ...pngs.map((p) => p.png)]);
}

app.whenReady().then(async () => {
  const v = new BrowserWindow({ show: false });
  await v.loadURL('about:blank');
  const pngs = [];
  for (const t of TAMANOS) {
    const url = 'data:image/svg+xml;base64,' + Buffer.from(dibujo(t).replace('<svg ', `<svg width="${t}" height="${t}" `)).toString('base64');
    const datos = await v.webContents.executeJavaScript(`(async () => {
      const i = new Image(); i.src = '${url}'; await i.decode();
      const c = document.createElement('canvas'); c.width = c.height = ${t};
      c.getContext('2d').drawImage(i, 0, 0, ${t}, ${t});
      return c.toDataURL('image/png');
    })()`);
    pngs.push({ t, png: Buffer.from(datos.split(',')[1], 'base64') });
  }
  const f = ico(pngs);
  fs.writeFileSync(path.join(__dirname, 'icon.ico'), f);
  fs.writeFileSync(path.join(APP, 'icono.ico'), f);
  app.quit();
}).catch((e) => { console.error(e); app.exit(1); });
