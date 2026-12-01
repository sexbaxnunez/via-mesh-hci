/* ===== Estado compartido (correcciones HU-001/005/011/014/023/026/028) ===== */
let alertaVigente = false;
const COORD = { lat: -11.9376, lng: -76.6955, real: false };
try { navigator.geolocation && navigator.geolocation.getCurrentPosition((p) => { COORD.lat = p.coords.latitude; COORD.lng = p.coords.longitude; COORD.real = true; }, () => {}, { timeout: 4000 }); } catch (e) {}
const anuncios = [];
const balizas = [{ n: 'Pedro Coca', d: 180, t: Date.now() - 18 * 60000 }, { n: 'Carmen Quispe', d: 420, t: Date.now() - 3 * 60000 }];
const REDS = [['c-salvo', '● Red local activa · 18 dispositivos'], ['c-camino', '● Buscando red local…'], ['c-rojo', '● Sin red local']];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function toast(m) { const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = m; document.body.appendChild(d); setTimeout(() => d.remove(), 3200); }
function ordenVec(a, b) { const r = (v) => v.e === 'ayuda' ? 0 : (v.v && v.e !== 'salvo') ? 1 : v.e !== 'salvo' ? 2 : 3; return r(a) - r(b); }
function reportarVecino(v, k) {   // el líder informa a la Autoridad el estado del vecino
  const txt = { salvo: 'Evacuado', camino: 'En camino', ayuda: 'Requiere apoyo' }[k];
  reportes.unshift({ zona: v.u, origen: 'Líder Miguel Chávez', tipo: `Vecino ${v.n}: ${txt}`, sev: k === 'ayuda' ? 'Crítica' : 'Media', hora: hhmm(), conf: true, dup: 1, inc: k === 'ayuda' ? '042' : 'A1' });
  pintarReportes(); notificar('Reporte enviado a la Autoridad', `${v.n}: ${txt} · ${hhmm()}`, k === 'ayuda' ? 'rojo' : 'verde', k === 'ayuda' ? '⚠' : '✓');
  toast(`Reporte enviado a la Autoridad: ${v.n} · ${txt}`);
}
/* ==========================================================================
   1. SIMULACRO COORDINADO (HU-048)
   ========================================================================== */
const btnSimulacro = document.getElementById('btn-simulacro');
const bannerPrueba = document.getElementById('banner-prueba');
let simulacroActivo = false;

if (btnSimulacro && bannerPrueba) {
  btnSimulacro.addEventListener('click', function () {
    simulacroActivo = !simulacroActivo;
    if (simulacroActivo) {
      bannerPrueba.classList.remove('oculto');
      btnSimulacro.textContent = 'Desactivar Simulacro';
      alert('ALERTA DE PRÁCTICA: Inicio de simulacro coordinado en COE Chosica.');
    } else {
      bannerPrueba.classList.add('oculto');
      btnSimulacro.textContent = 'Activar Simulacro';
    }
  });
}

/* ==========================================================================
   2. MAPA OPERATIVO DE LÍDERES Y RESIDENTES
   ========================================================================== */
const datosMapaOperativo = [
  {
    id: '042',
    capa: 'incidentes',
    titulo: 'Familia aislada en ladera',
    ubicacion: 'Sector Norte · Ladera Alta',
    detalle: '3 adultos y 1 menor reportados por red mesh. Equipo Alfa asignado (ETA: 3 min).',
    rutaTitulo: 'Jr. Las Lomas activa → Zona Segura A-1',
    rutaDesc: 'Validada hace 2 minutos · Parque Central (320 m)',
    pillClase: ''
  },
  {
    id: '041',
    capa: 'bloqueos',
    titulo: 'Vía bloqueada por deslizamiento',
    ubicacion: 'Jr. Las Lomas · Sector Sur',
    detalle: 'Tramo inferior obstruido por lodo y rocas. Tránsito desviado hacia acceso norte.',
    rutaTitulo: 'Desvío Norte habilitado → Parque Central',
    rutaDesc: 'Ruta principal cerrada · Evacuar por zona alta',
    pillClase: ''
  },
  {
    id: '040',
    capa: 'incidentes',
    titulo: 'Nivel de quebrada elevado',
    ubicacion: 'Quebrada California',
    detalle: 'Sensor comunitario detectó incremento de caudal al 82%. Alerta preventiva activa.',
    rutaTitulo: 'Ruta de alejamiento transversal → Sector Alto',
    rutaDesc: 'Mantener distancia mínima de 150 m del cauce',
    pillClase: ''
  },
  {
    id: 'COE',
    capa: 'equipos',
    titulo: 'Centro de mando y 4 brigadas',
    ubicacion: 'COE Chosica · 18 nodos activos',
    detalle: 'Coordinación central en línea con puente mesh local para sectores sin señal celular.',
    rutaTitulo: 'Corredor de emergencia despejado',
    rutaDesc: 'Acceso exclusivo para unidades de rescate y ambulancias',
    pillClase: 'codigo-pill-azul'
  },
  {
    id: 'A1',
    capa: 'seguras',
    titulo: 'Zona Segura A-1 · Parque Central',
    ubicacion: 'Punto de reunión elevado · Capacidad 65%',
    detalle: 'Cuenta con carpa de triaje, agua potable, generador eléctrico y punto de registro familiar.',
    rutaTitulo: 'Jr. Las Lomas activa → Zona Segura A-1',
    rutaDesc: 'Ruta norte habilitada · Distancia 320 metros',
    pillClase: 'codigo-pill-verde'
  }
];

const listaItemsMapa = document.getElementById('lista-items-mapa');
const detallePinBox = document.getElementById('detalle-pin-seleccionado');
const rutaAltTitulo = document.getElementById('ruta-alt-titulo');
const rutaAltDesc = document.getElementById('ruta-alt-desc');
const tituloPanelMapa = document.getElementById('titulo-panel-mapa');
const badgeContadorMapa = document.getElementById('badge-contador-mapa');
const tabsMapa = document.querySelectorAll('.tab-mapa');
const pinesMapa = document.querySelectorAll('.pin-mapa');

function seleccionarElementoMapa(idSeleccionado) {
  const item = datosMapaOperativo.find((d) => d.id === idSeleccionado) || datosMapaOperativo[0];

  window._itemMapa = item.id;
  pinesMapa.forEach((pin) => {
    pin.classList.toggle('activo-pin', pin.dataset.id === item.id);
  });

  document.querySelectorAll('.item-mapa-btn').forEach((btn) => {
    btn.classList.toggle('seleccionado', btn.dataset.id === item.id);
  });

  if (detallePinBox) {
    detallePinBox.innerHTML = `
      <strong>Detalle #${item.id} · ${item.titulo}</strong>
      <p>${item.ubicacion}. ${item.detalle}</p>${item.capa === 'bloqueos' ? `<p class="nota">🕙 Reportado ${item.hora || '10:36'} · ${item.dup || 3} reportes unificados · ${item.libre ? 'TRAMO TRANSITABLE' : 'BLOQUEADO'}</p><button type="button" class="btn-tabla-accion" data-bq="ok">Confirmar bloqueo</button> <button type="button" class="btn-tabla-accion" data-bq="no">Descartar bloqueo</button>` : ''}
    `;
  }

  if (rutaAltTitulo && rutaAltDesc) {
    rutaAltTitulo.textContent = item.rutaTitulo;
    rutaAltDesc.textContent = item.rutaDesc;
  }
}

function renderizarListaMapa(capaFiltro = 'incidentes') {
  if (!listaItemsMapa) return;

  const titulosPorCapa = {
    incidentes: ['Incidentes activos', '3 críticos'],
    bloqueos: ['Vías bloqueadas y alertas', '1 bloqueo'],
    equipos: ['Centros y despliegue', '8 activos'],
    seguras: ['Puntos seguros habilitados', '4 zonas']
  };

  if (tituloPanelMapa && badgeContadorMapa && titulosPorCapa[capaFiltro]) {
    tituloPanelMapa.textContent = titulosPorCapa[capaFiltro][0];
    badgeContadorMapa.textContent = titulosPorCapa[capaFiltro][1];
  }

  const filtrados =
    capaFiltro === 'incidentes'
      ? datosMapaOperativo.filter((d) => ['042', '041', '040'].includes(d.id))
      : datosMapaOperativo.filter((d) => d.capa === capaFiltro || d.id === 'A1');

  listaItemsMapa.innerHTML = '';

  filtrados.forEach((item, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'item-mapa-btn' + (index === 0 ? ' seleccionado' : '');
    btn.dataset.id = item.id;
    btn.innerHTML = `
      <span class="item-mapa-info">
        <span class="codigo-pill ${item.pillClase}">#${item.id}</span>
        <span class="item-mapa-texto">
          <strong>${item.titulo}</strong>
          <span>${item.ubicacion}</span>
        </span>
      </span>
      <span aria-hidden="true">&rsaquo;</span>
    `;
    btn.addEventListener('click', () => seleccionarElementoMapa(item.id));
    listaItemsMapa.appendChild(btn);
  });

  if (filtrados.length > 0) {
    seleccionarElementoMapa(filtrados[0].id);
  }
}

tabsMapa.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabsMapa.forEach((t) => {
      t.classList.remove('activo');
      t.setAttribute('aria-selected', 'false');
    });
    tab.classList.add('activo');
    tab.setAttribute('aria-selected', 'true');
    renderizarListaMapa(tab.dataset.capa);
  });
});

pinesMapa.forEach((pin) => {
  pin.addEventListener('click', () => seleccionarElementoMapa(pin.dataset.id));
});

/* ==========================================================================
   3. CENTRO DE NOTIFICACIONES Y DETALLE DE INCIDENTE (Mockups 110f3f / 11120b / 111266)
   ========================================================================== */
const notificacionesCOE = [
  {
    idNotif: 'N1',
    incidenteId: '042',
    tipoIcono: 'rojo',
    simbolo: '⚠',
    titulo: 'Nuevo pedido de auxilio',
    subtitulo: 'Familia aislada en Ladera Alta · hace 3 min',
    noLeida: true
  },
  {
    idNotif: 'N2',
    incidenteId: '041',
    tipoIcono: 'ambar',
    simbolo: '↱',
    titulo: 'Ruta norte bloqueada',
    subtitulo: 'Reporte validado por un líder · hace 8 min',
    noLeida: true
  },
  {
    idNotif: 'N3',
    incidenteId: '042',
    tipoIcono: 'verde',
    simbolo: '⌂',
    titulo: 'Equipo Alfa llegó al sector',
    subtitulo: '8 personas asistidas · hace 14 min',
    noLeida: true
  },
  {
    idNotif: 'N4',
    incidenteId: 'A1',
    tipoIcono: 'verde',
    simbolo: '⊞',
    titulo: 'Capacidad de centro actualizada',
    subtitulo: 'Hospital Chosica al 96% · hace 20 min',
    noLeida: false
  }
];

