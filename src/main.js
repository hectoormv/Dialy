const { app, BrowserWindow, Menu, Notification, Tray, dialog, ipcMain, nativeTheme } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const Agenda = require('./comun/agenda');
const crearAlmacen = require('./almacen');
const Festivos = require('./festivos');

const MINUTOS_AVISO = 10;
const ICONO = path.join(__dirname, 'app', 'icono.png');
// En Windows, el .ico: trae cada tamaño ya dibujado. Un PNG grande lo encoge Windows y se ve pixelado.
const ICONO_VENTANA = process.platform === 'win32' ? path.join(__dirname, 'app', 'icono.ico') : ICONO;
const PAGINA = path.join(__dirname, 'app', 'index.html');

app.commandLine.appendSwitch('lang', 'es'); // Fechas y calendario en español.
app.setAppUserModelId('com.dialy.app'); // Igual que appId: sin esto Windows no mostrarla los avisos.
if (process.env.DIALY_DATOS) app.setPath('userData', process.env.DIALY_DATOS);

let ventana, bandeja, almacen, datos, saliendo = false;
let actualizador = null;
let estadoUpd = { fase: 'nada' };
let ultimaBusqueda = 0;
const avisados = new Set();
const avisosVivos = new Set(); // Si no se guarda la referencia, el clic en el aviso se pierde.

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => mostrar());
  app.on('before-quit', () => { saliendo = true; });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(arrancar).catch((e) => {
    dialog.showErrorBox('Dialy no se ha podido abrir', String(e && e.message || e));
    app.exit(1);
  });
}

function arrancar() {
  almacen = crearAlmacen(app.getPath('userData'));
  datos = almacen.leer().datos;
  opcionesInstalador();
  Menu.setApplicationMenu(null);
  aplicarAjustes();
  crearVentana(!process.argv.includes('--oculta'));
  crearBandeja();
  revisarAvisos();
  setInterval(revisarAvisos, 15000);
  prepararActualizaciones();
}

// Lo que se marcó en el instalador. Se aplica una sola vez.
function opcionesInstalador() {
  const f = path.join(app.getPath('userData'), 'instalador.ini');
  let txt;
  try { txt = fs.readFileSync(f, 'latin1'); } catch { return; }
  for (const k of ['inicio', 'autoUpd']) {
    const m = txt.match(new RegExp('^' + k + '=([01])', 'm'));
    if (m) datos.ajustes[k] = m[1] === '1';
  }
  almacen.guardar(datos);
  fs.rmSync(f, { force: true });
}

function aplicarAjustes() {
  nativeTheme.themeSource = { claro: 'light', oscuro: 'dark', sistema: 'system' }[datos.ajustes.tema];
  if (app.isPackaged && process.platform === 'win32') {
    app.setLoginItemSettings({ openAtLogin: datos.ajustes.inicio, name: 'Dialy', args: ['--oculta'] });
  }
}

function crearVentana(visible) {
  ventana = new BrowserWindow({
    width: 1280, height: 860, minWidth: 760, minHeight: 560, show: false, icon: ICONO_VENTANA, title: 'Dialy',
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#10131C' : '#EEF1F7',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false }
  });
  if (visible) {
    // Lo normal es ready-to-show; did-finish-load cubre los equipos donde no llega.
    const mostrarla = () => { if (!ventana.isVisible()) ventana.show(); };
    ventana.once('ready-to-show', mostrarla);
    ventana.webContents.once('did-finish-load', () => setTimeout(mostrarla, 500));
  }
  ventana.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  ventana.webContents.on('will-navigate', (e) => e.preventDefault());
  // Con los avisos activados, cerrar la ventana deja Dialy junto al reloj para poder avisar.
  ventana.on('close', (e) => {
    if (saliendo || !datos.ajustes.avisos || !bandeja) return;
    e.preventDefault();
    ventana.hide();
  });
  // Al apagar Windows no se debe frenar el cierre.
  ventana.on('session-end', () => { saliendo = true; });
  ventana.loadFile(PAGINA);
}

