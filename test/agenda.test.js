const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const A = require('../src/comun/agenda');
const almacen = require('../src/almacen');
const Festivos = require('../src/festivos');

const t = (o) => A.limpiaTarea({ id: 'x', date: '2026-12-21', start: 540, dur: 60, title: 'Clase', ...o });

test('repeticiones', () => {
  assert.equal(A.ocurre(t(), '2026-12-22'), false);
  assert.equal(A.ocurre(t({ repeat: 'dia' }), '2027-03-01'), true);
  assert.equal(A.ocurre(t({ repeat: 'dia' }), '2026-12-20'), false);
  assert.equal(A.ocurre(t({ repeat: 'semana' }), '2026-12-28'), true);
  assert.equal(A.ocurre(t({ repeat: 'semana' }), '2026-12-29'), false);
  assert.equal(A.ocurre(t({ repeat: 'semana', skip: { '2026-12-28': true } }), '2026-12-28'), false);
});

test('orden del día: sin hora primero', () => {
  const l = A.delDia([t({ id: 'a', start: 600 }), t({ id: 'b', start: null }), t({ id: 'c', start: 60 })], '2026-12-21');
  assert.deepEqual(l.map((x) => x.id), ['b', 'c', 'a']);
});

test('las tareas que se pisan van en columnas', () => {
  const l = [t({ id: 'a', start: 540, dur: 120 }), t({ id: 'b', start: 570, dur: 30 }), t({ id: 'c', start: 600, dur: 60 }), t({ id: 'd', start: 660, dur: 60 })];
  assert.deepEqual(A.columnas(l), { a: { col: 0, cols: 2 }, b: { col: 1, cols: 2 }, c: { col: 1, cols: 2 }, d: { col: 0, cols: 1 } });
});

test('avisos: 10 minutos antes, no si está hecha ni si ya empezó', () => {
  const a = (hh, mm, ss, o) => A.avisosPendientes([t(o)], new Date(2026, 11, 21, hh, mm, ss), 10).length;
  assert.equal(a(8, 49, 59), 0);
  assert.equal(a(8, 50, 0), 1);
  assert.equal(a(8, 59, 30), 1);
  assert.equal(a(9, 0, 0), 0);
  assert.equal(a(8, 55, 0, { done: { '2026-12-21': true } }), 0);
  assert.equal(a(8, 55, 0, { start: null }), 0);
  assert.equal(A.avisosPendientes([t({ date: '2026-12-22', start: 5 })], new Date(2026, 11, 21, 23, 56), 10).length, 1);
});

test('datos raros no rompen nada', () => {
  assert.deepEqual(A.limpia('hola').tareas, []);
  assert.deepEqual(A.limpia(null).ajustes, { tema: 'claro', inicio: false, autoUpd: true, avisos: true, festivos: true, pais: '', festivosQuitados: [] });
  assert.deepEqual(A.limpia({ ajustes: { pais: 'x', festivosQuitados: ['Navidad', 3] } }).ajustes.festivosQuitados, ['Navidad']);
  assert.equal(t({ date: '2026-02-31' }), null);
  assert.equal(t({ start: 1380, dur: 600 }).dur, 60);
  assert.deepEqual([t({ start: 1439 }).start, t({ start: 1439 }).dur, t({ start: 1440 }).start], [1439, 1, 1439]);
  assert.deepEqual(A.limpia({ mood: { '2026-12-21': 2, x: 1, '2026-12-22': 9 } }).mood, { '2026-12-21': 2 });
});

test('guardar, leer y recuperar la copia si el archivo se daña', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dialy-'));
  const al = almacen(dir);
  assert.deepEqual(al.leer().datos.tareas, []);
  al.guardar(A.limpia({ tareas: [t({ title: 'Uno' })] }));
  al.guardar(A.limpia({ tareas: [t({ title: 'Dos' })] }));
  assert.equal(al.leer().datos.tareas[0].title, 'Dos');
  fs.writeFileSync(path.join(dir, 'agenda.json'), '{roto');
  assert.equal(al.leer().datos.tareas[0].title, 'Uno');
  assert.equal(fs.readdirSync(dir).filter((f) => f.includes('danado')).length, 1);
});

test('festivos de España: los nacionales, más Nochebuena y Nochevieja', () => {
  const f = Festivos.delAnio(2027, 'ES'), de = (oficial) => Object.keys(f).filter((d) => f[d][0].oficial === oficial).sort();
  // Los nacionales del BOE para 2027, más el 15 de agosto, que ese año cae en domingo.
  assert.deepEqual(de(true), ['01-01', '01-06', '03-26', '05-01', '08-15', '10-12', '11-01', '12-06', '12-08', '12-25'].map((d) => '2027-' + d));
  assert.deepEqual(de(false).map((d) => f[d][0].nombre), ['Nochebuena', 'Nochevieja']);
  assert.equal(f['2027-12-25'][0].nombre, 'Navidad');
});

test('festivos de otros países', () => {
  assert.equal(Festivos.delAnio(2027, 'MX')['2027-09-16'][0].nombre, 'Día de la Independencia');
  assert.equal(Festivos.delAnio(2027, 'SA')['2027-12-24'], undefined);
  assert.deepEqual(Festivos.delAnio(2027, 'XX'), {});
  assert.ok(Festivos.paises().some((p) => p.codigo === 'ES' && p.nombre === 'España'));
});

test('el icono trae dibujado cada tamaño que pide Windows', () => {
  const leer = (f) => require('node:fs').readFileSync(require('node:path').join(__dirname, '..', f));
  const ico = leer('src/app/icono.ico');
  const tamanos = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => ico[6 + 16 * i] || 256);
  assert.deepEqual(tamanos, [16, 20, 24, 28, 32, 40, 48, 64, 128, 256]);
  assert.ok(ico.equals(leer('build/icon.ico')), 'la app y el instalador llevan el mismo icono');
});