const fichasIncidentes = {
  '042': {
    codigo: '042',
    titulo: '#042 · Familia aislada en ladera',
    criticidad: 'Crítico',
    badgeClase: 'badge-rojo',
    tiempo: 'Hace 3 min',
    ubicacion: 'Sector Norte · Ladera Alta',
    prioridad: 'Respuesta inmediata',
    reportadoPor: 'Líder Miguel Chávez',
    personas: '5 por confirmar',
    despachoConfirmado: false,
    seguimiento: [
      { estado: 'ok', titulo: 'Auxilio recibido', desc: 'La alerta llegó al COE y al líder del sector.', hora: '10:42' },
      { estado: 'ok', titulo: 'Equipo Alfa asignado', desc: 'Tiempo estimado de llegada: 3 minutos.', hora: '10:44' },
      { estado: 'pendiente', titulo: 'Confirmación pendiente', desc: 'Esperando reporte desde el lugar.', hora: 'Ahora' }
    ]
  },
  '041': {
    codigo: '041',
    titulo: '#041 · Vía bloqueada por deslizamiento',
    criticidad: 'Bloqueo vial',
    badgeClase: 'badge-ambar',
    tiempo: 'Hace 8 min',
    ubicacion: 'Jr. Las Lomas · Sector Sur',
    prioridad: 'Desvío preventivo',
    reportadoPor: 'Líder Rosa Mendoza',
    personas: 'Tránsito desviado',
    despachoConfirmado: false,
    seguimiento: [
      { estado: 'ok', titulo: 'Reporte de bloqueo recibido', desc: 'Confirmado por nodo mesh en Sector Sur.', hora: '10:36' },
      { estado: 'ok', titulo: 'Ruta alterna activada', desc: 'Desvío habilitado por acceso norte hacia A-1.', hora: '10:39' },
      { estado: 'pendiente', titulo: 'Maquinaria en camino', desc: 'Evaluación geotécnica programada.', hora: 'Ahora' }
    ]
  },
  'A1': {
    codigo: 'A1',
    titulo: '#A-1 · Centro y Zona Segura Parque Central',
    criticidad: 'Operativo',
    badgeClase: 'badge-verde',
    tiempo: 'Hace 20 min',
    ubicacion: 'Parque Central · Zona Alta',
    prioridad: 'Recepción de evacuados',
    reportadoPor: 'Coordinación COE Chosica',
    personas: '2,841 evacuados',
    despachoConfirmado: true,
    seguimiento: [
      { estado: 'ok', titulo: 'Punto seguro habilitado', desc: 'Carpa médica y agua potable operativas.', hora: '09:50' },
      { estado: 'ok', titulo: 'Hospital Chosica al 96%', desc: 'Derivación coordinada con Ambulancia 07.', hora: '10:25' }
    ]
  }
};

const btnNotificaciones = document.getElementById('btn-notificaciones');
const badgeCampana = document.getElementById('badge-campana');
const drawerBackdrop = document.getElementById('drawer-backdrop');
const drawerNotificaciones = document.getElementById('drawer-notificaciones');
const drawerIncidente = document.getElementById('drawer-incidente');
const btnCerrarNotificaciones = document.getElementById('btn-cerrar-notificaciones');
const btnCerrarIncidente = document.getElementById('btn-cerrar-incidente');
const btnMarcarLeidas = document.getElementById('btn-marcar-leidas');
const listaNotificacionesEl = document.getElementById('lista-notificaciones');
const contadorPendientesTexto = document.getElementById('contador-pendientes-texto');

const btnDrawerVerMapa = document.getElementById('btn-drawer-ver-mapa');
const btnDrawerConfirmarDespacho = document.getElementById('btn-drawer-confirmar-despacho');
let incidenteActualDrawer = '042';

function cerrarTodosLosDrawers() {
  if (drawerBackdrop) drawerBackdrop.classList.add('oculto');
  if (drawerNotificaciones) drawerNotificaciones.classList.add('oculto');
  if (drawerIncidente) drawerIncidente.classList.add('oculto');
  if (btnNotificaciones) btnNotificaciones.setAttribute('aria-expanded', 'false');
}

function abrirDrawerNotificaciones() {
  cerrarTodosLosDrawers();
  renderizarNotificaciones();
  if (drawerBackdrop) drawerBackdrop.classList.remove('oculto');
  if (drawerNotificaciones) drawerNotificaciones.classList.remove('oculto');
  if (btnNotificaciones) btnNotificaciones.setAttribute('aria-expanded', 'true');
  if (btnCerrarNotificaciones) btnCerrarNotificaciones.focus();
}

function abrirDetalleIncidente(codigoIncidente) {
  const ficha = fichasIncidentes[codigoIncidente] || fichasIncidentes['042'];
  incidenteActualDrawer = ficha.codigo;

  document.getElementById('titulo-drawer-incidente').textContent = ficha.titulo;
  const badgeCrit = document.getElementById('inc-badge-criticidad');
  badgeCrit.textContent = ficha.criticidad;
  badgeCrit.className = `badge-rol ${ficha.badgeClase}`;

  document.getElementById('inc-tiempo').textContent = ficha.tiempo;
  document.getElementById('inc-ubicacion').textContent = ficha.ubicacion;
  document.getElementById('inc-prioridad').textContent = ficha.prioridad;
  document.getElementById('inc-reportado').textContent = ficha.reportadoPor;
  document.getElementById('inc-personas').textContent = ficha.personas;

  const timelineEl = document.getElementById('inc-timeline');
  timelineEl.innerHTML = '';
  ficha.seguimiento.forEach((paso) => {
    const li = document.createElement('li');
    li.className = 'timeline-item';
    li.innerHTML = `
      <div class="timeline-izq">
        <span class="ring-status ${paso.estado === 'ok' ? 'ring-verde' : 'ring-ambar'}" aria-hidden="true"></span>
        <div class="timeline-texto">
          <strong>${paso.titulo}</strong>
          <span>${paso.desc}</span>
        </div>
      </div>
      <span class="timeline-hora">${paso.hora}</span>
    `;
    timelineEl.appendChild(li);
  });

  if (btnDrawerConfirmarDespacho) {
    if (ficha.despachoConfirmado) {
      btnDrawerConfirmarDespacho.textContent = '✓ Despacho confirmado';
      btnDrawerConfirmarDespacho.classList.remove('boton-navy-solido');
      btnDrawerConfirmarDespacho.classList.add('boton-verde');
    } else {
      btnDrawerConfirmarDespacho.textContent = '🏠 Confirmar despacho';
      btnDrawerConfirmarDespacho.classList.remove('boton-verde');
      btnDrawerConfirmarDespacho.classList.add('boton-navy-solido');
    }
  }

  cerrarTodosLosDrawers();
  if (drawerBackdrop) drawerBackdrop.classList.remove('oculto');
  if (drawerIncidente) drawerIncidente.classList.remove('oculto');
  if (btnCerrarIncidente) btnCerrarIncidente.focus();
}

function renderizarNotificaciones() {
  const pendientes = notificacionesCOE.filter((n) => n.noLeida).length;

  if (badgeCampana) {
    badgeCampana.textContent = String(pendientes);
    badgeCampana.classList.toggle('oculto', pendientes === 0);
  }
  if (btnNotificaciones) {
    btnNotificaciones.setAttribute('aria-label', `Abrir notificaciones, ${pendientes} pendientes`);
  }
  if (contadorPendientesTexto) {
    contadorPendientesTexto.textContent = `${pendientes} pendiente${pendientes === 1 ? '' : 's'}`;
  }

  if (!listaNotificacionesEl) return;
  listaNotificacionesEl.innerHTML = '';

  notificacionesCOE.forEach((notif) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'notif-item';
    btn.innerHTML = `
      <span class="notif-izquierda">
        <span class="notif-icono notif-icono-${notif.tipoIcono}" aria-hidden="true">${notif.simbolo}</span>
        <span class="notif-texto">
          <strong>${notif.titulo}</strong>
          <span>${notif.subtitulo}</span>
        </span>
      </span>
      ${notif.noLeida ? '<span class="notif-punto-azul" aria-label="No leída"></span>' : ''}
    `;

    btn.addEventListener('click', () => {
      notif.noLeida = false;
      renderizarNotificaciones();
      abrirDetalleIncidente(notif.incidenteId);
    });

    listaNotificacionesEl.appendChild(btn);
  });
}

if (btnNotificaciones) {
  btnNotificaciones.addEventListener('click', abrirDrawerNotificaciones);
}
if (btnCerrarNotificaciones) {
  btnCerrarNotificaciones.addEventListener('click', cerrarTodosLosDrawers);
}
if (btnCerrarIncidente) {
  btnCerrarIncidente.addEventListener('click', cerrarTodosLosDrawers);
}
if (drawerBackdrop) {
  drawerBackdrop.addEventListener('click', cerrarTodosLosDrawers);
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') cerrarTodosLosDrawers();
});

if (btnMarcarLeidas) {
  btnMarcarLeidas.addEventListener('click', () => {
    notificacionesCOE.forEach((n) => { n.noLeida = false; });
    renderizarNotificaciones();
  });
}

if (btnDrawerVerMapa) {
  btnDrawerVerMapa.addEventListener('click', () => {
    const idPin = incidenteActualDrawer;
    cerrarTodosLosDrawers();
    seleccionarElementoMapa(idPin);
    const seccionMapa = document.getElementById('mapa');
    if (seccionMapa) seccionMapa.scrollIntoView({ behavior: 'smooth' });
  });
}

if (btnDrawerConfirmarDespacho) {
  btnDrawerConfirmarDespacho.addEventListener('click', () => {
    const ficha = fichasIncidentes[incidenteActualDrawer];
    if (!ficha || ficha.despachoConfirmado) return;

    const ahora = new Date();
    const horaStr = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;

    ficha.despachoConfirmado = true;
    ficha.personas = 'Rescate en curso (confirmado)';
    ficha.seguimiento[ficha.seguimiento.length - 1] = {
      estado: 'ok',
      titulo: 'Despacho confirmado por COE',
      desc: 'Unidad operativa autorizada y en contacto directo.',
      hora: horaStr
    };

    incidentesRegistrados.push({
      id: incidentesRegistrados.length + 1,
      hora: horaStr,
      evento: `Despacho confirmado para ${ficha.titulo}`,
      criticidad: 'Media'
    });
    mostrarHistorialCronologico();
    abrirDetalleIncidente(ficha.codigo);
  });
}

