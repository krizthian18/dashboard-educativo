/**
 * ============================================================
 * views/notas.js — Vista de Registro de Notas
 * ============================================================
 */

Router.registrar('notas', function () {
  const seccion  = DB.Sesion.getSeccionActiva();
  const anoActivo= DB.Sesion.getAnoActivo();
  if (!anoActivo) return `<div class="page-header"><h1>📝 Notas</h1></div>${emptyState('📅','Selecciona un año académico','')}`;
  if (!seccion)   return `<div class="page-header"><h1>📝 Notas</h1></div>${emptyState('🏫','Elige una sección en la barra superior','')}`;

  const alumnos = DB.Alumnos.activos(seccion.id).sort((a,b)=>Number(a.numero)-Number(b.numero));
  const evs     = DB.Evaluaciones.deSeccion(seccion.id);
  const notas   = DB.Notas.todas();
  const config  = DB.Config.get();

  // Cabeceras de evaluaciones
  const thEvs = evs.map(ev => `
    <th>
      <div class="eval-header">
        <span class="eval-name-label" title="Clic para editar" onclick="NotasView.editarNombre('${ev.id}')">
          ${ev.nombre}
        </span>
        <button class="btn-del-col" onclick="NotasView.eliminarEv('${ev.id}')" title="Eliminar columna">✕</button>
      </div>
    </th>`).join('');

  // Filas de alumnos
  const filas = alumnos.map(al => {
    const nAl = notas[al.id] || {};
    const prom = calcPromedio(nAl, evs, config.tipoPromedio, config.pesos || {});
    const celdas = evs.map(ev => {
      const nota = nAl[ev.id] || '';
      const style = {
        'C': 'background:#fdecea;color:#c0392b',
        'B': 'background:#fef9e7;color:#b7770d',
        'A': 'background:#e8f8ef;color:#1a7a41',
        'AD':'background:#d5f5e3;color:#117a65',
      }[nota] || '';
      return `
        <td style="text-align:center">
          <select class="nota-select" style="${style}"
            onchange="NotasView.setNota('${al.id}','${ev.id}',this)"
            data-alumno="${al.id}" data-ev="${ev.id}">
            <option value="">—</option>
            ${['C','B','A','AD'].map(n=>`<option value="${n}" ${nota===n?'selected':''}>${n}</option>`).join('')}
          </select>
        </td>`;
    }).join('');
    return `
      <tr>
        <td class="td-num">${al.numero}</td>
        <td><div style="font-weight:600">${al.apellidos}</div><div style="font-size:0.78rem;color:var(--muted)">${al.nombres}</div></td>
        ${celdas}
        <td style="text-align:center">${notaCelda(prom)}</td>
      </tr>`;
  }).join('');

  const cuerpo = alumnos.length === 0
    ? `<tr><td colspan="${evs.length+3}">${emptyState('👤','Sin alumnos en esta sección','Agrega alumnos en la sección "Alumnos".')}</td></tr>`
    : filas;

  return `
    <div class="breadcrumb"><span>${anoActivo}</span><span class="sep">›</span><span class="bc-active">📝 Notas — ${seccion.grado} ${seccion.letra}</span></div>
    <div class="page-header page-header-row">
      <div>
        <h1>📝 Registro de Notas</h1>
        <p>Tipo de promedio: <b>${config.tipoPromedio === 'simple' ? 'Simple' : 'Ponderado'}</b></p>
      </div>
      <button class="btn btn-gold" onclick="NotasView.agregarEv()">➕ Nueva evaluación</button>
    </div>

    <!-- Leyenda -->
    <div class="nota-leyenda">
      <span class="ley-label">Escala:</span>
      ${['C','B','A','AD'].map(n=>`<span class="nota-cell ${notaClase(n)}">${n} — ${notaDesc(n)}</span>`).join('')}
    </div>

    <div class="card" style="padding:0;margin-top:16px">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th style="width:40px">N°</th>
              <th style="min-width:200px">Apellidos y Nombres</th>
              ${thEvs}
              <th style="min-width:90px">Promedio</th>
            </tr>
          </thead>
          <tbody>${cuerpo}</tbody>
        </table>
      </div>
    </div>`;
});

