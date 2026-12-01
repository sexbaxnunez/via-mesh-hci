# VÍA MESH — Plataforma Comunitaria de Evacuación Offline

Proyecto académico desarrollado para el curso **HCI for UX Design (1ASI0784)** de la **Universidad Peruana de Ciencias Aplicadas (UPC)** — Ciclo 2026-20 (Trabajo Final TB2), alineado con el **ODS 11**.

> **Nota de simulación:** Prototipo simulado en HTML, CSS y JavaScript: no hay red mesh real, alertas operativas reales ni almacenamiento persistente en servidor externo.``

## Descripción de la solución
VÍA MESH es una plataforma web responsive centrada en el usuario para apoyar la prevención, coordinación y evacuación comunitaria ante huaicos e inundaciones cuando la conectividad celular o el internet fallan:
- **Residente:** espacio interactivo de evacuación (alerta disruptiva, ruta direccional con recálculo offline, guía de voz, silbato digital, baliza SOS y red familiar en malla), orientador de riesgo, mochila de emergencia con guardado local, simulacro de alarma y reporte de estado por texto o voz (`es-PE`).
- **Líder comunitario:** resumen del sector en vivo, mapa vecinal por capas, panel de vecinos con priorización de personas vulnerables en un toque, difusión de alertas Web-to-Mesh, zonas seguras y reporte al COE.
- **Autoridad / COE:** panel de mando táctico con KPIs en vivo, gestión de equipos desplegados, mapa operativo interactivo, consolidación y validación cruzada de reportes, control de aforo de centros de atención, modo simulacro y exportación de bitácora a `.csv`.

## Estructura del repositorio
- `index.html`: archivo puente con redirección automática hacia `pages/index.html`.
- `favicon.ico`: ícono de sitio web en la raíz.
- `.gitignore`: exclusión de archivos locales del entorno de desarrollo.
- `pages/index.html`: landing page principal semántica con los tres espacios de trabajo por rol.
- `css/styles.css`: hoja de estilos unificada, tema VÍA, reglas responsive y modo alto contraste.
- `js/main.js`: lógica interactiva unificada (roles, mapa SVG, drawers, alertas mesh, Web Speech API, Web Audio API, `localStorage` y exportación CSV).
- `assets/`: recursos multimedia (`icons/`, `images/`, `videos/`).
- `docs/README.md`: documentación general del proyecto y créditos de recursos.

## Ejecución y despliegue
- **Enlace público (GitHub Pages):** `https://sexbaxnunez.github.io/via-mesh-hci/` (redirige a `https://sexbaxnunez.github.io/via-mesh-hci/pages/index.html`).
- **Uso local en desarrollo:** abrir con Live Server (`http://localhost:...`). El dictado por voz (`Web Speech API`) requiere contexto seguro (`https://` en GitHub Pages o `localhost`) y un navegador compatible como Google Chrome o Microsoft Edge.

## Créditos y fuentes de recursos
- **Foto `mochila.jpg`:** Unsplash, `https://images.unsplash.com/photo-1553062407-98eeb64c6a62` (licencia: `https://unsplash.com/license`). Ilustrativa.
- **Íconos Facebook, Instagram y YouTube:** Simple Icons v15, `https://github.com/simple-icons/simple-icons/blob/develop/LICENSE.md`. Las marcas pertenecen a sus titulares.
- **Favicon y `mapa-evacuacion.svg`:** SVG originales para este proyecto (esquema ilustrativo).
- **Video de referencia:** UNESCO en español, *Los Objetivos de Desarrollo Sostenible: qué son y cómo alcanzarlos*. `https://www.youtube.com/watch?v=MCKH5xk8X-g`.
