<p align="center">
  <img src="docs/imagenes/portada.png" alt="Dialy: el calendario del mes en tema claro y la vista de un día en tema oscuro">
</p>

<p align="center">
  <b>Calendario y agenda para Windows.</b><br>
  Apunta lo que tienes que hacer, ve tachándolo y recuerda cómo te ha ido el día.
</p>

<p align="center">
  <a href="https://github.com/hectoormv/Dialy/releases/latest"><img src="https://img.shields.io/badge/Descargar_para_Windows-2447D8?style=for-the-badge" alt="Descargar para Windows"></a>
</p>

## Qué puedes hacer

- **Tareas y eventos con emoticono y color**, para reconocerlos de un vistazo.
- **Ver el día hora a hora**, también cuando dos cosas coinciden.
- **Listas y notas** dentro de cada tarea.
- **Repetir** algo cada día o cada semana.
- **Apuntar qué tal ha ido el día** y verlo después en el mes.
- **Avisos de Windows** 10 minutos antes de cada tarea.
- **Tema claro, oscuro o como Windows.**
- **Tus datos se quedan en tu ordenador.** No hace falta crear una cuenta.

## El mes, de un vistazo

Todas tus tareas en el calendario, con lo de hoy siempre al lado.

![Ventana de Dialy con el calendario de diciembre, la lista de hoy y el progreso del día](docs/imagenes/mes.png)

## El día, hora a hora

Elige una tarea para ver sus notas y su lista. La línea roja marca la hora actual.

![Ventana de Dialy con un día por horas y las notas y la lista de una tarea](docs/imagenes/dia.png)

## Tema oscuro

![Las vistas de mes y de día en tema oscuro](docs/imagenes/oscuro.png)

## Añade y ajusta en segundos

![Ventana para añadir un evento y ventana de ajustes](docs/imagenes/ventanas.png)

## Instalar

1. Abre la [última versión](https://github.com/hectoormv/Dialy/releases/latest) y descarga `Dialy-Setup-….exe`.
2. Ábrelo y sigue los pasos.
3. Si aparece «Windows protegió tu PC», pulsa **Más información** y **Ejecutar de todas formas**. Sale porque el instalador no está firmado.

Dialy se actualiza sola cuando hay una versión nueva. Se puede desactivar en **Ajustes**.

## Bueno saberlo

- Los datos están en `%APPDATA%\Dialy\agenda.json`, con una copia al lado. Al desinstalar no se borran.
- Con los avisos activados, al cerrar la ventana Dialy sigue junto al reloj. Para cerrarla del todo: clic derecho en el icono y **Salir**.

---

## Trabajar en ella

Hace falta [Node.js](https://nodejs.org) 22.12 o posterior.

| Orden | Para qué |
| --- | --- |
| `npm install` | Preparar el proyecto (solo la primera vez) |
| `npm start` | Abrir Dialy |
| `npm test` | Probar la lógica |
| `npm run test:app` | Abrir la app y probarla entera |
| `npm run build` | Crear el instalador en `dist/` (en Windows) |

- `src/main.js`: ventana, avisos, icono junto al reloj y actualizaciones.
- `src/app/`: lo que se ve.
- `src/comun/agenda.js`: tareas, repeticiones y avisos.
- `build/installer.nsh`: textos y opciones del instalador.

## Publicar una versión

```
npm version 1.0.1
git push --follow-tags
```

GitHub crea el `.exe` y lo publica en **Releases**, y las Dialy instaladas desde ahí se actualizan solas. Para eso el repositorio tiene que ser público.

La letra es [Schibsted Grotesk](https://github.com/schibsted/schibsted-grotesk), con licencia OFL (`src/app/fuentes/LICENSE.txt`).
