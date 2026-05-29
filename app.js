// =====================================================
// CampusLocker — app.js (Fases 1‑4)
// =====================================================

// ---- Constantes ----
const DEMO_USER            = 'estudiante';
const DEMO_PASS            = '1234';
const SESSION_KEY          = 'campuslocker_session';
const RESERVAS_ACTIVAS_KEY = 'campuslocker_activas';
const HISTORIAL_KEY        = 'campuslocker_historial';
const TOTAL_CASILLEROS     = 20;

// Casilleros base siempre ocupados (demo de otros usuarios)
// Cada entrada tiene horarios para mostrar dentro del casillero
const OCUPADOS_BASE = [
  { num: 3,  horarios: [{ inicio: '08:00', fin: '12:00' }] },
  { num: 5,  horarios: [{ inicio: '10:00', fin: '18:00' }] },
  { num: 8,  horarios: [{ inicio: '07:00', fin: '09:00' }, { inicio: '14:00', fin: '16:00' }] },
];

const TARJETA_PRUEBA = { nombre: 'Ana García López', numero: '4242 4242 4242 4242', exp: '12/28', cvv: '123' };

const HISTORIAL_SEED = [
  { id: 'seed-1', casillero: 2,  codigo: 'AC-841', fechaInicio: '2025-05-10', horaInicio: '09:00', fechaFin: '2025-05-10', horaFin: '13:00', totalHoras: 4,  costo: 2,  pagadoEn: new Date('2025-05-10T08:55:00').getTime() },
  { id: 'seed-2', casillero: 7,  codigo: 'BX-274', fechaInicio: '2025-05-20', horaInicio: '14:00', fechaFin: '2025-05-21', horaFin: '14:00', totalHoras: 24, costo: 12, pagadoEn: new Date('2025-05-20T13:50:00').getTime() },
];

// ---- Estado global ----
// Filtro de disponibilidad
let filtro = { inicio: null, fin: null };

// Casilleros seleccionados en la grilla: Set de números
let seleccionados = new Set();

// Datos de horario por casillero seleccionado: { [num]: { fechaInicio, horaInicio, fechaFin, horaFin, costo } }
let horariosPorCasillero = {};

// Índice del casillero activo en el modal
let modalIndice = 0;

// Lista de casilleros pendientes de pagar (array de objetos completos)
let reservasPendientes = [];

// ---- DOM ----
const screenLogin     = document.getElementById('screen-login');
const screenDashboard = document.getElementById('screen-dashboard');
const screenPago      = document.getElementById('screen-pago');
const inputUser       = document.getElementById('input-user');
const inputPass       = document.getElementById('input-pass');
const btnLogin        = document.getElementById('btn-login');
const btnTogglePass   = document.getElementById('btn-toggle-pass');
const loginError      = document.getElementById('login-error');
const clockEl         = document.getElementById('js-clock');
const dashGreeting    = document.getElementById('dash-greeting');

const navItems             = document.querySelectorAll('.bottom-nav__item');
const tabReservar          = document.getElementById('tab-reservar');
const tabMisCasilleros     = document.getElementById('tab-miscasilleros');
const tabHistorial         = document.getElementById('tab-historial');
const tabPerfil            = document.getElementById('tab-perfil');
const misCasillerosContent = document.getElementById('mis-casilleros-content');
const historialContent     = document.getElementById('historial-content');

// Filtro
const filtroDtInicio = document.getElementById('filtro-fecha-inicio');
const filtroDtFin    = document.getElementById('filtro-fecha-fin');
const filtroError    = document.getElementById('filtro-error');

// Grilla y barra
const lockerGrid   = document.getElementById('locker-grid');
const procederBar  = document.getElementById('proceder-bar');
const procederCount = document.getElementById('proceder-count');
const btnProceder  = document.getElementById('btn-proceder');

