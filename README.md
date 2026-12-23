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

- 🎨 **Tareas y eventos con emoticono y color**, para reconocerlos de un vistazo.
- 🕒 **Ver el día hora a hora**, también cuando dos cosas coinciden.
- ✅ **Listas y notas** dentro de cada tarea.
- 🔁 **Repetir** algo cada día o cada semana.
- 😄 **Apuntar qué tal ha ido el día** y verlo después en el mes.
- 🔔 **Avisos de Windows** 10 minutos antes de cada tarea.
- 🌙 **Tema claro, oscuro o como Windows.**
- 🔒 **Tus datos se quedan en tu ordenador.** No hace falta crear una cuenta.

## Cómo se ve

### El mes

Todo el mes a la vista, con lo de hoy al lado.

![Calendario de diciembre con tareas de colores, la lista de hoy y el progreso del día](docs/imagenes/mes-claro.png)

### El día

Las horas a la izquierda; a la derecha, las notas y la lista de la tarea elegida. La línea roja marca la hora actual.

![Vista de un día por horas, con las notas y la lista de una tarea](docs/imagenes/dia-claro.png)

### Tema oscuro

| Mes | Día |
| --- | --- |
| ![Calendario del mes en tema oscuro](docs/imagenes/mes-oscuro.png) | ![Vista de un día en tema oscuro](docs/imagenes/dia-oscuro.png) |

### Añadir y ajustar

| Añadir algo | Ajustes |
| --- | --- |
| ![Ventana para añadir un evento con título, emoticono, color, día y hora](docs/imagenes/anadir-claro.png) | ![Ajustes de tema, inicio con Windows, actualizaciones y avisos](docs/imagenes/ajustes-claro.png) |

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