/* ==========================================================================
   4. MANDO TÁCTICO: EQUIPOS DESPLEGADOS E HISTORIAL (HU-046)
   ========================================================================== */
const equiposDesplegados = [
  { unidad: 'Equipo Alfa', especialidad: 'Rescate urbano', asignacion: 'Incidente #042', estado: 'En misión', respuesta: '3 min', badge: 'badge-rojo' },
  { unidad: 'Brigada Bravo', especialidad: 'Atención médica', asignacion: 'Sector Sur', estado: 'En ruta', respuesta: '12 min', badge: 'badge-ambar' },
  { unidad: 'Unidad Cóndor', especialidad: 'Búsqueda y drones', asignacion: 'COE Chosica', estado: 'Disponible', respuesta: 'Lista', badge: 'badge-verde' },
  { unidad: 'Ambulancia 07', especialidad: 'Soporte vital', asignacion: 'Centro San Pedro', estado: 'En misión', respuesta: '4 min', badge: 'badge-rojo' }
];

const incidentesRegistrados = [
  { id: 1, hora: '09:15', evento: 'Alerta temprana activada por sensor de caudal en Quebrada California', criticidad: 'Alta' },
  { id: 2, hora: '09:30', evento: 'Ruta principal bloqueada por deslizamiento (#041)', criticidad: 'Crítica' },
  { id: 3, hora: '10:00', evento: 'Apertura de ruta alterna Jr. Las Lomas confirmada por líder', criticidad: 'Media' },
  { id: 4, hora: '10:45', evento: 'Evacuación preventiva completada hacia Zona Segura A-1', criticidad: 'Baja' }
];

const tbodyEquipos = document.getElementById('tbody-equipos');
const kpiEquiposDetalle = document.getElementById('kpi-equipos-detalle');
const contenedorIncidentes = document.getElementById('lista-incidentes');
const btnExportar = document.getElementById('btn-exportar');

function renderizarEquipos() {
  if (!tbodyEquipos) return;
  tbodyEquipos.innerHTML = '';

  let enMision = 0;
  let disponibles = 0;

  equiposDesplegados.forEach((eq, idx) => {
    if (eq.estado === 'Disponible') disponibles++;
    else enMision++;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${eq.unidad}</strong><span class="unidad-sub">${eq.especialidad}</span></td>
      <td>${eq.asignacion}</td>
      <td><span class="badge-rol ${eq.badge}">${eq.estado}</span></td>
      <td><strong>${eq.respuesta}</strong></td>
      <td><button type="button" class="btn-tabla-accion" data-idx="${idx}">Cambiar estado</button></td>
    `;
    tbodyEquipos.appendChild(tr);
  });

  if (kpiEquiposDetalle) {
    kpiEquiposDetalle.textContent = `${enMision} en misión · ${disponibles} disponible(s)`;
  }

  document.querySelectorAll('.btn-tabla-accion').forEach((btn) => {
    btn.addEventListener('click', () => {
      const eq = equiposDesplegados[Number(btn.dataset.idx)];
      if (eq.estado === 'Disponible') {
        eq.estado = 'En misión';
        eq.respuesta = '5 min';
        eq.badge = 'badge-rojo';
      } else {
        eq.estado = 'Disponible';
        eq.respuesta = 'Lista';
        eq.badge = 'badge-verde';
      }
      renderizarEquipos();
    });
  });
}

function mostrarHistorialCronologico() {
  if (!contenedorIncidentes) return;
  const ordenados = [...incidentesRegistrados].sort((a, b) => a.hora.localeCompare(b.hora));
  contenedorIncidentes.innerHTML = '';

  ordenados.forEach((inc) => {
    const tarjeta = document.createElement('article');
    tarjeta.className = 'tarjeta';
    tarjeta.innerHTML = `
      <span class="badge-rol ${inc.criticidad === 'Crítica' || inc.criticidad === 'Alta' ? 'badge-rojo' : 'badge-azul'}">${inc.hora} · ${inc.criticidad}</span>
      <h3>Registro #${inc.id}</h3>
      <p>${inc.evento}</p>
    `;
    contenedorIncidentes.appendChild(tarjeta);
  });
}

function exportarDatos() {
  let contenidoCSV = 'Hora,Criticidad,Evento\n';
  incidentesRegistrados.forEach((inc) => {
    contenidoCSV += `${inc.hora},${inc.criticidad},"${inc.evento}"\n`;
  });

  const blob = new Blob([contenidoCSV], { type: 'text/csv;charset=utf-8;' });
  const urlTemporal = URL.createObjectURL(blob);
  const enlaceDescarga = document.createElement('a');
  enlaceDescarga.href = urlTemporal;
  enlaceDescarga.setAttribute('download', 'bitacora_coe_via_mesh.csv');
  document.body.appendChild(enlaceDescarga);
  enlaceDescarga.click();
  document.body.removeChild(enlaceDescarga);
  URL.revokeObjectURL(urlTemporal);
}

if (btnExportar) {
  btnExportar.addEventListener('click', exportarDatos);
}

/* ==========================================================================
   5. REPORTE DE ESTADO INTEGRADO CON NOTIFICACIONES Y PANEL TÁCTICO (HU-002)
   ========================================================================== */
const formReporte = document.getElementById('form-reporte');
const panelConfirmacion = document.getElementById('panel-confirmacion');
const btnNuevoReporte = document.getElementById('btn-nuevo-reporte');
const btnVerNotifEnviada = document.getElementById('btn-ver-notificacion-enviada');
const kpiEvacuados = document.getElementById('kpi-evacuados');
const kpiAtrapados = document.getElementById('kpi-atrapados');

if (formReporte && panelConfirmacion && btnNuevoReporte) {
  formReporte.addEventListener('submit', function (e) {
    e.preventDefault();

    const usuario = document.getElementById('correo').value.trim() || 'Residente local';
    const estado = document.getElementById('estado').value;
    const ahora = new Date();
    const horaActual = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
    const esCritico = estado.toLowerCase().includes('rojo');

    // 1. Añadir a bitácora cronológica
    incidentesRegistrados.push({
      id: incidentesRegistrados.length + 1,
      hora: horaActual,
      evento: `Reporte mesh de ${usuario}: ${estado}`,
      criticidad: esCritico ? 'Crítica' : 'Baja'
    });

    // 2. Generar notificación no leída en la campana del header
    notificacionesCOE.unshift({
      idNotif: 'N' + (notificacionesCOE.length + 1),
      incidenteId: esCritico ? '042' : 'A1',
      tipoIcono: esCritico ? 'rojo' : 'verde',
      simbolo: esCritico ? '⚠' : '✓',
      titulo: esCritico ? 'Nuevo reporte de auxilio' : 'Residente reportó evacuación',
      subtitulo: `${usuario} · ${horaActual}`,
      noLeida: true
    });
    renderizarNotificaciones();

    reportes.unshift({ zona: 'Sector Norte · Ladera Alta', origen: 'Residente ' + usuario, tipo: esCritico ? 'Reporte: requiere apoyo' : 'Reporte: a salvo / evacuado', sev: esCritico ? 'Crítica' : 'Media', hora: horaActual, conf: false, dup: 1, inc: esCritico ? '042' : 'A1' });
    pintarReportes();

    // 3. Actualizar KPIs
    if (esCritico && kpiAtrapados) {
      kpiAtrapados.textContent = String(Number(kpiAtrapados.textContent) + 1);
    } else if (kpiEvacuados) {
      const actual = Number(kpiEvacuados.textContent.replace(/,/g, ''));
      kpiEvacuados.textContent = (actual + 1).toLocaleString('en-US');
    }

    mostrarHistorialCronologico();

    formReporte.classList.add('oculto');
    panelConfirmacion.classList.remove('oculto');
  });

  btnNuevoReporte.addEventListener('click', function () {
    formReporte.reset();
    panelConfirmacion.classList.add('oculto');
    formReporte.classList.remove('oculto');
  });

  if (btnVerNotifEnviada) {
    btnVerNotifEnviada.addEventListener('click', abrirDrawerNotificaciones);
  }
}

/* ==========================================================================
   6. RECONOCIMIENTO DE VOZ ACCESIBLE (Web Speech API)
   ========================================================================== */
const btnAbrirVoz = document.getElementById('btn-abrir-voz');
const modalVoz = document.getElementById('modal-voz');
const btnEscuchar = document.getElementById('btn-escuchar');
const btnConfirmarVoz = document.getElementById('btn-confirmar-voz');
const btnCerrarVoz = document.getElementById('btn-cerrar-voz');
const estadoMicrofono = document.getElementById('estado-microfono');
const textoEscuchado = document.getElementById('texto-escuchado');
const selectEstado = document.getElementById('estado');
const checkAcepto = document.getElementById('acepto');

let estadoDetectado = '';
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (btnAbrirVoz && modalVoz) {
  if (!SpeechRecognition) {
    btnAbrirVoz.style.display = 'none';
  } else {
    const reconocimiento = new SpeechRecognition();
    reconocimiento.lang = 'es-PE';
    reconocimiento.interimResults = false;

    btnAbrirVoz.addEventListener('click', () => {
      textoEscuchado.textContent = '...';
      estadoMicrofono.textContent = 'Presiona "Hablar" y di: "Estoy a salvo" o "Necesito ayuda".';
      btnConfirmarVoz.classList.add('oculto');
      modalVoz.showModal();
    });

    btnCerrarVoz.addEventListener('click', () => {
      reconocimiento.stop();
      modalVoz.close();
    });

    btnEscuchar.addEventListener('click', () => {
      estadoMicrofono.textContent = '🔴 Escuchando... Habla ahora.';
      btnConfirmarVoz.classList.add('oculto');
      reconocimiento.start();
    });

    reconocimiento.addEventListener('result', (evento) => {
      const frase = evento.results[0][0].transcript.toLowerCase();
      textoEscuchado.textContent = `"${frase}"`;

      if (frase.includes('salvo') || frase.includes('bien') || frase.includes('evacué')) {
        estadoDetectado = 'Verde: a salvo / evacuado';
        estadoMicrofono.textContent = '✅ Entendido: Reportar que estás A SALVO.';
        btnConfirmarVoz.classList.remove('oculto');
      } else if (frase.includes('ayuda') || frase.includes('apoyo') || frase.includes('atrapado') || frase.includes('peligro')) {
        estadoDetectado = 'Rojo: requiere apoyo (atrapado)';
        estadoMicrofono.textContent = '⚠️ Entendido: Reportar que NECESITAS APOYO.';
        btnConfirmarVoz.classList.remove('oculto');
      } else {
        estadoDetectado = '';
        estadoMicrofono.textContent = '❓ No pude identificar tu estado. Intenta decir "Estoy a salvo" o "Necesito ayuda".';
      }
    });

    reconocimiento.addEventListener('error', () => {
      estadoMicrofono.textContent = '❌ No se escuchó nada o el micrófono está bloqueado. Intenta de nuevo.';
    });

    btnConfirmarVoz.addEventListener('click', () => {
      if (estadoDetectado !== '') {
        selectEstado.value = estadoDetectado;
        checkAcepto.checked = true;
        modalVoz.close();
        selectEstado.focus();
      }
    });
  }
}

/* ==========================================================================
   7. INICIALIZACIÓN AL CARGAR EL DOM
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  renderizarListaMapa('incidentes');
  renderizarEquipos();
  mostrarHistorialCronologico();
  renderizarNotificaciones();
});
/* ==========================================================================
   MEJORAS SEGÚN HISTORIAS DE USUARIO (PDF Cap. III y mockups Cap. IV)
   ========================================================================== */
const $ = (id) => document.getElementById(id);
const hhmm = () => new Date().toTimeString().slice(0, 5);
function guardar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function leer(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
function notificar(titulo, sub, tipo, simbolo) {
  notificacionesCOE.unshift({ idNotif: 'N' + Date.now(), incidenteId: '042', tipoIcono: tipo, simbolo, titulo, subtitulo: sub, noLeida: true });
  renderizarNotificaciones();
}
document.querySelectorAll('[data-cerrar]').forEach((b) => b.addEventListener('click', () => $(b.dataset.cerrar).close()));

/* HU-018 · Alto contraste, guardado local */
const btnContraste = $('btn-contraste');
function aplicarContraste(on) {
  document.body.classList.toggle('alto-contraste', on);
  btnContraste.setAttribute('aria-pressed', String(on));
  guardar('via-contraste', on);
}
btnContraste.addEventListener('click', () => aplicarContraste(!document.body.classList.contains('alto-contraste')));
aplicarContraste(leer('via-contraste', false));

/* HU-016 · Mochila con barra de progreso y guardado local */
const itemsMochila = [...document.querySelectorAll('.lista-mochila input[type=checkbox]')];
function pintarMochila() {
  const pct = Math.round(itemsMochila.filter((i) => i.checked).length / itemsMochila.length * 100);
  $('barra-mochila').style.width = pct + '%';
  $('pct-mochila').textContent = `${pct}% listo · se guarda en tu dispositivo`;
  $('barra-prep-m').setAttribute('aria-valuenow', pct);
  const em = document.querySelector('.estado-mochila'); if (em) em.dataset.ok = String(pct === 100);
  if (typeof pintarPhone === 'function' && window.__ph) pintarPhone();
  guardar('via-mochila', itemsMochila.map((i) => i.checked));
}
const guardada = leer('via-mochila', []);
itemsMochila.forEach((i, n) => { i.checked = !!guardada[n]; i.addEventListener('change', pintarMochila); });
pintarMochila();

/* HU-017 · Probar alarma: simula la alerta 5 s con marca "MODO PRUEBA" */
$('btn-probar-alarma').addEventListener('click', () => {
  const o = $('overlay-prueba'); o.classList.remove('oculto');
  if (navigator.vibrate) navigator.vibrate([300, 150, 300]);
  setTimeout(() => o.classList.add('oculto'), 5000);
});

/* HU-023 · HU-025 · HU-024 · Panel de estado del sector con un toque */
const vecinos = leer('via-vecinos', [
  { n: 'Juan Torres', u: 'Mz. A · Lote 12', e: 'salvo', c: 'Hace 1 min' },
  { n: 'Rosa Mamani', u: 'Mz. B · Lote 08', e: 'camino', c: 'Hace 1 min', v: 'Adulta mayor' },
  { n: 'Pedro Coca', u: 'Ladera Alta', e: 'sin', c: 'Hace 18 min' },
  { n: 'Lucía Flores', u: 'Mz. C · Lote 02', e: 'salvo', c: 'Hace 1 min', v: 'Niño' },
  { n: 'Carmen Quispe', u: 'Cauce Río', e: 'ayuda', c: 'Hace 3 min', v: 'Movilidad reducida' }
]);
const ESTADOS = [['salvo', 'Evacuado', 'on-salvo'], ['camino', 'En camino', 'on-camino'], ['ayuda', 'Requiere apoyo', 'on-ayuda']];
function pintarVecinos() {
  const tb = $('tbody-vecinos'); tb.innerHTML = '';
  [...vecinos].sort(ordenVec).forEach((v, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td><strong>${v.n}</strong>${v.v ? `<span class="vuln">⚑ ${v.v}</span>` : ''}</td><td>${v.u}</td><td><div class="estado-btns"></div></td><td class="nota">${v.c}</td>`;
    ESTADOS.forEach(([k, txt, cls]) => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'est' + (v.e === k ? ' ' + cls : ''); b.textContent = txt; b.setAttribute('aria-pressed', v.e === k);
      b.addEventListener('click', () => {
        v.e = k; v.c = 'Ahora'; guardar('via-vecinos', vecinos); pintarVecinos();
        reportarVecino(v, k);
      });
      tr.querySelector('.estado-btns').appendChild(b);
    });
    tb.appendChild(tr);
  });
  const c = (k) => vecinos.filter((v) => v.e === k).length;
  $('v-total').textContent = vecinos.length; $('v-salvo').textContent = c('salvo'); $('v-camino').textContent = c('camino');
  $('v-sin').textContent = c('sin') + c('ayuda');
  $('v-pct').textContent = Math.round(c('salvo') / vecinos.length * 100) + '% de la comunidad';
  if (typeof actualizarResumen === 'function') actualizarResumen();
}
pintarVecinos();