// Modal horarios
const modalHorarios    = document.getElementById('modal-horarios');
const modalClose       = document.getElementById('modal-close');
const modalPrev        = document.getElementById('modal-prev');
const modalNext        = document.getElementById('modal-next');
const modalLockerLabel = document.getElementById('modal-locker-label');
const modalNavCounter  = document.getElementById('modal-nav-counter');
const modalRangeHint   = document.getElementById('modal-range-hint');
const modalFechaInicio = document.getElementById('modal-fecha-inicio');
const modalHoraInicio  = document.getElementById('modal-hora-inicio');
const modalFechaFin    = document.getElementById('modal-fecha-fin');
const modalHoraFin     = document.getElementById('modal-hora-fin');
const modalRangeError  = document.getElementById('modal-range-error');
const modalDuracion    = document.getElementById('modal-duracion');
const modalSubtotal    = document.getElementById('modal-subtotal');
const modalTotalCount  = document.getElementById('modal-total-count');
const modalTotalPlural = document.getElementById('modal-total-plural');
const modalTotalValue  = document.getElementById('modal-total-value');
const btnModalPagar    = document.getElementById('btn-modal-pagar');

// Pago
const pagoResumen   = document.getElementById('pago-resumen');
const btnBackPago   = document.getElementById('btn-back-pago');
const chkTestCard   = document.getElementById('chk-test-card');
const inputCardName = document.getElementById('input-card-name');
const inputCardNum  = document.getElementById('input-card-number');
const inputCardExp  = document.getElementById('input-card-exp');
const inputCardCvv  = document.getElementById('input-card-cvv');
const pagoError     = document.getElementById('pago-error');
const btnPagar      = document.getElementById('btn-pagar');

// Éxito
const successOverlay  = document.getElementById('success-overlay');
const successSubtitle = document.getElementById('success-subtitle');
const successCodes    = document.getElementById('success-codes');
const btnSuccessOk    = document.getElementById('btn-success-ok');

// =====================================================
// Reloj
// =====================================================
function actualizarReloj() {
  const a = new Date();
  clockEl.textContent = `${String(a.getHours()).padStart(2,'0')}:${String(a.getMinutes()).padStart(2,'0')}`;
}
actualizarReloj();
setInterval(actualizarReloj, 30_000);

// =====================================================
// Helpers de fecha / hora
// =====================================================
function formatoHora(date) {
  return `${String(date.getHours()).padStart(2,'0')}:${String(date.getMinutes()).padStart(2,'0')}`;
}
function formatoFecha(date) {
  return date.toISOString().split('T')[0];
}
function parsearDt(fecha, hora) {
  if (!fecha || !hora) return null;
  return new Date(`${fecha}T${hora}:00`);
}
function parsearDtLocal(dtLocalStr) {
  // "2025-05-29T14:00" → Date local
  if (!dtLocalStr) return null;
  return new Date(dtLocalStr);
}
function textosDuracion(totalMin) {
  const dias  = Math.floor(totalMin / 1440);
  const horas = Math.floor((totalMin % 1440) / 60);
  const mins  = totalMin % 60;
  const p = [];
  if (dias)  p.push(`${dias} ${dias === 1 ? 'día' : 'días'}`);
  if (horas) p.push(`${horas} ${horas === 1 ? 'hora' : 'horas'}`);
  if (mins)  p.push(`${mins} min`);
  return p.length ? p.join(' ') : '0 min';
}
function formatearFechaCorta(fechaStr) {
  const [y, m, d] = fechaStr.split('-');
  const meses = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
  return `${d} ${meses[parseInt(m)-1]} ${y}`;
}
function tiempoRestante(fechaFinStr, horaFinStr) {
  const fin = parsearDt(fechaFinStr, horaFinStr);
  const diff = fin - new Date();
  if (diff <= 0) return 'Vencido';
  return textosDuracion(Math.floor(diff / 60000));
}
function calcularCosto(totalHoras) {
  return Math.ceil(totalHoras / 2);
}
// Formatea datetime-local value desde Date
function dtLocalValue(date) {
  const f = formatoFecha(date);
  const h = formatoHora(date);
  return `${f}T${h}`;
}

// =====================================================
// Saludo
// =====================================================
function saludoDelDia() {
  const h = new Date().getHours();
  if (h < 12) return 'Buenos días,';
  if (h < 19) return 'Buenas tardes,';
  return 'Buenas noches,';
}

// =====================================================
// localStorage
// =====================================================
function guardarSesion() { localStorage.setItem(SESSION_KEY, JSON.stringify({ usuario: DEMO_USER, timestamp: Date.now() })); }
function eliminarSesion() { localStorage.removeItem(SESSION_KEY); }
function haySesionActiva() { try { return Boolean(JSON.parse(localStorage.getItem(SESSION_KEY))?.usuario); } catch { return false; } }
function cargarActivas()   { try { return JSON.parse(localStorage.getItem(RESERVAS_ACTIVAS_KEY)) || []; } catch { return []; } }
function guardarActivas(l) { localStorage.setItem(RESERVAS_ACTIVAS_KEY, JSON.stringify(l)); }
function cargarHistorial() { try { return JSON.parse(localStorage.getItem(HISTORIAL_KEY)) || null; } catch { return null; } }
function guardarHistorial(l) { localStorage.setItem(HISTORIAL_KEY, JSON.stringify(l)); }

