// Festivos nacionales de cada país. Se calculan en el ordenador, sin internet.
const NOMBRES = { 'Día de la Constitución Española': 'Día de la Constitución', 'La inmaculada concepción': 'Inmaculada Concepción', 'Día de los Reyes Magos': 'Reyes Magos' };
const EMOJIS = { 'Año Nuevo': '🎉', 'Reyes Magos': '👑', Nochebuena: '🌟', Navidad: '🎄', Nochevieja: '🥂' };
const nombrePais = new Intl.DisplayNames('es', { type: 'region' });

let Holidays; // Se carga al usarla: es lo que más pesa.
const crear = (...a) => new (Holidays ||= require('date-holidays'))(...a);

const paises = () => Object.keys(crear().getCountries())
  .map((codigo) => ({ codigo, nombre: nombrePais.of(codigo) }))
  .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

// { 'AAAA-MM-DD': [{ nombre, emoji, oficial }] }. Nochebuena y Nochevieja no son
// festivos oficiales en casi ningún sitio, pero se añaden donde se celebra la Navidad.
function delAnio(anio, pais) {
  const res = {};
  const pon = (fecha, nombre, oficial) => {
    const dia = res[fecha] ||= [];
    if (!dia.some((x) => x.nombre === nombre)) dia.push({ nombre, emoji: EMOJIS[nombre] || '📅', oficial });
  };
  for (const x of crear(pais, { languages: ['es'], types: ['public'] }).getHolidays(anio)) {
    const [a, m, d] = x.date.slice(0, 10).split('-').map(Number);
    const dias = Math.max(1, Math.ceil((x.end - x.start) / 864e5));
    for (let i = 0; i < dias; i++) pon(new Date(Date.UTC(a, m - 1, d + i)).toISOString().slice(0, 10), NOMBRES[x.name] || x.name, true);
  }
  if (res[anio + '-12-25']?.some((x) => x.nombre === 'Navidad')) {
    pon(anio + '-12-24', 'Nochebuena', false);
    pon(anio + '-12-31', 'Nochevieja', false);
  }
  return res;
}

module.exports = { paises, delAnio };