/* HU-044 · Centros con semáforo; el centro lleno queda excluido de derivaciones */
const centros = [
  { n: 'Colegio San Martín', d: 'Refugio temporal · 1.2 km', o: 38, cap: 250, t: 'Central activo' },
  { n: 'Posta Médica Norte', d: 'Atención médica · 2.6 km', o: 74, cap: 60, t: 'Central activo' },
  { n: 'Estadio Municipal', d: 'Refugio y alimentos · 3.1 km', o: 52, cap: 400, t: 'Central activo' },
  { n: 'Hospital Chosica', d: 'Emergencias · 4.8 km', o: 96, cap: 120, t: 'Central activo' }
];
const sem = (o) => o >= 90 ? ['rojo', 'r', 'Lleno'] : o >= 70 ? ['ambar', 'a', 'Limitado'] : ['verde', 'v', 'Disponible'];
$('grid-centros').innerHTML = centros.map((c, i) => { const [s, k, t] = sem(c.o); return `<article class="centro-card">
  <div class="centro-top"><span class="sem sem-${s}">${c.o}% ocupado · ${t}</span><span class="nota">Hace 2 min</span></div>
  <h3>${c.n}</h3><p class="nota">${c.d}</p>
  <div class="barra-prep"><span class="${k}" style="width:${c.o}%"></span></div><p class="nota">${100 - c.o}% disponible</p>
  <button type="button" class="boton boton-secundario" data-centro="${i}">↱ Ver ruta y detalles</button></article>`; }).join('');
let centroSel = 0;
document.querySelectorAll('[data-centro]').forEach((b) => b.addEventListener('click', () => {
  centroSel = +b.dataset.centro; const c = centros[centroSel], lleno = c.o >= 90;
  $('t-centro').textContent = c.n;
  $('d-centro').textContent = `${c.d}. Capacidad ${c.cap} personas · ${c.o}% ocupado · Contacto: ${c.t}.` + (lleno ? ' Centro lleno: excluido de sugerencias de derivación.' : '');
  $('btn-derivar').disabled = lleno; $('modal-centro').showModal();
}));
$('btn-derivar').addEventListener('click', () => {
  const c = centros[centroSel]; $('modal-centro').close();
  notificar('Derivación coordinada', `${c.n} · ${hhmm()}`, 'verde', '✓');
  incidentesRegistrados.push({ id: incidentesRegistrados.length + 1, hora: hhmm(), evento: `Derivación coordinada hacia ${c.n}`, criticidad: 'Media' }); mostrarHistorialCronologico();
});

/* HU-043 · Crear alerta (chips) → transmisión mesh con contador → confirmación */
$('btn-crear-alerta').addEventListener('click', () => $('modal-alerta').showModal());
const sel = () => [...document.querySelectorAll('#modal-alerta .chip.activo')].map((c) => c.textContent);
document.querySelectorAll('#modal-alerta .chips').forEach((g) => g.addEventListener('click', (e) => {
  const c = e.target.closest('.chip'); if (!c) return;
  g.querySelectorAll('.chip').forEach((x) => x.classList.remove('activo')); c.classList.add('activo');
  const [t, z, u] = sel(); $('msg-alerta').textContent = `${u === 'Peligro Inminente' ? 'Evacuación inmediata requerida' : 'Precaución'}: ${t.toLowerCase()} en ${z}.`;
}));
$('btn-difundir').addEventListener('click', () => {
  $('modal-alerta').close(); const m = $('modal-transmision'); m.showModal();
  const btn = $('btn-completar'); btn.disabled = true; let n = 0;
  const t = setInterval(() => {
    n++; $('cont-vecinos').textContent = n; $('barra-trans').style.width = Math.round(n / 24 * 100) + '%';
    if (n >= 24) { clearInterval(t); btn.disabled = false; }
  }, 120);
});
$('btn-completar').addEventListener('click', () => {
  const [t, z] = sel(); $('modal-transmision').close(); $('modal-exito').showModal();
  notificar('Alerta oficial difundida', `${t} · ${z} · 24 vecinos · ${hhmm()}`, 'ambar', '((o))');
  incidentesRegistrados.push({ id: incidentesRegistrados.length + 1, hora: hhmm(), evento: `Alerta ${t} en ${z} difundida por red mesh (24 vecinos)`, criticidad: 'Crítica' }); mostrarHistorialCronologico();
});

/* ==========================================================================
   ESPACIO DE TRABAJO POR ROL: Residente · Líder · Autoridad
   ========================================================================== */