function inicializarSeed() {
  if (cargarHistorial() === null) guardarHistorial(HISTORIAL_SEED);
}

// =====================================================
// Código alfanumérico
// =====================================================
function generarCodigo() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  return `${L[Math.floor(Math.random()*L.length)]}${L[Math.floor(Math.random()*L.length)]}-${String(Math.floor(Math.random()*900)+100)}`;
}

// =====================================================
// Casilleros ocupados (base + activos del usuario)
// =====================================================
function numerosOcupados() {
  const activos = cargarActivas().map(r => r.casillero);
  return [...new Set([...OCUPADOS_BASE.map(o => o.num), ...activos])];
}

// Devuelve array de { inicio, fin } strings "HH:MM" para un casillero
function horariosOcupadosDe(num) {
  // De la base estática
  const base = OCUPADOS_BASE.find(o => o.num === num);
  const lista = base ? [...base.horarios] : [];
  // De reservas activas propias
  cargarActivas().forEach(r => {
    if (r.casillero === num) {
      lista.push({ inicio: r.horaInicio, fin: r.horaFin });
    }
  });
  return lista;
}

// =====================================================
// Pantallas
// =====================================================
function mostrarScreen(nombre) {
  [screenLogin, screenDashboard, screenPago].forEach(s => s.classList.add('screen--hidden'));
  if (nombre === 'login')     screenLogin.classList.remove('screen--hidden');
  if (nombre === 'dashboard') screenDashboard.classList.remove('screen--hidden');
  if (nombre === 'pago')      screenPago.classList.remove('screen--hidden');
}

function mostrarDashboard() {
  mostrarScreen('dashboard');
  dashGreeting.textContent = saludoDelDia();
  inicializarFiltro();
}
function mostrarLogin() {
  mostrarScreen('login');
  inputUser.value = inputPass.value = '';
  loginError.textContent = '';
}

// =====================================================
// LOGIN
// =====================================================
function intentarLogin() {
  const u = inputUser.value.trim(), p = inputPass.value;
  btnLogin.classList.add('btn--loading'); btnLogin.textContent = ''; loginError.textContent = '';
  setTimeout(() => {
    btnLogin.classList.remove('btn--loading'); btnLogin.textContent = 'Iniciar sesión';
    if (u === DEMO_USER && p === DEMO_PASS) { guardarSesion(); mostrarDashboard(); }
    else {
      loginError.textContent = 'Usuario o contraseña incorrectos.';
      inputPass.classList.add('shake');
      inputPass.addEventListener('animationend', () => inputPass.classList.remove('shake'), { once: true });
      inputPass.value = ''; inputPass.focus();
    }
  }, 600);
}
btnLogin.addEventListener('click', intentarLogin);
[inputUser, inputPass].forEach(c => c.addEventListener('keydown', e => e.key === 'Enter' && intentarLogin()));

btnTogglePass.addEventListener('click', () => {
  const show = inputPass.type === 'password';
  inputPass.type = show ? 'text' : 'password';
  btnTogglePass.innerHTML = show
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
});

// =====================================================
// TABS
// =====================================================
const tabPanels = { reservar: tabReservar, miscasilleros: tabMisCasilleros, historial: tabHistorial, perfil: tabPerfil };

function activarTab(id) {
  Object.values(tabPanels).forEach(p => p.classList.add('tab-panel--hidden'));
  const panel = tabPanels[id];
  if (panel) { panel.classList.remove('tab-panel--hidden'); panel.style.animation='none'; panel.offsetHeight; panel.style.animation=''; }
  navItems.forEach(btn => btn.classList.toggle('bottom-nav__item--active', btn.dataset.tab === id));
  if (id === 'miscasilleros') renderizarMisCasilleros();
  if (id === 'historial')     renderizarHistorial();
}
navItems.forEach(btn => btn.addEventListener('click', () => activarTab(btn.dataset.tab)));

// ---- Botones del tab de perfil ----

