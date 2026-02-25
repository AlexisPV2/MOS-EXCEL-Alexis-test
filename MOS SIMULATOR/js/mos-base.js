/**
 * ============================================================
 *  mos-base.js — Lógica compartida del Simulador MOS Excel
 *  ¡Supérate! Soyapango
 * ============================================================
 *
 *  Este archivo maneja TODA la funcionalidad común entre
 *  proyecto1.html, proyecto2.html, proyecto3.html y proyecto4.html.
 *
 *  ¿Cómo funciona?
 *  Cada proyectoX.html define un objeto global CONFIG ANTES de
 *  cargar este script. mos-base.js lee CONFIG y arranca.
 *
 *  Estructura esperada de CONFIG (definida en cada proyectoX.html):
 *  ─────────────────────────────────────────────────────────────
 *  const CONFIG = {
 *    key:      'proj1_done',           // clave única en sessionStorage
 *    archivo:  'archivos/Archivo.xlsx',// ruta del archivo Excel
 *    nombre:   'Proyecto 1 — Nombre', // nombre visible del proyecto
 *    isLast:   false,                  // true SOLO en proyecto4.html
 *    nextPage: 'proyecto2.html',       // null si isLast === true
 *    tareas: [
 *      { t: 'Título de la tarea', h: 'Hoja: Nombre', d: 'Descripción HTML' },
 *      ...
 *    ]
 *  };
 *  ─────────────────────────────────────────────────────────────
 *
 *  ¿Cómo agregar un Proyecto 5 en el futuro?
 *  1. Crea proyecto5.html copiando la estructura de proyecto1.html
 *  2. Define CONFIG con los datos del nuevo proyecto
 *     - key: 'proj5_done'
 *     - isLast: true  (si es el nuevo último proyecto)
 *     - nextPage: null
 *  3. En proyecto4.html cambia isLast a false y nextPage a 'proyecto5.html'
 *  4. Agrega 'proj5_done' al array de limpieza en confirmFinal()  ←  línea marcada abajo
 *  5. No toques este archivo para nada más.
 *
 *  ¿Cómo modificar las tareas de un proyecto existente?
 *  Solo edita el array CONFIG.tareas en el proyectoX.html correspondiente.
 *  No necesitas tocar mos-base.js ni mos.css.
 * ============================================================
 */

// ── Validación de CONFIG ──────────────────────────────────────
// Asegura que el proyectoX.html haya definido CONFIG correctamente
// antes de que este script intente usarlo.
if (typeof CONFIG === 'undefined') {
  console.error('[mos-base.js] ERROR: CONFIG no está definido. Cada proyectoX.html debe declarar const CONFIG = { ... } ANTES de cargar este script.');
}

// ════════════════════════════════════════
//  REGISTRO GLOBAL DE PROYECTOS
//  Usado por confirmFinal() para construir
//  el resumen completo de TODOS los proyectos,
//  leyendo el estado guardado en sessionStorage.
//
//  ⚠️ Si agregas un proyecto5 en el futuro,
//  añade una entrada aquí con su key, nombre y archivo.
// ════════════════════════════════════════
const ALL_PROJECTS = [
  { key: 'proj1_done', nombre: 'Proyecto 1 — Videojuegos',        archivo: 'Videojuegos.xlsx'        },
  { key: 'proj2_done', nombre: 'Proyecto 2 — Reporte de Ventas',   archivo: 'Reporte_de_Ventas.xlsx'  },
  { key: 'proj3_done', nombre: 'Proyecto 3 — Reportes Generales',  archivo: 'Reportes_generales.xlsx' },
  { key: 'proj4_done', nombre: 'Proyecto 4 — Macros',              archivo: 'Macros.xlsm'             },
];

// ════════════════════════════════════════
//  ESTADO GLOBAL
// ════════════════════════════════════════

/** Índice de la tarea actualmente visible */
let cur = 0;

/** ¿El examen ya fue confirmado/finalizado? */
let locked = false;

/** Tiempo final formateado (se llena al confirmar) */
let finalT = '';

/**
 * Segundos transcurridos — persiste entre proyectos vía sessionStorage.
 * Se lee al cargar la página para continuar desde donde se dejó.
 */
