/**
 * ============================================================
 * views/alumnos.js — Vista de Gestión de Alumnos
 * ============================================================
 * Permite ver, agregar, editar y eliminar alumnos
 * de la sección activa.
 * ============================================================
 */

Router.registrar('alumnos', function () {
  const seccion  = DB.Sesion.getSeccionActiva();
  const anoActivo= DB.Sesion.getAnoActivo();

  if (!anoActivo) return `
    <div class="page-header"><h1>👨‍🎓 Alumnos</h1></div>
    ${emptyState('📅', 'Selecciona un año académico', 'Usa el selector en la barra superior.')}`;

  if (!seccion) return `
    <div class="page-header"><h1>👨‍🎓 Alumnos</h1></div>
    ${emptyState('🏫', 'Elige una sección', 'Haz clic en uno de los chips de sección en la barra superior.')}`;

  const alumnos  = DB.Alumnos.porSeccion(seccion.id)
    .sort((a, b) => Number(a.numero) - Number(b.numero));

  const filas = alumnos.length === 0
    ? `<tr><td colspan="5">${emptyState('👤', 'Sin alumnos registrados', 'Haz clic en "Agregar alumno" para comenzar.')}</td></tr>`
    : alumnos.map(al => `
        <tr>
          <td class="td-num">${al.numero}</td>
          <td><b>${al.apellidos}</b></td>
          <td>${al.nombres}</td>
          <td>${badgeAlumno(al.estado)}</td>
          <td>
            <div style="display:flex;gap:6px">
              <button class="btn btn-outline btn-icon btn-sm" onclick="AlumnosView.abrirEditar('${al.id}')" title="Editar">✏️</button>
              <button class="btn btn-danger btn-icon btn-sm" onclick="AlumnosView.confirmarEliminar('${al.id}')" title="Eliminar">🗑️</button>
            </div>
          </td>
        </tr>`).join('');

  return `
    <div class="breadcrumb">
      <span>${anoActivo}</span>
      <span class="sep">›</span>
      <span class="bc-active">🏫 ${seccion.grado} ${seccion.letra} (${alumnos.length} alumnos)</span>
    </div>

    <div class="page-header page-header-row">
      <div>
        <h1>👨‍🎓 Alumnos</h1>
        <p>Gestiona la lista de estudiantes de la sección activa</p>
      </div>
      <button class="btn btn-primary" onclick="AlumnosView.abrirNuevo()">➕ Agregar alumno</button>
    </div>

    <div class="card" style="margin-bottom:16px">
      <input class="styled-input" placeholder="🔍 Buscar por nombre o apellido..."
        oninput="AlumnosView.filtrar(this.value)" id="buscador-alumnos" />
    </div>

    <div class="card" style="padding:0">
      <div class="table-wrap" id="tabla-alumnos-wrap">
        <table id="tabla-alumnos">
          <thead>
            <tr><th>N°</th><th>Apellidos</th><th>Nombres</th><th>Estado</th><th>Acciones</th></tr>
          </thead>
          <tbody id="tbody-alumnos">${filas}</tbody>
        </table>
      </div>
    </div>`;
});

