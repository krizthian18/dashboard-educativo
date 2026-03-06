/**
 * ============================================================
 * helpers.js — Funciones de ayuda reutilizables
 * ============================================================
 * Aquí viven pequeñas funciones que se usan en todo el proyecto.
 * Son como las herramientas de la caja de herramientas:
 * las usas cuando las necesitas, en cualquier parte.
 * ============================================================
 */

// ────────────────────────────────────────
// 🔢 CONVERSIÓN DE NOTAS
// ────────────────────────────────────────

/** Convierte una nota letra a número (para calcular promedios) */
function notaANum(nota) {
  return { 'C': 1, 'B': 2, 'A': 3, 'AD': 4 }[nota] || 0;
}

/** Convierte un número a nota letra */
function numANota(n) {
  if (n >= 3.5) return 'AD';
  if (n >= 2.5) return 'A';
  if (n >= 1.5) return 'B';
  if (n > 0)    return 'C';
  return '';
}

/** Devuelve la clase CSS para colorear una nota */
function notaClase(nota) {
  return { 'C': 'nota-c', 'B': 'nota-b', 'A': 'nota-a', 'AD': 'nota-ad' }[nota] || '';
}

/** Descripción en texto de cada nota */
function notaDesc(nota) {
  return {
    'C':  'En inicio',
    'B':  'En proceso',
    'A':  'Logro esperado',
    'AD': 'Logro destacado',
  }[nota] || '—';
}

// ────────────────────────────────────────
// 📊 CÁLCULO DE PROMEDIOS
// ────────────────────────────────────────

/**
 * Calcula el promedio de un alumno.
 * @param {Object} notasAlumno - { evId: 'A', evId2: 'B', ... }
 * @param {Array}  evaluaciones - lista de evaluaciones de la sección
 * @param {string} tipo         - 'simple' | 'ponderado'
 * @param {Object} pesos        - { evId: 30, evId2: 70, ... } (porcentajes)
 * @returns {string} Nota letra del promedio, o '' si no hay notas
 */
function calcPromedio(notasAlumno, evaluaciones, tipo, pesos) {
  if (!evaluaciones || evaluaciones.length === 0) return '';

  if (tipo === 'ponderado') {
    let totalPonderado = 0;
    let totalPeso = 0;
    evaluaciones.forEach(ev => {
      const val  = notaANum(notasAlumno[ev.id]);
      const peso = Number(pesos[ev.id]) || 0;
      if (val > 0 && peso > 0) {
        totalPonderado += val * peso;
        totalPeso      += peso;
      }
    });
    return totalPeso > 0 ? numANota(totalPonderado / totalPeso) : '';
  }

  // Promedio simple
  const vals = evaluaciones
    .map(ev => notaANum(notasAlumno[ev.id]))
    .filter(v => v > 0);

  return vals.length > 0
    ? numANota(vals.reduce((a, b) => a + b, 0) / vals.length)
    : '';
}

// ────────────────────────────────────────
// 📅 ASISTENCIA
// ────────────────────────────────────────

/** Color de la barra de asistencia según porcentaje */
function colorAsistencia(pct) {
  if (pct >= 85) return '#27ae60';
  if (pct >= 70) return '#f39c12';
  return '#e74c3c';
}

/** Clase de texto para el porcentaje de asistencia */
function claseAsistencia(pct) {
  if (pct >= 85) return 'asist-pct-green';
  if (pct >= 70) return 'asist-pct-orange';
  return 'asist-pct-red';
}

// ────────────────────────────────────────
// 📅 FECHAS
// ────────────────────────────────────────

/** Devuelve la fecha de hoy en formato YYYY-MM-DD */
function hoy() {
  return new Date().toISOString().split('T')[0];
}

/** Formatea una fecha YYYY-MM-DD a formato legible */
function fechaLegible(fechaStr) {
  if (!fechaStr) return '';
  const [y, m, d] = fechaStr.split('-');
  const meses = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  return `${d} ${meses[Number(m)-1]} ${y}`;
}

// ────────────────────────────────────────
// 🧹 HTML / DOM
// ────────────────────────────────────────

/**
 * Inyecta HTML en un elemento.
 * Uso: html('#mi-div', '<p>Hola</p>')
 */
function html(selector, contenido) {
  const el = typeof selector === 'string' ? document.querySelector(selector) : selector;
  if (el) el.innerHTML = contenido;
}

/**
 * Crea un elemento HTML rápidamente.
 * Uso: el('button', { class:'btn', onclick: fn }, 'Clic aquí')
 */
