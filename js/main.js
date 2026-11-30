// ============================================================================
// VÍA MESH - js/main.js (Archivo único unificado según Handbook)
// Integra: 32 HU CORE (Residente, Líder, COE) + 6 Human-AI + Audios MP3 + CSV
// ============================================================================
document.addEventListener('DOMContentLoaded', () => {
  const $ = (id) => document.getElementById(id);
  const horaActual = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  // ==========================================================================
  // 1. TEMA CLARO / OSCURO + ALTO CONTRASTE (HU-018)
  // ==========================================================================
  const btnTemaNav = $('btn-tema');
  const btnTemaFlotante = $('btn-tema-flotante');
  const btnAltoContraste = $('btn-alto-contraste');

  function aplicarTema(tema) {
    const oscuro = tema === 'dark';
    document.documentElement.setAttribute('data-theme', oscuro ? 'dark' : 'light');
    localStorage.setItem('via_tema', oscuro ? 'dark' : 'light');
    if (btnTemaNav) {
      btnTemaNav.textContent = oscuro ? '☀️ Claro' : '🌙 Oscuro';
      btnTemaNav.setAttribute('aria-pressed', String(oscuro));
    }
    if (btnTemaFlotante) btnTemaFlotante.textContent = oscuro ? '☀️' : '🌙';
  }
  const guardado = localStorage.getItem('via_tema');
  aplicarTema(guardado || 'light');

  const alternarTema = () => aplicarTema(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  btnTemaNav?.addEventListener('click', alternarTema);
  btnTemaFlotante?.addEventListener('click', alternarTema);

  if (localStorage.getItem('via_alto_contraste') === '1') {
    document.body.classList.add('alto-contraste');
    if (btnAltoContraste) btnAltoContraste.textContent = 'Desactivar alto contraste';
  }
  btnAltoContraste?.addEventListener('click', () => {
    const on = document.body.classList.toggle('alto-contraste');
    localStorage.setItem('via_alto_contraste', on ? '1' : '0');
    btnAltoContraste.textContent = on ? 'Desactivar alto contraste' : 'Modo alto contraste (HU-018)';
  });

  // ==========================================================================
  // 2. AUDIO MP3 OFFLINE, SIRENA/SILBATO WEB AUDIO, VOZ Y HÁPTICA
  // ==========================================================================
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let audioActual = null;
  let audioCtx = null;
  let intervaloSilbato = null;

  function detenerAudio() {
    if (audioActual) { audioActual.pause(); audioActual.currentTime = 0; audioActual = null; }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }

  function tonoEmergencia(freq = 880, duracionMs = 350, tipo = 'sine') {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = tipo;
      osc.frequency.value = freq;
      gain.gain.value = 0.14;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      setTimeout(() => osc.stop(), duracionMs);
    } catch { /* navegador sin AudioContext activo */ }
  }

  function alternarSilbato() {
    const btn = $('btn-silbato');
    if (intervaloSilbato) {
      clearInterval(intervaloSilbato);
      intervaloSilbato = null;
      if (btn) { btn.textContent = '📣 Silbato digital (HU-012)'; btn.setAttribute('aria-pressed', 'false'); }
      if ($('mm-estado-salida')) $('mm-estado-salida').textContent = 'Silbato digital detenido.';
      return;
    }
    tonoEmergencia(2600, 260, 'triangle');
    intervaloSilbato = setInterval(() => tonoEmergencia(2600, 260, 'triangle'), 700);
    if (btn) { btn.textContent = '⏹ Detener silbato'; btn.setAttribute('aria-pressed', 'true'); }
    if ($('mm-estado-salida')) $('mm-estado-salida').textContent = '📣 Silbato digital intermitente activo (HU-012).';
  }
  $('btn-silbato')?.addEventListener('click', alternarSilbato);
  $('btn-evac-silbato')?.addEventListener('click', alternarSilbato);

  function hablarRespaldo(texto) {
    if (!('speechSynthesis' in window)) return;
    detenerAudio();
    const u = new SpeechSynthesisUtterance(texto);
    const voces = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('es'));
    const mejor = voces.find((v) => /natural|neural|google/i.test(v.name)) || voces[0];
    if (mejor) { u.voice = mejor; u.lang = mejor.lang; } else { u.lang = 'es-PE'; }
    window.speechSynthesis.speak(u);
  }

  function vibrar(patron) {
    return 'vibrate' in navigator ? navigator.vibrate(patron) : false;
  }

  function escucharVoz(onTexto, onEstado) {
    if (!window.isSecureContext) {
      onEstado('🔒 El micrófono requiere HTTPS (GitHub Pages) o http://localhost.');
      return;
    }
    if (!SpeechRecognition) {
      onEstado('Tu navegador no soporta dictado por voz (usa Google Chrome o Microsoft Edge).');
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = 'es-PE';
    rec.interimResults = false;
    rec.onstart = () => onEstado('🎤 Escuchando... habla con claridad.');
    rec.onresult = (e) => {
      const t = e.results[0][0].transcript;
      onEstado(`Texto reconocido: "${t}" (revisa antes de confirmar).`);
      onTexto(t);
    };
    rec.onerror = (e) => onEstado(`No se pudo captar voz (${e.error}). Puedes usar entrada manual.`);
    rec.start();
  }

  // ==========================================================================
  // 3. ESTADO GLOBAL COMPARTIDO (CONECTA RESIDENTE -> LÍDER -> COE)
  // ==========================================================================
  let evacuadosCOE = 2841;
  let atrapadosCOE = 14;
  let modoSoloMesh = false;

  const familiasLider = [
    { id: 1, nombre: 'Carmen Quispe', dir: 'Cauce Río · Lote 03', vuln: 'Adulto mayor', estado: 'apoyo' },
    { id: 2, nombre: 'Pedro Coca', dir: 'Ladera Alta · Lote 11', vuln: 'Movilidad reducida', estado: 'pendiente' },
    { id: 3, nombre: 'Rosa Mamani', dir: 'Mz. B · Lote 08', vuln: 'Niños pequeños', estado: 'pendiente' },
    { id: 4, nombre: 'Juan Torres', dir: 'Mz. A · Lote 12', vuln: '', estado: 'evacuado' },
    { id: 5, nombre: 'Lucía Flores', dir: 'Mz. C · Lote 02', vuln: '', estado: 'evacuado' }
  ];

  const balizasLider = [
    { nombre: 'Carmen Quispe', dist: '45 m', hace: 'Hace 2 min', detalle: 'Aislada cerca del cauce (Adulto mayor)' },
    { nombre: 'Familia #042', dist: '110 m', hace: 'Hace 3 min', detalle: '5 personas en Ladera Alta' }
  ];

  const equiposCOE = [
    { nombre: 'Equipo Alfa', rol: 'Rescate urbano', zona: 'Ladera Alta (#042)', estado: 'En misión' },
    { nombre: 'Brigada Bravo', rol: 'Atención médica', zona: 'Sector Sur', estado: 'En ruta' },
    { nombre: 'Unidad Cóndor', rol: 'Búsqueda y drones', zona: 'COE Chosica', estado: 'Disponible' },
    { nombre: 'Ambulancia 07', rol: 'Soporte vital', zona: 'Centro San Pedro', estado: 'Disponible' }
  ];

  const centrosCOE = [
    { nombre: 'Colegio San Martín', tipo: 'Refugio temporal · 1.2 km', ocup: 38, disp: '155 espacios' },
    { nombre: 'Estadio Municipal', tipo: 'Refugio y alimentos · 3.1 km', ocup: 52, disp: '240 espacios' },
    { nombre: 'Posta Médica Norte', tipo: 'Atención médica · 2.6 km', ocup: 74, disp: '26% disponible' },
    { nombre: 'Hospital Chosica', tipo: 'Emergencias · 4.8 km', ocup: 96, disp: 'Saturado (no derivar)' }
  ];

  const notificaciones = [
    { titulo: 'Nuevo pedido de auxilio (#042)', detalle: 'Familia aislada en Ladera Alta · hace 3 min', leida: false },
    { titulo: 'Ruta norte bloqueada (#041)', detalle: 'Reporte validado por líder · hace 8 min', leida: false },
    { titulo: 'Hospital Chosica al 96%', detalle: 'Derivar a Colegio San Martín · hace 14 min', leida: false }
  ];

  const incidentes = [
    { hora: '09:15', evento: 'Alerta temprana activada en Quebrada California (#040)', criticidad: 'Alta', estado: 'Confirmada' },
    { hora: '09:30', evento: 'Ruta principal bloqueada por deslizamiento (#041)', criticidad: 'Crítica', estado: 'Confirmada' },
    { hora: '10:00', evento: 'Ruta alterna Jr. Las Lomas habilitada hacia Parque Central', criticidad: 'Media', estado: 'Confirmada' },
    { hora: '10:12', evento: 'Familia aislada en Ladera Alta (#042) — Equipo Alfa asignado', criticidad: 'Crítica', estado: 'Confirmada' }
  ];

  // ==========================================================================
  // 4. SIMULACRO (HU-017 / HU-048), RED MESH (HU-014) Y FILTRO DE ROL
  // ==========================================================================
  let simulacroActivo = false;
  $('btn-simulacro')?.addEventListener('click', () => {
    simulacroActivo = !simulacroActivo;
    $('banner-prueba')?.classList.toggle('oculto', !simulacroActivo);
    $('btn-simulacro').textContent = simulacroActivo ? 'Desactivar Simulacro' : 'Activar Simulacro';
    if (simulacroActivo) agregarNotificacion('Simulacro interinstitucional iniciado', 'MODO PRUEBA activo (HU-048)');
  });

  $('btn-estado-red')?.addEventListener('click', () => {
    modoSoloMesh = !modoSoloMesh;
    const btn = $('btn-estado-red');
    btn.classList.toggle('solo-mesh', modoSoloMesh);
    $('texto-estado-red').textContent = modoSoloMesh
      ? 'Sin internet · Red Mesh local activa (18 nodos)'
      : 'COE Chosica · 18 nodos mesh';
  });

  document.querySelectorAll('.chip-rol').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.chip-rol').forEach((c) => c.classList.remove('activo'));
      chip.classList.add('activo');
      const rol = chip.dataset.rol;
      document.querySelectorAll('section[data-segmento]').forEach((sec) => {
        const seg = sec.dataset.segmento;
        const mostrar = rol === 'todos' || seg === 'todos' || seg === rol;
        sec.classList.toggle('oculto-rol', !mostrar);
      });
    });
  });

  // ==========================================================================
  // 5. NOTIFICACIONES DRAWER (Mockup 11 / HU-042)
  // ==========================================================================
  function renderNotificaciones() {
    const pendientes = notificaciones.filter((n) => !n.leida).length;
    if ($('contador-notif')) $('contador-notif').textContent = pendientes;
    if ($('texto-pendientes-notif')) $('texto-pendientes-notif').textContent = `${pendientes} pendientes`;
    const cont = $('lista-notificaciones');
    if (!cont) return;
    cont.innerHTML = '';
    notificaciones.forEach((n) => {
      const div = document.createElement('div');
      div.className = `notif-item ${n.leida ? '' : 'no-leida'}`;
      div.innerHTML = `<strong>${n.titulo}</strong><p class="nota" style="margin:.2rem 0 0;">${n.detalle}</p>`;
      cont.appendChild(div);
    });
  }

  function agregarNotificacion(titulo, detalle) {
    notificaciones.unshift({ titulo, detalle: `${detalle} · ${horaActual()}`, leida: false });
    renderNotificaciones();
  }

  function toggleDrawer(abrir) {
    $('drawer-notif')?.classList.toggle('oculto', !abrir);
    $('backdrop-drawer')?.classList.toggle('oculto', !abrir);
    $('btn-notificaciones')?.setAttribute('aria-expanded', String(abrir));
  }
  $('btn-notificaciones')?.addEventListener('click', () => toggleDrawer(true));
  $('btn-cerrar-notif')?.addEventListener('click', () => toggleDrawer(false));
  $('backdrop-drawer')?.addEventListener('click', () => toggleDrawer(false));
  $('btn-marcar-leidas')?.addEventListener('click', () => {
    notificaciones.forEach((n) => (n.leida = true));
    renderNotificaciones();
  });

  // ==========================================================================
  // 6. OVERLAY DISRUPTIVO (HU-001) + ORIENTACIÓN FLECHA GIGANTE (HU-002)
  // ==========================================================================
  function abrirAlertaDisruptiva() {
    $('overlay-alerta')?.classList.remove('oculto', 'modo-verde');
    $('vista-alerta-roja')?.classList.remove('oculto');
    $('vista-flecha-evacuacion')?.classList.add('oculto');
    tonoEmergencia(760, 450, 'sawtooth');
    vibrar([400, 150, 400, 150, 400]);
  }
  function cerrarAlertaDisruptiva() {
    $('overlay-alerta')?.classList.add('oculto');
    detenerAudio();
  }

  $('btn-disparar-alerta')?.addEventListener('click', abrirAlertaDisruptiva);
  $('btn-cerrar-overlay')?.addEventListener('click', cerrarAlertaDisruptiva);
  $('btn-salir-evacuacion')?.addEventListener('click', cerrarAlertaDisruptiva);

  $('btn-iniciar-evacuacion')?.addEventListener('click', () => {
    $('vista-alerta-roja')?.classList.add('oculto');
    $('vista-flecha-evacuacion')?.classList.remove('oculto');
    const radioAlta = $('zona-alta');
    if (radioAlta) radioAlta.checked = true;
    actualizarPanelMultimodal('zona-alta', true);
  });

  $('btn-evac-bloqueo')?.addEventListener('click', () => {
    $('flecha-gigante').textContent = '↗';
    $('texto-flecha-destino').textContent = 'RUTA RECALCULADA · SUBE POR PJE. MIRADOR';
    $('texto-flecha-distancia').textContent = '290 metros · +48 m altitud (Evitando bloqueo)';
    registrarBloqueoDesdeResidente('Bloqueo reportado desde modo evacuación');
  });

  $('btn-evac-salvo')?.addEventListener('click', () => {
    $('overlay-alerta')?.classList.add('modo-verde');
    $('flecha-gigante').textContent = '✓';
    $('texto-flecha-destino').textContent = 'ZONA SEGURA ALCANZADA · A SALVO';
    $('texto-flecha-distancia').textContent = 'Estado sincronizado con el líder comunitario por Red Mesh';
    registrarEstadoResidente('Residente en evacuación', 'verde', 'Confirmó llegada a Parque Central (HU-005)');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      cerrarAlertaDisruptiva();
      toggleDrawer(false);
    }
  });

  // ==========================================================================
  // 7. PANEL MULTIMODAL CON TUS 3 AUDIOS MP3 + 3 SVGs (HU-009 / IA #6)
  // ==========================================================================
  const svgData = (s) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s.trim())}`;
  const imgLeve = svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><rect width="640" height="360" fill="#071126"/><path d="M0,305 Q160,288 320,304 T640,295 L640,360 L0,360 Z" fill="#0d3b66"/><rect x="24" y="20" width="230" height="34" rx="17" fill="#064e3b" stroke="#34C759"/><text x="42" y="42" fill="#fff" font-family="Arial" font-size="13" font-weight="bold">● NIVEL 1 · RIESGO LEVE</text><circle cx="320" cy="155" r="46" fill="#10b981"/><path d="M298,155 L313,170 L344,137" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><text x="320" y="242" text-anchor="middle" fill="#fff" font-family="Arial" font-size="20" font-weight="bold">ZONA ESTABLE EN MONITOREO</text><text x="320" y="268" text-anchor="middle" fill="#cbd5e1" font-family="Arial" font-size="14">Red Mesh activa · Permanece atento y revisa tu mochila</text></svg>`);
  const imgMedio = svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><rect width="640" height="360" fill="#111622"/><rect x="5" y="5" width="630" height="350" rx="12" fill="none" stroke="#FF9F0A" stroke-width="3"/><path d="M0,285 Q180,260 360,285 T640,270 L640,360 L0,360 Z" fill="#78350f" opacity="0.6"/><rect x="24" y="20" width="280" height="34" rx="17" fill="#451a03" stroke="#FF9F0A"/><text x="42" y="42" fill="#fde68a" font-family="Arial" font-size="13" font-weight="bold">● NIVEL 2 · RIESGO INTERMEDIO</text><path d="M125,225 Q290,180 475,118" fill="none" stroke="#FF9F0A" stroke-width="6" stroke-dasharray="10 7"/><polygon points="125,155 162,220 88,220" fill="#FF9F0A"/><circle cx="515" cy="108" r="32" fill="#10b981" stroke="#fff" stroke-width="3"/><text x="515" y="114" text-anchor="middle" fill="#fff" font-family="Arial" font-size="15" font-weight="bold">A-1</text><text x="320" y="325" text-anchor="middle" fill="#fff" font-family="Arial" font-size="15" font-weight="bold">ALISTA MOCHILA, DOCUMENTOS Y GRUPO FAMILIAR</text></svg>`);
  const imgAlto = svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><rect width="640" height="360" fill="#1c090c"/><rect x="5" y="5" width="630" height="350" rx="12" fill="none" stroke="#FF3B30" stroke-width="5"/><path d="M0,275 Q180,245 360,275 T640,255 L640,360 L0,360 Z" fill="#991b1b" opacity="0.8"/><line x1="70" y1="245" x2="355" y2="232" stroke="#FF3B30" stroke-width="7" stroke-dasharray="12 8"/><path d="M115,215 L255,142 L438,104" fill="none" stroke="#34C759" stroke-width="13" stroke-linecap="round"/><polygon points="468,98 424,84 434,126" fill="#34C759"/><circle cx="530" cy="94" r="38" fill="#34C759" stroke="#fff" stroke-width="4"/><text x="530" y="99" text-anchor="middle" fill="#fff" font-family="Arial" font-size="17" font-weight="bold">A-1</text><rect x="24" y="20" width="300" height="36" rx="18" fill="#FF3B30"/><text x="174" y="43" text-anchor="middle" fill="#fff" font-family="Arial" font-size="14" font-weight="bold">⚠ NIVEL 3 · PELIGRO INMINENTE</text><rect x="24" y="302" width="592" height="42" rx="9" fill="#FF3B30"/><text x="320" y="329" text-anchor="middle" fill="#fff" font-family="Arial" font-size="16" font-weight="bold">EVACÚA AHORA · SUBE POR RUTA ALTERNA A PARQUE CENTRAL</text></svg>`);

  const guias = {
    'zona-baja': {
      clase: 'estado-bajo', insignia: 'Nivel 1 · Riesgo leve', titulo: 'Mantente atento en tu vivienda',
      texto: 'Riesgo leve. La situación está controlada; revisa tu mochila y espera avisos del líder comunitario.',
      audio: '../assets/audio/riesgo-leve.mp3', imagen: imgLeve, patron: [150]
    },
    'zona-media': {
      clase: 'estado-medio', insignia: 'Nivel 2 · Riesgo intermedio', titulo: 'Prepara tu salida ahora',
      texto: 'Riesgo intermedio. Toma tu mochila y documentos, y alista a niños y adultos mayores.',
      audio: '../assets/audio/riesgo-intermedio.mp3', imagen: imgMedio, patron: [250, 120, 250]
    },
    'zona-alta': {
      clase: 'estado-alto', insignia: '⚠️ Nivel 3 · Peligro inminente', titulo: 'Evacúa ahora hacia la zona alta',
      texto: 'Peligro inminente. Aléjate de la quebrada y sube por la ruta alterna hacia Parque Central.',
      audio: '../assets/audio/peligro-inminente.mp3', imagen: imgAlto, patron: [500, 150, 500]
    }
  };

  let nivelActual = 'zona-baja';

  function reproducirGuia() {
    const g = guias[nivelActual];
    if (!g) return;
    detenerAudio();
    const rep = new Audio(g.audio);
    audioActual = rep;
    if ($('mm-estado-salida')) $('mm-estado-salida').textContent = `🔊 Reproduciendo audio offline (${g.insignia}).`;
    rep.play().catch(() => {
      audioActual = null;
      hablarRespaldo(g.texto);
      if ($('mm-estado-salida')) $('mm-estado-salida').textContent = `🔊 Reproduciendo voz de respaldo (${g.insignia}).`;
    });
  }

  function actualizarPanelMultimodal(idNivel, sonar = false) {
    const g = guias[idNivel];
    if (!g || !$('panel-multimodal')) return;
    nivelActual = idNivel;
    $('panel-multimodal').className = `panel-multimodal ${g.clase}`;
    $('mm-insignia').textContent = g.insignia;
    $('mm-titulo').textContent = g.titulo;
    $('mm-texto-guia').textContent = g.texto;
    $('mm-imagen-guia').src = g.imagen;
    if (sonar) { reproducirGuia(); vibrar(g.patron); }
  }
  actualizarPanelMultimodal('zona-baja', false);

  document.querySelectorAll('.radio-riesgo').forEach((r) => {
    r.addEventListener('change', (e) => { if (e.target.checked) actualizarPanelMultimodal(e.target.id, true); });
  });
  $('btn-leer-guia')?.addEventListener('click', reproducirGuia);
  $('btn-detener-voz')?.addEventListener('click', () => {
    detenerAudio();
    $('mm-estado-salida').textContent = '🔇 Guía de voz silenciada.';
  });
  $('btn-vibrar-guia')?.addEventListener('click', () => {
    const ok = vibrar(guias[nivelActual].patron);
    $('mm-estado-salida').textContent = ok ? '📳 Patrón háptico ejecutado.' : '📳 Patrón háptico simulado (activo en móviles).';
  });

  // HU-004: Reportar bloqueo y recalcular ruta
  function registrarBloqueoDesdeResidente(desc = 'Bloqueo vial reportado en ruta principal') {
    $('mm-destino').textContent = 'Ruta Alterna: Pje. Mirador → Parque Central (A-1)';
    $('mm-metricas').textContent = '290 m · 5 min a pie · +48 m altitud · Recalculada offline';
    $('mm-estado-salida').textContent = '🚧 Bloqueo registrado y propagado por Red Mesh al Líder y al COE.';
    incidentes.unshift({ hora: horaActual(), evento: desc, criticidad: 'Crítica', estado: 'Sin confirmar' });
    agregarNotificacion('Nuevo bloqueo reportado (HU-004)', desc);
    renderHistorial();
  }
  $('btn-ruta-bloqueada')?.addEventListener('click', () => registrarBloqueoDesdeResidente());

  // ==========================================================================
  // 8. MAPA OPERATIVO INTERACTIVO (HU-008 / 027 / 030 / 036 / 039)
  // ==========================================================================
  const capasMapa = {
    incidentes: {
      titulo: 'Incidentes activos', badge: '3 críticos', clase: 'badge-rojo',
      items: [
        { pin: '042', titulo: '#042 · Familia aislada en ladera', sub: 'Sector Norte · Confirmada por líder · Equipo Alfa asignado' },
        { pin: '041', titulo: '#041 · Vía bloqueada por deslizamiento', sub: 'Jr. Las Lomas Sur · Reporte validado hace 8 min' },
        { pin: '040', titulo: '#040 · Nivel de quebrada elevado', sub: 'Quebrada California · Sensor de caudal en alerta' }
      ]
    },
    bloqueos: {
      titulo: 'Vías bloqueadas (HU-030 / HU-039)', badge: '1 tramo cerrado', clase: 'badge-ambar',
      items: [
        { pin: '041', titulo: 'Tramo Quebrada Principal — BLOQUEADO', sub: 'Desprendimiento de lodo · Actualizado hace 5 min' },
        { pin: 'A1', titulo: 'Corredor Jr. Las Lomas — TRANSITABLE', sub: 'Habilitado para evacuación y vehículos de rescate' }
      ]
    },
    equipos: {
      titulo: 'Equipos desplegados (HU-041)', badge: '8 activos', clase: 'badge-azul',
      items: [
        { pin: 'COE', titulo: 'COE Chosica · 4 unidades', sub: 'Equipo Alfa (en misión), Bravo (en ruta), Cóndor y Amb. 07' },
        { pin: '042', titulo: 'Equipo Alfa en ruta a #042', sub: 'Tiempo estimado de llegada: 3 min' }
      ]
    },
    zonas: {
      titulo: 'Zonas seguras (HU-010)', badge: '4 habilitadas', clase: 'badge-verde',
      items: [
        { pin: 'A1', titulo: 'A-1 · Parque Central (Zona Alta)', sub: '+42 m altitud · Capacidad libre: 65%' },
        { pin: 'COE', titulo: 'Refugio Colegio San Martín', sub: '1.2 km · 38% ocupado · Recomendado' }
      ]
    }
  };

  function renderCapaMapa(capaKey) {
    const c = capasMapa[capaKey];
    if (!c) return;
    $('titulo-capa-mapa').textContent = c.titulo;
    $('badge-capa-mapa').textContent = c.badge;
    $('badge-capa-mapa').className = c.clase;
    const lista = $('lista-mapa-lateral');
    lista.innerHTML = '';
    c.items.forEach((it, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `item-mapa-btn ${idx === 0 ? 'activo' : ''}`;
      b.innerHTML = `<strong>${it.titulo}</strong><br><small class="nota">${it.sub}</small>`;
      b.addEventListener('click', () => {
        lista.querySelectorAll('.item-mapa-btn').forEach((x) => x.classList.remove('activo'));
        b.classList.add('activo');
        $('detalle-pin-mapa').innerHTML = `<strong>${it.titulo}</strong><p class="nota" style="margin:.3rem 0 0;">${it.sub}</p>`;
      });
      lista.appendChild(b);
    });
    if (c.items[0]) {
      $('detalle-pin-mapa').innerHTML = `<strong>${c.items[0].titulo}</strong><p class="nota" style="margin:.3rem 0 0;">${c.items[0].sub}</p>`;
    }
  }
  renderCapaMapa('incidentes');

  document.querySelectorAll('.tab-mapa').forEach((t) => {
    t.addEventListener('click', () => {
      document.querySelectorAll('.tab-mapa').forEach((x) => { x.classList.remove('activo'); x.setAttribute('aria-selected', 'false'); });
      t.classList.add('activo');
      t.setAttribute('aria-selected', 'true');
      renderCapaMapa(t.dataset.capa);
    });
  });

  document.querySelectorAll('.pin-mapa').forEach((pin) => {
    const seleccionar = () => {
      $('detalle-pin-mapa').innerHTML = `<strong>Pin #${pin.dataset.pin} seleccionado</strong><p class="nota" style="margin:.3rem 0 0;">${pin.getAttribute('aria-label')}. Sincronizado por Red Mesh.</p>`;
    };
    pin.addEventListener('click', seleccionar);
    pin.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); seleccionar(); } });
  });

  // ==========================================================================
  // 9. FLUJO CONECTADO RESIDENTE -> LÍDER -> COE (HU-005 / 006 / 007 / 013)
  // ==========================================================================
  $('btn-sync-familia')?.addEventListener('click', () => {
    $('estado-sync-familia').textContent = `✅ Red familiar sincronizada por Bluetooth/Mesh a las ${horaActual()}.`;
  });

  function registrarEstadoResidente(nombre, tipoEstado, detalle) {
    const esVerde = tipoEstado === 'verde';
    if (esVerde) {
      evacuadosCOE += 1;
      familiasLider.unshift({ id: Date.now(), nombre, dir: 'Reporte Mesh', vuln: '', estado: 'evacuado' });
      incidentes.unshift({ hora: horaActual(), evento: `${nombre}: ${detalle || 'Confirmó estar a salvo'}`, criticidad: 'Baja', estado: 'Confirmada' });
      agregarNotificacion('Confirmación "Estoy a salvo"', `${nombre} llegó a zona segura`);
    } else {
      atrapadosCOE += 1;
      familiasLider.unshift({ id: Date.now(), nombre, dir: 'Baliza GPS P2P', vuln: 'SOS Activo', estado: 'apoyo' });
      balizasLider.unshift({ nombre, dist: '60 m', hace: 'Ahora', detalle: detalle || 'Baliza de auxilio emitida' });
      incidentes.unshift({ hora: horaActual(), evento: `BALIZA SOS · ${nombre}: ${detalle || 'Requiere rescate'}`, criticidad: 'Crítica', estado: 'Sin confirmar' });
      agregarNotificacion('🚨 Nueva baliza SOS (HU-006)', `${nombre} solicita auxilio inmediato`);
    }
    renderPanelLider();
    renderCOE();
    renderHistorial();
  }

  $('btn-rapido-salvo')?.addEventListener('click', () => {
    registrarEstadoResidente('Familia Ramírez', 'verde', 'Confirmación rápida 1 toque (HU-005)');
    $('estado-accion-rapida').textContent = '✅ Estado "A salvo" propagado por Mesh al Líder y al COE.';
  });
  $('btn-rapido-ayuda')?.addEventListener('click', () => {
    registrarEstadoResidente('Familia Ramírez', 'rojo', 'Baliza SOS emitida por Red Mesh (HU-006)');
    $('estado-accion-rapida').textContent = '🆘 Baliza SOS enviada con coordenadas aproximadas al Líder y al COE.';
    vibrar([300, 100, 300]);
  });
  $('btn-rapido-atrapada')?.addEventListener('click', () => {
    registrarEstadoResidente('Testigo (Persona atrapada)', 'rojo', 'Reporte de tercero atrapado cerca de quebrada (HU-007)');
    $('estado-accion-rapida').textContent = '🚨 Reporte de persona atrapada enviado al mapa y al COE.';
  });

  $('form-reporte')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const nombre = $('nombre-residente').value.trim();
    const est = $('estado').value;
    const det = $('detalle-reporte').value.trim();
    if (!nombre || !est) return;
    registrarEstadoResidente(nombre, est, det);
    const box = $('confirmacion-reporte');
    box.classList.remove('oculto');
    box.textContent = `✅ Reporte de ${nombre} registrado en vivo (${horaActual()}). Se actualizaron el panel del Líder, las notificaciones y el COE.`;
    $('form-reporte').reset();
  });

  $('btn-voz-reporte')?.addEventListener('click', () => {
    escucharVoz((texto) => {
      $('detalle-reporte').value = texto;
      const l = texto.toLowerCase();
      if (l.includes('salvo') || l.includes('bien')) $('estado').value = 'verde';
      else if (l.includes('ayuda') || l.includes('atrapad') || l.includes('bloque')) $('estado').value = 'rojo';
    }, (msg) => { $('estado-voz-reporte').textContent = msg; });
  });

  // ==========================================================================
  // 10. PANEL LÍDER COMUNITARIO (HU-021, 023, 024, 025, 026, 028, 029)
  // ==========================================================================
  function renderPanelLider() {
    const total = familiasLider.length;
    const salvos = familiasLider.filter((f) => f.estado === 'evacuado').length;
    const apoyo = familiasLider.filter((f) => f.estado === 'apoyo').length;
    const pend = total - salvos - apoyo;

    $('kpi-lider-total').textContent = total;
    $('kpi-lider-salvo').textContent = salvos;
    $('kpi-lider-pct').textContent = `${Math.round((salvos / Math.max(total, 1)) * 100)}% del sector`;
    $('kpi-lider-pendiente').textContent = pend;
    $('kpi-lider-apoyo').textContent = apoyo;

    // HU-024: Ordena primero quienes requieren apoyo o tienen vulnerabilidad pendiente
    const ordenadas = [...familiasLider].sort((a, b) => {
      const peso = (f) => (f.estado === 'apoyo' ? 0 : f.estado === 'pendiente' && f.vuln ? 1 : f.estado === 'pendiente' ? 2 : 3);
      return peso(a) - peso(b);
    });

    const cont = $('lista-familias-lider');
    cont.innerHTML = '';
    ordenadas.forEach((f) => {
      const badge = f.estado === 'evacuado' ? '<span class="badge-verde">Evacuado</span>'
        : f.estado === 'apoyo' ? '<span class="badge-rojo">Requiere apoyo</span>'
        : '<span class="badge-ambar">Pendiente</span>';
      const div = document.createElement('div');
      div.className = 'fila-persona';
      div.innerHTML = `
        <div>
          <strong>${f.nombre}</strong> ${f.vuln ? `<span class="badge-ambar">★ ${f.vuln}</span>` : ''}
          <br><small class="nota">${f.dir}</small>
        </div>
        <div class="grupo-botones" style="margin-top:0;">
          ${badge}
          <button type="button" class="boton boton-verde boton-mini btn-marcar" data-id="${f.id}" data-est="evacuado">✓ A salvo</button>
          <button type="button" class="boton boton-peligro boton-mini btn-marcar" data-id="${f.id}" data-est="apoyo">! Apoyo</button>
        </div>
      `;
      cont.appendChild(div);
    });

    cont.querySelectorAll('.btn-marcar').forEach((b) => {
      b.addEventListener('click', () => {
        const fam = familiasLider.find((x) => String(x.id) === b.dataset.id);
        if (fam) { fam.estado = b.dataset.est; renderPanelLider(); }
      });
    });

    // HU-028: Balizas recibidas
    const cb = $('lista-balizas-lider');
    cb.innerHTML = '';
    balizasLider.slice(0, 4).forEach((bz) => {
      const d = document.createElement('div');
      d.className = 'fila-persona';
      d.innerHTML = `<div><strong>${bz.nombre}</strong> (${bz.dist})<br><small class="nota">${bz.detalle}</small></div><span class="badge-rojo">${bz.hace}</span>`;
      cb.appendChild(d);
    });
  }

  // HU-021: Sirena digital P2P
  $('btn-sirena-lider')?.addEventListener('click', () => {
    const box = $('panel-transmision-mesh');
    const fill = $('barra-mesh-fill');
    box.classList.remove('oculto');
    tonoEmergencia(920, 350, 'sawtooth');
    vibrar([300, 100, 300]);
    $('texto-transmision').textContent = 'Transmitiendo sirena digital por saltos P2P...';
    fill.style.width = '35%';
    setTimeout(() => {
      fill.style.width = '100%';
      fill.className = 'barra-fill verde';
      $('texto-transmision').textContent = '✅ Alerta propagada: 24 vecinos notificados sin internet (HU-021).';
      agregarNotificacion('Sirena digital P2P emitida', '24 dispositivos alcanzados en Sector Norte');
    }, 900);
  });

  // HU-029: Reporte consolidado al COE por saltos de nodo
  $('btn-reporte-coe')?.addEventListener('click', () => {
    $('estado-reporte-coe').innerHTML = 'Estado del reporte al COE: <strong>Enviado por saltos Mesh...</strong>';
    setTimeout(() => {
      const salvos = familiasLider.filter((f) => f.estado === 'evacuado').length;
      const apoyo = familiasLider.filter((f) => f.estado === 'apoyo').length;
      $('estado-reporte-coe').innerHTML = `Estado del reporte al COE: <strong style="color:var(--verde-refugio);">Entregado (${horaActual()})</strong>`;
      incidentes.unshift({ hora: horaActual(), evento: `Reporte consolidado Líder Sector Norte: ${salvos} evacuados, ${apoyo} requieren apoyo`, criticidad: 'Alta', estado: 'Confirmada' });
      agregarNotificacion('Reporte consolidado recibido (HU-029)', `Sector Norte: ${salvos} evacuados · ${apoyo} en riesgo`);
      renderHistorial();
    }, 800);
  });

  // HU-026: Canal oficial de anuncios verificados
  $('texto-anuncio')?.addEventListener('input', () => {
    $('contador-anuncio').textContent = `${$('texto-anuncio').value.length} / 140 caracteres`;
  });
  document.querySelectorAll('.plantilla-anuncio').forEach((p) => {
    p.addEventListener('click', () => {
      $('texto-anuncio').value = p.textContent;
      $('contador-anuncio').textContent = `${p.textContent.length} / 140 caracteres`;
    });
  });
  $('btn-voz-anuncio')?.addEventListener('click', () => {
    escucharVoz((t) => {
      $('texto-anuncio').value = t.slice(0, 140);
      $('contador-anuncio').textContent = `${$('texto-anuncio').value.length} / 140 caracteres`;
    }, (msg) => { $('contador-anuncio').textContent = msg; });
  });
  $('btn-emitir-anuncio')?.addEventListener('click', () => {
    const txt = $('texto-anuncio').value.trim();
    if (!txt) return;
    const item = document.createElement('div');
    item.className = 'fila-persona';
    item.innerHTML = `<div><span class="badge-azul">Información Oficial</span> <strong>${txt}</strong><br><small class="nota">Difundido por Mesh · ${horaActual()}</small></div>`;
    $('lista-anuncios-oficiales').prepend(item);
    $('texto-anuncio').value = '';
    $('contador-anuncio').textContent = '0 / 140 caracteres';
    agregarNotificacion('Anuncio oficial emitido (HU-026)', txt);
  });

  // ==========================================================================
  // 11. MANDO TÁCTICO COE (HU-035, 040, 041, 043, 044)
  // ==========================================================================
  function renderCOE() {
    $('kpi-coe-evacuados').textContent = evacuadosCOE.toLocaleString('es-PE');
    $('kpi-coe-atrapados').textContent = atrapadosCOE;
    $('hora-sync-coe').textContent = `Sincronizado ${horaActual()}`;

    // HU-041: Equipos desplegados + detección de duplicidad
    const tbody = $('tabla-equipos-body');
    tbody.innerHTML = '';
    const zonasAsignadas = {};
    equiposCOE.forEach((eq) => { if (eq.estado !== 'Disponible') zonasAsignadas[eq.zona] = (zonasAsignadas[eq.zona] || 0) + 1; });
    const duplicada = Object.entries(zonasAsignadas).find(([, n]) => n > 1);
    const avisoDup = $('aviso-duplicidad-equipo');
    if (duplicada) {
      avisoDup.classList.remove('oculto');
      avisoDup.textContent = `⚠️ Aviso de duplicidad (HU-041): ${duplicada[1]} equipos asignados a ${duplicada[0]}. Considera reasignar.`;
    } else {
      avisoDup.classList.add('oculto');
    }

    equiposCOE.forEach((eq, i) => {
      const bCls = eq.estado === 'Disponible' ? 'badge-verde' : eq.estado === 'En ruta' ? 'badge-ambar' : 'badge-rojo';
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${eq.nombre}</strong><br><small class="nota">${eq.rol}</small></td>
        <td>${eq.zona}</td>
        <td><span class="${bCls}">${eq.estado}</span></td>
        <td><button type="button" class="boton boton-secundario boton-mini btn-despachar" data-i="${i}">${eq.estado === 'Disponible' ? 'Despachar a #042' : 'Liberar'}</button></td>
      `;
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll('.btn-despachar').forEach((b) => {
      b.addEventListener('click', () => {
        const eq = equiposCOE[Number(b.dataset.i)];
        if (eq.estado === 'Disponible') { eq.estado = 'En misión'; eq.zona = 'Ladera Alta (#042)'; }
        else { eq.estado = 'Disponible'; eq.zona = 'COE Chosica'; }
        renderCOE();
      });
    });

    // HU-044: Centros de atención con semáforo
    const gc = $('grid-centros');
    gc.innerHTML = '';
    centrosCOE.forEach((c) => {
      const col = c.ocup >= 90 ? 'rojo' : c.ocup >= 70 ? 'ambar' : 'verde';
      const card = document.createElement('article');
      card.className = 'tarjeta';
      card.innerHTML = `
        <div class="fila-entre">
          <strong>${c.nombre}</strong>
          <span class="badge-${col}">${c.ocup}% ocupado</span>
        </div>
        <p class="nota" style="margin:.2rem 0 .6rem;">${c.tipo}</p>
        <div class="barra-progreso"><div class="barra-fill ${col}" style="width:${c.ocup}%;"></div></div>
        <small class="nota">${c.disp}</small>
      `;
      gc.appendChild(card);
    });
  }

  // HU-043: Chips para emitir alerta oficial COE
  document.querySelectorAll('.chip-alerta').forEach((chip) => {
    chip.addEventListener('click', () => {
      chip.parentElement.querySelectorAll('.chip-alerta').forEach((x) => x.classList.remove('activo'));
      chip.classList.add('activo');
    });
  });
  $('btn-emitir-alerta-coe')?.addEventListener('click', () => {
    const getVal = (g) => document.querySelector(`.chips-acciones[data-grupo="${g}"] .activo`)?.dataset.val || '';
    const msg = `Alerta oficial COE: ${getVal('tipo')} en ${getVal('zona')} (${getVal('urgencia')}).`;
    $('estado-alerta-coe').textContent = `✅ ${msg} Difundida a 24 dispositivos por Red Mesh.`;
    incidentes.unshift({ hora: horaActual(), evento: msg, criticidad: getVal('urgencia') === 'Peligro Inminente' ? 'Crítica' : 'Media', estado: 'Confirmada' });
    agregarNotificacion('Alerta oficial COE difundida (HU-043)', msg);
    renderHistorial();
  });

  // ==========================================================================
  // 12. COMANDOS DE VOZ, GESTOS (IA #4), RECOMENDACIONES (IA #3), IMAGEN (IA #5), CHAT (IA #2)
  // ==========================================================================
  function ejecutarComando(frase) {
    const c = frase.toLowerCase();
    if (c.includes('peligro') || c.includes('evacuar')) { $('zona-alta').checked = true; actualizarPanelMultimodal('zona-alta', true); $('multimodal').scrollIntoView({ behavior: 'smooth' }); }
    else if (c.includes('intermedio') || c.includes('medio')) { $('zona-media').checked = true; actualizarPanelMultimodal('zona-media', true); $('multimodal').scrollIntoView({ behavior: 'smooth' }); }
    else if (c.includes('leve')) { $('zona-baja').checked = true; actualizarPanelMultimodal('zona-baja', true); }
    else if (c.includes('ruta') || c.includes('mapa')) { $('mapa').scrollIntoView({ behavior: 'smooth' }); }
    else if (c.includes('silbato')) { alternarSilbato(); }
    else if (c.includes('ayuda')) { $('estado').value = 'rojo'; $('detalle-reporte').value = 'Comando de voz: requiero apoyo inmediato.'; $('reporte').scrollIntoView({ behavior: 'smooth' }); }
    else if (c.includes('salvo')) { $('estado').value = 'verde'; $('detalle-reporte').value = 'Comando de voz: estoy a salvo.'; $('reporte').scrollIntoView({ behavior: 'smooth' }); }
    $('estado-comando-voz').textContent = `Comando procesado: "${frase}".`;
  }
  $('btn-comando-voz')?.addEventListener('click', () => escucharVoz(ejecutarComando, (m) => { $('estado-comando-voz').textContent = m; }));
  document.querySelectorAll('.sim-comando').forEach((b) => b.addEventListener('click', () => ejecutarComando(b.dataset.comando)));

  // Gestos swipe + agitación con cancelación de 3s
  let inicioX = null, timerGesto = null;
  function programarGesto(desc, fn) {
    clearTimeout(timerGesto);
    $('estado-gesto').textContent = `⏳ ${desc} Se aplicará en 3 segundos...`;
    $('btn-cancelar-gesto').classList.remove('oculto');
    vibrar([120, 80, 120]);
    timerGesto = setTimeout(() => { $('btn-cancelar-gesto').classList.add('oculto'); fn(); }, 3000);
  }
  $('btn-cancelar-gesto')?.addEventListener('click', () => {
    clearTimeout(timerGesto);
    $('btn-cancelar-gesto').classList.add('oculto');
    $('estado-gesto').textContent = 'Acción por gesto cancelada.';
  });
  $('zona-gesto')?.addEventListener('pointerdown', (e) => { inicioX = e.clientX; });
  $('zona-gesto')?.addEventListener('pointerup', (e) => {
    if (inicioX === null) return;
    const dx = e.clientX - inicioX;
    inicioX = null;
    if (dx > 55) programarGesto('Deslizamiento derecha (A salvo).', () => ejecutarComando('a salvo'));
    else if (dx < -55) programarGesto('Deslizamiento izquierda (Pedir ayuda).', () => ejecutarComando('ayuda'));
  });
  $('btn-simular-agitacion')?.addEventListener('click', () => programarGesto('Agitación SOS detectada.', () => abrirAlertaDisruptiva()));

  // Recomendaciones IA explicables (localStorage)
  const prefsChk = document.querySelectorAll('.pref-hogar');
  const catalogoRec = {
    mayores: { t: 'Botiquín ampliado y salida anticipada', d: 'Medicación para 72 h, receta sellada y gafas.', m: 'Viven adultos mayores en tu hogar.' },
    ninos: { t: 'Kit infantil e identificación rápida', d: 'Tarjeta con nombre/teléfono y alimentos blandos.', m: 'Presencia de niños pequeños o bebés.' },
    movilidad: { t: 'Ruta de menor pendiente y prioridad vecinal', d: 'Evacúa en Nivel 2 evitando escaleras empinadas.', m: 'Persona con movilidad reducida.' },
    mascotas: { t: 'Correa, agua y transportador', d: 'Prepara correa resistente cerca de la puerta.', m: 'Mascotas registradas en casa.' },
    quebrada: { t: 'Evacuación directa por Jr. Las Lomas', d: 'Evita cruzar cauces y mantén el silbato activo.', m: 'Vivienda cercana a quebrada o ladera.' }
  };
  function renderRec() {
    const sel = Array.from(prefsChk).filter((c) => c.checked).map((c) => c.value);
    localStorage.setItem('via_preferencias', JSON.stringify(sel));
    const cont = $('lista-recomendaciones');
    if (sel.length === 0) { cont.innerHTML = '<p class="nota">Marca al menos una opción para ver sugerencias personalizadas.</p>'; return; }
    cont.innerHTML = sel.map((k) => `<div class="rec-item"><strong>${catalogoRec[k].t}</strong><p>${catalogoRec[k].d}</p><p class="nota"><em>Motivo:</em> ${catalogoRec[k].m}</p></div>`).join('');
  }
  try {
    const g = JSON.parse(localStorage.getItem('via_preferencias') || '[]');
    prefsChk.forEach((c) => (c.checked = g.includes(c.value)));
  } catch { /* ignore */ }
  prefsChk.forEach((c) => c.addEventListener('change', renderRec));
  $('btn-limpiar-pref')?.addEventListener('click', () => { prefsChk.forEach((c) => (c.checked = false)); renderRec(); });
  renderRec();

  // Escaneo local de imagen (<canvas>)
  let ultimoEscaneo = null;
  $('input-imagen')?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      $('preview-imagen').src = ev.target.result;
      $('preview-imagen').classList.remove('oculto');
      const img = new Image();
      img.onload = () => {
        const cv = $('canvas-analisis');
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        cv.width = 48; cv.height = 48;
        ctx.drawImage(img, 0, 0, 48, 48);
        const d = ctx.getImageData(0, 0, 48, 48).data;
        let luz = 0, r = 0, b = 0;
        for (let i = 0; i < d.length; i += 4) { r += d[i]; b += d[i + 2]; luz += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; }
        const px = d.length / 4;
        const bajaLuz = luz / px < 55;
        const modo = $('tipo-escaneo').value;
        const borrador = modo === 'mochila'
          ? 'Insumos detectados en imagen: Agua, Linterna y Botiquín.'
          : `${r > b + 12 ? 'Posible deslizamiento / lodo en vía' : 'Posible obstrucción / agua en calle'} (foto: ${file.name}).`;
        ultimoEscaneo = { modo, borrador, dataUrl: ev.target.result };
        $('resultado-imagen').innerHTML = `<p><strong>Confianza local:</strong> ${bajaLuz ? '60%' : '82%'} (requiere revisión humana)</p>${bajaLuz ? '<div class="alerta-incertidumbre">Baja iluminación detectada: revisa el borrador antes de confirmar.</div>' : ''}`;
        $('texto-escaneo').value = borrador;
        $('controles-escaneo').classList.remove('oculto');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  $('btn-aplicar-escaneo')?.addEventListener('click', () => {
    if (!ultimoEscaneo) return;
    const txt = $('texto-escaneo').value.trim();
    if (ultimoEscaneo.modo === 'mochila') {
      ['m-agua', 'm-linterna', 'm-botiquin'].forEach((id) => { if ($(id)) $(id).checked = true; });
      $('familia-mochila').scrollIntoView({ behavior: 'smooth' });
    } else {
      $('detalle-reporte').value = txt;
      $('estado').value = 'rojo';
      $('mm-imagen-guia').src = ultimoEscaneo.dataUrl;
      incidentes.unshift({ hora: horaActual(), evento: txt, criticidad: 'Crítica', estado: 'Sin confirmar' });
      renderHistorial();
      $('reporte').scrollIntoView({ behavior: 'smooth' });
    }
    $('controles-escaneo').classList.add('oculto');
  });
  $('btn-descartar-escaneo')?.addEventListener('click', () => {
    ultimoEscaneo = null; $('input-imagen').value = '';
    $('preview-imagen').classList.add('oculto'); $('controles-escaneo').classList.add('oculto');
  });

  // Asistente conversacional preventivo
  function responderBot(q) {
    const t = q.toLowerCase();
    if (t.includes('mochila')) return { txt: 'Incluye agua para 24 h, linterna, botiquín, DNI en bolsa plástica, silbato y abrigo.', src: 'HU-016', href: '#familia-mochila' };
    if (t.includes('internet') || t.includes('mesh')) return { txt: 'VÍA usa saltos P2P (Bluetooth/Wi-Fi Direct) entre teléfonos cercanos para llevar alertas y reportes al líder y al COE sin internet.', src: 'HU-014/021', href: '#panel-lider' };
    if (t.includes('bloquead') || t.includes('ruta')) return { txt: 'Aléjate de la quebrada y sube por Jr. Las Lomas hacia Parque Central (A-1). Puedes reportar bloqueos con 1 toque.', src: 'HU-004/010', href: '#mapa' };
    if (t.includes('simulacro')) return { txt: 'En el menú "Líder y COE" pulsa "Activar Simulacro" para practicar en MODO PRUEBA sin mezclar datos reales.', src: 'HU-017/048', href: '#inicio' };
    return { txt: 'Solo respondo sobre protocolos preventivos de VÍA (mochila, red Mesh, rutas y simulacros). Usa los botones sugeridos para evitar errores.', src: 'Límite del dominio', href: '#orientador' };
  }
  function enviarChat(texto) {
    const limpio = texto.trim();
    if (!limpio) return;
    const u = document.createElement('div'); u.className = 'mensaje msg-usuario'; u.innerHTML = `<strong>Tú:</strong> ${limpio}`;
    $('chat-mensajes').appendChild(u);
    const r = responderBot(limpio);
    const b = document.createElement('div'); b.className = 'mensaje msg-bot';
    b.innerHTML = `<strong>VÍA Asistente:</strong> ${r.txt}<p class="nota"><em>Fuente:</em> ${r.src} · <a href="${r.href}">Ir a sección</a></p><div class="feedback-mini"><button type="button" class="fb">👍 Útil</button><button type="button" class="fb">👎 Mejorar</button></div>`;
    b.querySelectorAll('.fb').forEach((btn) => btn.addEventListener('click', () => { $('chat-feedback').textContent = 'Retroalimentación registrada.'; }));
    $('chat-mensajes').appendChild(b);
    $('chat-mensajes').scrollTop = $('chat-mensajes').scrollHeight;
    $('chat-entrada').value = '';
  }
  $('btn-chat-enviar')?.addEventListener('click', () => enviarChat($('chat-entrada').value));
  $('chat-entrada')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); enviarChat($('chat-entrada').value); } });
  document.querySelectorAll('.chip-pregunta').forEach((c) => c.addEventListener('click', () => enviarChat(c.textContent)));
  $('btn-chat-voz')?.addEventListener('click', () => escucharVoz(enviarChat, (m) => { $('chat-feedback').textContent = m; }));

  // ==========================================================================
  // 13. BITÁCORA CRONOLÓGICA (HU-038 / HU-046) + BÚSQUEDA POR VOZ + CSV
  // ==========================================================================
  function renderHistorial(filtro = '') {
    const q = filtro.trim().toLowerCase();
    const filtrados = incidentes.filter((i) => !q || `${i.hora} ${i.evento} ${i.criticidad} ${i.estado}`.toLowerCase().includes(q));
    const cont = $('lista-incidentes');
    if (!cont) return;
    cont.innerHTML = filtrados.length ? '' : '<article class="tarjeta"><h3>Sin coincidencias</h3><p>No hay incidentes para ese filtro.</p></article>';
    filtrados.forEach((inc) => {
      const bCol = inc.criticidad === 'Crítica' ? 'badge-rojo' : inc.criticidad === 'Alta' ? 'badge-ambar' : 'badge-verde';
      const art = document.createElement('article');
      art.className = 'tarjeta';
      art.innerHTML = `
        <div class="fila-entre"><strong>${inc.hora}</strong><span class="${bCol}">${inc.criticidad}</span></div>
        <p style="margin:.5rem 0;">${inc.evento}</p>
        <span class="badge-gris">${inc.estado}</span>
      `;
      cont.appendChild(art);
    });
  }

  $('buscar-incidente')?.addEventListener('input', (e) => renderHistorial(e.target.value));
  $('btn-limpiar-buscar')?.addEventListener('click', () => { $('buscar-incidente').value = ''; renderHistorial(''); });
  $('btn-voz-buscar')?.addEventListener('click', () => escucharVoz((t) => { $('buscar-incidente').value = t; renderHistorial(t); }, (m) => { $('estado-voz-buscar').textContent = m; }));

  $('btn-exportar')?.addEventListener('click', () => {
    let csv = 'Hora,Criticidad,Estado,Evento\n';
    incidentes.forEach((i) => { csv += `${i.hora},${i.criticidad},${i.estado},"${i.evento.replace(/"/g, '""')}"\n`; });
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a'); a.href = url; a.download = 'historial_emergencia_via.csv';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  // Render inicial de todos los módulos conectados
  renderNotificaciones();
  renderPanelLider();
  renderCOE();
  renderHistorial();
});