// Cerrar sesión
document.getElementById('btn-logout').addEventListener('click', () => {
  eliminarSesion();
  seleccionados.clear();
  mostrarLogin();
});

// Reiniciar datos guardados
document.getElementById('btn-reset-datos').addEventListener('click', () => {
  if (!confirm('¿Reiniciar todos los datos? Se eliminarán reservas activas e historial.')) return;
  localStorage.removeItem(RESERVAS_ACTIVAS_KEY);
  localStorage.removeItem(HISTORIAL_KEY);
  inicializarSeed();
  seleccionados.clear();
  horariosPorCasillero = {};
  renderizarCasilleros();
  actualizarProcederBar();
  // Feedback visual breve
  const btn = document.getElementById('btn-reset-datos');
  const textoOriginal = btn.innerHTML;
  btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><polyline points="20 6 9 17 4 12"/></svg> Datos reiniciados`;
  btn.style.background = '#d1fae5'; btn.style.color = '#065f46'; btn.style.borderColor = '#6ee7b7';
  setTimeout(() => { btn.innerHTML = textoOriginal; btn.style = ''; }, 2000);
});

// =====================================================
// FILTRO DE DISPONIBILIDAD
// =====================================================
function inicializarFiltro() {
  const ahora = new Date();
  // Redondear a la hora actual (sin minutos)
  ahora.setMinutes(0, 0, 0);
  const fin24 = new Date(ahora.getTime() + 24 * 3600 * 1000);

  filtroDtInicio.value = dtLocalValue(ahora);
  filtroDtFin.value    = dtLocalValue(fin24);
  filtroDtInicio.min   = dtLocalValue(ahora);

  filtro.inicio = ahora;
  filtro.fin    = fin24;

  seleccionados.clear();
  horariosPorCasillero = {};
  actualizarProcederBar();
  renderizarCasilleros();
}

function aplicarFiltro() {
  const ini = parsearDtLocal(filtroDtInicio.value);
  const fin = parsearDtLocal(filtroDtFin.value);
  filtroError.textContent = '';

  if (!ini || !fin) return;
  if (fin <= ini) {
    filtroError.textContent = 'La fecha de fin debe ser posterior al inicio.';
    return;
  }

  filtro.inicio = ini;
  filtro.fin    = fin;

  // Limpiar selección al cambiar filtro
  seleccionados.clear();
  horariosPorCasillero = {};
  actualizarProcederBar();
  renderizarCasilleros();
}

[filtroDtInicio, filtroDtFin].forEach(inp => {
  inp.addEventListener('change', aplicarFiltro);
  inp.addEventListener('input',  aplicarFiltro);
});

// =====================================================
// CUADRÍCULA DE CASILLEROS
// =====================================================
function renderizarCasilleros() {
  const ocupados = numerosOcupados();
  lockerGrid.innerHTML = '';

  for (let i = 1; i <= TOTAL_CASILLEROS; i++) {
    const estaOcupado    = ocupados.includes(i);
    const estaSeleccionado = seleccionados.has(i);
    const horarios       = horariosOcupadosDe(i);

    const celda = document.createElement('button');
    celda.className = 'locker-cell';

    // Número
    const numEl = document.createElement('span');
    numEl.className = 'locker-num';
    numEl.textContent = String(i).padStart(2, '0');
    celda.appendChild(numEl);

    // Franja de horario (solo si tiene horarios y está ocupado o es conocido)
    if (horarios.length > 0) {
      const sch = document.createElement('span');
      sch.className = 'locker-schedule';
      // Mostrar solo el primer horario abreviado
      const h = horarios[0];
      sch.textContent = `${h.inicio}–${h.fin}`;
      if (horarios.length > 1) sch.textContent += ` +${horarios.length - 1}`;
      celda.appendChild(sch);
    }

    celda.setAttribute('aria-label', `Casillero ${i}${estaOcupado ? ', ocupado' : ', libre'}`);

    if (estaOcupado) {
      celda.classList.add('locker-cell--taken');
      celda.disabled = true;
    } else if (estaSeleccionado) {
      celda.classList.add('locker-cell--selected');
      celda.addEventListener('click', () => toggleCasillero(i));
    } else {
      celda.addEventListener('click', () => toggleCasillero(i));
    }

    lockerGrid.appendChild(celda);
  }
}

function toggleCasillero(num) {
  if (seleccionados.has(num)) {
    seleccionados.delete(num);
    delete horariosPorCasillero[num];
  } else {
    seleccionados.add(num);
    // Pre-cargar con los valores del filtro como defaults
    horariosPorCasillero[num] = {
      fechaInicio: formatoFecha(filtro.inicio),
      horaInicio:  formatoHora(filtro.inicio),
      fechaFin:    formatoFecha(filtro.fin),
      horaFin:     formatoHora(filtro.fin),
      costo:       calcularCosto((filtro.fin - filtro.inicio) / 3600000),
    };
  }
  actualizarProcederBar();
  renderizarCasilleros();
}

function actualizarProcederBar() {
  const n = seleccionados.size;
  if (n === 0) {
    procederBar.style.display = 'none';
  } else {
    procederBar.style.display = 'flex';
    procederCount.textContent = `${n} casillero${n > 1 ? 's' : ''} seleccionado${n > 1 ? 's' : ''}`;
  }
}

// =====================================================
// BOTÓN PROCEDER → abrir modal de horarios
// =====================================================
btnProceder.addEventListener('click', () => {
  if (!seleccionados.size) return;
  modalIndice = 0;
  abrirModalHorarios();
});

// =====================================================
// MODAL DE HORARIOS
// =====================================================
function abrirModalHorarios() {
  actualizarModalHint();
  renderizarModalCasillero();
  actualizarTotalModal();
  modalHorarios.classList.add('modal-overlay--visible');
  modalHorarios.setAttribute('aria-hidden', 'false');
}

function cerrarModalHorarios() {
  modalHorarios.classList.remove('modal-overlay--visible');
  modalHorarios.setAttribute('aria-hidden', 'true');
}

modalClose.addEventListener('click', cerrarModalHorarios);

// Cerrar al tocar el fondo
modalHorarios.addEventListener('click', e => {
  if (e.target === modalHorarios) cerrarModalHorarios();
});

function actualizarModalHint() {
  const ini = filtro.inicio, fin = filtro.fin;
  const fmt = d => `${formatarFechaCorta2(d)} ${formatoHora(d)}`;
  modalRangeHint.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
    Rango: ${fmt(ini)} → ${fmt(fin)}`;
}

function formatarFechaCorta2(date) {
  const meses = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
  return `${date.getDate()} ${meses[date.getMonth()]}`;
}

// Lista ordenada de casilleros seleccionados
function listaCasilleros() {
  return [...seleccionados].sort((a, b) => a - b);
}

function renderizarModalCasillero() {
  const lista = listaCasilleros();
  const num   = lista[modalIndice];
  const total = lista.length;

  modalLockerLabel.textContent = `Casillero #${String(num).padStart(2,'0')}`;
  modalNavCounter.textContent  = `${modalIndice + 1} / ${total}`;
  modalPrev.disabled = modalIndice === 0;
  modalNext.disabled = modalIndice === total - 1;

  // Cargar valores guardados para este casillero
  const datos = horariosPorCasillero[num];
  modalFechaInicio.value = datos.fechaInicio;
  modalHoraInicio.value  = datos.horaInicio;
  modalFechaFin.value    = datos.fechaFin;
  modalHoraFin.value     = datos.horaFin;

  // Límites: dentro del filtro
  modalFechaInicio.min = formatoFecha(filtro.inicio);
  modalFechaInicio.max = formatoFecha(filtro.fin);
  modalFechaFin.min    = formatoFecha(filtro.inicio);
  modalFechaFin.max    = formatoFecha(filtro.fin);

  modalRangeError.textContent = '';
  calcularModalResumen();
}

// Guardar inputs del casillero actual al navegar
function guardarDatosModalActual() {
  const lista = listaCasilleros();
  const num   = lista[modalIndice];
  horariosPorCasillero[num] = {
    ...horariosPorCasillero[num],
    fechaInicio: modalFechaInicio.value,
    horaInicio:  modalHoraInicio.value,
    fechaFin:    modalFechaFin.value,
    horaFin:     modalHoraFin.value,
    costo:       horariosPorCasillero[num].costo, // se actualiza en calcularModalResumen
  };
}

function calcularModalResumen() {
  const ini = parsearDt(modalFechaInicio.value, modalHoraInicio.value);
  const fin = parsearDt(modalFechaFin.value,    modalHoraFin.value);
  modalRangeError.textContent = '';

  if (!ini || !fin) { modalDuracion.textContent = '—'; modalSubtotal.textContent = '—'; return; }

  // Validar que esté dentro del rango del filtro
  if (ini < filtro.inicio || fin > filtro.fin) {
    modalRangeError.textContent = 'El horario debe estar dentro del rango de disponibilidad.';
    modalDuracion.textContent = '—'; modalSubtotal.textContent = '—';
    return;
  }
  if (fin <= ini) {
    modalRangeError.textContent = 'La hora de fin debe ser posterior al inicio.';
    modalDuracion.textContent = '—'; modalSubtotal.textContent = '—';
    return;
  }

  const diffMin  = Math.floor((fin - ini) / 60000);
  const totalH   = (fin - ini) / 3600000;
  const costo    = calcularCosto(totalH);

  // Persistir costo en el objeto
  const lista = listaCasilleros();
  const num   = lista[modalIndice];
  if (horariosPorCasillero[num]) horariosPorCasillero[num].costo = costo;

  modalDuracion.textContent  = textosDuracion(diffMin);
  modalSubtotal.textContent  = `$${costo.toFixed(2)}`;

  actualizarTotalModal();
}

function actualizarTotalModal() {
  const total = Object.values(horariosPorCasillero).reduce((s, d) => s + (d.costo || 0), 0);
  const n = seleccionados.size;
  modalTotalCount.textContent  = n;
  modalTotalPlural.textContent = n > 1 ? 's' : '';
  modalTotalValue.textContent  = `$${total.toFixed(2)}`;
}

// Eventos del formulario del modal
[modalFechaInicio, modalHoraInicio, modalFechaFin, modalHoraFin].forEach(inp => {
  inp.addEventListener('change', () => { guardarDatosModalActual(); calcularModalResumen(); });
  inp.addEventListener('input',  () => { guardarDatosModalActual(); calcularModalResumen(); });
});

// Navegación flechas
modalPrev.addEventListener('click', () => {
  if (modalIndice > 0) { guardarDatosModalActual(); modalIndice--; renderizarModalCasillero(); }
});
modalNext.addEventListener('click', () => {
  if (modalIndice < listaCasilleros().length - 1) { guardarDatosModalActual(); modalIndice++; renderizarModalCasillero(); }
});

// =====================================================
// MODAL → IR AL PAGO
// =====================================================
btnModalPagar.addEventListener('click', () => {
  guardarDatosModalActual();
  // Validar que todos los casilleros tengan horario válido
  let hayError = false;
  for (const num of listaCasilleros()) {
    const d = horariosPorCasillero[num];
    const ini = parsearDt(d.fechaInicio, d.horaInicio);
    const fin = parsearDt(d.fechaFin,    d.horaFin);
    if (!ini || !fin || fin <= ini) {
      // Navegar al casillero con error
      modalIndice = listaCasilleros().indexOf(num);
      renderizarModalCasillero();
      modalRangeError.textContent = 'Corrige el horario antes de continuar.';
      hayError = true;
      break;
    }
  }
  if (hayError) return;

  // Construir lista de reservas pendientes
  reservasPendientes = listaCasilleros().map(num => {
    const d = horariosPorCasillero[num];
    return { casillero: num, ...d };
  });

  cerrarModalHorarios();
  renderizarResumenPago();
  resetFormularioPago();
  mostrarScreen('pago');
});

// =====================================================
// PANTALLA DE PAGO
// =====================================================
function renderizarResumenPago() {
  const n = reservasPendientes.length;
  const total = reservasPendientes.reduce((s, r) => s + r.costo, 0);

  const filasCasilleros = reservasPendientes.map(r => {
    const ini = parsearDt(r.fechaInicio, r.horaInicio);
    const fin = parsearDt(r.fechaFin,    r.horaFin);
    const diffMin = Math.floor((fin - ini) / 60000);
    return `
    <div class="resumen-row">
      <div class="resumen-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
      </div>
      <div class="resumen-texts">
        <span class="resumen-label">Casillero #${String(r.casillero).padStart(2,'0')}</span>
        <span class="resumen-value">${formatearFechaCorta(r.fechaInicio)} ${r.horaInicio} → ${r.horaFin} &nbsp;·&nbsp; ${textosDuracion(diffMin)}</span>
      </div>
    </div>`;
  }).join('');

  pagoResumen.innerHTML = `
    <h3 class="section-card__title" style="margin-bottom:14px">Resumen (${n} casillero${n > 1 ? 's' : ''})</h3>
    ${filasCasilleros}
    <div class="resumen-divider"></div>
    <div class="resumen-total">
      <span class="resumen-total-label">Total a pagar</span>
      <span class="resumen-total-value">$${total.toFixed(2)}</span>
    </div>`;
}

function resetFormularioPago() {
  chkTestCard.checked = false;
  inputCardName.value = inputCardNum.value = inputCardExp.value = inputCardCvv.value = '';
  pagoError.textContent = '';
}

chkTestCard.addEventListener('change', () => {
  if (chkTestCard.checked) {
    inputCardName.value = TARJETA_PRUEBA.nombre;
    inputCardNum.value  = TARJETA_PRUEBA.numero;
    inputCardExp.value  = TARJETA_PRUEBA.exp;
    inputCardCvv.value  = TARJETA_PRUEBA.cvv;
  } else {
    inputCardName.value = inputCardNum.value = inputCardExp.value = inputCardCvv.value = '';
  }
});

inputCardNum.addEventListener('input', () => {
  let v = inputCardNum.value.replace(/\D/g, '').substring(0, 16);
  inputCardNum.value = v.replace(/(.{4})/g, '$1 ').trim();
});
inputCardExp.addEventListener('input', () => {
  let v = inputCardExp.value.replace(/\D/g, '').substring(0, 4);
  if (v.length >= 2) v = v.substring(0,2) + '/' + v.substring(2);
  inputCardExp.value = v;
});

btnBackPago.addEventListener('click', () => { mostrarScreen('dashboard'); abrirModalHorarios(); });

// =====================================================
// PAGAR
// =====================================================
btnPagar.addEventListener('click', () => {
  pagoError.textContent = '';
  if (!inputCardName.value.trim()) { pagoError.textContent = 'Ingresa el nombre en la tarjeta.'; inputCardName.focus(); return; }
  if (inputCardNum.value.replace(/\s/g,'').length < 16) { pagoError.textContent = 'El número debe tener 16 dígitos.'; inputCardNum.focus(); return; }
  if (inputCardExp.value.length < 5) { pagoError.textContent = 'Ingresa la fecha de vencimiento (MM/AA).'; inputCardExp.focus(); return; }
  if (inputCardCvv.value.length < 3) { pagoError.textContent = 'Ingresa el CVV.'; inputCardCvv.focus(); return; }

  btnPagar.classList.add('btn--loading'); btnPagar.textContent = '';

  setTimeout(() => {
    btnPagar.classList.remove('btn--loading');
    btnPagar.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg> Pagar ahora`;

    confirmarReservas();
  }, 1400);
});

// =====================================================
// CONFIRMAR RESERVAS (múltiples)
// =====================================================
function confirmarReservas() {
  const activas = cargarActivas();
  const codigosGenerados = [];

  reservasPendientes.forEach(r => {
    const codigo = generarCodigo();
    codigosGenerados.push({ casillero: r.casillero, codigo });
    const ini = parsearDt(r.fechaInicio, r.horaInicio);
    const fin = parsearDt(r.fechaFin, r.horaFin);
    activas.push({
      id:          `res-${Date.now()}-${r.casillero}`,
      casillero:   r.casillero,
      codigo,
      fechaInicio: r.fechaInicio,
      horaInicio:  r.horaInicio,
      fechaFin:    r.fechaFin,
      horaFin:     r.horaFin,
      totalHoras:  (fin - ini) / 3600000,
      costo:       r.costo,
      pagadoEn:    Date.now(),
    });
  });

  guardarActivas(activas);

  // Mostrar modal éxito
  const n = codigosGenerados.length;
  successSubtitle.textContent = n === 1 ? 'Tu código de acceso es' : 'Tus códigos de acceso son';
  successCodes.innerHTML = codigosGenerados.map(c => `
    <div class="success-code-item">
      <span class="success-code-num">Casillero #${String(c.casillero).padStart(2,'0')}</span>
      <span class="success-code-val">${c.codigo}</span>
    </div>`).join('');

  successOverlay.classList.add('success-overlay--visible');
  successOverlay.setAttribute('aria-hidden', 'false');

  // Limpiar estado
  seleccionados.clear();
  horariosPorCasillero = {};
  reservasPendientes = [];
}

btnSuccessOk.addEventListener('click', () => {
  successOverlay.classList.remove('success-overlay--visible');
  successOverlay.setAttribute('aria-hidden', 'true');
  mostrarScreen('dashboard');
  renderizarCasilleros();
  actualizarProcederBar();
  activarTab('miscasilleros');
});

// =====================================================
// MIS CASILLEROS
// =====================================================
function renderizarMisCasilleros() {
  const activas = cargarActivas();
  if (!activas.length) {
    misCasillerosContent.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon"><svg viewBox="0 0 48 48" fill="none"><rect x="8" y="4" width="32" height="40" rx="4" stroke="currentColor" stroke-width="2.5"/><rect x="14" y="10" width="8" height="12" rx="2" stroke="currentColor" stroke-width="2"/><rect x="26" y="10" width="8" height="12" rx="2" stroke="currentColor" stroke-width="2"/><rect x="14" y="28" width="8" height="10" rx="2" stroke="currentColor" stroke-width="2"/><rect x="26" y="28" width="8" height="10" rx="2" stroke="currentColor" stroke-width="2"/></svg></div>
        <p class="empty-state__title">Sin reservas activas</p>
        <p class="empty-state__text">Tus casilleros reservados aparecerán aquí.</p>
      </div>`;
    return;
  }
  misCasillerosContent.innerHTML = activas.map(r => {
    const rest = tiempoRestante(r.fechaFin, r.horaFin);
    const v = rest === 'Vencido';
    return `
    <div class="active-card">
      <div class="active-card__top">
        <div>
          <div class="active-card__locker-num">#${String(r.casillero).padStart(2,'0')}</div>
          <div class="active-card__locker-label">Casillero</div>
        </div>
        <div class="active-card__badge">
          <span class="active-card__badge-dot" style="${v?'background:#f87171;animation:none':''}"></span>
          ${v ? 'Vencido' : 'Activo'}
        </div>
      </div>
      <div class="active-card__body">
        <div class="active-card__code-row">
          <span class="active-card__code-label">Código de acceso</span>
          <span class="active-card__code">${r.codigo}</span>
        </div>
        <div class="active-card__info">
          <div class="active-card__info-row">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            ${formatearFechaCorta(r.fechaInicio)} ${r.horaInicio} → ${formatearFechaCorta(r.fechaFin)} ${r.horaFin}
          </div>
          <div class="active-card__info-row">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
            Total pagado: <strong>$${r.costo.toFixed(2)}</strong>
          </div>
        </div>
        <div class="active-card__remaining">
          <span class="active-card__remaining-label">Tiempo restante</span>
          <span class="active-card__remaining-value" style="${v?'color:var(--error)':''}">${rest}</span>
        </div>
      </div>
    </div>`;
  }).join('');
}

// =====================================================
// HISTORIAL
// =====================================================
function renderizarHistorial() {
  const activas = cargarActivas();
  const aun = [], venc = [];
  activas.forEach(r => (tiempoRestante(r.fechaFin, r.horaFin) === 'Vencido' ? venc : aun).push(r));
  if (venc.length) {
    guardarActivas(aun);
    guardarHistorial([...venc, ...(cargarHistorial() || [])]);
    renderizarCasilleros();
  }

  const lista = cargarHistorial() || [];
  if (!lista.length) {
    historialContent.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon"><svg viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="18" stroke="currentColor" stroke-width="2.5"/><polyline points="24 14 24 24 30 28" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></div>
        <p class="empty-state__title">Sin historial</p>
        <p class="empty-state__text">El historial de tus reservas anteriores aparecerá aquí.</p>
      </div>`;
    return;
  }
  historialContent.innerHTML = lista.map(r => `
    <div class="historial-card">
      <div class="historial-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></div>
      <div class="historial-texts">
        <span class="historial-title">Casillero #${String(r.casillero).padStart(2,'00')}</span>
        <span class="historial-sub">${formatearFechaCorta(r.fechaInicio)} ${r.horaInicio} → ${r.horaFin}</span>
      </div>
      <div class="historial-right">
        <span class="historial-code">${r.codigo}</span>
        <span class="historial-cost">$${r.costo.toFixed(2)}</span>
      </div>
    </div>`).join('');
}

// =====================================================
// INIT
// =====================================================
(function init() {
  inicializarSeed();
  if (haySesionActiva()) mostrarDashboard();
})();