function el(tag, attrs = {}, ...children) {
  const elem = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k.startsWith('on')) {
      elem.addEventListener(k.slice(2).toLowerCase(), v);
    } else {
      elem.setAttribute(k, v);
    }
  });
  children.forEach(child => {
    if (typeof child === 'string') {
      elem.appendChild(document.createTextNode(child));
    } else if (child instanceof Node) {
      elem.appendChild(child);
    }
  });
  return elem;
}

/** Muestra un elemento (quita la clase 'hidden') */
function mostrar(selector) {
  const e = document.querySelector(selector);
  if (e) e.classList.remove('hidden');
}

/** Oculta un elemento (agrega la clase 'hidden') */
function ocultar(selector) {
  const e = document.querySelector(selector);
  if (e) e.classList.add('hidden');
}

// ────────────────────────────────────────
// 🔔 TOASTS (notificaciones emergentes)
// ────────────────────────────────────────

/**
 * Muestra una notificación temporal en la esquina de la pantalla.
 * @param {string} mensaje - texto a mostrar
 * @param {string} tipo    - 'success' | 'error' | 'info'
 * @param {number} ms      - duración en milisegundos
 */
function toast(mensaje, tipo = 'success', ms = 3000) {
  const container = document.getElementById('toast-container');
  const div = document.createElement('div');
  div.className = `toast toast-${tipo}`;
  div.textContent = mensaje;
  container.appendChild(div);
  setTimeout(() => {
    div.style.opacity = '0';
    div.style.transition = 'opacity 0.3s';
    setTimeout(() => div.remove(), 300);
  }, ms);
}

// ────────────────────────────────────────
// 📊 EXPORTAR A CSV
// ────────────────────────────────────────

/**
 * Descarga un archivo CSV con los datos de notas.
 * @param {Array}  filas     - array de arrays con los valores
 * @param {Array}  cabeceras - array de strings (nombres de columnas)
 * @param {string} nombre    - nombre del archivo (sin extensión)
 */
function exportarCSV(filas, cabeceras, nombre) {
  const bom  = '\uFEFF'; // Para que Excel lo abra bien en español
  const sep  = ',';
  const nl   = '\n';

  let csv = bom;
  csv += cabeceras.map(c => `"${c}"`).join(sep) + nl;
  filas.forEach(fila => {
    csv += fila.map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(sep) + nl;
  });

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = nombre + '.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ────────────────────────────────────────
// 🖨️ IMPRIMIR
// ────────────────────────────────────────
function imprimir() {
  window.print();
}

// ────────────────────────────────────────
// 🏷️ BADGE HTML (para estados de alumno)
// ────────────────────────────────────────
function badgeAlumno(estado) {
  const iconos = { Activo:'✅', Retirado:'🚪', Trasladado:'🔄', Observado:'👁️' };
  const clase  = estado.toLowerCase();
  return `<span class="badge badge-${clase}">${iconos[estado] || ''} ${estado}</span>`;
}

// ────────────────────────────────────────
// 🎨 NOTA CELL HTML
// ────────────────────────────────────────
function notaCelda(nota) {
  if (!nota) return '<span class="text-muted">—</span>';
  return `<span class="nota-cell ${notaClase(nota)}">${nota}</span>`;
}

// ────────────────────────────────────────
// 📋 EMPTY STATE HTML
// ────────────────────────────────────────
function emptyState(emoji, titulo, desc = '') {
  return `
    <div class="empty-state">
      <div class="empty-emoji">${emoji}</div>
      <h3>${titulo}</h3>
      ${desc ? `<p>${desc}</p>` : ''}
    </div>`;
}

// ────────────────────────────────────────
// ✅ VALIDACIÓN DE FORMULARIOS
// ────────────────────────────────────────

/** Verifica que un campo no esté vacío */
function requerido(valor, campo) {
  if (!valor || !valor.toString().trim()) {
    toast(`⚠️ El campo "${campo}" es obligatorio`, 'error');
    return false;
  }
  return true;
}

// ────────────────────────────────────────
// 📋 TABLA SIMPLE (generador de HTML)
// ────────────────────────────────────────

/**
 * Genera el HTML de una tabla.
 * @param {Array}  cabeceras - ['Col1', 'Col2', ...]
 * @param {Array}  filas     - [['val1','val2'], ...]
 * @param {string} extraClass - clases CSS adicionales
 */
function generarTabla(cabeceras, filas, extraClass = '') {
  const ths = cabeceras.map(c => `<th>${c}</th>`).join('');
  const trs = filas.map(fila => {
    const tds = fila.map(c => `<td>${c}</td>`).join('');
    return `<tr>${tds}</tr>`;
  }).join('');
  return `
    <div class="table-wrap ${extraClass}">
      <table>
        <thead><tr>${ths}</tr></thead>
        <tbody>${trs}</tbody>
      </table>
    </div>`;
}