function crearBandeja() {
  try { bandeja = new Tray(ICONO_VENTANA); } catch { return; }
  bandeja.setToolTip('Dialy');
  bandeja.setContextMenu(Menu.buildFromTemplate([
    { label: 'Abrir Dialy', click: () => mostrar() },
    { type: 'separator' },
    { label: 'Salir', click: () => app.quit() }
  ]));
  bandeja.on('click', () => mostrar());
}

function mostrar(fecha, id) {
  if (!ventana) return;
  if (ventana.isMinimized()) ventana.restore();
  ventana.show();
  ventana.focus();
  if (fecha) ventana.webContents.send('abrir', fecha, id);
}

function revisarAvisos() {
  if (!datos.ajustes.avisos || !Notification.isSupported()) return;
  for (const a of Agenda.avisosPendientes(datos.tareas, new Date(), MINUTOS_AVISO)) {
    if (avisados.has(a.clave)) continue;
    avisados.add(a.clave);
    const n = new Notification({
      title: a.tarea.emoji + ' ' + a.tarea.title,
      body: 'Empieza a las ' + Agenda.hora(a.tarea.start) + (a.faltan === 1 ? ', en 1 minuto.' : ', en ' + a.faltan + ' minutos.'),
      icon: ICONO
    });
    avisosVivos.add(n);
    n.on('click', () => { avisosVivos.delete(n); mostrar(a.fecha, a.tarea.id); });
    n.on('close', () => avisosVivos.delete(n));
    n.show();
  }
}

// --- Actualizaciones: se leen de las Releases del repositorio de GitHub ---
function prepararActualizaciones() {
  if (!app.isPackaged) return;
  actualizador = require('electron-updater').autoUpdater;
  actualizador.autoDownload = true;
  actualizador.autoInstallOnAppQuit = true;
  const pon = (o) => { estadoUpd = o; ventana.webContents.send('actualizacion', o); };
  actualizador.on('checking-for-update', () => pon({ fase: 'buscando' }));
  actualizador.on('update-not-available', () => pon({ fase: 'al-dia' }));
  actualizador.on('update-available', (i) => pon({ fase: 'bajando', version: i.version }));
  actualizador.on('update-downloaded', (i) => pon({ fase: 'lista', version: i.version }));
  actualizador.on('error', () => pon({ fase: 'error' }));
  buscarActualizacion();
  setInterval(buscarActualizacion, 6 * 3600 * 1000);
  // Dialy puede llevar días junto al reloj: al volver a abrirla se mira otra vez, como mucho cada hora.
  ventana.on('show', () => { if (Date.now() - ultimaBusqueda > 3600 * 1000) buscarActualizacion(); });
}
function buscarActualizacion() {
  if (!actualizador || !datos.ajustes.autoUpd || ['bajando', 'lista'].includes(estadoUpd.fase)) return;
  ultimaBusqueda = Date.now();
  actualizador.checkForUpdates().catch(() => {});
}

// --- Lo que pide la ventana ---
const propia = (e) => ventana && e.sender === ventana.webContents;

// El país sale de la región puesta en Windows; no se consulta la ubicación.
const paisDelEquipo = () => process.env.DIALY_PAIS || app.getLocaleCountryCode() || 'ES';

ipcMain.handle('cargar', (e) => propia(e) ? { datos, version: app.getVersion(), upd: estadoUpd, paises: Festivos.paises(), pais: paisDelEquipo() } : null);
ipcMain.handle('festivos', (e, anio, pais) => propia(e) && Number.isInteger(anio) ? Festivos.delAnio(anio, String(pais || paisDelEquipo())) : {});
ipcMain.handle('guardar', (e, nuevos) => {
  if (!propia(e)) return false;
  const antes = datos.ajustes;
  datos = Agenda.limpia(nuevos);
  almacen.guardar(datos);
  if (JSON.stringify(antes) !== JSON.stringify(datos.ajustes)) {
    aplicarAjustes();
    if (datos.ajustes.autoUpd && !antes.autoUpd) buscarActualizacion();
  }
  revisarAvisos();
  return true;
});
ipcMain.on('instalar-actualizacion', (e) => {
  if (propia(e) && estadoUpd.fase === 'lista') { saliendo = true; actualizador.quitAndInstall(true, true); }
});
