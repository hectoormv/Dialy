// Abre Dialy de verdad y la usa como una persona. DIALY_FOTOS=carpeta guarda capturas.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { _electron } = require('playwright-core');
const { iso, sumaDias } = require('../src/comun/agenda');

const raiz = path.join(__dirname, '..');
const abrir = async (datos) => {
  const app = await _electron.launch({ colorScheme: null, executablePath: require('electron'), args: [...(process.platform === 'linux' ? ['--no-sandbox'] : []), raiz], env: { ...process.env, DIALY_DATOS: datos, DIALY_PAIS: 'ES' } });
  proceso = app.process();
  const p = await app.firstWindow();
  p.on('pageerror', (e) => { throw e; });
  p.on('console', (m) => { if (m.type() === 'error') throw new Error(m.text()); });
  await p.waitForSelector('#vista.mes');
  const foto = async (n) => { if (process.env.DIALY_FOTOS) { await p.waitForTimeout(900); await p.screenshot({ path: path.join(process.env.DIALY_FOTOS, n + '.png') }); } };
  return { app, p, foto };
};
let proceso; // Para no dejar la app abierta si algo falla.
test.after(() => { if (proceso?.exitCode === null) proceso.kill(); });
const cerrar = async (app) => { const fin = app.waitForEvent('close'); await app.evaluate(({ app: a }) => a.quit()).catch(() => {}); await fin; };

test('usar Dialy de principio a fin', { timeout: 120000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dialy-app-'));
  fs.writeFileSync(path.join(dir, 'instalador.ini'), '[opciones]\r\ninicio=1\r\nautoUpd=0\r\n');
  const leer = () => JSON.parse(fs.readFileSync(path.join(dir, 'agenda.json'), 'utf8'));
  let { app, p, foto } = await abrir(dir);

  assert.deepEqual([leer().ajustes.inicio, leer().ajustes.autoUpd], [true, false]);
  assert.equal(fs.existsSync(path.join(dir, 'instalador.ini')), false);
  await p.getByText('No tienes nada apuntado para hoy.').waitFor();
  await foto('1-vacia');

  const crear = async (titulo, o = {}) => {
    await p.getByRole('button', { name: 'Añadir', exact: true }).click();
    await p.getByLabel('Título').fill(titulo);
    if (o.tipo) await p.getByRole('button', { name: o.tipo, exact: true }).click();
    if (o.emoji) await p.getByRole('button', { name: o.emoji, exact: true }).click();
    if (o.color) await p.getByRole('button', { name: o.color, exact: true }).click();
    if (o.hora) { await p.getByLabel('Hora', { exact: true }).click(); await p.keyboard.type(o.hora); } else await p.getByRole('button', { name: 'Sin hora' }).click();
    if (o.dura) { await p.getByLabel('Horas que dura', { exact: true }).click(); await p.keyboard.type(o.dura); }
    if (o.repite) await p.getByLabel('Se repite').selectOption(o.repite);
    if (o.titulo) await foto('2-anadir');
    await p.getByRole('button', { name: 'Guardar' }).click();
    await p.locator('dialog').waitFor({ state: 'detached' });
  };
  await crear('Clase', { tipo: 'Evento', hora: '9:00', dura: '2:30', repite: 'semana', titulo: true });
  await crear('Llamar al dentista', { emoji: '📞', color: 'Amarillo', hora: '1200', dura: '0:30' });
  await crear('Terminar el trabajo', { emoji: '💻', color: 'Morado', hora: '16:00', dura: '0:90' });
  await crear('Gimnasio', { emoji: '⚽', color: 'Naranja', hora: '1630', dura: '1:30' });
  await crear('Recado', { emoji: '🛒', color: 'Verde', hora: '19:00', dura: '0:15' });
  await crear('<b>Regar</b>', { emoji: '🧹', color: 'Rosa', repite: 'dia' });
  assert.equal(await p.locator('.bloque').count(), 6);
  assert.equal(await p.locator('.titulo h2').textContent(), '<b>Regar</b>');

  await p.locator('.bloque .ver', { hasText: 'Terminar el trabajo' }).click();
  await p.getByLabel('Notas').fill('Entregar en PDF.');
  for (const x of ['Introducción', 'Capturas']) { await p.getByLabel('Nuevo punto de la lista').fill(x); await p.keyboard.press('Enter'); }
  await p.locator('.punto .linea', { hasText: 'Capturas' }).click();
  await p.getByRole('button', { name: 'Marcar como hecho: Clase' }).click();
  await p.getByRole('button', { name: 'Bueno' }).click();
  await foto('3-dia');

  // Mañana: solo se repite la diaria, sin marcar. Se quita de ese día nada más.
  await p.getByRole('button', { name: 'Siguiente' }).click();
  assert.equal(await p.locator('.bloque').count(), 1);
  await p.getByRole('button', { name: 'Borrar', exact: true }).click();
  await foto('4-borrar');
  await p.getByRole('button', { name: 'Solo este día' }).click();
  await p.getByText('No hay nada apuntado este día.').waitFor();

  await p.getByRole('button', { name: 'Hoy', exact: true }).click();
  await p.locator('.bloque .ver', { hasText: 'Llamar' }).click();
  await p.getByRole('button', { name: 'Editar' }).click();
  await p.getByLabel('Título').fill('Llamar al médico');
  await p.getByRole('button', { name: 'Guardar' }).click();
  await p.getByRole('button', { name: 'Mes', exact: true }).click();
  await p.getByText('1 de 6 hechas').waitFor();
  await foto('5-mes');

  await p.getByRole('button', { name: 'Ajustes' }).click();
  await p.getByRole('button', { name: 'Oscuro' }).click();
  await p.getByRole('switch', { name: 'Iniciar con Windows' }).click();
  await foto('6-ajustes');
  assert.equal(await p.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches), true);
  await p.keyboard.press('Escape');

  // Al cerrar la ventana sigue en marcha para poder avisar.
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  assert.equal(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isVisible()), false);
  await cerrar(app);

  const hoy = iso(new Date()), d = leer();
  assert.equal(d.mood[hoy], 0);
  assert.deepEqual([d.ajustes.tema, d.ajustes.inicio], ['oscuro', false]);
  const trabajo = d.tareas.find((x) => x.title === 'Terminar el trabajo');
  assert.equal(trabajo.notes, 'Entregar en PDF.');
  assert.equal(trabajo.list.length, 2);
  assert.equal(trabajo.listDone[hoy][trabajo.list[1].id], true);
  assert.equal(d.tareas.find((x) => x.repeat === 'dia').skip[sumaDias(hoy, 1)], true);

  // Todo sigue ahí al volver a abrir.
  ({ app, p, foto } = await abrir(dir));
  await p.getByText('Llamar al médico').first().waitFor();
  await foto('7-mes-oscuro');
  await p.getByRole('button', { name: 'Día', exact: true }).click();
  await foto('8-dia-oscuro');
  await cerrar(app);
});

