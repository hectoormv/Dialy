// Lee y guarda los datos en un JSON, con copia de seguridad del guardado anterior.
const fs = require('node:fs');
const path = require('node:path');
const { limpia } = require('./comun/agenda');

module.exports = function almacen(carpeta) {
  const archivo = path.join(carpeta, 'agenda.json');
  const copia = archivo + '.bak';

  function leer() {
    let habia = false;
    for (const f of [archivo, copia]) {
      try {
        const datos = limpia(JSON.parse(fs.readFileSync(f, 'utf8')));
        return { datos, nuevo: false };
      } catch (e) {
        if (e.code === 'ENOENT') continue;
        habia = true;
        // No se pisa un archivo dañado: se aparta por si se puede recuperar a mano.
        if (e instanceof SyntaxError) fs.copyFileSync(f, f + '.danado-' + Date.now());
        else throw e;
      }
    }
    return { datos: limpia(null), nuevo: !habia };
  }

  function guardar(datos) {
    fs.mkdirSync(carpeta, { recursive: true });
    const tmp = archivo + '.tmp';
    const fd = fs.openSync(tmp, 'w');
    try { fs.writeFileSync(fd, JSON.stringify(datos)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    try { JSON.parse(fs.readFileSync(archivo, 'utf8')); fs.copyFileSync(archivo, copia); } catch { /* aún no hay nada válido que copiar */ }
    fs.renameSync(tmp, archivo);
  }

  return { leer, guardar };
};