let sec = parseInt(sessionStorage.getItem('mos_timer') || '0');

/**
 * Estado de checkmarks para ESTE proyecto.
 * Se guarda en sessionStorage con la clave CONFIG.key.
 * Así el alumno puede ir y volver entre proyectos sin perder su progreso.
 */
let done = JSON.parse(sessionStorage.getItem(CONFIG.key) || 'null')
        || new Array(CONFIG.tareas.length).fill(false);

/** Guarda el array `done` en sessionStorage */
function saveDone() {
  sessionStorage.setItem(CONFIG.key, JSON.stringify(done));
}

// ════════════════════════════════════════
//  TIMER GLOBAL
// ════════════════════════════════════════

/**
 * El timer corre de forma global durante toda la sesión MOS.
 * Persiste en sessionStorage('mos_timer') para sobrevivir
 * la navegación entre proyectos.
 * Se detiene definitivamente solo al llamar confirmFinal().
 */
const timerInt = setInterval(() => {
  sec++;
  sessionStorage.setItem('mos_timer', sec);
  document.getElementById('timerDisplay').textContent = formatTime(sec);
}, 1000);

/** Convierte segundos en HH:MM:SS */
function formatTime(s) {
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60]
    .map(n => String(n).padStart(2, '0'))
    .join(':');
}

// ════════════════════════════════════════
//  INICIALIZACIÓN
// ════════════════════════════════════════

window.onload = () => {
  // Muestra el tiempo acumulado de inmediato (sin esperar el primer tick)
  document.getElementById('timerDisplay').textContent = formatTime(sec);

  // Nombre del archivo en la tarjeta superior
  document.getElementById('archivoNombre').textContent =
    CONFIG.archivo.split('/').pop();

  // Guardar los títulos de las tareas en sessionStorage para que
  // confirmFinal() pueda mostrarlos en el resumen global
  // (se sobrescribe cada vez que el alumno visita el proyecto — sin problema)
  sessionStorage.setItem(
    CONFIG.key + '_titles',
    JSON.stringify(CONFIG.tareas.map(t => t.t))
  );

  // Render inicial
  renderNav();
  renderList();
  showTask(0);
  updateStats();
};

// ════════════════════════════════════════
//  RENDER: PILLS DE NAVEGACIÓN (topbar inferior)
// ════════════════════════════════════════

function renderNav() {
  document.getElementById('taskNav').innerHTML = CONFIG.tareas.map((t, i) =>
    `<button
       class="pill ${i === cur ? 'active' : ''} ${done[i] ? 'done' : ''}"
       onclick="goTo(${i})"
     >${done[i] ? '✓' : (i + 1)} ${t.t}</button>`
  ).join('');
}

// ════════════════════════════════════════
//  RENDER: LISTA DE TAREAS (panel derecho)
// ════════════════════════════════════════

function renderList() {
  document.getElementById('taskList').innerHTML = CONFIG.tareas.map((t, i) =>
    `<div class="t-item ${i === cur ? 't-active' : ''} ${done[i] ? 't-done' : ''}"
          onclick="goTo(${i})">
      <div class="t-num ${done[i] ? 'done' : i === cur ? 'active' : ''}">
        ${done[i] ? '✓' : (i === cur ? '▶' : (i + 1))}
      </div>
      <div class="t-info">
        <div class="t-title">${t.t}</div>
        <div class="t-sheet">📋 ${t.h}</div>
      </div>
      ${done[i] ? '<span style="color:var(--verde);font-size:11px;font-weight:800;">✓</span>' : ''}
    </div>`
  ).join('');
}

// ════════════════════════════════════════
//  MOSTRAR TAREA
// ════════════════════════════════════════

