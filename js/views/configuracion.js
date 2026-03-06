/**
 * ============================================================
 * views/configuracion.js — Vista de Configuración
 * ============================================================
 */
Router.registrar('configuracion', function () {
  const config  = DB.Config.get();
  const seccion = DB.Sesion.getSeccionActiva();
  const evs     = seccion ? DB.Evaluaciones.deSeccion(seccion.id) : [];
  const pesos   = config.pesos || {};
  const totalP  = evs.reduce((s,e) => s + (Number(pesos[e.id]) || 0), 0);

  const opcionesTipo = [
    { val:'simple',    title:'Promedio Simple',    desc:'Todas las evaluaciones tienen el mismo peso.' },
    { val:'ponderado', title:'Promedio Ponderado', desc:'Cada evaluación tiene un % de peso asignable.' },
  ];

  const tipoHTML = opcionesTipo.map(op => `
    <label class="radio-item ${config.tipoPromedio===op.val?'selected':''}"
      onclick="ConfigView.setTipo('${op.val}')">
      <input type="radio" name="tipo" value="${op.val}" ${config.tipoPromedio===op.val?'checked':''} />
      <div>
        <div class="ri-title">${op.title}</div>
        <div class="ri-desc">${op.desc}</div>
      </div>
    </label>`).join('');

  const pesosHTML = config.tipoPromedio === 'ponderado'
    ? `<div class="config-section">
        <h3>⚖️ Pesos por evaluación ${seccion?`(${seccion.grado} ${seccion.letra})`:''}</h3>
        ${evs.length === 0
          ? '<p class="text-muted">Primero crea evaluaciones en "Notas".</p>'
          : `${evs.map(ev => `
              <div class="weight-row">
                <label>${ev.nombre}</label>
                <input type="number" min="0" max="100"
                  value="${pesos[ev.id]||0}"
                  onchange="ConfigView.setPeso('${ev.id}',this.value)" />
                <span class="pct-label">%</span>
              </div>`).join('')}
            <div class="weight-total ${totalP===100?'ok':'error'}">
              ${totalP===100?'✅':'⚠️'} Total: ${totalP}% ${totalP!==100?'(debe sumar 100%)':''}
            </div>`}
      </div>`
    : '';

  const notasOpc = ['C','B','A','AD'].map(n => `
    <label class="radio-item ${config.notaMinima===n?'selected':''}"
      onclick="ConfigView.setNotaMinima('${n}')">
      <input type="radio" name="minima" value="${n}" ${config.notaMinima===n?'checked':''} />
      <div>
        <span class="nota-cell ${notaClase(n)}" style="margin-right:8px">${n}</span>
        <span class="ri-desc">${notaDesc(n)}${n==='B'?' (recomendado)':''}</span>
      </div>
    </label>`).join('');

  return `
    <div class="page-header">
      <h1>⚙️ Configuración</h1>
      <p>Ajusta cómo se calculan las notas y los criterios de aprobación</p>
    </div>
    <div class="grid-2">
      <div class="card">
        <div class="config-section">
          <h3>📊 Tipo de promedio</h3>
          <div class="radio-group">${tipoHTML}</div>
        </div>
        ${pesosHTML}
      </div>
      <div class="card">
        <div class="config-section">
          <h3>🎯 Nota mínima aprobatoria</h3>
          <p class="text-muted" style="margin-bottom:12px">
            Alumnos con esta nota o superior serán Aprobados.
          </p>
          <div class="radio-group">${notasOpc}</div>
        </div>
        <div class="config-section">
          <h3>🔢 Escala numérica interna</h3>
          <p class="text-muted" style="font-size:0.78rem">
            C=1 · B=2 · A=3 · AD=4 (escala fija del sistema)
          </p>
        </div>
      </div>
    </div>`;
});

const ConfigView = {
  setTipo(val) {
    DB.Config.update({ tipoPromedio: val });
    Router.refrescar();
  },
  setNotaMinima(val) {
    DB.Config.update({ notaMinima: val });
    Router.refrescar();
    toast('✅ Nota mínima actualizada');
  },
  setPeso(evId, val) {
    const config = DB.Config.get();
    const pesos  = { ...(config.pesos || {}), [evId]: Number(val) };
    DB.Config.update({ pesos });
    // Actualizar el total mostrado sin recargar todo
    const total  = Object.values(pesos).reduce((s,v)=>s+Number(v),0);
    const div    = document.querySelector('.weight-total');
    if (div) {
      div.className = `weight-total ${total===100?'ok':'error'}`;
      div.textContent = `${total===100?'✅':'⚠️'} Total: ${total}% ${total!==100?'(debe sumar 100%)':''}`;
    }
  }
};