test('la hora se escribe exacta o se mueve con flechas', { timeout: 120000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dialy-hora-'));
  const { app, p, foto } = await abrir(dir);
  await p.getByRole('button', { name: 'Añadir', exact: true }).click();
  const H = p.getByLabel('Hora', { exact: true }), M = p.getByLabel('Minutos', { exact: true });
  const es = async (x) => assert.equal(await H.inputValue() + ':' + await M.inputValue(), x);
  await p.getByLabel('Título').fill('Tren');
  await es('18:00');

  const DH = p.getByLabel('Horas que dura', { exact: true }), DM = p.getByLabel('Minutos que dura', { exact: true });
  const dura = async (x) => assert.equal(await DH.inputValue() + ' h ' + await DM.inputValue(), x);
  await dura('1 h 0');
  await DH.click(); await p.keyboard.type('0:00'); await p.keyboard.press('Enter'); // Sin duración no se guarda.
  assert.equal(await p.locator('dialog').count(), 1);
  await DM.click(); await p.keyboard.type('90'); await H.click(); await dura('1 h 30');
  await p.getByRole('button', { name: 'Bajar horas que dura' }).click(); await dura('0 h 30');
  await p.getByRole('button', { name: 'Bajar horas que dura' }).click(); await dura('0 h 1');
  await DH.click(); await p.keyboard.type('1:47'); await H.click(); await dura('1 h 47');

  await H.click(); await p.keyboard.type('9:07'); await es('09:07');
  await H.click(); await p.keyboard.type('1843'); await es('18:43');
  await p.getByRole('button', { name: 'Subir minutos', exact: true }).click(); await es('18:44');
  await p.getByRole('button', { name: 'Bajar hora', exact: true }).click(); await es('17:44');
  await H.click(); await p.keyboard.type('2359'); await p.keyboard.press('ArrowUp'); await es('00:00');
  await p.keyboard.press('ArrowDown'); await es('23:59');
  await M.click(); await p.keyboard.type('99'); await es('23:59');

  // Dejar la flecha pulsada sigue avanzando, y al soltarla para.
  await p.getByRole('button', { name: 'Bajar minutos', exact: true }).hover();
  await p.mouse.down(); await p.waitForTimeout(900); await p.mouse.up();
  const min = await M.inputValue();
  assert.ok(+min < 57, min);
  await p.waitForTimeout(300); await es('23:' + min);

  await p.getByRole('button', { name: 'Sin hora' }).click(); await es('--:--');
  assert.equal(await DH.isDisabled(), true);
  await foto('13-sin-hora');
  await p.getByRole('button', { name: 'Sin hora' }).click();
  await p.keyboard.type('2352');
  await foto('14-hora');
  await p.keyboard.press('Enter');
  await p.locator('dialog').waitFor({ state: 'detached' });
  await foto('15-dia-hora');
  await p.getByRole('button', { name: 'Editar' }).click(); await es('23:52'); await dura('0 h 8');
  await H.click(); await p.keyboard.type('1010'); await DH.click(); await p.keyboard.type('0:07');
  await p.getByRole('button', { name: 'Guardar' }).click();
  await p.getByText('10:10 a 10:17 (7 min)').first().waitFor();
  await cerrar(app);
  const [t] = JSON.parse(fs.readFileSync(path.join(dir, 'agenda.json'), 'utf8')).tareas;
  assert.deepEqual([t.start, t.dur], [610, 7]);
});