function showTask(i) {
  cur = i;

  // Contador "Tarea X de Y"
  document.getElementById('taskCounter').textContent =
    `Tarea ${i + 1} de ${CONFIG.tareas.length}`;

  // Descripción de la tarea
  document.getElementById('taskDesc').innerHTML = CONFIG.tareas[i].d;

  // Estado del checkbox
  const chk = document.getElementById('chkDone');
  const box = document.getElementById('chkBox');
  const lbl = document.getElementById('chkLabel');

  if (done[i]) {
    chk.classList.add('checked');
    box.textContent = '✓';
    lbl.textContent = '¡Tarea completada!';
  } else {
    chk.classList.remove('checked');
    box.textContent = '';
    lbl.textContent = 'Marcar tarea como completada';
  }

  // Visibilidad de botones en la última tarea del proyecto
  const isLastTask = i === CONFIG.tareas.length - 1;
  document.getElementById('btnNext').style.display = isLastTask ? 'none' : '';

  // Botón de avance: "Siguiente proyecto" o "Finalizar examen"
  const progBtn = CONFIG.isLast
    ? document.getElementById('btnFinish')    // Solo en proyecto4.html
    : document.getElementById('btnNextProj'); // En proyecto1-3.html
  if (progBtn) progBtn.style.display = isLastTask ? '' : 'none';

  renderNav();
  renderList();
  updateStats();

  // Scroll automático de la pill activa
  document.querySelectorAll('.pill')[i]
    ?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
}

// ════════════════════════════════════════
//  ESTADÍSTICAS (panel derecho)
// ════════════════════════════════════════

function updateStats() {
  const h   = done.filter(Boolean).length;
  const t   = CONFIG.tareas.length;
  const pct = Math.round(h / t * 100);

  document.getElementById('pct').textContent    = pct + '%';
  document.getElementById('pBar').style.width   = pct + '%';
  document.getElementById('sDone').textContent  = h;
  document.getElementById('sTotal').textContent = t;
  document.getElementById('sPend').textContent  = t - h;
}

// ════════════════════════════════════════
//  ACCIONES DEL USUARIO
// ════════════════════════════════════════

/** Abre el archivo Excel del proyecto en una nueva pestaña */
function abrirArchivo() {
  window.open(CONFIG.archivo, '_blank');
}

/** Marca/desmarca la tarea actual como completada */
function toggleDone() {
  if (locked) return;
  done[cur] = !done[cur];
  saveDone();
  showTask(cur);
}

/** Navega a una tarea específica por índice */
function goTo(i) {
  if (!locked) showTask(i);
}

/** Botón "Siguiente →" (siguiente tarea dentro del proyecto) */
function nextTask() {
  if (cur < CONFIG.tareas.length - 1) showTask(cur + 1);
}

/** Botón "← Anterior" (tarea anterior dentro del proyecto) */
function prevTask() {
  if (cur > 0) showTask(cur - 1);
}

/** Botón "Siguiente proyecto ▶" (navega al siguiente proyectoX.html) */
function goNextProject() {
  if (CONFIG.nextPage) window.location.href = CONFIG.nextPage;
}

// ════════════════════════════════════════
//  FLUJO DE CONFIRMACIÓN (botón Finalizar)
//  Presente en todos los proyectos,
//  pero solo el proyecto con isLast:true
//  tiene el botón btnFinish en su HTML.
// ════════════════════════════════════════

/**
 * Muestra la pantalla de confirmación antes de finalizar.
 * Presenta el conteo de tareas marcadas de TODOS los proyectos
 * para que el alumno pueda revisar antes de confirmar.
 */
function goConfirm() {
  // Construir filas de resumen para cada proyecto
  const summaryEl = document.getElementById('confirmSummaryRows');
  summaryEl.innerHTML = ALL_PROJECTS.map(p => {
    const savedDone = JSON.parse(sessionStorage.getItem(p.key) || 'null') || [];
    const h = savedDone.filter(Boolean).length;
    const t = savedDone.length;
    // Si el proyecto nunca fue visitado, t === 0
    const label = t === 0 ? '— / —' : `${h} / ${t}`;
    const cls   = t === 0 ? 'count-warn' : h === t ? 'count-ok' : h > 0 ? 'count-warn' : 'count-bad';
    return `<div class="confirm-proj-row">
      <div>📁 ${p.nombre}</div>
      <div class="confirm-count ${cls}">${label}</div>
    </div>`;
  }).join('');

  document.getElementById('mainContent').style.display = 'none';
  document.getElementById('taskNav').style.display     = 'none';
  document.getElementById('confirmScreen').classList.add('show');
}

