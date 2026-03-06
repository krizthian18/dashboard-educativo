/**
 * ============================================================
 * router.js — Navegación entre vistas
 * ============================================================
 * El Router es como el semáforo del proyecto:
 * decide qué vista (página) se muestra en cada momento.
 *
 * Cuando el usuario hace clic en el menú, el Router:
 * 1. Guarda la vista actual
 * 2. Actualiza el botón activo del menú
 * 3. Llama a la función de la vista para que se dibuje
 * ============================================================
 */

const Router = (() => {
  // Vista que se muestra actualmente
  let vistaActual = 'dashboard';

  // Mapa de vistas: nombre → función que la renderiza
  const vistas = {};

  /**
   * Registra una vista nueva.
   * Cada vista se registra desde su propio archivo.
   * @param {string}   nombre - identificador de la vista
   * @param {Function} fn     - función que devuelve el HTML de la vista
   */
  function registrar(nombre, fn) {
    vistas[nombre] = fn;
  }

  /**
   * Navega a una vista.
   * @param {string} nombre - nombre de la vista destino
   */
  function go(nombre) {
    if (!vistas[nombre]) {
      console.warn(`[Router] Vista "${nombre}" no encontrada`);
      return;
    }

    vistaActual = nombre;

    // 1. Actualizar botones del menú lateral
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === nombre);
    });

    // 2. Renderizar la vista en el área de contenido
    const area = document.getElementById('page-area');
    if (area) {
      area.innerHTML = '';  // Limpiamos el área
      const contenido = vistas[nombre](); // Llamamos a la función de la vista
      if (typeof contenido === 'string') {
        area.innerHTML = contenido;
      } else if (contenido instanceof Node) {
        area.appendChild(contenido);
      }
      // Animación de entrada
      area.classList.remove('fade-in');
      void area.offsetWidth; // Forzar reflow para reiniciar animación
      area.classList.add('fade-in');
    }

    // 3. Cerrar sidebar en móvil
    document.getElementById('sidebar')?.classList.remove('open');
    document.querySelector('.sidebar-overlay')?.classList.remove('visible');
  }

  /** Recarga la vista actual (útil después de guardar datos) */
  function refrescar() {
    go(vistaActual);
  }

  /** Devuelve el nombre de la vista actual */
  function actual() {
    return vistaActual;
  }

  return { registrar, go, refrescar, actual };
})();