/**
 * ============================================================
 * views/reportes.js — Vista de Reportes
 * ============================================================
 */
Router.registrar('reportes', function () {
  const seccion  = DB.Sesion.getSeccionActiva();
  const anoActivo= DB.Sesion.getAnoActivo();
  if (!anoActivo) return `<div class="page-header"><h1>📄 Reportes</h1></div>${emptyState('📅','Selecciona un año académico','')}`;
  if (!seccion)   return `<div class="page-header"><h1>📄 Reportes</h1></div>${emptyState('🏫','Elige una sección','')}`;

  const config  = DB.Config.get();
  const alumnos = DB.Alumnos.porSeccion(seccion.id).sort((a,b)=>Number(a.numero)-Number(b.numero));
  const evs     = DB.Evaluaciones.deSeccion(seccion.id);
  const notas   = DB.Notas.todas();

  const thEvs   = evs.map(e=>`<th>${e.nombre}</th>`).join('');
  const filas   = alumnos.map(al => {
    const nAl  = notas[al.id] || {};
    const prom = calcPromedio(nAl, evs, config.tipoPromedio, config.pesos||{});
    const apro = prom && notaANum(prom) >= notaANum(config.notaMinima);
    const celdas = evs.map(ev => `<td style="text-align:center">${notaCelda(nAl[ev.id])}</td>`).join('');
    return `
      <tr>
        <td class="td-num">${al.numero}</td>
        <td><b>${al.apellidos}</b>, ${al.nombres}</td>
        ${celdas}
        <td style="text-align:center">${notaCelda(prom)}</td>
        <td>${prom?`<span class="badge ${apro?'badge-activo':'badge-retirado'}">${apro?'✅ Aprobado':'❌ Desaprobado'}</span>`:'—'}</td>
      </tr>`;
  }).join('');

  const selectAlumnos = `<select class="styled-select" style="width:100%" onchange="ReportesView.verIndividual(this.value)">
    <option value="">— Seleccionar —</option>
    ${alumnos.map(al=>`<option value="${al.id}">${al.apellidos}, ${al.nombres}</option>`).join('')}
  </select>`;

  return `
    <div class="page-header">
      <h1>📄 Reportes</h1>
      <p>${anoActivo} › ${seccion.grado} ${seccion.letra}</p>
    </div>

    <!-- Reporte general -->
    <div class="card" style="margin-bottom:16px">
      <div class="card-header">
        <span class="card-title">📋 Reporte General del Aula</span>
        <div style="display:flex;gap:8px">
          <button class="btn btn-outline btn-sm btn-no-print" onclick="imprimir()">🖨️ Imprimir</button>
          <button class="btn btn-gold btn-sm btn-no-print" onclick="ReportesView.exportar()">📊 Exportar CSV</button>
        </div>
      </div>
      <div class="report-header-inst">
        <h2>I.E. Juan Guerrero Quimper</h2>
        <p>Docente: Keisy Miranda Casqui · ${seccion.grado} ${seccion.letra} · Año ${anoActivo}</p>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>N°</th><th>Apellidos y Nombres</th>${thEvs}<th>Promedio</th><th>Estado</th></tr></thead>
          <tbody>${filas||`<tr><td colspan="${evs.length+4}">${emptyState('📝','Sin datos','')}</td></tr>`}</tbody>
        </table>
      </div>
    </div>

    <!-- Reporte individual -->
    <div class="card">
      <div class="card-header"><span class="card-title">👤 Reporte Individual</span></div>
      <div class="form-group" style="max-width:360px">${selectAlumnos}</div>
      <div id="reporte-individual"></div>
    </div>`;
});

