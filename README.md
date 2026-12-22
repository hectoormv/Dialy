# Dialy

Calendario y agenda para Windows: tareas con emoticonos y colores, las horas de cada día, listas para ir tachando y cómo te ha ido el día. Todo se guarda en tu ordenador.

## Subirla a GitHub

1. Crea un repositorio **vacío** en <https://github.com/new>, por ejemplo `Dialy` (sin README ni licencia).
2. En la carpeta del proyecto:

   ```
   git remote add origin https://github.com/TU-USUARIO/Dialy.git
   git push -u origin main
   ```

3. En la pestaña **Actions** se pasan las pruebas y se crea el instalador. Al terminar, se descarga desde ahí (`Dialy-Setup`).

**¿Público o privado?** Funciona con los dos, pero las actualizaciones automáticas solo llegan si el repositorio es público: con uno privado, Dialy no puede ver las versiones nuevas.

## Publicar una versión

```
npm version 1.0.1
git push --follow-tags
```

GitHub crea el `.exe` y lo publica en **Releases**. Las Dialy ya instaladas desde Releases se actualizan solas. La primera vez, como la versión ya es la 1.0.0, basta con `git tag v1.0.0` y `git push origin v1.0.0`.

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

## Bueno saberlo

- Los datos están en `%APPDATA%\Dialy\agenda.json`, con una copia al lado. Al desinstalar no se borran.
- Con los avisos activados, al cerrar la ventana Dialy sigue junto al reloj. Para cerrarla del todo: clic derecho en el icono y **Salir**.
- El instalador no está firmado, así que Windows puede mostrar «Windows protegió tu PC». Se pasa con **Más información** y **Ejecutar de todas formas**.

La letra es [Schibsted Grotesk](https://github.com/schibsted/schibsted-grotesk), con licencia OFL (`src/app/fuentes/LICENSE.txt`).