test('los festivos salen puestos y se pueden quitar', { timeout: 120000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dialy-fest-'));
  const { app, p, foto } = await abrir(dir);
  const chip = (n) => p.locator('.celda:not(.fuera) .fiesta', { hasText: n });
  while (!(await p.locator('h1').textContent()).startsWith('Diciembre')) await p.getByRole('button', { name: 'Siguiente' }).click();
  for (const n of ['Constitución', 'Inmaculada', 'Nochebuena', 'Navidad', 'Nochevieja']) await chip(n).waitFor();
  await foto('9-festivos');

  await chip('Nochebuena').click();
  await foto('10-festivo-dia');
  await p.getByRole('button', { name: 'Quitar Nochebuena' }).click();
  await foto('11-quitar');
  await p.getByRole('button', { name: 'Quitar', exact: true }).click();
  await p.getByRole('button', { name: 'Mes', exact: true }).click();
  await chip('Navidad').waitFor();
  assert.equal(await chip('Nochebuena').count(), 0);

  await p.getByRole('button', { name: 'Ajustes' }).click();
  await foto('12-ajustes');
  await p.getByRole('button', { name: /Volver a poner/ }).click();
  await chip('Nochebuena').waitFor();
  await p.getByLabel('País de los festivos').selectOption('SA');
  await chip('Navidad').waitFor({ state: 'detached' });
  await p.getByLabel('País de los festivos').selectOption('');
  await chip('Navidad').waitFor();
  await p.getByRole('switch', { name: 'Festivos en el calendario' }).click();
  await chip('Navidad').waitFor({ state: 'detached' });
  await cerrar(app);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'agenda.json'), 'utf8')).ajustes.festivos, false);
});

test('el botón de actualizar solo sale cuando hay una versión lista', { timeout: 120000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dialy-upd-'));
  const { app, p, foto } = await abrir(dir);
  const avisa = (estado) => app.evaluate(({ BrowserWindow }, e) => BrowserWindow.getAllWindows()[0].webContents.send('actualizacion', e), estado);
  const actualizar = p.getByRole('button', { name: 'Actualizar', exact: true });
  await app.evaluate(({ ipcMain }) => { globalThis.pedidas = 0; ipcMain.on('instalar-actualizacion', () => { globalThis.pedidas++; }); });

  assert.equal(await actualizar.count(), 0);
  await avisa({ fase: 'bajando', version: '9.9.9' });
  await p.waitForTimeout(200);
  assert.equal(await actualizar.count(), 0);
  await avisa({ fase: 'lista', version: '9.9.9' });
  await actualizar.waitFor();
  await foto('13-actualizar');

  // Sigue ahí al cambiar de pantalla, y al pulsarlo se guarda lo que se estaba escribiendo.
  await p.getByRole('button', { name: 'Añadir', exact: true }).click();
  await p.getByLabel('Título').fill('Clase');
  await p.getByRole('button', { name: 'Guardar' }).click();
  await p.locator('dialog').waitFor({ state: 'detached' });
  await p.getByLabel('Notas').fill('Última nota');
  await actualizar.click();
  await p.waitForTimeout(200);
  assert.equal(await app.evaluate(() => globalThis.pedidas), 1);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'agenda.json'), 'utf8')).tareas[0].notes, 'Última nota');
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(760, 560));
  await foto('14-actualizar-estrecha');
  await cerrar(app);
});