const ReportesView = {
  exportar() {
    const seccion = DB.Sesion.getSeccionActiva();
    const ano     = DB.Sesion.getAnoActivo();
    const config  = DB.Config.get();
    const alumnos = DB.Alumnos.porSeccion(seccion.id).sort((a,b)=>Number(a.numero)-Number(b.numero));
    const evs     = DB.Evaluaciones.deSeccion(seccion.id);
    const notas   = DB.Notas.todas();

    const cabeceras = ['N°','Apellidos','Nombres',...evs.map(e=>e.nombre),'Promedio','Estado'];
    const filas = alumnos.map(al => {
      const nAl  = notas[al.id]||{};
      const prom = calcPromedio(nAl,evs,config.tipoPromedio,config.pesos||{});
      const apro = prom && notaANum(prom)>=notaANum(config.notaMinima);
      return [al.numero, al.apellidos, al.nombres, ...evs.map(e=>nAl[e.id]||''), prom, prom?(apro?'Aprobado':'Desaprobado'):''];
    });
    exportarCSV(filas, cabeceras, `Notas_${ano}_${seccion.grado}_${seccion.letra}`);
    toast('✅ Archivo exportado');
  },

  verIndividual(alumnoId) {
    if (!alumnoId) { document.getElementById('reporte-individual').innerHTML=''; return; }
    const seccion = DB.Sesion.getSeccionActiva();
    const ano     = DB.Sesion.getAnoActivo();
    const config  = DB.Config.get();
    const al      = DB.Alumnos.porId(alumnoId);
    const evs     = DB.Evaluaciones.deSeccion(seccion.id);
    const nAl     = DB.Notas.deAlumno(alumnoId);
    const prom    = calcPromedio(nAl, evs, config.tipoPromedio, config.pesos||{});
    const apro    = prom && notaANum(prom) >= notaANum(config.notaMinima);

    const filas = evs.map(ev => `
      <tr>
        <td>${ev.nombre}</td>
        <td>${notaCelda(nAl[ev.id])}</td>
        <td class="text-muted">${notaDesc(nAl[ev.id])}</td>
      </tr>`).join('');

    document.getElementById('reporte-individual').innerHTML = `
      <div class="divider"></div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:10px">
        <div>
          <div style="font-family:var(--font-title);font-size:1.1rem;font-weight:700;color:var(--navy)">${al.apellidos}, ${al.nombres}</div>
          <div class="text-muted">N° ${al.numero} · ${seccion.grado} ${seccion.letra} · ${ano}</div>
        </div>
        <button class="btn btn-outline btn-sm btn-no-print" onclick="imprimir()">🖨️ Imprimir</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Evaluación</th><th>Nota</th><th>Descripción</th></tr></thead>
          <tbody>
            ${filas}
            <tr style="border-top:2px solid var(--navy)">
              <td><b>PROMEDIO FINAL</b></td>
              <td>${notaCelda(prom)}</td>
              <td>${prom?`<span class="badge ${apro?'badge-activo':'badge-retirado'}">${apro?'✅ APROBADO':'❌ DESAPROBADO'}</span>`:'—'}</td>
            </tr>
          </tbody>
        </table>
      </div>`;
  }
};


/**
 * ============================================================
 * views/anos.js — Vista de Gestión de Años y Secciones
 * ============================================================
 */
Router.registrar('anos', function () {
  const anos     = DB.Anos.todos();
  const secciones= DB.Secciones.todas();
  const grados   = ['1ro','2do','3ro','4to','5to','6to'];

  const anosHTML = anos.map(ano => {
    const count = secciones.filter(s=>s.ano===ano).length;
    return `
      <div class="year-chip-card">
        <div class="yc-year">${ano}</div>
        <div class="yc-count">${count} sección${count!==1?'es':''}</div>
      </div>`;
  }).join('');

  const seccionesHTML = anos.map(ano => {
    const secsAno = secciones.filter(s=>s.ano===ano);
    if (!secsAno.length) return '';
    const porGrado = grados.map(g => {
      const sg = secsAno.filter(s=>s.grado===g);
      if (!sg.length) return '';
      const items = sg.map(sec => `
        <div class="section-item">
          <span>🏫 ${sec.grado} ${sec.letra}</span>
          <div class="si-actions">
            <button class="btn btn-outline btn-icon btn-sm" onclick="AnosView.editarSec('${sec.id}')" title="Editar">✏️</button>
            <button class="btn btn-danger btn-icon btn-sm" onclick="AnosView.eliminarSec('${sec.id}')" title="Eliminar">🗑️</button>
          </div>
        </div>`).join('');
      return `<div class="sections-by-grade"><div class="grade-header">${g}</div><div class="sections-list">${items}</div></div>`;
    }).join('');
    return `
      <div class="card" style="margin-bottom:16px">
        <div class="card-header">
          <span class="card-title">📅 ${ano} — ${secsAno.length} sección${secsAno.length!==1?'es':''}</span>
        </div>
        ${porGrado}
      </div>`;
  }).join('');

  return `
    <div class="page-header page-header-row">
      <div>
        <h1>🗂️ Años y Secciones</h1>
        <p>Organiza la estructura académica del sistema</p>
      </div>
      <button class="btn btn-primary" onclick="AnosView.nuevaSec()">➕ Nueva sección</button>
    </div>

    <div class="card" style="margin-bottom:16px">
      <div class="card-header"><span class="card-title">📅 Años disponibles</span></div>
      <div class="years-grid">${anosHTML}</div>
    </div>

    ${seccionesHTML || emptyState('🏫','Aún no hay secciones creadas','Haz clic en "Nueva sección" para comenzar.')}`;
});

