/**
 * ============================================================
 * db.js — Base de datos local del navegador
 * ============================================================
 * Usa localStorage para guardar TODOS los datos del sistema.
 * localStorage es como una "memoria" que el navegador guarda
 * aunque cierres la pestaña — los datos no se pierden.
 *
 * Cuando conectes a una base de datos MySQL real, solo tendrás
 * que cambiar las funciones de este archivo para que hagan
 * peticiones fetch() al servidor en lugar de leer localStorage.
 * ============================================================
 */

const DB = (() => {
  // Prefijo para todas las claves en localStorage
  // (para no chocar con otros datos del navegador)
  const PREFIX = 'edu_';

  // ────────────────────────────────────────
  // 📦 FUNCIÓN BASE: leer y guardar datos
  // ────────────────────────────────────────

  /**
   * Lee un valor guardado. Si no existe, devuelve el valor por defecto.
   * @param {string} key - nombre del dato
   * @param {*} defaultValue - qué devolver si no hay nada guardado
   */
  function get(key, defaultValue = null) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw !== null ? JSON.parse(raw) : defaultValue;
    } catch (e) {
      console.error(`[DB] Error leyendo "${key}":`, e);
      return defaultValue;
    }
  }

  /**
   * Guarda un valor. Lo convierte a texto JSON para poder guardarlo.
   * @param {string} key - nombre del dato
   * @param {*} value - el dato a guardar
   */
  function set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error(`[DB] Error guardando "${key}":`, e);
      return false;
    }
  }

  /**
   * Elimina un valor guardado.
   */
  function remove(key) {
    localStorage.removeItem(PREFIX + key);
  }

  // ────────────────────────────────────────
  // 🌱 DATOS INICIALES (semilla / seed)
  // Se insertan solo la primera vez que se abre el sistema
  // ────────────────────────────────────────
  function sembrarDatosIniciales() {
    // Si ya hay datos, no volvemos a sembrar
    if (get('seeded')) return;

    console.log('[DB] Sembrando datos iniciales...');

    // ── Años académicos ──
    set('anos', [2024, 2025, 2026, 2027, 2028, 2029, 2030]);

    // ── Secciones ──
    set('secciones', [
      { id: 's1', grado: '1ro', letra: 'A', ano: 2025 },
      { id: 's2', grado: '2do', letra: 'B', ano: 2025 },
      { id: 's3', grado: '3ro', letra: 'A', ano: 2025 },
      { id: 's4', grado: '1ro', letra: 'A', ano: 2024 },
    ]);

    // ── Alumnos (10 de ejemplo en sección s1) ──
    set('alumnos', [
      { id:'a1',  seccionId:'s1', numero:1,  apellidos:'Quispe Mamani',    nombres:'Ana Lucía',       estado:'Activo' },
      { id:'a2',  seccionId:'s1', numero:2,  apellidos:'Torres Huanca',    nombres:'Carlos Eduardo',  estado:'Activo' },
      { id:'a3',  seccionId:'s1', numero:3,  apellidos:'Flores Condori',   nombres:'María Fernanda',  estado:'Activo' },
      { id:'a4',  seccionId:'s1', numero:4,  apellidos:'Mendoza Ríos',     nombres:'Luis Felipe',     estado:'Activo' },
      { id:'a5',  seccionId:'s1', numero:5,  apellidos:'Vargas Cárdenas',  nombres:'Sofía Valentina', estado:'Activo' },
      { id:'a6',  seccionId:'s1', numero:6,  apellidos:'Chávez Morales',   nombres:'Diego Alejandro', estado:'Observado' },
      { id:'a7',  seccionId:'s1', numero:7,  apellidos:'Huamán Ccopa',     nombres:'Valentina Rosa',  estado:'Activo' },
      { id:'a8',  seccionId:'s1', numero:8,  apellidos:'Ramos Delgado',    nombres:'Mateo Sebastián', estado:'Retirado' },
      { id:'a9',  seccionId:'s1', numero:9,  apellidos:'Soto Bernabé',     nombres:'Camila Andrea',   estado:'Activo' },
      { id:'a10', seccionId:'s1', numero:10, apellidos:'Paredes Gutiérrez',nombres:'Gabriel Enrique', estado:'Activo' },
    ]);

    // ── Evaluaciones por sección ──
    set('evaluaciones', {
      's1': [
        { id:'ev1', nombre:'Comprensión Lectora' },
        { id:'ev2', nombre:'Matemática' },
      ]
    });

    // ── Notas (vacías por defecto) ──
    set('notas', {});

    // ── Asistencia (vacía por defecto) ──
    set('asistencia', {});

    // ── Configuración ──
    set('config', {
      tipoPromedio: 'simple',
      notaMinima:   'B',
      pesos:        {}
    });

    // Marcamos que ya sembramos para no repetir
    set('seeded', true);
    console.log('[DB] ¡Datos iniciales listos!');
  }

  // ────────────────────────────────────────
  // 📅 AÑOS
  // ────────────────────────────────────────
  const Anos = {
    todos: () => get('anos', []),
    guardar: (lista) => set('anos', lista),
    agregar: (ano) => {
      const lista = Anos.todos();
      if (!lista.includes(ano)) {
        lista.push(ano);
        lista.sort((a, b) => a - b);
        Anos.guardar(lista);
        return true;
      }
      return false;
    }
  };

  // ────────────────────────────────────────
  // 🏫 SECCIONES
  // ────────────────────────────────────────
  const Secciones = {
    todas:       () => get('secciones', []),
    guardar:     (lista) => set('secciones', lista),
    porAno:      (ano) => Secciones.todas().filter(s => s.ano === Number(ano)),
    porId:       (id)  => Secciones.todas().find(s => s.id === id),

    crear: (datos) => {
      const lista = Secciones.todas();
      // Verificar que no exista duplicado
      const existe = lista.some(
        s => s.ano === datos.ano && s.grado === datos.grado && s.letra === datos.letra
      );
      if (existe) return { ok: false, msg: `La sección ${datos.grado} ${datos.letra} ya existe en ${datos.ano}` };

      const nueva = { id: genId(), ...datos };
      lista.push(nueva);
      Secciones.guardar(lista);
      return { ok: true, seccion: nueva };
    },

    editar: (id, datos) => {
      const lista = Secciones.todas();
      const existe = lista.some(
        s => s.id !== id && s.ano === datos.ano && s.grado === datos.grado && s.letra === datos.letra
      );
      if (existe) return { ok: false, msg: `Ya existe esa combinación` };

      const nueva = lista.map(s => s.id === id ? { ...s, ...datos } : s);
      Secciones.guardar(nueva);
      return { ok: true };
    },

    eliminar: (id) => {
      // Conserva los datos de alumnos pero elimina la sección
      const lista = Secciones.todas().filter(s => s.id !== id);
      Secciones.guardar(lista);
    }
  };

  // ────────────────────────────────────────
  // 👨‍🎓 ALUMNOS
  // ────────────────────────────────────────
  const Alumnos = {
    todos:          () => get('alumnos', []),
    guardar:        (lista) => set('alumnos', lista),
    porSeccion:     (seccionId) => Alumnos.todos().filter(a => a.seccionId === seccionId),
    activos:        (seccionId) => Alumnos.porSeccion(seccionId).filter(a => a.estado !== 'Retirado'),
    porId:          (id) => Alumnos.todos().find(a => a.id === id),

    crear: (datos) => {
      const lista = Alumnos.todos();
      const nuevo = { id: genId(), ...datos };
      lista.push(nuevo);
      Alumnos.guardar(lista);
      return nuevo;
    },

    editar: (id, datos) => {
      const lista = Alumnos.todos().map(a => a.id === id ? { ...a, ...datos } : a);
      Alumnos.guardar(lista);
    },

    eliminar: (id) => {
      const lista = Alumnos.todos().filter(a => a.id !== id);
      Alumnos.guardar(lista);
    }
  };

  // ────────────────────────────────────────
  // 📝 NOTAS
  // ────────────────────────────────────────
  const Notas = {
    todas:          () => get('notas', {}),
    guardar:        (obj) => set('notas', obj),
    deAlumno:       (alumnoId) => Notas.todas()[alumnoId] || {},

    setNota: (alumnoId, evId, valor) => {
      const todas = Notas.todas();
      if (!todas[alumnoId]) todas[alumnoId] = {};
      todas[alumnoId][evId] = valor;
      Notas.guardar(todas);
    }
  };

  // ────────────────────────────────────────
  // 📚 EVALUACIONES (columnas de notas)
  // ────────────────────────────────────────
  const Evaluaciones = {
    todas:          () => get('evaluaciones', {}),
    guardar:        (obj) => set('evaluaciones', obj),
    deSeccion:      (seccionId) => (Evaluaciones.todas()[seccionId] || []),

    setDeSeccion: (seccionId, lista) => {
      const todas = Evaluaciones.todas();
      todas[seccionId] = lista;
      Evaluaciones.guardar(todas);
    },

    agregar: (seccionId, nombre) => {
      const lista = Evaluaciones.deSeccion(seccionId);
      const nueva = { id: genId(), nombre };
      lista.push(nueva);
      Evaluaciones.setDeSeccion(seccionId, lista);
      return nueva;
    },

    eliminar: (seccionId, evId) => {
      const lista = Evaluaciones.deSeccion(seccionId).filter(e => e.id !== evId);
      Evaluaciones.setDeSeccion(seccionId, lista);
    },

    renombrar: (seccionId, evId, nuevoNombre) => {
      const lista = Evaluaciones.deSeccion(seccionId).map(
        e => e.id === evId ? { ...e, nombre: nuevoNombre } : e
      );
      Evaluaciones.setDeSeccion(seccionId, lista);
    }
  };

  // ────────────────────────────────────────
  // 📅 ASISTENCIA
  // ────────────────────────────────────────
  const Asistencia = {
    toda:           () => get('asistencia', {}),
    guardar:        (obj) => set('asistencia', obj),
    delDia:         (fecha) => (Asistencia.toda()[fecha] || {}),

    setEstado: (fecha, alumnoId, estado) => {
      const toda = Asistencia.toda();
      if (!toda[fecha]) toda[fecha] = {};
      if (estado) {
        toda[fecha][alumnoId] = estado;
      } else {
        delete toda[fecha][alumnoId]; // Si vacío, lo borramos
      }
      Asistencia.guardar(toda);
    },

    /**
     * Calcula el porcentaje de asistencia de un alumno
     * Presente (P) + Tardanza (T) + Justificada (J) = presente
     * Falta (F) = ausente
     */
    porcentaje: (alumnoId) => {
      const registros = Object.values(Asistencia.toda());
      let presente = 0, total = 0;
      registros.forEach(dia => {
        const est = dia[alumnoId];
        if (est) {
          total++;
          if (est === 'P' || est === 'T' || est === 'J') presente++;
        }
      });
      return total > 0 ? Math.round((presente / total) * 100) : 100;
    }
  };

  // ────────────────────────────────────────
  // ⚙️ CONFIGURACIÓN
  // ────────────────────────────────────────
  const Config = {
    get:    () => get('config', { tipoPromedio:'simple', notaMinima:'B', pesos:{} }),
    set:    (datos) => set('config', datos),
    update: (cambios) => Config.set({ ...Config.get(), ...cambios })
  };

  // ────────────────────────────────────────
  // 🔑 SESIÓN
  // ────────────────────────────────────────
  const Sesion = {
    estaLogueado: () => get('logueado', false),
    login:  () => set('logueado', true),
    logout: () => {
      remove('logueado');
      remove('anoActivo');
      remove('seccionActiva');
    },
    getAnoActivo:     () => get('anoActivo', null),
    setAnoActivo:     (ano) => set('anoActivo', ano),
    getSeccionActiva: () => get('seccionActiva', null),
    setSeccionActiva: (sec) => set('seccionActiva', sec),
  };

  // ────────────────────────────────────────
  // INICIALIZAR al cargar
  // ────────────────────────────────────────
  sembrarDatosIniciales();

  // API pública de DB
  return { Anos, Secciones, Alumnos, Notas, Evaluaciones, Asistencia, Config, Sesion };
})();

// ────────────────────────────────────────
// Función para generar IDs únicos
// (como ponerle un número de serie a cada cajita)
// ────────────────────────────────────────
function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
