/**
 * ============================================================
 * app.js — Director principal de la aplicación
 * ============================================================
 * Este archivo es el último en cargar y el primero en arrancar.
 * Es como el director de una orquesta:
 * coordina a todos los músicos (módulos) para que todo
 * suene en armonía.
 *
 * Responsabilidades:
 * 1. Verificar si el usuario ya está logueado
 * 2. Mostrar la pantalla correcta (login o app)
 * 3. Manejar el login y logout
 * 4. Manejar el cambio de año y sección
 * 5. Inicializar todos los componentes al arrancar
 * ============================================================
 */

const App = {

  /**
   * 🚀 INICIALIZAR
   * Se llama automáticamente cuando la página termina de cargar.
   * Decide si mostrar el login o la aplicación principal.
   */
  init() {
    console.log('[App] Inicializando dashboard educativo...');

    if (DB.Sesion.estaLogueado()) {
      // Ya hay sesión → mostrar la app directamente
      this._mostrarApp();
    } else {
      // Sin sesión → mostrar el login
      this._mostrarLogin();
    }

    // Escuchar la tecla Enter en el login
    document.getElementById('login-pass')?.addEventListener('keydown', e => {
      if (e.key === 'Enter') App.login();
    });
    document.getElementById('login-user')?.addEventListener('keydown', e => {
      if (e.key === 'Enter') document.getElementById('login-pass')?.focus();
    });

    // Crear overlay para cerrar sidebar en móvil
    const overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    overlay.onclick   = () => App.toggleSidebar();
    document.body.appendChild(overlay);
  },

  /**
   * 🔐 LOGIN
   * Verifica las credenciales y abre la aplicación si son correctas.
   * Credenciales: keisy.miranda / 1234
   */
  login() {
    const user = document.getElementById('login-user')?.value?.trim();
    const pass = document.getElementById('login-pass')?.value?.trim();
    const err  = document.getElementById('login-error');

    if (user === 'keisy.miranda' && pass === '1234') {
      DB.Sesion.login();
      this._mostrarApp();
    } else {
      if (err) {
        err.textContent = '❌ Usuario o contraseña incorrectos';
        err.classList.remove('hidden');
        setTimeout(() => err.classList.add('hidden'), 3000);
      }
      // Sacudir el campo de contraseña para indicar error
      const passInput = document.getElementById('login-pass');
      if (passInput) {
        passInput.style.borderColor = 'var(--danger)';
        setTimeout(() => passInput.style.borderColor = '', 2000);
      }
    }
  },

  /**
   * 🚪 LOGOUT
   * Cierra la sesión y vuelve al login.
   */
  logout() {
    DB.Sesion.logout();
    this._mostrarLogin();
    // Limpiar campos del login
    const u = document.getElementById('login-user');
    const p = document.getElementById('login-pass');
    if (u) u.value = '';
    if (p) p.value = '';
  },

  /**
   * 📅 CAMBIAR AÑO
   * Se llama cuando el usuario selecciona un año en el topbar.
   */
  cambiarAno(valor) {
    const ano = valor ? Number(valor) : null;
    DB.Sesion.setAnoActivo(ano);
    DB.Sesion.setSeccionActiva(null); // Al cambiar año, deseleccionamos la sección
    ChipsTopbar.render();
    Router.refrescar(); // Actualizar la vista actual
  },

  /**
   * 🏫 SELECCIONAR SECCIÓN
   * Se llama cuando el usuario hace clic en un chip de sección.
   * Si ya está activa, la deselecciona (toggle).
   */
  seleccionarSeccion(seccionId) {
    const actual = DB.Sesion.getSeccionActiva();

    if (actual?.id === seccionId) {
      // Toggle: deseleccionar si ya está activa
      DB.Sesion.setSeccionActiva(null);
    } else {
      const sec = DB.Secciones.porId(seccionId);
      DB.Sesion.setSeccionActiva(sec);
    }

    ChipsTopbar.render();
    Router.refrescar();
  },

  /**
   * ☰ TOGGLE SIDEBAR (móvil)
   */
  toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    sidebar?.classList.toggle('open');
    overlay?.classList.toggle('visible');
  },

  // ────────────────────────────────────
  // INTERNOS (no llamar desde HTML)
  // ────────────────────────────────────

  _mostrarLogin() {
    document.getElementById('login-page')?.classList.remove('hidden');
    document.getElementById('app-layout')?.classList.add('hidden');
  },

  _mostrarApp() {
    document.getElementById('login-page')?.classList.add('hidden');
    document.getElementById('app-layout')?.classList.remove('hidden');

    // Inicializar selector de año y chips
    SelectorAno.render();
    ChipsTopbar.render();

    // Ir al dashboard como vista inicial
    Router.go('dashboard');

    console.log('[App] ✅ Aplicación iniciada correctamente');
  }
};

// ════════════════════════════════════
// 🚀 ARRANCAR cuando la página cargue
// ════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => App.init());
