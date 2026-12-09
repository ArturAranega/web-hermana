# web-hermana

Proyecto web para mi hermana. Fase 1: HTML estático. Fase 2: backend.

## Decisiones de diseño
- Diseño con la skill `/web-designer`.
- Color principal: morado / violeta.
- Secundario: blanco roto (resto a criterio del diseño).

## Cómo abrirla
App estática sin dependencias: sírvela con cualquier servidor (p. ej. `python -m http.server 5173`) y abre `http://localhost:5173`.
Los datos se guardan en el propio dispositivo (localStorage). Se puede instalar en el móvil como app (PWA).

## Qué hay
- `js/data.js`: biblioteca de 49 ejercicios (porqué, uso diario, técnica, qué notar, errores, nota de espalda, variantes) y enfoques de rutina.
- `js/app.js`: generador de rutinas por tiempo y enfoque, agenda semanal, reproductor con temporizadores, progreso y ajustes.