const ROLES = {
  residente: { n: 'Andrea López', s: 'Residente · Sector Norte', i: 'AL', v: [['app-residente', 'Mi app VÍA', '⌂'], ['orientador', 'Orientador de riesgo', '◎'], ['mochila', 'Mochila', '▣'], ['reporte', 'Reportar estado', '✎'], ['recursos', 'Video y guía', '▶']] },
  lider: { n: 'Miguel Chávez', s: 'Líder · Sector Norte', i: 'MC', v: [['resumen', 'Resumen del sector', '▦'], ['mapa', 'Mapa vecinal', '⌖'], ['vecinos', 'Mis vecinos', '☺'], ['balizas', 'Balizas de auxilio', '◉'], ['canal', 'Canal oficial', '◈'], ['centros', 'Zonas seguras', '⛨'], ['reporte', 'Reporte al COE', '✎']] },
  autoridad: { n: 'Cmdte. R. Salas', s: 'Autoridad · COE Chosica', i: 'RS', v: [['historial', 'Panel de mando', '▦'], ['mapa', 'Mapa operativo', '⌖'], ['centros', 'Centros de atención', '✚'], ['reportes', 'Reportes recibidos', '✎']] }
};
let rolActual = leer('via-rol', 'residente'), vistaActual = 'inicio';
const todasVistas = () => [...document.querySelectorAll('main > section')];

function irA(id) {
  if (id === 'reporte' && rolActual === 'autoridad') id = 'reportes';
  const destino = id === 'como-funciona' ? 'inicio' : id;
  vistaActual = destino;
  todasVistas().forEach((s) => { s.hidden = !(s.id === destino || (destino === 'inicio' && s.id === 'como-funciona')); });
  document.querySelectorAll('#nav-lateral button').forEach((b) => b.setAttribute('aria-current', b.dataset.vista === destino ? 'page' : 'false'));
  window.scrollTo({ top: 0 }); if (typeof actualizarRL === 'function') { actualizarRL(); pintarBalizas(); }
}
function pintarNav() {
  const nav = $('nav-lateral'); nav.innerHTML = '';
  [['inicio', 'Conoce VÍA', 'ⓘ'], ...ROLES[rolActual].v].forEach(([id, txt, ic]) => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.vista = id;
    b.innerHTML = `<span aria-hidden="true">${ic}</span>${txt}`; b.addEventListener('click', () => irA(id)); nav.appendChild(b);
  });
}
function setRol(r, vista) {
  rolActual = r; guardar('via-rol', r); const d = ROLES[r];
  document.querySelectorAll('.switch-rol button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.rol === r)));
  $('nombre-rol').textContent = d.n; $('sub-rol').textContent = d.s; $('avatar-rol').textContent = d.i;
  $('rol-texto').textContent = `Estás ingresando como ${d.s.split(' · ')[0].toLowerCase()} del Sector Norte.`;
  document.querySelectorAll('[data-solo]').forEach((el) => { el.hidden = !el.dataset.solo.split(' ').includes(r); });
  pintarNav(); irA(vista || 'inicio');
}
document.querySelectorAll('.switch-rol button').forEach((b) => b.addEventListener('click', () => setRol(b.dataset.rol)));
$('btn-ir-panel').addEventListener('click', () => irA(ROLES[rolActual].v[0][0]));
document.querySelectorAll('[data-ir]').forEach((b) => b.addEventListener('click', () => irA(b.dataset.ir)));
document.addEventListener('click', (e) => {            // enlaces internos antiguos (#mapa, #reporte…) respetan el rol
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const id = a.getAttribute('href').slice(1), vid = id === 'como-funciona' ? 'inicio' : id;
  if (!document.querySelector('main > section#' + CSS.escape(vid))) return;
  e.preventDefault();
  const ok = vid === 'inicio' || ROLES[rolActual].v.some((x) => x[0] === vid);
  if (ok) irA(vid); else setRol(Object.keys(ROLES).find((r) => ROLES[r].v.some((x) => x[0] === vid)), vid);
});

/* HU-025 · Resumen del sector (Líder): KPIs, prioridad y mini mapa */
function actualizarResumen() {
  const c = (k) => vecinos.filter((v) => v.e === k).length;
  $('rs-total').textContent = vecinos.length; $('rs-salvo').textContent = c('salvo'); $('rs-camino').textContent = c('camino'); $('rs-sin').textContent = c('sin') + c('ayuda');
  $('rs-pct').textContent = Math.round(c('salvo') / vecinos.length * 100) + '% de la comunidad';
  const txt = { camino: ['En camino', 'c-camino'], sin: ['Sin respuesta', 'badge-rojo'], ayuda: ['Necesita ayuda', 'badge-rojo'] };
  $('lista-prioridad').innerHTML = vecinos.filter((v) => v.e !== 'salvo').map((v) => `<div class="prio-item"><span><strong>${v.n}</strong><small>${v.u}</small></span><span class="badge-rol ${txt[v.e][1]}">${txt[v.e][0]}</span></div>`).join('') || '<p class="nota">Todos los vecinos están a salvo.</p>';
}
const lienzo = $('lienzo-mapa');
if (lienzo) { lienzo.insertAdjacentHTML('afterbegin', svgMapa({})); const cl = lienzo.cloneNode(true); cl.removeAttribute('id'); cl.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id')); $('mini-mapa').appendChild(cl); }
actualizarResumen();

/* ==========================================================================
   AUDIO / VIBRACIÓN / VOZ (simulados en navegador)
   ========================================================================== */
let _ac;
function tono(f, d, v = 0.35) { try { _ac = _ac || new (window.AudioContext || window.webkitAudioContext)(); const o = _ac.createOscillator(), g = _ac.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(_ac.destination); o.start(); o.stop(_ac.currentTime + d / 1000); } catch (e) {} }
function sirena(ms) { let n = 0; const t = setInterval(() => { tono(n++ % 2 ? 660 : 880, 260); if (n * 300 >= ms) clearInterval(t); }, 300); }
const vibra = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
function hablar(t) { try { if (!ph.voz || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'es-PE'; speechSynthesis.speak(u); } catch (e) {} }
$('btn-probar-alarma').addEventListener('click', () => sirena(5000));

/* ==========================================================================
   MAPA SVG BIEN FORMADO: calles, manzanas, quebrada, bloqueo y ruta (HU-004 · 008 · 010)
   ========================================================================== */
function svgMapa(o = {}) {
  const xs = [40, 120, 296, 424, 528, 680, 780], ys = [200, 235, 340, 420, 490];
  let b = '';
  for (let i = 0; i < xs.length - 1; i++) for (let j = 1; j < ys.length - 1; j++) b += `<rect x="${xs[i] + 12}" y="${ys[j] + 12}" width="${xs[i + 1] - xs[i] - 24}" height="${ys[j + 1] - ys[j] - 24}" rx="6" fill="#1b2030"/>`;
  const calles = xs.map((x) => `<line x1="${x}" y1="190" x2="${x}" y2="500" />`).join('') + ys.map((y) => `<line x1="0" y1="${y}" x2="800" y2="${y}" />`).join('');
  const T = (x, y, t, c, s = 11) => `<text x="${x}" y="${y}" fill="${c}" font-size="${s}" font-family="Arial,sans-serif" font-weight="bold">${t}</text>`;
  const ruta = o.bloq
    ? `<path d="M296 420 L296 340 L528 340" fill="none" stroke="#34C759" stroke-width="6" opacity=".25"/><path d="M296 420 L120 420 L120 235" fill="none" stroke="#0b2a14" stroke-width="16" stroke-linejoin="round"/><path d="M296 420 L120 420 L120 235" fill="none" stroke="#34C759" stroke-width="8" stroke-linejoin="round" marker-end="url(#fl)"/><path class="ruta-anim" d="M296 420 L120 420 L120 235" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`
    : `<path d="M296 420 L296 340 L528 340" fill="none" stroke="#0b2a14" stroke-width="16" stroke-linejoin="round"/><path d="M296 420 L296 340 L528 340" fill="none" stroke="#34C759" stroke-width="8" stroke-linejoin="round" marker-end="url(#fl)"/><path class="ruta-anim" d="M296 420 L296 340 L528 340" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`;
  const pins = o.pins ? `<circle cx="528" cy="340" r="17" fill="#34C759" stroke="#fff" stroke-width="3"/>${T(517, 345, 'A-1', '#052e16', 12)}<circle cx="120" cy="235" r="17" fill="${o.bloq ? '#34C759' : '#3A3A3C'}" stroke="#fff" stroke-width="3"/>${T(109, 240, 'A-2', o.bloq ? '#052e16' : '#fff', 12)}<circle cx="424" cy="235" r="14" fill="#FF3B30" stroke="#fff" stroke-width="3"/>${T(418, 240, '✕', '#fff', 14)}` : '';
  const tu = o.tu ? `<circle cx="296" cy="420" r="16" fill="#2F6BFF" opacity=".3"><animate attributeName="r" values="12;24;12" dur="1.6s" repeatCount="indefinite"/></circle><circle cx="296" cy="420" r="8" fill="#2F6BFF" stroke="#fff" stroke-width="3"/>${T(310, 445, 'TÚ', '#93c5fd', 12)}` : '';
  return `<svg class="mapa-svg-fondo" viewBox="0 0 800 500" role="img" aria-label="Plano de Chosica: quebrada California, vía principal bloqueada en rojo y ruta de evacuación en verde hacia la zona segura">
  <defs><marker id="fl" markerUnits="userSpaceOnUse" markerWidth="22" markerHeight="22" refX="11" refY="11" orient="auto"><path d="M2 3 L20 11 L2 19 z" fill="#fff"/></marker></defs>
  <rect width="800" height="500" fill="#071126"/>${b}
  <path d="M-10 140 Q200 190 400 140 T810 165" fill="none" stroke="#0d3b7a" stroke-width="20" stroke-linecap="round"/><path d="M-10 140 Q200 190 400 140 T810 165" fill="none" stroke="#3b82f6" stroke-width="3" stroke-dasharray="10 8" opacity=".8"/>
  <g stroke="#2b3144" stroke-width="14" stroke-linecap="round">${calles}</g>
  <path d="M296 280 L296 235 L560 235" fill="none" stroke="#FF3B30" stroke-width="5" stroke-dasharray="9 7" stroke-linecap="round"/>
  ${ruta}${pins}${tu}
  ${T(470, 120, 'QUEBRADA CALIFORNIA', '#60a5fa')}${T(330, 328, 'JR. LAS LOMAS', '#34C759')}${T(470, 226, 'TRAMO BLOQUEADO', '#FF8A80')}${T(560, 456, 'AV. PRINCIPAL', '#8E8E93', 10)}
  </svg>`;
}

/* ==========================================================================
   REPORTES RECIBIDOS · Autoridad (HU-037 consolidación · HU-038 validación cruzada)
   ========================================================================== */
const reportes = [
  { zona: 'Sector Norte · Ladera Alta', origen: 'Líder Miguel Chávez', tipo: 'Familia aislada en ladera', sev: 'Crítica', hora: '10:42', conf: true, dup: 2, inc: '042' },
  { zona: 'Sector Norte · Ladera Alta', origen: 'Residente P. Coca', tipo: 'Baliza P2P: sin respuesta', sev: 'Alta', hora: '10:31', conf: false, dup: 1, inc: '042' },
  { zona: 'Sector Sur · Jr. Las Lomas', origen: 'Brigada Bravo', tipo: 'Vía bloqueada por deslizamiento', sev: 'Alta', hora: '10:36', conf: true, dup: 3, inc: '041' },
  { zona: 'Cauce Río', origen: 'Residente C. Quispe', tipo: 'Baliza P2P: necesita ayuda', sev: 'Crítica', hora: '10:47', conf: false, dup: 1, inc: '042' },
  { zona: 'Quebrada California', origen: 'Sensor comunitario', tipo: 'Caudal elevado al 82%', sev: 'Media', hora: '10:30', conf: false, dup: 1, inc: '042' },
  { zona: 'Parque Central · A-1', origen: 'Líder Rosa Mendoza', tipo: 'Evacuación completada (48 familias)', sev: 'Media', hora: '10:45', conf: true, dup: 1, inc: 'A1' }
];
const RANK = { Crítica: 0, Alta: 1, Media: 2 }, SEVCLS = { Crítica: 'badge-rojo', Alta: 'badge-ambar', Media: 'badge-azul' };
let filtroRep = 'todos';
function pintarReportes() {
  const lista = reportes.filter((r) => filtroRep === 'todos' || (filtroRep === 'conf') === r.conf);
  $('rp-total').textContent = reportes.length; $('rp-conf').textContent = reportes.filter((r) => r.conf).length;
  $('rp-sin').textContent = reportes.filter((r) => !r.conf).length; $('rp-dup').textContent = reportes.reduce((a, r) => a + r.dup - 1, 0);
  const zonas = {}; lista.forEach((r) => (zonas[r.zona] = zonas[r.zona] || []).push(r));
  const orden = Object.entries(zonas).map(([z, rs]) => [z, rs.sort((a, b) => (b.conf - a.conf) || (RANK[a.sev] - RANK[b.sev]) || b.hora.localeCompare(a.hora))]).sort((a, b) => Math.min(...a[1].map((r) => RANK[r.sev])) - Math.min(...b[1].map((r) => RANK[r.sev])));
  $('panel-reportes').innerHTML = orden.map(([z, rs]) => `<article class="rep-zona"><header><h3>${z}</h3><span class="nota">${rs.length} reporte${rs.length > 1 ? 's' : ''} · último ${rs.map((r) => r.hora).sort().pop()}</span></header>${rs.map((r) => `<div class="rep-fila"><span class="badge-rol ${SEVCLS[r.sev]}">${r.sev}</span><div class="rep-info"><strong>${r.tipo}</strong><small>${r.origen} · ${r.hora}${r.dup > 1 ? ` · ${r.dup} reportes unificados` : ''}</small></div><span class="sem ${r.conf ? 'sem-verde' : 'sem-ambar'}">${r.conf ? 'Confirmada' : 'Sin confirmar'}</span><div class="rep-acc">${r.conf ? '' : `<button type="button" class="btn-tabla-accion" data-conf="${reportes.indexOf(r)}">Confirmar</button>`}<button type="button" class="btn-tabla-accion" data-det="${r.inc}">Ver detalle</button></div></div>`).join('')}</article>`).join('') || '<p class="nota">No hay reportes con este filtro.</p>';
}
$('panel-reportes').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.det) return abrirDetalleIncidente(b.dataset.det);
  if (b.dataset.conf) { const r = reportes[+b.dataset.conf]; r.conf = true; notificar('Emergencia confirmada', `${r.tipo} · ${r.zona} · ${hhmm()}`, 'verde', '✓'); incidentesRegistrados.push({ id: incidentesRegistrados.length + 1, hora: hhmm(), evento: `Validación cruzada: ${r.tipo} (${r.zona}) confirmada`, criticidad: r.sev === 'Crítica' ? 'Crítica' : 'Media' }); mostrarHistorialCronologico(); pintarReportes(); }
});
document.querySelectorAll('#filtro-reportes .tab-mapa').forEach((t) => t.addEventListener('click', () => {
  document.querySelectorAll('#filtro-reportes .tab-mapa').forEach((x) => { x.classList.toggle('activo', x === t); x.setAttribute('aria-selected', String(x === t)); });
  filtroRep = t.dataset.f; pintarReportes();
}));
pintarReportes();
$('btn-sync-reportes').addEventListener('click', () => {
  reportes.unshift({ zona: 'Sector Sur · Jr. Las Lomas', origen: 'Líder Rosa Mendoza', tipo: 'Persona atrapada (baliza recibida)', sev: 'Crítica', hora: hhmm(), conf: false, dup: 1, inc: '042' });
  notificar('Paquete mesh sincronizado', `1 reporte nuevo · ${hhmm()}`, 'ambar', '((o))'); pintarReportes();
});