const NotasView = {
  setNota(alumnoId, evId, select) {
    const valor = select.value;
    DB.Notas.setNota(alumnoId, evId, valor);
    // Colorear el select
    const estilos = {
      'C':'background:#fdecea;color:#c0392b',
      'B':'background:#fef9e7;color:#b7770d',
      'A':'background:#e8f8ef;color:#1a7a41',
      'AD':'background:#d5f5e3;color:#117a65',
    };
    select.style.cssText = estilos[valor] || '';
    // Actualizar promedio de esa fila sin re-renderizar toda la vista
    const seccion = DB.Sesion.getSeccionActiva();
    const evs     = DB.Evaluaciones.deSeccion(seccion.id);
    const config  = DB.Config.get();
    const nAl     = DB.Notas.deAlumno(alumnoId);
    const prom    = calcPromedio(nAl, evs, config.tipoPromedio, config.pesos || {});
    const row     = select.closest('tr');
    if (row) {
      const last = row.querySelector('td:last-child');
      if (last) last.innerHTML = notaCelda(prom);
    }
  },

  agregarEv() {
    const seccion = DB.Sesion.getSeccionActiva();
    const evs     = DB.Evaluaciones.deSeccion(seccion.id);
    Modal.abrir(`
      <h2>➕ Nueva evaluación</h2>
      <div class="form-group">
        <label>Nombre de la evaluación</label>
        <input type="text" id="f-ev-nombre" placeholder="Ej: Comprensión Lectora" value="Evaluación ${evs.length+1}" />
      </div>
      <div class="modal-actions">
        <button class="btn btn-outline" onclick="Modal.cerrarForzado()">Cancelar</button>
        <button class="btn btn-primary" onclick="NotasView.guardarEv()">➕ Agregar columna</button>
      </div>`, '380px');
  },

  guardarEv() {
    const nombre  = document.getElementById('f-ev-nombre')?.value?.trim();
    if (!requerido(nombre,'Nombre')) return;
    const seccion = DB.Sesion.getSeccionActiva();
    DB.Evaluaciones.agregar(seccion.id, nombre);
    Modal.cerrarForzado();
    Router.refrescar();
    toast('✅ Evaluación agregada');
  },

  eliminarEv(evId) {
    if (!confirm('¿Eliminar esta columna de evaluación? Se perderán las notas ingresadas en ella.')) return;
    const seccion = DB.Sesion.getSeccionActiva();
    DB.Evaluaciones.eliminar(seccion.id, evId);
    Router.refrescar();
    toast('🗑️ Evaluación eliminada', 'info');
  },

  editarNombre(evId) {
    const seccion = DB.Sesion.getSeccionActiva();
    const ev      = DB.Evaluaciones.deSeccion(seccion.id).find(e => e.id === evId);
    if (!ev) return;
    Modal.abrir(`
      <h2>✏️ Renombrar evaluación</h2>
      <div class="form-group">
        <label>Nuevo nombre</label>
        <input type="text" id="f-ev-nombre" value="${ev.nombre}" />
      </div>
      <div class="modal-actions">
        <button class="btn btn-outline" onclick="Modal.cerrarForzado()">Cancelar</button>
        <button class="btn btn-primary" onclick="NotasView.renombrarEv('${evId}')">💾 Guardar</button>
      </div>`, '380px');
  },

  renombrarEv(evId) {
    const nombre  = document.getElementById('f-ev-nombre')?.value?.trim();
    if (!requerido(nombre,'Nombre')) return;
    const seccion = DB.Sesion.getSeccionActiva();
    DB.Evaluaciones.renombrar(seccion.id, evId, nombre);
    Modal.cerrarForzado();
    Router.refrescar();
  }
};