/** Cancela la confirmación y regresa al simulador */
function cancelConfirm() {
  document.getElementById('confirmScreen').classList.remove('show');
  document.getElementById('mainContent').style.display = 'grid';
  document.getElementById('taskNav').style.display     = 'flex';
}

/**
 * Confirma el envío final del examen.
 * Detiene el timer, construye el resumen global de TODOS los proyectos
 * leyendo sessionStorage, y muestra la vista del maestro.
 */
function confirmFinal() {
  // Detener timer
  clearInterval(timerInt);
  finalT = formatTime(sec);
  locked = true;

  // Timer visualmente detenido (punto rojo fijo)
  document.getElementById('tdot').style.cssText = 'animation:none;background:#e53e3e;';

  // ── Calcular totales globales ─────────────────────────────────
  let totalHechas = 0;
  let totalTareas = 0;

  ALL_PROJECTS.forEach(p => {
    const savedDone = JSON.parse(sessionStorage.getItem(p.key) || 'null') || [];
    totalHechas += savedDone.filter(Boolean).length;
    totalTareas += savedDone.length;
  });

  // ── Estadísticas del header ───────────────────────────────────
  document.getElementById('rvDone').textContent = totalHechas;
  document.getElementById('rvPend').textContent = totalTareas - totalHechas;
  document.getElementById('rvTime').textContent = finalT;
  document.getElementById('rvSub').textContent  =
    `Examen finalizado · ${totalHechas} de ${totalTareas} tareas marcadas · Tiempo total: ${finalT}`;

  // ── Resumen por proyecto (un bloque/card por cada uno) ────────
  document.getElementById('rvList').innerHTML = ALL_PROJECTS.map(p => {
    const savedDone = JSON.parse(sessionStorage.getItem(p.key) || 'null') || [];
    const h = savedDone.filter(Boolean).length;
    const t = savedDone.length;

    // Si el proyecto no fue visitado no hay tareas guardadas
    if (t === 0) {
      return `<div class="rv-proj-block">
        <div class="rv-proj-header">
          <span class="rv-proj-title">📁 ${p.nombre}</span>
          <span class="rv-proj-count count-bad">Sin completar</span>
        </div>
        <div class="rv-proj-empty">Este proyecto no fue visitado durante el examen.</div>
      </div>`;
    }

    const titles  = JSON.parse(sessionStorage.getItem(p.key + '_titles') || '[]');

    const tareaRows = savedDone.map((isDone, i) => {
      const label = titles[i] || `Tarea ${i + 1}`;
      return `<div class="review-task-row ${isDone ? 'done-row' : 'undone-row'}">
        <div class="rt-num ${isDone ? 'done-n' : 'undone-n'}">${i + 1}</div>
        <div class="rt-title">${label}</div>
        <div class="rt-status ${isDone ? 'done-s' : 'undone-s'}">${isDone ? '✓ Marcada' : '✗ Sin marcar'}</div>
      </div>`;
    }).join('');

    const countCls = h === t ? 'count-ok' : h > 0 ? 'count-warn' : 'count-bad';

    return `<div class="rv-proj-block">
      <div class="rv-proj-header">
        <span class="rv-proj-title">📁 ${p.nombre}</span>
        <span class="rv-proj-count ${countCls}">${h} / ${t} marcadas</span>
      </div>
      <div class="rv-proj-tasks">${tareaRows}</div>
    </div>`;
  }).join('');

  // ── Mostrar pantalla de revisión ──────────────────────────────
  document.getElementById('confirmScreen').classList.remove('show');
  document.getElementById('reviewScreen').classList.add('show');

  // ── Limpiar sessionStorage al finalizar ──────────────────────
  // ⚠️ Si agregas un proyecto5, su key se limpiará automáticamente
  // porque ALL_PROJECTS ya incluirá la nueva entrada.
  sessionStorage.removeItem('mos_timer');
  ALL_PROJECTS.forEach(p => {
    sessionStorage.removeItem(p.key);
    sessionStorage.removeItem(p.key + '_titles');
  });
}