/* ==========================================================================
   RESIDENTE COMO PÁGINA WEB (HU-001 · 002 · 003 · 004 · 005 · 006 · 007 · 009 · 012 · 013 · 014 · 018 · 020)
   ========================================================================== */
const familia = [['Carlos López', 'Papá', 'salvo', 'Hace 1 min'], ['María López', 'Mamá', 'camino', 'Hace 2 min'], ['Lucía López', 'Hermana', 'sin', 'Sin datos recientes']];
const perm = { 'Bluetooth': true, 'Ubicación (GPS)': true, 'Notificaciones prioritarias': true, 'No Molestar (omitir)': false };
const ph = { red: 0, p: 'inicio', dist: 312, bloq: false, wrong: false, voz: true, silbato: false, msg: '', dest: 'A-1 · Parque Central', alt: 42, t: null };
window.__ph = true;
const emergencia = () => ['alerta', 'ruta-e', 'salvo'].includes(ph.p);
const dirDeg = () => (ph.bloq ? (ph.dist > 150 ? 270 : 0) : (ph.dist > 232 ? 0 : 90));
const dirTxt = () => ({ 0: 'Sigue recto', 90: 'Gira a la derecha', 270: 'Gira a la izquierda' }[dirDeg()]);
const chip = (e) => e === 'salvo' ? '<span class="ph-chip c-salvo">● A salvo</span>' : e === 'camino' ? '<span class="ph-chip c-camino">● En camino</span>' : '<span class="ph-chip c-camino">● Sin confirmar</span>';
function resetRuta() { Object.assign(ph, { dist: 312, bloq: false, wrong: false, dest: 'A-1 · Parque Central', alt: 42 }); }
function detenerSilbato() { clearInterval(ph.t); ph.silbato = false; }
function irPhone(p) { ph.p = p; if (p === 'alerta') { alertaVigente = true; sirena(3000); vibra([500, 200, 500, 200, 500]); } pintarPhone(); }
function pintarPhone() {
  const S = $('ph-pantalla'), T = $('ph-tabs'), listos = itemsMochila.filter((i) => i.checked).length, pct = Math.round(listos / itemsMochila.length * 100);
  const aviso = ph.msg ? `<p class="aviso" role="status">${ph.msg}</p>` : '';
  const tile = (k, t, s, a = 'data-ph') => `<button type="button" class="ph-tile" ${a}="${k}"><b>${t}</b><span>${s}</span></button>`;
  const pant = {
    inicio: `<div class="ph-top"><div><span class="ph-sm">Buenos días,</span><h3 class="ph-h1">Andrea López</h3></div><button type="button" class="ph-chip ${REDS[ph.red][0]}" data-ph="red" title="Toca para simular cambio de red">${REDS[ph.red][1]}</button></div>
      <div class="ph-grid2"><div class="ph-card ph-onix"><span class="ph-sm w">ESTADO DE TU ZONA</span><div class="ph-h1">● Sin alertas</div><span class="ph-sm w">MESH ACTIVA · Sector Norte</span></div>
      <div class="ph-card"><div class="ph-fila"><b>Mochila lista</b><b class="texto-verde">${pct}%</b></div><div class="barra-prep"><span style="width:${pct}%"></span></div><button type="button" class="link-boton" data-ir-v="mochila">Revisar mochila ›</button></div></div>
      <button type="button" class="ph-btn ph-rojo ph-largo" data-ph="alerta">⚠ Simular alerta activa</button>
      <div class="ph-grid">${tile('familia', 'Mi familia', '3 registrados')}${tile('ruta', 'Zona segura', 'A 320 metros')}${tile('mochila', 'Mochila', `${listos} de ${itemsMochila.length} listos`, 'data-ir-v')}${tile('prueba', 'Probar alarma', 'Simulacro de 5 s')}</div>
      ${anuncios.length ? `<div class="ph-card"><span class="ph-chip c-salvo">✔ INFORMACIÓN OFICIAL</span><p>${esc(anuncios[0].t)}</p><span class="ph-sm">${anuncios[0].h}</span></div>` : ''}<h4 class="ph-sub">Emergencia</h4><div class="ph-grid"><button type="button" class="ph-btn ph-rojo" data-ph="auxilio">🆘 Necesito ayuda</button><button type="button" class="ph-btn ph-negro" data-ph="atrapada">Persona atrapada</button><button type="button" class="ph-btn ph-ambar" data-ph="silbato">${ph.silbato ? '🔔 Sonando · mantén 2 s para detener' : '🔔 Silbato'}</button></div>${aviso}`,
    alerta: `<span class="ph-chip" style="background:#FF3B30;align-self:flex-end">ALERTA ACTIVA · MODO PRUEBA</span><div style="text-align:center;margin:auto 0"><div class="icono-alerta" style="margin:0 auto 1rem">⚠</div><span class="ph-sm w">PELIGRO INMINENTE</span><h2 class="ph-h1" style="font-size:2.6rem">HUAICO EN TU ZONA</h2><p class="ph-sm w">Evacúa hacia zona alta. No cruces quebradas ni cauces.</p><p><b>Parque Central</b> · 320 metros</p></div><button type="button" class="ph-btn ph-rojo ph-largo" data-ph="ruta-e">➜ INICIAR EVACUACIÓN</button>`,
    'ruta-e': `<div class="ev-grid"><div class="ev-main"><span class="ph-chip ${REDS[ph.red][0]}" style="align-self:flex-start">${REDS[ph.red][1]}</span><span class="ph-sm w">RUTA RECOMENDADA · ${ph.dest}</span><div class="ev-flecha" style="transform:rotate(${dirDeg()}deg)" aria-hidden="true">⬆</div><h2 class="ph-h1">${dirTxt()}</h2><p class="ph-sm w"><b style="font-size:1.6rem;color:#fff">${ph.dist} m</b> · ${Math.max(1, Math.round(ph.dist / 65))} min a pie · +${ph.alt} m de altitud · sin internet</p>${ph.wrong ? '<div class="ev-warn" role="alert">⚠ Vas en dirección contraria. Corrige tu ruta.</div>' : ''}${ph.bloq ? '<p class="ph-chip c-salvo">● Ruta alterna activa · bloqueo difundido por mesh</p>' : ''}
      <div class="ev-acc"><button type="button" class="ph-btn ph-verde" data-ph="avanzar">▶ Simular avance (−80 m)</button><button type="button" class="ph-btn ph-gris" data-ph="desvio">↩ Giro equivocado</button><button type="button" class="ph-btn ph-ambar" data-ph="bloq" ${ph.bloq ? 'disabled' : ''}>⛔ Ruta bloqueada</button><button type="button" class="ph-btn ph-gris" data-ph="silbato">${ph.silbato ? '🔔 Sonando · mantén 2 s' : '🔔 Silbato'}</button><button type="button" class="ph-btn ph-gris" data-ph="voz">${ph.voz ? '🔊 Voz activada' : '🔇 Voz silenciada'}</button><button type="button" class="ph-btn ph-rojo" data-ph="auxilio">🆘 Necesito ayuda</button><button type="button" class="ph-btn ph-gris" data-ph="inicio">■ Terminar simulacro</button></div>${aviso}</div>
      <div class="ev-map"><div class="mapa-tactico">${svgMapa({ bloq: ph.bloq, pins: true, tu: true })}</div><p class="ph-sm w">Mapa precargado · GPS sin conexión</p></div></div>`,
    salvo: `<div style="text-align:center;margin-top:1rem"><div class="check-verde" style="margin:0 auto .6rem;background:var(--green-600);color:#fff">✓</div><span class="ph-sm w">DESTINO ALCANZADO</span><h2 class="ph-h1" style="font-size:2.4rem">Has llegado a la Zona Segura</h2></div><div class="ph-card ph-onix"><span class="ph-sm w">CONFIRMA TU ESTADO</span><div class="ph-grid" style="margin-top:.6rem"><button type="button" class="ph-btn ph-verde" data-ph="confirmar">Estoy a salvo</button><button type="button" class="ph-btn ph-gris" data-ph="ayuda">Necesito ayuda</button></div></div>${familia.map((f) => `<div class="ph-card ph-onix ph-fila"><span>${f[0]} · ${f[1]}</span>${chip(f[2])}</div>`).join('')}`,
    ruta: `<div class="ph-top"><div><span class="ph-sm">Navegación conectada</span><h3 class="ph-h1">Mapa de emergencia</h3></div><span class="ph-chip c-salvo">● GPS · Mapa offline disponible</span></div><div class="mapa-tactico">${svgMapa({ bloq: ph.bloq, pins: true, tu: true })}</div><div class="ph-grid2"><div class="ph-card ph-onix"><span class="ph-sm w">RUTA RECOMENDADA</span><div class="ph-h1" style="font-size:1.4rem">${ph.dest}</div><span class="ph-sm w">${ph.dist} m · ${Math.max(1, Math.round(ph.dist / 65))} min · +${ph.alt} m · evita quebradas y cauces</span></div><button type="button" class="ph-btn ph-rojo" data-ph="ruta-e" style="align-self:stretch">➜ Iniciar evacuación</button></div><p class="nota">Verde: ruta segura · Rojo: tramo bloqueado · Azul: tu ubicación.</p>`,
    familia: `<div class="ph-top"><div><span class="ph-sm">Red de confianza · sincronizado por Bluetooth/Wi-Fi Direct</span><h3 class="ph-h1">Mi familia</h3></div></div><div class="ph-grid">${familia.map((f) => `<div class="ph-card"><div class="ph-fila"><b>${f[0]}</b>${chip(f[2])}</div><span class="ph-sm">${f[1]} · ${f[3]}</span><div class="ph-grid" style="margin-top:.5rem"><button type="button" class="ph-tile" data-llamar="${f[0]}" style="min-height:44px"><b>Llamar</b></button><button type="button" class="ph-tile" data-llamar="${f[0]}" style="min-height:44px"><b>Mensaje</b></button></div></div>`).join('')}</div>`,
    perfil: `<div class="ph-card ph-onix"><h3 class="ph-h1" style="font-size:1.4rem">Andrea López</h3><span class="ph-sm w">Residente · Sector Norte · PERFIL VERIFICADO</span></div><h4 class="ph-sub">Permisos críticos (HU-020)</h4><div class="ph-grid">${Object.entries(perm).map(([k, v]) => `<div class="ph-card ph-fila"><b>${k}</b><button type="button" class="est ${v ? 'on-salvo' : 'on-ayuda'}" data-perm="${k}">${v ? 'Activo' : 'Inactivo · activar'}</button></div>`).join('')}</div><button type="button" class="ph-btn ph-negro" data-ph="contraste">◐ Alto contraste: ${document.body.classList.contains('alto-contraste') ? 'activo' : 'desactivado'}</button>`
  };
  S.className = 'ph-pantalla' + (ph.p === 'alerta' ? ' ph-alerta' : ph.p === 'ruta-e' ? ' ph-ruta' : ph.p === 'salvo' ? ' ph-salvo' : '');
  S.innerHTML = pant[ph.p] || pant.inicio;
  T.hidden = emergencia();
  T.innerHTML = [['inicio', 'Inicio', '⌂'], ['ruta', 'Mapa y ruta', '⌖'], ['familia', 'Familia', '☺'], ['perfil', 'Perfil y permisos', '●']].map(([k, t, i]) => `<button type="button" data-ph="${k}" class="${ph.p === k ? 'on' : ''}"><span aria-hidden="true">${i}</span> ${t}</button>`).join('');
}
function enviarEstado(titulo, tipo, sev, icono, color) {
  notificar(titulo, `Andrea López · ${hhmm()}`, color, icono);
  incidentesRegistrados.push({ id: incidentesRegistrados.length + 1, hora: hhmm(), evento: `${tipo} (Andrea López)`, criticidad: sev === 'Crítica' ? 'Crítica' : 'Baja' }); mostrarHistorialCronologico();
  reportes.unshift({ zona: 'Sector Norte · Ladera Alta', origen: 'Residente Andrea López', tipo, sev, hora: hhmm(), conf: false, dup: 1, inc: '042' }); pintarReportes();
}
let _hold;
$('phone').addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-ph="silbato"]'); if (b && ph.silbato) _hold = setTimeout(() => { detenerSilbato(); ph.msg = 'Silbato detenido.'; pintarPhone(); }, 2000); });
document.addEventListener('pointerup', () => clearTimeout(_hold));
$('phone').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.irV) return irA(b.dataset.irV);
  if (b.dataset.llamar) { b.firstElementChild.textContent = 'Contactando…'; return; }
  if (b.dataset.perm) { perm[b.dataset.perm] = !perm[b.dataset.perm]; return pintarPhone(); }
  const k = b.dataset.ph; if (!k) return; ph.msg = '';
  if (k === 'red') { ph.red = (ph.red + 1) % 3; ph.msg = ['Internet caído: Red local activa con 18 dispositivos.', 'Buscando red local…', 'Sin dispositivos VÍA a tu alcance.'][ph.red]; return pintarPhone(); }
  if (k === 'inicio') { resetRuta(); detenerSilbato(); alertaVigente = false; }
  if (k === 'prueba') return $('btn-probar-alarma').click();
  if (k === 'contraste') { aplicarContraste(!document.body.classList.contains('alto-contraste')); return pintarPhone(); }
  if (k === 'ruta-e') { resetRuta(); vibra(0); hablar('Evacuación iniciada'); }
  if (k === 'avanzar') { ph.wrong = false; ph.dist = Math.max(0, ph.dist - 80); vibra(120); if (ph.dist <= 10) { hablar('Zona segura alcanzada'); vibra([200, 100, 200]); return irPhone('salvo'); } hablar(dirTxt()); return pintarPhone(); }
  if (k === 'desvio') { ph.wrong = true; vibra(900); hablar('Dirección incorrecta'); return pintarPhone(); }
  if (k === 'bloq') { ph.bloq = true; ph.wrong = false; ph.dist = 410; ph.dest = 'A-2 · Colegio San Martín (zona alta)'; ph.alt = 68; ph.msg = 'Ruta recalculada hacia el siguiente punto más alto. Bloqueo transmitido por red mesh.'; notificar('Ruta bloqueada reportada', `Andrea López · Jr. Las Lomas · ${hhmm()}`, 'ambar', '↱'); incidentesRegistrados.push({ id: incidentesRegistrados.length + 1, hora: hhmm(), evento: 'Residente reportó ruta bloqueada en Jr. Las Lomas; ruta alterna hacia A-2', criticidad: 'Media' }); mostrarHistorialCronologico(); hablar('Nueva ruta calculada'); return pintarPhone(); }
  if (k === 'voz') { ph.voz = !ph.voz; if (!ph.voz && window.speechSynthesis) speechSynthesis.cancel(); return pintarPhone(); }
  if (k === 'auxilio') { vibra([300, 100, 300]); ph.msg = `Baliza activada · ${COORD.lat.toFixed(4)}, ${COORD.lng.toFixed(4)} (${COORD.real ? 'GPS' : 'simulado'}) · bajo consumo: repite cada 10 s por mesh.`; balizas.unshift({ n: 'Andrea López', d: 35, t: Date.now() }); enviarEstado('Residente necesita ayuda', 'Baliza P2P: necesita ayuda', 'Crítica', '⚠', 'rojo'); return pintarPhone(); }
  if (k === 'atrapada') { ph.msg = `Reporte guardado en el dispositivo (${COORD.lat.toFixed(4)}, ${COORD.lng.toFixed(4)}) y se propaga al detectar un dispositivo VÍA.`; try { const q = JSON.parse(localStorage.getItem('via-cola') || '[]'); q.push({ c: COORD, h: hhmm() }); localStorage.setItem('via-cola', JSON.stringify(q)); } catch (e) {} enviarEstado('Persona atrapada reportada', 'Persona atrapada (ubicación aproximada GPS)', 'Crítica', '⚠', 'rojo'); return pintarPhone(); }
  if (k === 'silbato') { if (!ph.silbato) { ph.silbato = true; ph.t = setInterval(() => tono(2800, 350, 0.5), 700); ph.msg = 'Silbato sonando. Mantén presionado 2 segundos para detenerlo.'; } return pintarPhone(); }
  if (k === 'confirmar') { detenerSilbato(); familia.forEach((f) => { f[2] = 'salvo'; f[3] = 'Ahora · Evacuado'; }); alertaVigente = false; enviarEstado('Residente a salvo', 'Confirmó “Estoy a salvo” en zona segura', 'Media', '✓', 'verde'); resetRuta(); ph.msg = 'Tu familia se actualizó a «Evacuado» y el líder de tu sector recibió la confirmación.'; return irPhone('inicio'); }
  if (k === 'ayuda') { enviarEstado('Residente necesita ayuda', 'Pide ayuda en zona segura', 'Alta', '⚠', 'rojo'); resetRuta(); ph.msg = 'Pedido de ayuda enviado al líder y al COE.'; return irPhone('inicio'); }
  irPhone(k);
});
pintarPhone();
setRol(rolActual);