const AnosView = {
  _modalSec(sec = null) {
    const anos   = DB.Anos.todos();
    const grados = ['1ro','2do','3ro','4to','5to','6to'];
    const letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    const anoOpc = anos.map(a=>`<option value="${a}" ${sec&&sec.ano===a?'selected':''}>${a}</option>`).join('');
    const grOpc  = grados.map(g=>`<option value="${g}" ${sec&&sec.grado===g?'selected':''}>${g}</option>`).join('');
    const leOpc  = letras.map(l=>`<option value="${l}" ${sec&&sec.letra===l?'selected':''}>${l}</option>`).join('');
    Modal.abrir(`
      <h2>${sec?'✏️ Editar sección':'➕ Nueva sección'}</h2>
      <div class="form-group">
        <label>📅 Año académico</label>
        <select id="f-ano" onchange="AnosView.preview()">${anoOpc}</select>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>🏫 Grado</label>
          <select id="f-grado" onchange="AnosView.preview()">${grOpc}</select>
        </div>
        <div class="form-group">
          <label>🔤 Sección</label>
          <select id="f-letra" onchange="AnosView.preview()">${leOpc}</select>
        </div>
      </div>
      <div class="preview-box">
        <div class="preview-label">Vista previa: </div>
        <div class="preview-value" id="preview-val">${sec?`${sec.ano} › ${sec.grado} ${sec.letra}`:''}</div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-outline" onclick="Modal.cerrarForzado()">Cancelar</button>
        <button class="btn btn-primary" onclick="AnosView.guardarSec('${sec?.id||''}')">
          ${sec?'💾 Guardar':'➕ Crear sección'}
        </button>
      </div>`);
    setTimeout(() => AnosView.preview(), 50);
  },

  preview() {
    const ano   = document.getElementById('f-ano')?.value;
    const grado = document.getElementById('f-grado')?.value;
    const letra = document.getElementById('f-letra')?.value;
    const pv    = document.getElementById('preview-val');
    if (pv) pv.textContent = ano&&grado&&letra ? `${ano} › ${grado} ${letra}` : '—';
  },

  nuevaSec() { this._modalSec(); },
  editarSec(id) {
    const sec = DB.Secciones.porId(id);
    if (sec) this._modalSec(sec);
  },

  guardarSec(id) {
    const ano   = Number(document.getElementById('f-ano')?.value);
    const grado = document.getElementById('f-grado')?.value;
    const letra = document.getElementById('f-letra')?.value;
    const datos = { ano, grado, letra };
    const res   = id ? DB.Secciones.editar(id, datos) : DB.Secciones.crear(datos);
    if (!res.ok) { toast(`⚠️ ${res.msg}`, 'error'); return; }
    Modal.cerrarForzado();
    SelectorAno.render();
    ChipsTopbar.render();
    Router.refrescar();
    toast(id ? '✅ Sección actualizada' : '✅ Sección creada');
  },

  eliminarSec(id) {
    const sec = DB.Secciones.porId(id);
    if (!sec) return;
    Modal.abrir(`
      <div class="modal-confirm">
        <div class="confirm-icon">⚠️</div>
        <h2 style="justify-content:center">¿Eliminar sección?</h2>
        <p><b>${sec.grado} ${sec.letra} — ${sec.ano}</b><br>
        Los alumnos y datos históricos se conservarán.</p>
        <div class="modal-actions" style="justify-content:center">
          <button class="btn btn-outline" onclick="Modal.cerrarForzado()">Cancelar</button>
          <button class="btn btn-danger" onclick="AnosView._doEliminar('${id}')">🗑️ Eliminar</button>
        </div>
      </div>`, '380px');
  },

  _doEliminar(id) {
    DB.Secciones.eliminar(id);
    Modal.cerrarForzado();
    ChipsTopbar.render();
    Router.refrescar();
    toast('🗑️ Sección eliminada', 'info');
  }
};
