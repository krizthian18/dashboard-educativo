/**
 * ============================================================
 * components.js — Piezas de UI reutilizables en JS
 * ============================================================
 * Aquí viven los componentes que se usan en múltiples vistas:
 * - Modal (ventana emergente de formularios)
 * - Topbar chips (selector de secciones)
 * ============================================================
 */

// ════════════════════════════════════
// 🪟 MODAL (ventana emergente)
// ════════════════════════════════════
const Modal = (() => {
  const overlay = () => document.getElementById('modal-overlay');
  const content = () => document.getElementById('modal-content');

  /**
   * Abre el modal con el HTML que le pasemos.
   * @param {string} htmlStr - contenido HTML del modal
   * @param {string} maxW    - ancho máximo (ej: '400px')
   */
  function abrir(htmlStr, maxW = '520px') {
    const ov = overlay();
    const co = content();
    if (!ov || !co) return;
    co.innerHTML = htmlStr;
    co.style.maxWidth = maxW;
    ov.classList.remove('hidden');
    // Enfocar primer input si existe
    setTimeout(() => {
      const primer = co.querySelector('input:not([readonly]), select');
      if (primer) primer.focus();
    }, 100);
  }

  /** Cierra el modal. Se llama al hacer clic fuera o en "Cancelar". */
  function cerrar(e) {
    // Solo cerrar si se hizo clic en el overlay (no en el modal en sí)
    if (e && e.target !== overlay()) return;
    overlay()?.classList.add('hidden');
    content().innerHTML = '';
  }

  /** Cierra el modal sin verificar el target (para botones de cancelar) */
  function cerrarForzado() {
    overlay()?.classList.add('hidden');
    if (content()) content().innerHTML = '';
  }

  return { abrir, cerrar, cerrarForzado };
})();

// ════════════════════════════════════
// 🏷️ CHIPS DE SECCIONES (topbar)
// ════════════════════════════════════
const ChipsTopbar = {
  /**
   * Renderiza los chips de secciones en la barra superior.
   * Se llama cada vez que cambia el año o una sección.
   */
  render() {
    const container = document.getElementById('chips-container');
    if (!container) return;

    const anoActivo = DB.Sesion.getAnoActivo();
    if (!anoActivo) {
      container.innerHTML = '<span class="text-muted">Selecciona un año para ver las secciones</span>';
      return;
    }

    const secciones    = DB.Secciones.porAno(anoActivo);
    const seccionAct   = DB.Sesion.getSeccionActiva();
    const seccionActId = seccionAct?.id;

    if (secciones.length === 0) {
      container.innerHTML = `<span class="text-muted">No hay secciones para ${anoActivo}. Crea una en <b>Años / Secciones</b>.</span>`;
      return;
    }

    const chipsHTML = secciones.map(s => {
      const count  = DB.Alumnos.porSeccion(s.id).length;
      const activo = s.id === seccionActId ? 'active' : '';
      return `
        <button class="section-chip ${activo}" onclick="App.seleccionarSeccion('${s.id}')">
          ${s.grado} ${s.letra}
          <span class="chip-count">${count}</span>
        </button>`;
    }).join('');

    container.innerHTML = `<span class="label">🏫 Secciones:</span>${chipsHTML}`;
  }
};

// ════════════════════════════════════
// 📋 SELECTOR DE AÑO (topbar)
// ════════════════════════════════════
const SelectorAno = {
  render() {
    const select = document.getElementById('year-select');
    if (!select) return;

    const anos     = DB.Anos.todos();
    const activo   = DB.Sesion.getAnoActivo();

    select.innerHTML = '<option value="">— Seleccionar —</option>';
    anos.forEach(ano => {
      const opt      = document.createElement('option');
      opt.value      = ano;
      opt.textContent= ano;
      if (ano === activo) opt.selected = true;
      select.appendChild(opt);
    });
  }
};