/* ==========================================================================
   CORRECCIONES POR HU CORE
   ========================================================================== */
/* HU-021 · Sirena digital local (Líder) */
$('btn-sirena').addEventListener('click', () => { sirena(4000); vibra([400, 200, 400]); notificar('Sirena digital activada', `24 dispositivos alcanzados · ${hhmm()}`, 'rojo', '📣'); toast('📣 Sirena enviada por la red local: 24 dispositivos la recibieron'); });

/* HU-011 · Apertura directa en modo evacuación */
$('btn-reabrir').addEventListener('click', () => {
  const t0 = performance.now();
  if (alertaVigente) { irPhone('alerta'); toast(`Alerta activa: modo evacuación abierto en ${((performance.now() - t0) / 1000).toFixed(1)} s, sin menús`); }
  else { ph.p = 'inicio'; pintarPhone(); toast('Sin alerta activa: pantalla de inicio estándar'); }
});
$('btn-completar').addEventListener('click', () => { alertaVigente = true; });

/* HU-028 · Balizas de vecinos */
function pintarBalizas() {
  const el = $('lista-balizas'); if (!el) return;
  el.innerHTML = [...balizas].sort((a, b) => a.d - b.d).map((b) => `<div class="prio-item"><span><strong>${esc(b.n)}</strong><small>a ${b.d} m · última señal hace ${Math.max(0, Math.round((Date.now() - b.t) / 60000))} min</small></span><span class="badge-rol badge-rojo">Baliza P2P</span></div>`).join('') || '<p class="nota">Sin balizas activas.</p>';
}
$('btn-baliza-sim').addEventListener('click', () => {
  const n = ['Luis Rojas', 'Ana Paredes', 'Mario Vega'][balizas.length % 3];
  balizas.push({ n, d: 60 + Math.round(Math.random() * 400), t: Date.now() }); tono(1200, 300); vibra([200, 100, 200]);
  notificar('Nueva baliza recibida', `${n} · ${hhmm()}`, 'rojo', '((o))'); toast(`Aviso: nueva baliza de ${n}`); pintarBalizas();
});