// ════════════════════════════════════
// Lógica de la vista de Alumnos
// ════════════════════════════════════
const AlumnosView = {

  // Filtrar alumnos por búsqueda (en tiempo real)
  filtrar(texto) {
    const seccion = DB.Sesion.getSeccionActiva();
    if (!seccion) return;
    const alumnos = DB.Alumnos.porSeccion(seccion.id)
      .sort((a, b) => Number(a.numero) - Number(b.numero));
    const q = texto.toLowerCase().trim();
    const tbody = document.getElementById('tbody-alumnos');
    if (!tbody) return;

    const filtrados = q
      ? alumnos.filter(a => `${a.apellidos} ${a.nombres}`.toLowerCase().includes(q))
      : alumnos;

    if (filtrados.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5">${emptyState('🔍', 'Sin resultados', 'Intenta con otro nombre.')}</td></tr>`;
      return;
    }

    tbody.innerHTML = filtrados.map(al => `
      <tr>
        <td class="td-num">${al.numero}</td>
        <td><b>${al.apellidos}</b></td>
        <td>${al.nombres}</td>
        <td>${badgeAlumno(al.estado)}</td>
        <td>
          <div style="display:flex;gap:6px">
            <button class="btn btn-outline btn-icon btn-sm" onclick="AlumnosView.abrirEditar('${al.id}')">✏️</button>
            <button class="btn btn-danger btn-icon btn-sm" onclick="AlumnosView.confirmarEliminar('${al.id}')">🗑️</button>
          </div>
        </td>
      </tr>`).join('');
  },

  // Abre el modal para agregar un alumno nuevo
  abrirNuevo() {
    const seccion  = DB.Sesion.getSeccionActiva();
    const anoActivo= DB.Sesion.getAnoActivo();
    const alumnos  = DB.Alumnos.porSeccion(seccion.id);
    const nextNum  = alumnos.length > 0
      ? Math.max(...alumnos.map(a => Number(a.numero))) + 1 : 1;

    Modal.abrir(`
      <h2>➕ Agregar alumno</h2>
      <div class="form-row">
        <div class="form-group">
          <label>N° de lista</label>
          <input type="number" id="f-numero" value="${nextNum}" min="1" />
        </div>
        <div class="form-group">
          <label>Estado</label>
          <select id="f-estado">
            ${['Activo','Retirado','Trasladado','Observado'].map(e =>
              `<option value="${e}">${e}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>Apellidos *</label>
        <input type="text" id="f-apellidos" placeholder="Ej: Quispe Mamani" />
      </div>
      <div class="form-group">
        <label>Nombres *</label>
        <input type="text" id="f-nombres" placeholder="Ej: Ana Lucía" />
      </div>
      <div class="form-group">
        <label>Sección</label>
        <input type="text" class="input-readonly" readonly
          value="${anoActivo} › ${seccion.grado} ${seccion.letra}" />
      </div>
      <div class="modal-actions">
        <button class="btn btn-outline" onclick="Modal.cerrarForzado()">Cancelar</button>
        <button class="btn btn-primary" onclick="AlumnosView.guardar(null)">➕ Agregar</button>
      </div>`);
  },

  // Abre el modal para editar un alumno existente
  abrirEditar(id) {
    const al = DB.Alumnos.porId(id);
    if (!al) return;
    const seccion  = DB.Sesion.getSeccionActiva();
    const anoActivo= DB.Sesion.getAnoActivo();

    Modal.abrir(`
      <h2>✏️ Editar alumno</h2>
      <div class="form-row">
        <div class="form-group">
          <label>N° de lista</label>
          <input type="number" id="f-numero" value="${al.numero}" min="1" />
        </div>
        <div class="form-group">
          <label>Estado</label>
          <select id="f-estado">
            ${['Activo','Retirado','Trasladado','Observado'].map(e =>
              `<option value="${e}" ${e === al.estado ? 'selected' : ''}>${e}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>Apellidos *</label>
        <input type="text" id="f-apellidos" value="${al.apellidos}" />
      </div>
      <div class="form-group">
        <label>Nombres *</label>
        <input type="text" id="f-nombres" value="${al.nombres}" />
      </div>
      <div class="form-group">
        <label>Sección</label>
        <input type="text" class="input-readonly" readonly
          value="${anoActivo} › ${seccion.grado} ${seccion.letra}" />
      </div>
      <div class="modal-actions">
        <button class="btn btn-outline" onclick="Modal.cerrarForzado()">Cancelar</button>
        <button class="btn btn-primary" onclick="AlumnosView.guardar('${id}')">💾 Guardar cambios</button>
      </div>`);
  },

  // Guarda (crear o editar) un alumno
  guardar(id) {
    const numero   = document.getElementById('f-numero')?.value?.trim();
    const apellidos= document.getElementById('f-apellidos')?.value?.trim();
    const nombres  = document.getElementById('f-nombres')?.value?.trim();
    const estado   = document.getElementById('f-estado')?.value;

    if (!requerido(apellidos, 'Apellidos')) return;
    if (!requerido(nombres,   'Nombres'))   return;

    const seccion = DB.Sesion.getSeccionActiva();
    const datos   = { numero: Number(numero) || 1, apellidos, nombres, estado, seccionId: seccion.id };

    if (id) {
      DB.Alumnos.editar(id, datos);
      toast('✅ Alumno actualizado correctamente');
    } else {
      DB.Alumnos.crear(datos);
      toast('✅ Alumno agregado correctamente');
    }

    Modal.cerrarForzado();
    ChipsTopbar.render(); // Actualizar el contador del chip
    Router.refrescar();
  },

  // Muestra confirmación antes de eliminar
  confirmarEliminar(id) {
    const al = DB.Alumnos.porId(id);
    if (!al) return;

    Modal.abrir(`
      <div class="modal-confirm">
        <div class="confirm-icon">⚠️</div>
        <h2 style="justify-content:center">¿Eliminar alumno?</h2>
        <p><b>${al.apellidos}, ${al.nombres}</b><br>
        Esta acción no se puede deshacer. El historial de notas y asistencia se conservará.</p>
        <div class="modal-actions" style="justify-content:center">
          <button class="btn btn-outline" onclick="Modal.cerrarForzado()">Cancelar</button>
          <button class="btn btn-danger" onclick="AlumnosView.eliminar('${id}')">🗑️ Sí, eliminar</button>
        </div>
      </div>`, '380px');
  },

  eliminar(id) {
    DB.Alumnos.eliminar(id);
    Modal.cerrarForzado();
    ChipsTopbar.render();
    Router.refrescar();
    toast('🗑️ Alumno eliminado', 'info');
  }
};
