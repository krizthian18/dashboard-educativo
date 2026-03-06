/**
 * ============================================================
 * views/dashboard.js — Vista del Dashboard Principal
 * ============================================================
 * Muestra el resumen general del aula:
 * - Tarjetas de estadísticas (total alumnos, promedio, etc.)
 * - Gráfico de barras de rendimiento
 * - Gráfico de dona aprobados/desaprobados
 * - Tabla de alumnos destacados/en riesgo
 * ============================================================
 */

Router.registrar('dashboard', function () {
  const seccion  = DB.Sesion.getSeccionActiva();
  const anoActivo= DB.Sesion.getAnoActivo();
  const config   = DB.Config.get();

  // Si no hay sección seleccionada
  if (!anoActivo || !seccion) {
    return `
      <div class="page-header">
        <h1>📊 Dashboard</h1>
      </div>
      ${emptyState('📅', 'Selecciona un año y sección', 'Usa los controles de la barra superior para comenzar.')}`;
  }

  const alumnos   = DB.Alumnos.activos(seccion.id);
  const evs       = DB.Evaluaciones.deSeccion(seccion.id);
  const notas     = DB.Notas.todas();

  // Calcular promedio de cada alumno
  const promedios = alumnos.map(al => {
    const nAl = notas[al.id] || {};
    return {
      alumno: al,
      promedio: calcPromedio(nAl, evs, config.tipoPromedio, config.pesos || {})
    };
  });

  const aprobados    = promedios.filter(p => p.promedio && notaANum(p.promedio) >= notaANum(config.notaMinima)).length;
  const desaprobados = promedios.length - aprobados;

  // Promedio general del aula
  const vals = promedios.map(p => notaANum(p.promedio)).filter(v => v > 0);
  const promedioGeneral = vals.length > 0
    ? numANota(vals.reduce((a, b) => a + b, 0) / vals.length)
    : '—';

  // Porcentaje aprobados
  const pctAprobados = promedios.length > 0 ? Math.round(aprobados / promedios.length * 100) : 0;

  // ── STATS CARDS ──
  const statsHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(26,39,68,0.1)">🧑‍🎓</div>
        <div class="stat-info">
          <div class="value">${alumnos.length}</div>
          <div class="label">Total Alumnos</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(201,168,76,0.15)">📈</div>
        <div class="stat-info">
          <div class="value">${promedioGeneral}</div>
          <div class="label">Promedio General</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(39,174,96,0.12)">✅</div>
        <div class="stat-info">
          <div class="value">${aprobados} <small style="font-size:0.9rem;color:var(--success)">(${pctAprobados}%)</small></div>
          <div class="label">Aprobados</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(231,76,60,0.1)">❌</div>
        <div class="stat-info">
          <div class="value">${desaprobados} <small style="font-size:0.9rem;color:var(--danger)">(${100-pctAprobados}%)</small></div>
          <div class="label">Desaprobados</div>
        </div>
      </div>
    </div>`;

  // ── GRÁFICO DE BARRAS ──
  const colores = { 'AD':'#27ae60','A':'#2ecc71','B':'#f39c12','C':'#e74c3c' };
  const barras  = promedios.slice(0, 14).map(({ alumno, promedio }) => {
    const pct   = (notaANum(promedio) / 4) * 100;
    const color = colores[promedio] || '#ddd';
    const apell = alumno.apellidos.split(' ')[0];
    return `
      <div class="chart-bar-item">
        <div class="chart-bar" style="height:${Math.max(pct,5)}%;background:${color}" title="${alumno.apellidos}: ${promedio || 'Sin nota'}"></div>
        <span class="chart-bar-label">${apell}</span>
      </div>`;
  }).join('');

  // ── DONUT SVG ──
  const total  = Math.max(promedios.length, 1);
  const ratio  = aprobados / total;
  const R = 40, CX = 50, CY = 50;
  const circum = 2 * Math.PI * R;
  const arcAprob= circum * ratio;
  const arcDesap= circum * (1 - ratio);

  const donutSVG = `
    <svg width="110" height="110" viewBox="0 0 100 100">
      <circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="#f0ece0" stroke-width="14"/>
      ${promedios.length > 0 ? `
        <circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="#27ae60" stroke-width="14"
          stroke-dasharray="${arcAprob} ${arcDesap}"
          transform="rotate(-90 ${CX} ${CY})"/>
        <circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="#e74c3c" stroke-width="14"
          stroke-dasharray="${arcDesap} ${arcAprob}"
          stroke-dashoffset="${-arcAprob}"
          transform="rotate(-90 ${CX} ${CY})"/>
      ` : ''}
      <text x="${CX}" y="${CY+5}" text-anchor="middle" font-size="11" font-weight="700" fill="#1a2744" font-family="DM Sans,sans-serif">
        ${promedios.length ? pctAprobados + '%' : '—'}
      </text>
    </svg>`;

  // ── TABLA DE RANKING ──
  const tablaFilas = promedios
    .sort((a, b) => notaANum(b.promedio) - notaANum(a.promedio))
    .map(({ alumno, promedio }, i) => {
      const esRiesgo    = promedio && notaANum(promedio) < notaANum(config.notaMinima);
      const esDestacado = promedio === 'AD';
      const rankClass   = i === 0 ? 'rank-1' : i === 1 ? 'rank-2' : i === 2 ? 'rank-3' : 'rank-n';
      const estadoTag   = esRiesgo
        ? '<span class="badge badge-observado">⚠️ En riesgo</span>'
        : esDestacado
          ? '<span class="badge badge-activo">🏆 Destacado</span>'
          : '<span class="badge badge-activo">✅ Regular</span>';
      return `
        <tr>
          <td><span class="rank-badge ${rankClass}">${i + 1}</span></td>
          <td><b>${alumno.apellidos}</b>, ${alumno.nombres}</td>
          <td>${notaCelda(promedio)}</td>
          <td>${estadoTag}</td>
        </tr>`;
    }).join('');

  return `
    <div class="page-header">
      <h1>📊 Dashboard</h1>
      <p>${seccion.grado} ${seccion.letra} — ${anoActivo} · Actualizado: ${fechaLegible(hoy())}</p>
    </div>

    ${statsHTML}

    <div class="grid-2" style="margin-bottom:16px">
      <!-- Gráfico de barras -->
      <div class="card">
        <div class="card-header">
          <span class="card-title">📈 Rendimiento por alumno</span>
          <div style="display:flex;gap:10px;font-size:0.75rem">
            ${Object.entries(colores).map(([n,c]) =>
              `<span style="display:flex;align-items:center;gap:4px">
                <span style="width:10px;height:10px;border-radius:2px;background:${c};display:inline-block"></span>${n}
              </span>`
            ).join('')}
          </div>
        </div>
        ${promedios.length === 0
          ? emptyState('📭', 'Sin datos de notas aún', '')
          : `<div class="chart-bar-group">${barras}</div>`}
      </div>

      <!-- Gráfico de dona -->
      <div class="card">
        <div class="card-header">
          <span class="card-title">🍩 Distribución</span>
        </div>
        <div class="donut-wrap">
          ${donutSVG}
          <div class="donut-legend">
            <div class="donut-legend-item">
              <div class="donut-dot" style="background:#27ae60"></div>
              Aprobados: <b>${aprobados}</b>
            </div>
            <div class="donut-legend-item">
              <div class="donut-dot" style="background:#e74c3c"></div>
              Desaprobados: <b>${desaprobados}</b>
            </div>
            <div class="donut-legend-item">
              <div class="donut-dot" style="background:#ccc"></div>
              Sin notas: <b>${promedios.filter(p => !p.promedio).length}</b>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Tabla ranking -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">🏆 Alumnos — Destacados y en Riesgo</span>
      </div>
      ${promedios.length === 0
        ? emptyState('📝', 'Aún no hay notas registradas', 'Ve a la sección Notas para ingresar calificaciones.')
        : `<div class="table-wrap">
            <table>
              <thead><tr><th>#</th><th>Apellidos y Nombres</th><th>Promedio</th><th>Estado</th></tr></thead>
              <tbody>${tablaFilas}</tbody>
            </table>
          </div>`}
    </div>`;
});
