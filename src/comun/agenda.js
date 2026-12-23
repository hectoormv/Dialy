// Lógica de la agenda, sin nada de Electron ni de pantalla. La usan main.js y app.js.
//
// Una tarea: { id, date: 'AAAA-MM-DD', start: minutos desde medianoche o null, dur: minutos,
//   title, emoji, color, kind, notes, repeat: 'no'|'dia'|'semana', list: [{ id, text }],
//   done: { fecha: true }, listDone: { fecha: { idPunto: true } }, skip: { fecha: true } }
// Lo hecho se guarda por fecha para que cada repetición se marque por separado.
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.Agenda = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  const DIA = 24 * 60;
  const COLORES = ['Azul', 'Verde', 'Amarillo', 'Naranja', 'Rosa', 'Morado'];
  const AJUSTES = { tema: 'claro', inicio: false, autoUpd: true, avisos: true, festivos: true, pais: '', festivosQuitados: [] };
  const esObjeto = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const parse = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
  const esFecha = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(parse(s)) === s;
  const sumaDias = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const hora = (min) => Math.floor(min / 60) % 24 + ':' + String(min % 60).padStart(2, '0');
  const duracion = (min) => [Math.floor(min / 60) ? Math.floor(min / 60) + ' h' : '', min % 60 ? min % 60 + ' min' : ''].filter(Boolean).join(' ');

  function ocurre(t, fecha) {
    if (fecha < t.date || t.skip[fecha]) return false;
    if (t.repeat === 'dia') return true;
    if (t.repeat === 'semana') return parse(fecha).getDay() === parse(t.date).getDay();
    return fecha === t.date;
  }

  // Las tareas de un día: primero las que no tienen hora, luego por hora de inicio.
  function delDia(tareas, fecha) {
    return tareas.filter((t) => ocurre(t, fecha)).sort((a, b) => (a.start ?? -1) - (b.start ?? -1) || b.dur - a.dur);
  }

  // Reparte en columnas las tareas que se pisan. Devuelve { id: { col, cols } }.
  function columnas(lista) {
    const res = {};
    let grupo = [], finGrupo = -1;
    const cerrar = () => {
      const cols = Math.max(0, ...grupo.map((t) => res[t.id].col + 1));
      grupo.forEach((t) => { res[t.id].cols = cols; });
      grupo = [];
    };
    for (const t of lista.filter((x) => x.start != null)) {
      if (t.start >= finGrupo) { cerrar(); finGrupo = -1; }
      const usadas = new Set(grupo.filter((o) => o.start + o.dur > t.start).map((o) => res[o.id].col));
      let col = 0;
      while (usadas.has(col)) col++;
      res[t.id] = { col, cols: 1 };
      grupo.push(t);
      finGrupo = Math.max(finGrupo, t.start + t.dur);
    }
    cerrar();
    return res;
  }

  // Tareas sin hacer que empiezan dentro de `antes` minutos o menos.
  function avisosPendientes(tareas, ahora, antes) {
    const hoy = iso(ahora), res = [];
    for (const fecha of [hoy, sumaDias(hoy, 1)]) {
      for (const t of delDia(tareas, fecha)) {
        if (t.start == null || t.done[fecha]) continue;
        const d = parse(fecha);
        d.setHours(Math.floor(t.start / 60), t.start % 60, 0, 0);
        const faltan = (d - ahora) / 60000;
        if (faltan > 0 && faltan <= antes) res.push({ clave: t.id + '|' + fecha + '|' + t.start, tarea: t, fecha, faltan: Math.ceil(faltan) });
      }
    }
    return res;
  }

  const entero = (x, min, max, def) => Number.isFinite(x) ? Math.min(max, Math.max(min, Math.round(x))) : def;
  const texto = (x, def = '') => typeof x === 'string' ? x : def;

  function limpiaTarea(t) {
    if (!esObjeto(t) || !esFecha(t.date) || !texto(t.id)) return null;
    const start = t.start == null ? null : entero(t.start, 0, DIA - 15, null);
    return {
      id: t.id, date: t.date, start, dur: entero(t.dur, 15, DIA - (start ?? 0), 60),
      title: texto(t.title).trim() || 'Sin título', emoji: texto(t.emoji) || '⭐',
      color: COLORES.includes(t.color) ? t.color : 'Azul', kind: t.kind === 'Evento' ? 'Evento' : 'Tarea',
      notes: texto(t.notes), repeat: ['dia', 'semana'].includes(t.repeat) ? t.repeat : 'no',
      list: (Array.isArray(t.list) ? t.list : []).filter((x) => esObjeto(x) && texto(x.id)).map((x) => ({ id: x.id, text: texto(x.text) })),
      done: esObjeto(t.done) ? t.done : {}, listDone: esObjeto(t.listDone) ? t.listDone : {}, skip: esObjeto(t.skip) ? t.skip : {}
    };
  }

  // Deja los datos leídos del disco siempre con la forma correcta.
  function limpia(datos) {
    const d = esObjeto(datos) ? datos : {}, aj = esObjeto(d.ajustes) ? d.ajustes : {}, mood = {};
    for (const [k, v] of Object.entries(esObjeto(d.mood) ? d.mood : {})) if (esFecha(k) && [0, 1, 2].includes(v)) mood[k] = v;
    const ajustes = { ...AJUSTES };
    if (['claro', 'oscuro', 'sistema'].includes(aj.tema)) ajustes.tema = aj.tema;
    for (const k of ['inicio', 'autoUpd', 'avisos', 'festivos']) if (typeof aj[k] === 'boolean') ajustes[k] = aj[k];
    if (/^[A-Z]{2}$/.test(texto(aj.pais))) ajustes.pais = aj.pais; // Vacío: el de Windows.
    ajustes.festivosQuitados = (Array.isArray(aj.festivosQuitados) ? aj.festivosQuitados : []).filter((x) => texto(x));
    return { version: 1, tareas: (Array.isArray(d.tareas) ? d.tareas : []).map(limpiaTarea).filter(Boolean), mood, ajustes };
  }

  return { DIA, COLORES, iso, parse, sumaDias, hora, duracion, ocurre, delDia, columnas, avisosPendientes, limpiaTarea, limpia };
});
