const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const A = require('../src/comun/agenda');
const almacen = require('../src/almacen');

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
  assert.deepEqual(A.limpia(null).ajustes, { tema: 'claro', inicio: false, autoUpd: true, avisos: true });
  assert.equal(t({ date: '2026-02-31' }), null);
  assert.equal(t({ start: 1380, dur: 600 }).dur, 60);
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
