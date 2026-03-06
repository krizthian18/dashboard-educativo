/**
 * ============================================================
 * views/asistencia.js — Vista de Control de Asistencia
 * ============================================================
 */

Router.registrar('asistencia', function () {
  const seccion  = DB.Sesion.getSeccionActiva();
  const anoActivo= DB.Sesion.getAnoActivo();
  if (!anoActivo) return `<div class="page-header"><h1>📅 Asistencia</h1></div>${emptyState('📅','Selecciona un año académico','')}`;
  if (!seccion)   return `<div class="page-header"><h1>📅 Asistencia</h1></div>${emptyState('🏫','Elige una sección','')}`;

  const fechaHoy = hoy();
  const alumnos  = DB.Alumnos.activos(seccion.id).sort((a,b)=>Number(a.numero)-Number(b.numero));
  const registroDia = DB.Asistencia.delDia(fechaHoy);

  const estados = [
    { key:'P', emoji:'✅', label:'Presente' },
    { key:'T', emoji:'⏰', label:'Tardanza' },
    { key:'F', emoji:'❌', label:'Falta' },
    { key:'J', emoji:'📋', label:'Justificada' },
  ];

  const filas = alumnos.map(al => {
    const pct       = DB.Asistencia.porcentaje(al.id);
    const enAlerta  = pct < 70;
    const estadoHoy = registroDia[al.id] || '';
    const botonesEst= estados.map(e => `
      <button class="asist-estado asist-${e.key} ${estadoHoy===e.key?'selected':''}"
        title="${e.label}"
        onclick="AsistView.toggle('${al.id}','${e.key}',this,'${fechaHoy}')">
        ${e.emoji}
      </button>`).join('');
    const barColor= colorAsistencia(pct);
    return `
      <tr class="${enAlerta?'alert-row':''}">
        <td class="td-num">${al.numero}</td>
        <td>
          <div style="font-weight:600">${al.apellidos}, ${al.nombres}</div>
          ${enAlerta?'<span style="font-size:0.72rem;color:#e67e22;font-weight:700">⚠️ Asistencia crítica</span>':''}
        </td>
        <td><div style="display:flex;gap:6px;justify-content:center">${botonesEst}</div></td>
        <td>
          <div style="display:flex;align-items:center;gap:8px">
            <div class="asist-bar-wrap">
              <div class="asist-bar" style="width:${pct}%;background:${barColor}"></div>
            </div>
            <span class="asist-summary-pct ${claseAsistencia(pct)}">${pct}%</span>
          </div>
        </td>
      </tr>`;
  }).join('');

  const leyenda = estados.map(e => `
    <span style="display:flex;align-items:center;gap:6px;font-size:0.8rem">
      <span class="asist-estado asist-${e.key}" style="cursor:default">${e.emoji}</span> ${e.label}
    </span>`).join('');

  return `
    <div class="breadcrumb"><span>${anoActivo}</span><span class="sep">›</span><span class="bc-active">📅 Asistencia — ${seccion.grado} ${seccion.letra}</span></div>
    <div class="page-header page-header-row">
      <h1>📅 Control de Asistencia</h1>
      <div style="display:flex;align-items:center;gap:8px">
        <span style="font-size:0.82rem;color:var(--muted)">Fecha:</span>
        <input type="date" class="styled-input" style="width:auto"
          value="${fechaHoy}" onchange="AsistView.cambiarFecha(this.value)" />
      </div>
    </div>

    <div class="card" style="margin-bottom:16px;display:flex;gap:16px;flex-wrap:wrap;align-items:center">
      ${leyenda}
      <span style="margin-left:auto;font-size:0.78rem;color:var(--muted)">
        🟢 ≥85% · 🟡 ≥70% · 🔴 &lt;70% (alerta)
      </span>
    </div>

    <div class="card" style="padding:0">
      <div class="table-wrap">
        <table>
          <thead><tr><th>N°</th><th>Alumno</th><th style="text-align:center">Estado del día</th><th>% Asistencia</th></tr></thead>
          <tbody id="tbody-asist">
            ${alumnos.length===0 ? `<tr><td colspan="4">${emptyState('👤','Sin alumnos activos','')}</td></tr>` : filas}
          </tbody>
        </table>
      </div>
    </div>`;
});

const AsistView = {
  toggle(alumnoId, estado, btn, fecha) {
    const actual   = btn.classList.contains('selected') ? estado : '';
    const nuevoEst = actual === estado ? '' : estado;
    DB.Asistencia.setEstado(fecha, alumnoId, nuevoEst);

    // Actualizar botones de esa fila sin re-renderizar
    const row = btn.closest('tr');
    row.querySelectorAll('.asist-estado').forEach(b => b.classList.remove('selected'));
    if (nuevoEst) btn.classList.add('selected');

    // Actualizar barra de porcentaje
    const pct      = DB.Asistencia.porcentaje(alumnoId);
    const barWrap  = row.querySelector('.asist-bar-wrap .asist-bar');
    const pctSpan  = row.querySelector('.asist-summary-pct');
    if (barWrap) { barWrap.style.width = pct+'%'; barWrap.style.background = colorAsistencia(pct); }
    if (pctSpan) {
      pctSpan.textContent = pct+'%';
      pctSpan.className = `asist-summary-pct ${claseAsistencia(pct)}`;
    }
    // Alerta
    if (pct < 70) { row.classList.add('alert-row'); }
    else          { row.classList.remove('alert-row'); }
  },

  cambiarFecha(fecha) {
    // Re-renderizar solo los botones de estado
    const seccion = DB.Sesion.getSeccionActiva();
    if (!seccion) return;
    const alumnos   = DB.Alumnos.activos(seccion.id);
    const registro  = DB.Asistencia.delDia(fecha);
    const estados   = ['P','T','F','J'];

    document.querySelectorAll('#tbody-asist tr').forEach((row, i) => {
      const al       = alumnos[i];
      if (!al) return;
      const estadoHoy= registro[al.id] || '';
      row.querySelectorAll('.asist-estado').forEach((btn, j) => {
        btn.classList.toggle('selected', estados[j] === estadoHoy);
        // Re-asignar onclick con nueva fecha
        btn.onclick = () => AsistView.toggle(al.id, estados[j], btn, fecha);
      });
    });
  }
};