/* HU-029 · Reporte consolidado del líder al COE (Pendiente → Enviado → Entregado) */
function actualizarRL() {
  const c = (k) => vecinos.filter((v) => v.e === k).length;
  if (!$('rl-evac')) return;
  $('rl-evac').textContent = c('salvo'); $('rl-apoyo').textContent = c('ayuda'); $('rl-pend').textContent = vecinos.length - c('salvo') - c('ayuda'); $('rl-bal').textContent = balizas.length;
}
$('btn-rl-enviar').addEventListener('click', () => {
  const b = $('btn-rl-enviar'), st = $('rl-estado'); actualizarRL();
  const nec = [...document.querySelectorAll('[name=nec]:checked')].map((i) => i.value).join(', ') || 'sin necesidades';
  const ev = +$('rl-evac').textContent, ap = +$('rl-apoyo').textContent, ba = +$('rl-bal').textContent;
  b.disabled = true; st.textContent = '● Pendiente (guardado en el dispositivo)';
  setTimeout(() => { st.textContent = '● Enviado por saltos de nodo'; }, 1200);
  setTimeout(() => {
    st.textContent = '✔ Entregado al COE'; b.disabled = false;
    reportes.unshift({ zona: 'Sector Norte · Reporte consolidado', origen: 'Líder Miguel Chávez', tipo: `${ev} evacuados · ${ap} requieren apoyo · ${ba} balizas · ${nec}`, sev: ap > 0 ? 'Crítica' : 'Media', hora: hhmm(), conf: true, dup: 1, inc: ap > 0 ? '042' : 'A1' });
    pintarReportes(); notificar('Reporte consolidado recibido', `Líder Miguel Chávez · ${hhmm()}`, 'verde', '✓');
    incidentesRegistrados.push({ id: incidentesRegistrados.length + 1, hora: hhmm(), evento: `Reporte consolidado del Sector Norte entregado al COE (${ev} evacuados, ${ap} requieren apoyo)`, criticidad: ap > 0 ? 'Alta' : 'Baja' }); mostrarHistorialCronologico();
    toast('Reporte entregado al COE');
  }, 2600);
});

/* HU-026 · Canal oficial de anuncios (solo líder validado) */
const an = $('an-texto'), cnt = $('an-cont');
an.addEventListener('input', () => { cnt.textContent = `${an.value.length}/140`; });
document.querySelectorAll('[data-tpl]').forEach((b) => b.addEventListener('click', () => { an.value = b.dataset.tpl.slice(0, 140); an.dispatchEvent(new Event('input')); }));
function pintarAnuncios() { $('feed-anuncios').innerHTML = anuncios.map((a) => `<div class="prio-item"><span><strong>${esc(a.t)}</strong><small>${a.h} · Líder Miguel Chávez</small></span><span class="badge-rol badge-azul">✔ INFORMACIÓN OFICIAL</span></div>`).join('') || '<p class="nota">Aún no hay anuncios.</p>'; }
$('btn-an-enviar').addEventListener('click', () => {
  if (rolActual !== 'lider') return toast('Solo un líder validado puede emitir anuncios.');
  const t = an.value.trim(); if (!t) return toast('Escribe un anuncio o elige una plantilla.');
  anuncios.unshift({ t: t.slice(0, 140), h: hhmm() }); an.value = ''; cnt.textContent = '0/140'; pintarAnuncios(); pintarPhone();
  notificar('Anuncio oficial emitido', t.slice(0, 60), 'verde', '📢'); toast('Anuncio enviado por la red local con sello «Información Oficial»');
});
pintarAnuncios();

/* HU-022 · Retransmisión automática sin duplicar */
let nOf = 0, ultOf = null; const retrans = new Set();
const logOf = (h) => $('log-of').insertAdjacentHTML('afterbegin', `<div class="prio-item"><span>${h}</span></div>`);
$('btn-of-recibir').addEventListener('click', () => { nOf++; ultOf = 'AL-' + nOf; retrans.add(ultOf); sirena(1500); vibra([300, 100, 300]); logOf(`<strong>Alerta oficial ${ultOf} recibida</strong><br><small>Peligro Inminente · ${hhmm()} · retransmitida a 12 dispositivos VÍA · «Alerta propagada»</small>`); toast('Alerta propagada a los dispositivos cercanos'); });
$('btn-of-repetir').addEventListener('click', () => { if (!ultOf) return toast('Primero recibe una alerta oficial.'); logOf(`<strong>${ultOf} recibida de nuevo</strong><br><small>Ya fue retransmitida: se ignora para no duplicar.</small>`); });

/* HU-042 · Zonas de calor y máximo 5 alertas críticas */
function pintarCriticas() {
  const el = $('criticas'); if (!el) return;
  const lista = reportes.filter((r) => r.sev !== 'Media').sort((a, b) => RANK[a.sev] - RANK[b.sev] || b.hora.localeCompare(a.hora));
  const fila = (r) => `<button type="button" class="item-mapa-btn" data-crit="${reportes.indexOf(r)}"><span class="item-mapa-info"><span class="badge-rol ${SEVCLS[r.sev]}">${r.sev}</span><span class="item-mapa-texto"><strong>${esc(r.tipo)}</strong><span>${esc(r.zona)} · ${r.hora}</span></span></span><span>›</span></button>`;
  el.innerHTML = lista.slice(0, 5).map(fila).join('') + (lista.length > 5 ? `<details><summary>+${lista.length - 5} alertas más (colapsadas)</summary>${lista.slice(5).map(fila).join('')}</details>` : '');
  const z = {}; reportes.forEach((r) => { if (r.sev !== 'Media') z[r.zona] = (z[r.zona] || 0) + 1; });
  const mx = Math.max(1, ...Object.values(z));
  $('calor').innerHTML = Object.entries(z).sort((a, b) => b[1] - a[1]).map(([n, c]) => `<div class="calor-fila"><span>${esc(n)}</span><div class="calor-barra"><i style="width:${c / mx * 100}%;opacity:${(.35 + .65 * c / mx).toFixed(2)}"></i></div><b>${c}</b></div>`).join('');
}
$('criticas').addEventListener('click', (e) => { const b = e.target.closest('[data-crit]'); if (!b) return; const r = reportes[+b.dataset.crit]; toast(`📍 ${r.zona} · ${r.tipo} · ${r.hora}`); });
const _pr = pintarReportes; pintarReportes = function () { _pr(); pintarCriticas(); };
pintarCriticas(); pintarBalizas(); actualizarRL();

/* HU-030 / HU-039 · Confirmar o descartar bloqueo; el tramo pasa a transitable */
detallePinBox.addEventListener('click', (e) => {
  const b = e.target.closest('[data-bq]'); if (!b) return;
  const it = datosMapaOperativo.find((d) => d.id === window._itemMapa); if (!it) return;
  if (b.dataset.bq === 'no') {
    it.libre = true; it.titulo = 'Tramo liberado · ' + it.titulo; it.detalle = 'Vía despejada y verificada por el líder.';
    document.querySelectorAll(`.pin-mapa[data-id="${it.id}"]`).forEach((p) => { p.classList.remove('pin-rojo'); p.classList.add('pin-verde'); });
    notificar('Bloqueo descartado: tramo transitable', `${it.ubicacion} · ${hhmm()} · propagado por la red`, 'verde', '✓'); toast('Tramo marcado en verde y propagado');
  } else toast('Bloqueo confirmado y difundido por mesh');
  renderizarListaMapa('bloqueos'); seleccionarElementoMapa(it.id);
});
