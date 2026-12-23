/* global Agenda, dialy */
(async function () {
  const { iso, parse, sumaDias, hora, duracion, delDia } = Agenda;
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const MOODS = [['😄', 'Bueno'], ['😐', 'Normal'], ['😞', 'Malo']];
  const EMO = ['📚', '💻', '🏋️', '🛒', '🍽️', '🎮', '🎂', '🩺', '✈️', '🎁', '📞', '🧹', '⚽', '🎬', '💼', '⭐'];
  const REPITE = { no: 'No se repite', dia: 'Cada día', semana: 'Cada semana' };
  const PX = 64 / 60; // píxeles por minuto
  const $ = (s) => document.querySelector(s);
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const nuevoId = () => crypto.randomUUID();

  const inicial = await dialy.cargar();
  const datos = inicial.datos;
  let upd = inicial.upd;
  let hoy = iso(new Date());
  const s = { vista: 'mes', dia: hoy, a: +hoy.slice(0, 4), m: +hoy.slice(5, 7) - 1, sel: null };

  // Crea un elemento. El texto siempre entra como texto, nunca como HTML.
  function h(tag, at, ...hijos) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(at || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'css') for (const [p, x] of Object.entries(v)) e.style.setProperty(p, x);
      else if (k === 'value') e.value = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    e.append(...hijos.flat().filter((x) => x != null && x !== false));
    return e;
  }
  function trazo(d, extra) {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    for (const [k, v] of Object.entries({ width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); svg.append(p);
    if (extra) { const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', 12); c.setAttribute('cy', 12); c.setAttribute('r', 3); svg.append(c); }
    return svg;
  }
  const RUEDITA = 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z';

  // --- Guardar ---
  let espera;
  async function guardar() {
    clearTimeout(espera); espera = null;
    let bien = false;
    try { bien = await dialy.guardar(datos); } catch { /* se avisa abajo */ }
    $('.error')?.remove();
    if (!bien) document.body.append(h('div', { class: 'error', role: 'alert' }, 'No se ha podido guardar. Comprueba que hay espacio en el disco.'));
  }
  const guardarLuego = () => { clearTimeout(espera); espera = setTimeout(guardar, 400); };
  addEventListener('pagehide', () => { if (espera) guardar(); });
  addEventListener('blur', () => { if (espera) guardar(); });

  // --- Festivos: los calcula main.js y aquí se guardan por año ---
  let festivos = {};
  async function cargarFestivos(...anios) {
    const destino = festivos, faltan = anios.filter((a) => !destino[a]);
    await Promise.all(faltan.map(async (a) => { destino[a] = await dialy.festivos(a, datos.ajustes.pais).catch(() => ({})); }));
    return faltan.length > 0 && destino === festivos;
  }
  const festivosDe = (f) => (datos.ajustes.festivos && festivos[+f.slice(0, 4)]?.[f] || []).filter((x) => !datos.ajustes.festivosQuitados.includes(x.nombre));

  // --- Cambios ---
  const hecha = (t, f) => !!t.done[f];
  function pon(mapa, clave, si) { if (si) mapa[clave] = true; else delete mapa[clave]; }
  function marcar(t, f) { pon(t.done, f, !hecha(t, f)); guardar(); pintar(); }
  function abrirDia(f, sel = null) {
    const d = parse(f);
    Object.assign(s, { vista: 'dia', dia: f, a: d.getFullYear(), m: d.getMonth(), sel });
    pintar(true);
  }
  function mover(n) {
    if (s.vista === 'dia') return abrirDia(sumaDias(s.dia, n));
    const d = new Date(s.a, s.m + n, 1);
    s.a = d.getFullYear(); s.m = d.getMonth();
    pintar(true);
  }
  function irHoy() {
    if (s.vista === 'dia') return abrirDia(hoy);
    const d = parse(hoy);
    Object.assign(s, { dia: hoy, a: d.getFullYear(), m: d.getMonth(), sel: null });
    pintar(true);
  }

  const cuando = (t) => (t.start == null ? 'Sin hora' : hora(t.start) + ' a ' + hora(t.start + t.dur) + ' (' + duracion(t.dur) + ')');
  const caja = (on) => h('span', { class: 'caja', 'aria-hidden': 'true' }, on ? '✓' : '');
  const boton = (texto, onclick, clase = '', at = {}) => h('button', { type: 'button', class: 'btn ' + clase, onclick, ...at }, texto);
  const opcion = (on, onclick, at, ...hijos) => h('button', { type: 'button', class: 'op', 'aria-pressed': String(on), onclick, ...at }, ...hijos);

  function animo(f, clase = '') {
    return h('section', { class: 'animo ' + clase }, h('h2', {}, '¿Qué tal ha sido el día?'),
      h('div', { class: 'tres' }, MOODS.map((m, i) => opcion(datos.mood[f] === i, () => {
        if (datos.mood[f] === i) delete datos.mood[f]; else datos.mood[f] = i;
        guardar(); pintar();
      }, { 'data-k': 'animo' + i }, h('span', {}, m[0]), m[1]))));
  }

  // --- Barra ---
  // Solo sale cuando la versión nueva ya está descargada; el resto del tiempo no ocupa sitio.
  const botonVersion = () => (upd.fase === 'lista' ? [boton('Actualizar', instalarVersion, 'suave', { title: 'Dialy se cierra y se vuelve a abrir con la versión ' + upd.version, 'data-k': 'upd' })] : []);
  async function instalarVersion() {
    if (espera) await guardar(); // Que no se pierda lo último que se ha escrito.
    dialy.instalarActualizacion();
  }

  function pintaBarra() {
    const d = parse(s.dia), dia = s.vista === 'dia';
    const vista = (id, texto) => h('button', { type: 'button', 'aria-pressed': String(s.vista === id), 'data-k': 'v' + id, onclick: () => { s.vista = id; pintar(true); } }, texto);
    $('#barra').replaceChildren(
      h('div', { class: 'marca' }, h('img', { src: 'logo.svg', alt: '' }), 'Dialy'),
      boton(trazo('M15 5l-7 7 7 7'), () => mover(-1), 'icono', { 'aria-label': 'Anterior', 'data-k': 'ant' }),
      boton(trazo('M9 5l7 7-7 7'), () => mover(1), 'icono', { 'aria-label': 'Siguiente', 'data-k': 'sig' }),
      h('h1', {}, dia ? cap(DIAS[d.getDay()]) + ' ' + d.getDate() + ' de ' + MES[d.getMonth()] + (s.dia.slice(0, 4) !== hoy.slice(0, 4) ? ' de ' + d.getFullYear() : '') : cap(MES[s.m]) + ' de ' + s.a),
      h('div', { id: 'hay-version' }, botonVersion()),
      h('div', { class: 'seg' }, vista('mes', 'Mes'), vista('dia', 'Día')),
      boton('Hoy', irHoy, '', { 'data-k': 'hoy' }),
      boton(trazo(RUEDITA, true), abrirAjustes, 'icono', { 'aria-label': 'Ajustes', 'data-k': 'aj' }),
      boton('Añadir', () => abrirTarea(), 'fuerte', { 'data-k': 'add' }));
  }

  // --- Mes ---
  let pctAntes = 0;
  function pintaMes() {
    const hueco = (new Date(s.a, s.m, 1).getDay() + 6) % 7;
    const total = Math.ceil((hueco + new Date(s.a, s.m + 1, 0).getDate()) / 7) * 7;
    const celdas = Array.from({ length: total }, (_, i) => {
      const d = new Date(s.a, s.m, 1 - hueco + i), f = iso(d), l = delDia(datos.tareas, f), fs = festivosDe(f), caben = Math.max(0, 2 - fs.length);
      return h('button', { type: 'button', class: 'celda' + (d.getMonth() === s.m ? '' : ' fuera') + (f === hoy ? ' hoy' : '') + (fs.some((x) => x.oficial) ? ' festivo' : ''), css: { '--d': i * 12 + 'ms' }, 'data-k': f,
        'aria-label': 'Abrir ' + d.getDate() + ' de ' + MES[d.getMonth()] + fs.map((x) => ', ' + x.nombre).join('') + (l.length ? ', ' + l.length + (l.length === 1 ? ' tarea' : ' tareas') : ''), onclick: () => abrirDia(f) },
      h('span', { class: 'cab' }, h('span', { class: 'num' }, String(d.getDate())), h('span', { class: 'cara' }, datos.mood[f] != null ? MOODS[datos.mood[f]][0] : '')),
      fs.map((x) => h('span', { class: 'chip fiesta', title: x.nombre }, x.emoji + ' ' + x.nombre)),
      l.slice(0, caben).map((t) => h('span', { class: 'chip c-' + t.color + (hecha(t, f) ? ' hecha' : '') }, t.emoji + ' ' + t.title)),
      l.length > caben && h('span', { class: 'mas' }, l.length - caben + ' más'));
    });
    const l = delDia(datos.tareas, hoy), n = l.filter((t) => hecha(t, hoy)).length, pct = l.length ? n / l.length * 100 : 0;
    const relleno = h('div', { css: { width: pctAntes + '%' } });
    requestAnimationFrame(() => requestAnimationFrame(() => relleno.style.setProperty('width', pct + '%')));
    pctAntes = pct;
    return [
      h('section', { class: 'calendario', 'aria-label': 'Calendario del mes' },
        h('div', { class: 'semana' }, ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((x) => h('div', {}, x))),
        h('div', { class: 'rejilla' }, celdas)),
      h('aside', { class: 'lateral panel' },
        h('div', { class: 'fila' }, h('h2', {}, 'Lo de hoy'), l.length > 0 && h('b', { class: 'mut' }, n + ' de ' + l.length + ' hechas')),
        festivosDe(hoy).map((x) => h('div', { class: 'chip fiesta grande' }, x.emoji + ' ' + x.nombre)),
        h('div', { class: 'progreso' }, relleno),
        l.length ? h('div', {}, l.map((t) => h('button', { type: 'button', class: 'linea', 'aria-pressed': String(hecha(t, hoy)), 'data-k': 'h' + t.id, onclick: () => marcar(t, hoy) },
          caja(hecha(t, hoy)), h('span', {}, h('b', { class: hecha(t, hoy) ? 'hecha' : '' }, t.emoji + ' ' + t.title), h('small', {}, cuando(t))))))
          : h('p', { class: 'vacio' }, 'No tienes nada apuntado para hoy.'),
        animo(hoy))
    ];
  }

  // --- Día ---
  function pintaDia() {
    const f = s.dia, l = delDia(datos.tareas, f), sel = l.find((t) => t.id === s.sel) || l.find((t) => !hecha(t, f)) || l[0];
    const cols = Agenda.columnas(l);
    const bloque = (t, i) => {
      const c = cols[t.id], alto = Math.max(14, t.dur * PX - 2), ancho = c && 100 / c.cols;
      return h('div', { class: 'bloque c-' + t.color + (sel === t ? ' sel' : '') + (c && t.dur < 25 ? ' corto mini' : c && t.dur < 60 ? ' corto' : ''),
        css: { '--d': i * 60 + 'ms', ...(c && { top: t.start * PX + 1 + 'px', height: alto + 'px', left: c.col * ancho + '%', width: 'calc(' + ancho + '% - 4px)' }) } },
      h('button', { type: 'button', class: 'marcar', 'aria-pressed': String(hecha(t, f)), 'aria-label': 'Marcar como hecho: ' + t.title, 'data-k': 'm' + t.id, onclick: () => marcar(t, f) }, caja(hecha(t, f))),
      h('button', { type: 'button', class: 'ver', 'data-k': 'b' + t.id, title: t.title, onclick: () => { s.sel = t.id; pintar(); } },
        h('b', { class: hecha(t, f) ? 'hecha' : '' }, t.emoji + ' ' + t.title), c && h('span', {}, cuando(t))));
    };
    const fs = festivosDe(f), sinHora = l.filter((t) => t.start == null), conHora = l.filter((t) => t.start != null);
    return [
      h('section', { class: 'horas panel', 'aria-label': 'Horas del día' },
        fs.length + sinHora.length > 0 && h('div', { class: 'sinhora' },
          fs.map((x) => h('div', { class: 'chip fiesta grande' }, x.emoji + ' ' + x.nombre,
            h('button', { type: 'button', class: 'quitar', 'aria-label': 'Quitar ' + x.nombre, onclick: () => abrirQuitarFestivo(x.nombre) }, '×'))),
          sinHora.map(bloque)),
        h('div', { class: 'rueda' }, h('div', { class: 'tabla' },
          Array.from({ length: 25 }, (_, i) => h('div', { class: 'hora', css: { top: i * 60 * PX + 'px' } }, h('span', {}, hora(i * 60)), h('i'))),
          h('div', { class: 'bloques' }, conHora.map(bloque)),
          f === hoy && h('div', { class: 'ahora', css: { top: ahoraPx() } })))),
      h('aside', { class: 'col' }, detalle(sel, f), animo(f, 'panel'))
    ];
  }
  const ahoraPx = () => { const d = new Date(); return (d.getHours() * 60 + d.getMinutes()) * PX + 'px'; };

  function detalle(t, f) {
    if (!t) return h('section', { class: 'detalle panel' }, h('div', { class: 'vacio' }, h('p', {}, 'No hay nada apuntado este día.'), boton('Añadir algo', () => abrirTarea(), 'suave')));
    const lh = t.listDone[f] || {};
    const entrada = h('input', { 'aria-label': 'Nuevo punto de la lista', placeholder: 'Otra cosa por hacer', maxlength: 200, 'data-k': 'punto' });
    return h('section', { class: 'detalle panel' },
      h('div', { class: 'titulo c-' + t.color }, h('span', {}, t.emoji), h('div', {}, h('h2', {}, t.title),
        h('div', { class: 'mut' }, t.kind + ', ' + cuando(t) + (t.repeat === 'no' ? '' : '. ' + REPITE[t.repeat])))),
      h('label', { class: 'campo' }, 'Notas', h('textarea', { rows: 3, value: t.notes, placeholder: 'Escribe lo que quieras recordar', oninput: (e) => { t.notes = e.target.value; guardarLuego(); } })),
      h('div', {}, h('b', {}, 'Lista'),
        t.list.map((x) => h('div', { class: 'punto' },
          h('button', { type: 'button', class: 'linea', 'aria-pressed': String(!!lh[x.id]), 'data-k': 'l' + x.id, onclick: () => { pon(t.listDone[f] ||= {}, x.id, !lh[x.id]); guardar(); pintar(); } },
            caja(lh[x.id]), h('span', { class: lh[x.id] ? 'hecha' : '' }, x.text)),
          h('button', { type: 'button', class: 'quitar', 'aria-label': 'Quitar ' + x.text, onclick: () => { t.list = t.list.filter((y) => y !== x); guardar(); pintar(); } }, '×'))),
        h('form', { class: 'nuevo', onsubmit: (e) => {
          e.preventDefault();
          const text = entrada.value.trim();
          if (!text) return;
          t.list.push({ id: nuevoId(), text }); guardar();
          entrada.focus(); pintar();
        } }, entrada, h('button', { class: 'btn suave' }, 'Agregar'))),
      h('div', { class: 'pie' }, boton('Editar', () => abrirTarea(t), '', { 'data-k': 'editar' }), boton('Borrar', () => abrirBorrar(t, f), 'mal', { 'data-k': 'borrar' })));
  }

  // --- Pintar todo, conservando el foco y el desplazamiento ---
  function pintar(entra) {
    const foco = document.activeElement?.dataset?.k, v = $('#vista');
    const sube = ['.rueda', '.detalle', '.lateral', '.rejilla'].map((c) => [c, $(c)?.scrollTop]);
    pintaBarra();
    v.className = s.vista + (entra ? ' entra' : '');
    v.replaceChildren(...(s.vista === 'mes' ? pintaMes() : pintaDia()));
    if (!entra) sube.forEach(([c, y]) => { if (y != null && $(c)) $(c).scrollTop = y; });
    else {
      if (s.vista === 'dia') {
        const horas = delDia(datos.tareas, s.dia).filter((t) => t.start != null).map((t) => t.start);
        const sel = datos.tareas.find((t) => t.id === s.sel);
        $('.rueda').scrollTop = ((sel?.start ?? Math.min(8 * 60, ...horas)) - 15) * PX;
      }
      void v.offsetWidth;
    }
    if (foco) document.querySelector('[data-k="' + CSS.escape(foco) + '"]')?.focus({ preventScroll: true });
    // Se adelantan los años de al lado, para que al pasar de mes ya estén.
    const anio = s.vista === 'dia' ? +s.dia.slice(0, 4) : s.a;
    cargarFestivos(anio, anio - 1, anio + 1).then((nuevos) => { if (nuevos) pintar(); });
  }

  // --- Ventanas ---
  function ventana(nombre, contenido) {
    const d = h('dialog', { 'aria-label': nombre, onclose: () => d.remove() }, contenido);
    document.body.append(d);
    d.showModal();
    return d;
  }

  // Hora y minutos por separado: se escriben o se mueven con las flechas (del teclado o de la pantalla).
  // Sirve para la hora de inicio y, con `dura`, para la duración, que no da la vuelta a medianoche.
  function campoReloj(min, activa, dura, alCambiar) {
    let base; // La hora a la que se suman los minutos que se están escribiendo.
    const dos = (n) => String(n).padStart(2, '0');
    const parte = (nombre, tope, paso, leer, poner) => {
      const mas = (n) => { min = dura ? Math.min(Agenda.DIA - 1, Math.max(1, min + n * paso)) : (min + n * paso + Agenda.DIA) % Agenda.DIA; base = Math.floor(min / 60); muestra(); alCambiar(min); };
      const e = h('input', { inputmode: 'numeric', maxlength: 2, autocomplete: 'off', role: 'spinbutton', 'aria-label': nombre, 'aria-valuemin': 0, 'aria-valuemax': tope,
        onfocus: () => { base = Math.floor(min / 60); e.select(); }, onmousedown: (ev) => { ev.preventDefault(); e.focus(); e.select(); }, onblur: () => muestra(),
        onkeydown: (ev) => {
          if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') { ev.preventDefault(); mas(ev.key === 'ArrowUp' ? 1 : -1); e.select(); }
          else if (ev.key === ':' || ev.key === '.') { ev.preventDefault(); if (e === horas.e) minutos.e.focus(); }
        },
        oninput: () => {
          e.value = e.value.replace(/\D/g, '');
          if (!e.value) return;
          const n = Math.min(tope, +e.value);
          if (n !== +e.value) e.value = n;
          poner(n); valida(); e.setAttribute('aria-valuenow', n); alCambiar(min);
          // Con la hora ya completa (dos cifras, o una que no admite otra detrás) se pasa a los minutos.
          if (e === horas.e && (e.value.length === 2 || n > 2)) minutos.e.focus();
        } });
      const flecha = (n, texto, d) => {
        let reloj;
        const para = () => clearTimeout(reloj);
        const sigue = (ms) => { reloj = setTimeout(() => { if (b.isConnected && !b.disabled) { mas(n); sigue(70); } }, ms); };
        const b = h('button', { type: 'button', tabindex: -1, 'aria-label': texto, onpointerdown: (ev) => { if (ev.button) return; ev.preventDefault(); para(); mas(n); sigue(400); },
          onpointerup: para, onpointerleave: para, onpointercancel: para, onclick: (ev) => { if (!ev.detail) mas(n); } }, trazo(d));
        return b;
      };
      const flechas = [flecha(1, 'Subir ' + nombre.toLowerCase(), 'M6 15l6-6 6 6'), flecha(-1, 'Bajar ' + nombre.toLowerCase(), 'M6 9l6 6 6-6')];
      return { e, leer, flechas, caja: h('div', { class: 'parte' }, e, h('div', { class: 'flechas' }, flechas)) };
    };
    const horas = parte(dura ? 'Horas que dura' : 'Hora', 23, 60, () => Math.floor(min / 60), (n) => { min = n * 60 + min % 60; });
    // Al escribir una duración valen hasta 99 minutos: 90 se convierte en 1 h 30 min.
    const minutos = parte(dura ? 'Minutos que dura' : 'Minutos', dura ? 99 : 59, 1, () => min % 60, (n) => { min = Math.min(Agenda.DIA - 1, base * 60 + n); });
    const letra = (x) => h('span', { 'aria-hidden': 'true' }, x);
    const caja = h('div', { class: 'reloj' }, horas.caja, letra(dura ? 'h' : ':'), minutos.caja, dura && letra('min'));
    const valida = () => minutos.e.setCustomValidity(dura && min < 1 ? 'Pon cuánto dura, al menos 1 minuto.' : '');
    function muestra() {
      valida();
      caja.classList.toggle('apagado', !activa);
      for (const p of [horas, minutos]) {
        p.e.value = !activa ? '--' : dura ? p.leer() : dos(p.leer());
        if (activa) p.e.setAttribute('aria-valuenow', p.leer()); else p.e.removeAttribute('aria-valuenow');
        for (const x of [p.e, ...p.flechas]) x.disabled = !activa;
      }
    }
    muestra();
    return { caja, activar: (si) => { activa = si; muestra(); }, enfocar: () => horas.e.focus(), valor: () => min };
  }

  function abrirTarea(t) {
    const f = t ? { ...t } : { date: s.vista === 'dia' ? s.dia : (s.a === +hoy.slice(0, 4) && s.m === +hoy.slice(5, 7) - 1 ? hoy : iso(new Date(s.a, s.m, 1))), start: 18 * 60, dur: 60, title: '', emoji: '📚', color: 'Azul', kind: 'Tarea', notes: '', repeat: 'no' };
    const grupo = (clase, lista, campo, crea) => {
      const caja = h('div', { class: clase }, lista.map((x) => { const b = crea(x); b.dataset.v = x; b.setAttribute('aria-pressed', String(f[campo] === x)); return b; }));
      caja.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        f[campo] = b.dataset.v;
        for (const o of caja.children) o.setAttribute('aria-pressed', String(o === b));
      });
      return caja;
    };
    const lista = (ops, valor, onchange) => { const e = h('select', { onchange }, ops.map(([v, x]) => h('option', { value: v }, x))); e.value = String(valor); return e; };
    const dura = campoReloj(f.dur, f.start != null, true, (min) => { f.dur = min; });
    const empieza = campoReloj(f.start ?? 18 * 60, f.start != null, false, (min) => { f.start = min; });
    const sin = h('button', { type: 'button', class: 'sin', 'aria-pressed': String(f.start == null), onclick: () => {
      const con = f.start == null;
      f.start = con ? empieza.valor() : null;
      sin.setAttribute('aria-pressed', String(!con));
      empieza.activar(con); dura.activar(con);
      if (con) empieza.enfocar();
    } }, h('span', { class: 'caja', 'aria-hidden': 'true' }, '✓'), 'Sin hora');
    const titulo = h('input', { value: f.title, placeholder: 'Por ejemplo, ir al dentista', maxlength: 120, autofocus: true });
    const fecha = h('input', { type: 'date', value: f.date, required: true, min: '1970-01-01', max: '9999-12-31' });
    const notas = h('textarea', { rows: 2, value: f.notes, placeholder: 'Descripción, dirección, lo que haga falta' });
    const emos = EMO.includes(f.emoji) ? EMO : [f.emoji, ...EMO.slice(0, -1)];
    const d = ventana(t ? 'Editar' : 'Añadir a la agenda', h('form', { onsubmit: (e) => {
      e.preventDefault();
      const n = Agenda.limpiaTarea({ ...f, id: t ? t.id : nuevoId(), title: titulo.value, date: fecha.value, notes: notas.value });
      if (!n) return;
      // Si una tarea suelta cambia de día, lo que ya estaba hecho se va con ella.
      if (t && t.repeat === 'no' && n.repeat === 'no' && t.date !== n.date) {
        n.done = t.done[t.date] ? { [n.date]: true } : {};
        n.listDone = t.listDone[t.date] ? { [n.date]: t.listDone[t.date] } : {};
      }
      // Al cambiar el ritmo de repetición, los días borrados antes ya no significan nada.
      if (t && (t.repeat !== n.repeat || t.date !== n.date)) n.skip = {};
      if (t) datos.tareas[datos.tareas.indexOf(t)] = n; else datos.tareas.push(n);
      guardar(); d.close();
      abrirDia(t && Agenda.ocurre(n, s.dia) ? s.dia : n.date, n.id);
    } },
    h('h2', {}, t ? 'Editar' : 'Añadir a la agenda'),
    grupo('dos', ['Tarea', 'Evento'], 'kind', (k) => h('button', { type: 'button', class: 'op' }, k)),
    h('label', { class: 'campo' }, 'Título', titulo),
    h('div', { class: 'campo' }, 'Emoticono', grupo('emojis', emos, 'emoji', (e) => h('button', { type: 'button', class: 'op', 'aria-label': e }, e))),
    h('div', { class: 'campo' }, 'Color', grupo('colores', Agenda.COLORES, 'color', (c) => h('button', { type: 'button', class: 'c-' + c }, c))),
    h('div', { class: 'dos' },
      h('label', { class: 'campo' }, 'Día', fecha),
      h('label', { class: 'campo' }, 'Se repite', lista(Object.entries(REPITE), f.repeat, (e) => { f.repeat = e.target.value; })),
      h('div', { class: 'campo', role: 'group', 'aria-label': 'Empieza' }, h('div', { class: 'fila' }, 'Empieza', sin), empieza.caja),
      h('div', { class: 'campo', role: 'group', 'aria-label': 'Dura' }, 'Dura', dura.caja)),
    h('label', { class: 'campo' }, 'Notas', notas),
    h('div', { class: 'acciones' }, boton('Cancelar', () => d.close()), h('button', { class: 'btn fuerte' }, 'Guardar'))));
  }

  function abrirBorrar(t, f) {
    const fin = () => { guardar(); d.close(); s.sel = null; pintar(); };
    const todas = () => { datos.tareas.splice(datos.tareas.indexOf(t), 1); fin(); };
    const d = ventana('Borrar', h('div', { class: 'cuerpo' }, h('h2', {}, '¿Borrar «' + t.title + '»?'),
      h('p', { class: 'mut' }, t.repeat === 'no' ? 'También se borran sus notas y su lista.' : 'Se repite. Puedes quitarla solo de este día o borrarla de todos.'),
      h('div', { class: 'acciones' }, boton('Cancelar', () => d.close(), '', { autofocus: true }),
        t.repeat !== 'no' && boton('Solo este día', () => { t.skip[f] = true; fin(); }, 'mal'),
        boton(t.repeat === 'no' ? 'Borrar' : 'Todos los días', todas, 'mal'))));
  }

  function abrirQuitarFestivo(nombre) {
    const d = ventana('Quitar festivo', h('div', { class: 'cuerpo' }, h('h2', {}, '¿Quitar «' + nombre + '»?'),
      h('p', { class: 'mut' }, 'Dejará de salir todos los años. Puedes volver a ponerlo en Ajustes.'),
      h('div', { class: 'acciones' }, boton('Cancelar', () => d.close(), '', { autofocus: true }),
        boton('Quitar', () => { datos.ajustes.festivosQuitados.push(nombre); guardar(); d.close(); pintar(); }, 'mal'))));
  }

  function textoVersion() {
    const v = 'Dialy ' + inicial.version.replace(/\.0$/, '');
    return v + ({ buscando: ' · Buscando versiones nuevas…', 'al-dia': ' · Estás en la última versión', bajando: ' · Descargando la ' + upd.version, lista: ' · La ' + upd.version + ' está lista', error: ' · No se ha podido buscar si hay versión nueva' }[upd.fase] || '');
  }
  function pieAjustes() {
    return [h('span', { class: 'version' }, textoVersion()), upd.fase === 'lista' && boton('Reiniciar y actualizar', instalarVersion, 'suave')];
  }
  function abrirAjustes() {
    const aj = datos.ajustes;
    const temas = h('div', { class: 'tres' }, [['claro', 'Claro'], ['oscuro', 'Oscuro'], ['sistema', 'Como Windows']].map(([k, x]) => opcion(aj.tema === k, (e) => {
      aj.tema = k; guardar();
      for (const o of temas.children) o.setAttribute('aria-pressed', String(o === e.currentTarget));
    }, {}, x)));
    const nombrePais = inicial.paises.find((p) => p.codigo === inicial.pais)?.nombre || inicial.pais;
    const pais = h('select', { onchange: (e) => { aj.pais = e.target.value; festivos = {}; guardar(); pintar(); } },
      h('option', { value: '' }, 'El de Windows (' + nombrePais + ')'), inicial.paises.map((p) => h('option', { value: p.codigo }, p.nombre)));
    pais.value = aj.pais;
    const quitados = aj.festivosQuitados.length > 0 && boton('Volver a poner los que quitaste (' + aj.festivosQuitados.length + ')', () => { aj.festivosQuitados = []; guardar(); pintar(); quitados.remove(); }, 'suave');
    const d = ventana('Ajustes', h('div', { class: 'cuerpo' }, h('h2', {}, 'Ajustes'), h('div', { class: 'campo' }, 'Tema', temas),
      h('div', {}, [['inicio', 'Iniciar con Windows', 'Dialy se abre sola, junto al reloj, al encender el ordenador.'],
        ['autoUpd', 'Actualizar automáticamente', 'Instala las versiones nuevas sin tener que hacer nada.'],
        ['avisos', 'Avisos antes de cada tarea', 'Notificación de Windows 10 minutos antes. Al cerrar la ventana, Dialy sigue junto al reloj.'],
        ['festivos', 'Festivos en el calendario', 'Navidad, Nochebuena, Año Nuevo y los demás festivos de tu país.']].map(([k, nombre, pista]) =>
        h('div', { class: 'ajuste' }, h('div', {}, h('b', {}, nombre), h('small', {}, pista)),
          h('button', { type: 'button', class: 'inter', role: 'switch', 'aria-checked': String(aj[k]), 'aria-label': nombre, onclick: (e) => { aj[k] = !aj[k]; e.currentTarget.setAttribute('aria-checked', String(aj[k])); guardar(); if (k === 'festivos') pintar(); } }, h('span'))))),
      h('label', { class: 'campo' }, 'País de los festivos', pais), quitados,
      h('div', { class: 'acciones' }, h('div', { class: 'acciones version', id: 'pie-ajustes' }, pieAjustes()), boton('Listo', () => d.close(), 'fuerte', { autofocus: true }))));
  }

  dialy.alAbrir((f, id) => { document.querySelectorAll('dialog').forEach((d) => d.close()); abrirDia(f, id); });
  dialy.alActualizar((e) => { upd = e; $('#hay-version').replaceChildren(...botonVersion()); $('#pie-ajustes')?.replaceChildren(...pieAjustes().filter(Boolean)); });

  // Cada poco se mueve la línea de la hora, y a medianoche cambia el «hoy».
  setInterval(() => {
    const ahora = iso(new Date());
    if (ahora !== hoy) {
      const seguia = s.dia === hoy;
      hoy = ahora;
      if (seguia && s.vista === 'mes') { s.dia = hoy; s.a = +hoy.slice(0, 4); s.m = +hoy.slice(5, 7) - 1; }
      if (!document.activeElement?.matches('textarea,input')) pintar();
    } else $('.ahora')?.style.setProperty('top', ahoraPx());
  }, 20000);

  await cargarFestivos(s.a, s.a - 1, s.a + 1);
  pintar(true);
})();
