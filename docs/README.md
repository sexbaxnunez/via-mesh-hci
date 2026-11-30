# VÍA MESH — Plataforma Comunitaria de Evacuación Offline

Proyecto académico desarrollado para el curso **HCI for UX Design (1ASI0784)** de la **Universidad Peruana de Ciencias Aplicadas (UPC)** — Ciclo 2026-20 (Trabajo Final TB2), alineado con el **ODS 11**.

> **Nota de simulación:** Prototipo simulado en HTML, CSS y JavaScript: no hay red mesh real, alertas operativas reales ni almacenamiento persistente en servidor externo.

## Descripción de la solución
VÍA MESH es una plataforma web responsive centrada en el usuario para apoyar la prevención, coordinación y evacuación comunitaria ante huaicos e inundaciones cuando la conectividad celular o el internet fallan:
- **Residente:** orientador inmediato de riesgo, guía multimodal sincronizada (texto, audio MP3 offline, visualización táctica y patrón háptico), silbato digital, comandos de voz y gestos manos libres, red familiar en malla, mochila de emergencia y reporte de estado / baliza SOS.
- **Líder comunitario:** conteo automático de vecinos, panel de familias con priorización de personas vulnerables, sirena digital P2P, canal oficial de anuncios verificados, recepción de balizas cercanas y envío de reporte consolidado al COE.
- **Autoridad / COE:** mando táctico con KPIs en vivo, mapa operativo interactivo por capas (incidentes, bloqueos, equipos y zonas seguras), asignación de brigadas con alerta de duplicidad, emisión de alertas oficiales, estado de centros de atención y bitácora con búsqueda por voz y exportación CSV.
- **Capacidades Human-AI e interfaces emergentes:** reconocimiento de voz, asistente preventivo explicable, recomendaciones personalizadas, interacción por voz y gestos, reconocimiento local de imágenes en `<canvas>` y guía multimodal.

## Estructura del repositorio
- `index.html`: redirección automática hacia `pages/index.html` para el despliegue web.
- `pages/`: vistas HTML (`index.html`, `recursos.html`, `confirmacion.html`).
- `css/styles.css`: hoja de estilos responsive con soporte para modo claro, modo oscuro y modo alto contraste.
- `js/main.js`: lógica interactiva unificada de la aplicación.
- `assets/`: recursos multimedia (`audio/`, `fonts/`, `icons/`, `images/`, `videos/`).
- `docs/README.md`: documentación general del proyecto y créditos de recursos.
- `favicon.ico`: ícono de sitio web en la raíz.
- `.gitignore`: exclusión de archivos locales del entorno de desarrollo.

## Ejecución y despliegue
- **Enlace público (GitHub Pages):** `https://sexbaxnunez.github.io/via-mesh-hci/pages/index.html` (también accesible desde la raíz `https://sexbaxnunez.github.io/via-mesh-hci/`).
- **Uso local en desarrollo:** abrir el proyecto con Live Server (`http://localhost:...` o `http://127.0.0.1:...`). El reconocimiento de voz del navegador requiere contexto seguro (`https://` en GitHub Pages o `localhost`) y un navegador compatible como Google Chrome o Microsoft Edge.

## Créditos y fuentes de recursos
- **Foto `mochila.jpg`:** Unsplash, `https://images.unsplash.com/photo-1553062407-98eeb64c6a62` (licencia: `https://unsplash.com/license`). Ilustrativa.
- **Íconos Facebook, Instagram y YouTube:** Simple Icons v15, `https://github.com/simple-icons/simple-icons/blob/develop/LICENSE.md`. Las marcas pertenecen a sus titulares.
- **Favicon y `mapa-evacuacion.svg`:** SVG originales para este proyecto (esquema ilustrativo).
- **Guías de voz offline (`assets/audio/`):** `riesgo-leve.mp3`, `riesgo-intermedio.mp3` y `peligro-inminente.mp3` para reproducción local sin depender de conexión ni síntesis del sistema.
- **Video de referencia:** UNESCO en español, *Los Objetivos de Desarrollo Sostenible: qué son y cómo alcanzarlos*. `https://www.youtube.com/watch?v=MCKH5xk8X-g` (se inserta desde YouTube, no se descarga).
- **Enlaces de redes sociales:** los enlaces de redes llevan a páginas generales; reemplazar por las del proyecto si corresponde.
