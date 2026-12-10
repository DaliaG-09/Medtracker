"use strict";

/* ================= Estado ================= */

const CLAVE = "medtracker-dalia";
let estado = cargar();
let simulacion = {}; // notas de prueba del simulador (no se guardan)
let pila = []; // pantallas visitadas, para el botón "Volver"
let anterior = null;

function cargar() {
  try {
    const texto = localStorage.getItem(CLAVE);
    if (texto) return migrar(JSON.parse(texto));
  } catch (e) { /* sin almacenamiento disponible */ }
  return migrar(JSON.parse(JSON.stringify(DATOS_INICIALES)));
}

function migrar(s) {
  for (const [k, v] of Object.entries(VALORES_NUEVOS)) if (s[k] === undefined) s[k] = JSON.parse(JSON.stringify(v));
  for (const c of s.cursos || []) if (c.cicloMalla === undefined && CICLO_MALLA[c.id]) c.cicloMalla = CICLO_MALLA[c.id];
  return s;
}

function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch (e) { /* ignorar */ }
}

/* ================= Utilidades ================= */

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = parseFloat(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
};
const f2 = (n) => (n == null ? "–" : n.toFixed(2));
const f1 = (n) => (n == null ? "–" : (Math.round(n * 10) / 10).toString());
const creditosTxt = (n) => `${n} crédito${n === 1 ? "" : "s"}`;
const limitar = (n, a, b) => Math.min(b, Math.max(a, n));

const PALABRAS = { 11: "once", 12: "doce", 13: "trece", 14: "catorce", 15: "quince", 16: "dieciséis", 17: "diecisiete", 18: "dieciocho", 19: "diecinueve", 20: "veinte" };

const cicloPorId = (id) => estado.ciclos.find((c) => c.id === id);
const nombreCiclo = (id) => cicloPorId(id)?.nombre ?? id;
const cursoPorId = (id) => estado.cursos.find((c) => c.id === id);

/* ================= Cálculos ================= */

// Promedio ponderado: suma de (nota × créditos) / créditos.
// Parte del promedio oficial del récord y le suma las notas registradas en la app.
function resumen(extra = []) {
  let puntos = estado.base.promedio * estado.base.creditos;
  let creditos = estado.base.creditos;
  for (const c of estado.cursos) {
    // Las notas marcadas "enRecord" ya están dentro del promedio oficial: no se suman otra vez.
    if (c.notaFinal != null && !c.enRecord) { puntos += c.notaFinal * c.creditos; creditos += c.creditos; }
  }
  for (const e of extra) { puntos += e.nota * e.creditos; creditos += e.creditos; }
  const restantes = estado.totalCreditos - creditos;
  return {
    puntos,
    creditos,
    promedio: puntos / creditos,
    restantes,
    necesario: necesarioPara(estado.meta, puntos, restantes),
    avance: limitar(creditos / estado.totalCreditos, 0, 1),
  };
}

function necesarioPara(meta, puntos, restantes) {
  if (restantes <= 0) return null;
  return (meta * estado.totalCreditos - puntos) / restantes;
}

function estadoCurso(c) {
  if (c.notaFinal != null) return "aprobado";
  if (c.ciclo === estado.cicloActual) return "curso";
  return "pendiente";
}

// Objetivo del curso: el que ella ponga, o el promedio que necesita (redondeado hacia arriba a 0.1).
function objetivoDe(c, necesario) {
  if (c.objetivo != null) return c.objetivo;
  if (necesario == null) return null;
  return limitar(Math.ceil(necesario * 10) / 10, 0, 20);
}

// Situación dentro del curso según los pesos del sílabo.
function infoEvaluaciones(c, objetivo) {
  let pesoEvaluado = 0, suma = 0, pesoTotal = 0;
  for (const e of c.evaluaciones) {
    const p = num(e.peso), n = num(e.nota);
    if (p == null) continue;
    pesoTotal += p;
    if (n != null) { pesoEvaluado += p; suma += p * n; }
  }
  const pesoRestante = Math.max(0, 100 - pesoEvaluado);
  return {
    pesoTotal,
    pesoEvaluado,
    pesoRestante,
    llevas: pesoEvaluado > 0 ? suma / pesoEvaluado : null,
    asegurado: suma / 100, // nota final si sacara 0 en lo que falta
    necesitaResto: pesoRestante > 0 && objetivo != null ? (objetivo * 100 - suma) / pesoRestante : null,
  };
}

// Texto corto "necesitas X" para un examen pendiente del curso.
function textoNecesitaEv(c, R) {
  const info = infoEvaluaciones(c, objetivoDe(c, R.necesario));
  if (info.necesitaResto == null) return "";
  if (info.necesitaResto <= 0) return `<span class="ex-necesita ok">Ya lo tienes</span>`;
  if (info.necesitaResto > 20) return `<span class="ex-necesita">Más de 20</span>`;
  return `<span class="ex-necesita">Necesitas ${f1(Math.max(info.necesitaResto, 0))}</span>`;
}

function chipCurso(c, necesario) {
  if (c.notaFinal != null) return { texto: `Nota ${f1(c.notaFinal)}`, clase: "ok" };
  const obj = objetivoDe(c, necesario);
  const info = infoEvaluaciones(c, obj);
  if (info.pesoEvaluado > 0 && info.pesoRestante > 0 && info.necesitaResto != null) {
    if (info.necesitaResto <= 0) return { texto: "¡Asegurado!", clase: "ok" };
    if (info.necesitaResto > 20) return { texto: "Ajusta la meta", clase: "" };
    return { texto: `Te falta: ${f1(info.necesitaResto)}`, clase: "" };
  }
  return { texto: `Meta ${f1(obj)}`, clase: "" };
}

/* ================= Vistas ================= */


const NOMBRES_RUTA = { inicio: "Inicio", plan: "Mi plan", cursos: "Cursos", simular: "Simular", ajustes: "Ajustes", logros: "Stickers", jugar: "Jugar", curso: "el curso" };

function botonVolver(porDefecto) {
  const destino = anterior ? anterior.split("/")[0] : porDefecto;
  return `<button class="volver" data-accion="volver" data-defecto="${porDefecto}">← Volver a ${esc(NOMBRES_RUTA[destino] || "Inicio")}</button>`;
}

function botonAjustesCelular() {
  return `<a class="boton-icono solo-celular" href="#ajustes" aria-label="Ajustes">
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#8A1240" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"></path></svg>
  </a>`;
}

// Panel con encabezado de color (rosa o vino) y número opcional.
function panel({ num, titulo, sub = "", color = "rosa", chips = "", cuerpo }) {
  return `<section class="panel">
    <div class="panel-cabeza ${color}">
      ${num ? `<span class="panel-num">${num}</span>` : ""}
      <div class="panel-titulos"><h2>${titulo}</h2>${sub ? `<p>${sub}</p>` : ""}</div>
      ${chips ? `<div class="panel-chips">${chips}</div>` : ""}
    </div>
    <div class="panel-cuerpo">${cuerpo}</div>
  </section>`;
}

function promedioDeCursos(cursos, notaDe = (c) => c.notaFinal) {
  let p = 0, cr = 0;
  for (const c of cursos) { const n = notaDe(c); if (n != null) { p += n * c.creditos; cr += c.creditos; } }
  return { promedio: cr ? p / cr : null, creditos: cr, total: cursos.reduce((s, c) => s + c.creditos, 0) };
}

// Estado del curso para la tabla: texto, clase de color y lo que va en la columna de nota.
function estadoTabla(c, R) {
  if (c.notaFinal != null) {
    return { chip: "Aprobado", clase: "ok", nota: `<span class="nota-tabla ${c.notaFinal < R.promedio - 0.004 ? "baja" : ""}">${f1(c.notaFinal)}</span>` };
  }
  const obj = objetivoDe(c, R.necesario);
  const info = infoEvaluaciones(c, obj);
  if (info.pesoEvaluado > 0) {
    const falta = info.necesitaResto;
    const txt = falta == null ? "" : falta <= 0 ? "¡asegurado!" : falta > 20 ? "ajusta la meta" : `necesitas ${f1(falta)}`;
    return { chip: "En curso", clase: "curso", nota: `<span class="nota-detalle">llevas <b>${f1(info.llevas)}</b>${txt ? ` · ${txt}` : ""}</span>` };
  }
  return { chip: c.ciclo === estado.cicloActual ? "Te falta nota" : "Pendiente", clase: c.ciclo === estado.cicloActual ? "falta" : "", nota: `<span class="nota-detalle">meta <b>${f1(obj)}</b></span>` };
}

// Cursos de la malla de este ciclo que ya llevó antes (adelantados).
const adelantadosDe = (cicloId) => estado.cursos.filter((c) => c.cicloMalla === cicloId && c.ciclo !== cicloId);

function tablaCursos(cursos, R, { columnaSilabo = false, cicloId = null } = {}) {
  const extra = cicloId ? adelantadosDe(cicloId).map((c) => `<tr class="fila-adelantada">
      <th scope="row"><a href="#curso/${encodeURIComponent(c.id)}">${esc(c.nombre)}</a><span class="etiqueta-malla">Ya lo llevaste en ${esc(nombreCiclo(c.ciclo))}</span></th>
      <td class="num-celda">${c.creditos}</td>
      <td><span class="estado-chip adelantado">Adelantado</span></td>
      <td class="nota-celda">${c.notaFinal != null ? `<span class="nota-tabla">${f1(c.notaFinal)}</span>` : `<span class="nota-detalle">en ${esc(nombreCiclo(c.ciclo))}</span>`}</td>
      <td class="abrir-celda"><a class="abrir" href="#curso/${encodeURIComponent(c.id)}">Abrir</a></td>
    </tr>`).join("") : "";
  const filas = cursos.map((c) => {
    const e = estadoTabla(c, R);
    const evs = c.evaluaciones.filter((x) => num(x.peso) != null);
    const silabo = evs.length ? `${evs.length} evaluaci${evs.length === 1 ? "ón" : "ones"}` : "Sin evaluaciones aún";
    return `<tr>
      <th scope="row"><a href="#curso/${encodeURIComponent(c.id)}">${esc(c.nombre)}</a>${c.cicloMalla && c.cicloMalla !== c.ciclo ? `<span class="etiqueta-malla">Adelantado: en la malla es de ${esc(nombreCiclo(c.cicloMalla))}</span>` : ""}</th>
      <td class="num-celda">${c.creditos}</td>
      <td><span class="estado-chip ${e.clase}">${e.chip}</span>${columnaSilabo ? `<span class="silabo">${silabo}</span>` : ""}</td>
      <td class="nota-celda">${e.nota}</td>
      <td class="abrir-celda"><a class="abrir" href="#curso/${encodeURIComponent(c.id)}">Abrir</a></td>
    </tr>`;
  }).join("");
  return `<div class="tabla-caja"><table class="tabla">
    <thead><tr><th scope="col" style="width: 40%">Curso</th><th scope="col" style="width: 11%">Créditos</th><th scope="col" style="width: 22%">Estado</th><th scope="col" style="width: 17%">Nota</th><th scope="col" style="width: 10%"><span class="oculto-visual">Abrir</span></th></tr></thead>
    <tbody>${filas}${extra}</tbody></table></div>${extra ? `<p class="ayuda nota-adelantados">Los cursos adelantados ya cuentan en el ciclo en que los llevaste; aquí solo aparecen de referencia.</p>` : ""}`;
}

const LEYENDA = `<div class="leyenda">
  <span>Cómo leer los colores:</span>
  <span><i class="punto ok"></i>Aprobado</span>
  <span><i class="punto curso"></i>En curso</span>
  <span><i class="punto falta"></i>Te falta nota</span>
  <span><b class="nota-tabla">16</b> sube o mantiene tu promedio · <b class="nota-tabla baja">13</b> lo baja</span>
</div>`;

function cicloAnterior(id) {
  const i = estado.ciclos.findIndex((ci) => ci.id === id);
  return i > 0 ? estado.ciclos[i - 1] : null;
}

// Flechas para cambiar el ciclo actual hacia atrás o adelante.
function navCiclo() {
  const ant = cicloAnterior(estado.cicloActual), sig = siguienteCiclo(estado.cicloActual);
  const corto = (ci) => esc(ci.nombre.includes("Internado") ? "Internado" : ci.nombre);
  return `<div class="nav-ciclo">
    ${ant ? `<button class="nav-ciclo-btn" data-accion="ciclo-actual" data-id="${esc(ant.id)}" aria-label="Volver al ciclo ${corto(ant)}">‹ ${corto(ant)}</button>` : ""}
    ${sig ? `<button class="nav-ciclo-btn" data-accion="ciclo-actual" data-id="${esc(sig.id)}" aria-label="Pasar al ciclo ${corto(sig)}">${corto(sig)} ›</button>` : ""}
  </div>`;
}

function siguienteCiclo(id) {
  const i = estado.ciclos.findIndex((ci) => ci.id === id);
  return estado.ciclos[i + 1] ?? null;
}

function filaCurso(c, R) {
  const chip = chipCurso(c, R.necesario);
  const est = estadoCurso(c);
  let detalle = `${creditosTxt(c.creditos)}`;
  const info = infoEvaluaciones(c, objetivoDe(c, R.necesario));
  if (est === "aprobado") detalle += " · aprobado";
  else if (info.pesoEvaluado > 0) detalle += ` · llevas ${f1(info.llevas)} con ${f1(info.pesoEvaluado)} % evaluado`;
  return `<a class="fila" href="#curso/${encodeURIComponent(c.id)}">
    <div><p class="nombre">${esc(c.nombre)}</p><p class="detalle">${detalle}</p></div>
    <span class="chip ${chip.clase}">${esc(chip.texto)}</span>
  </a>`;
}

function vistaInicio() {
  const R = resumen();
  const delCiclo = estado.cursos.filter((c) => c.ciclo === estado.cicloActual);
  const metas = [...new Set([15, 15.5, 16, estado.meta])].sort((a, b) => a - b);
  const examenes = proximosExamenes();
  const animo = animoMascota(R, examenes);
  const diasInternado = diasHasta(estado.fechaInternado);
  const promCiclo = promedioDeCursos(delCiclo);
  const cicloCompleto = delCiclo.length > 0 && delCiclo.every((c) => c.notaFinal != null);
  const sig = siguienteCiclo(estado.cicloActual);

  let textoNecesario;
  if (R.necesario == null) {
    textoNecesario = `<p class="etiqueta">Ya registraste todos tus créditos. Tu promedio final es</p>
      <p class="numero-grande">${f2(R.promedio)}</p>`;
  } else {
    textoNecesario = `<p class="etiqueta">Tu promedio de aquí al final debe ser</p>
      <p class="numero-grande" data-contar="${R.necesario.toFixed(2)}">${f2(R.necesario)}</p>
      <p class="etiqueta">para terminar la carrera con ${f2(estado.meta)}</p>
      <button class="enlace-boton" data-accion="explicar">¿Cómo se calcula?</button>`;
  }

  const escenarios = R.restantes > 0 ? metas.map((m) => {
    const n = necesarioPara(m, R.puntos, R.restantes);
    const activa = m === estado.meta;
    return `<button class="escenario ${activa ? "activo" : ""}" data-accion="meta" data-valor="${m}" aria-pressed="${activa}">
      <span>Terminar en ${m.toFixed(1)}${activa ? " · tu meta" : ""}</span><b>${n > 20 ? "+20" : f2(n)}</b>
    </button>`;
  }).join("") : "";

  return `
    <div class="encabezado">
      <div>
        <p class="saludo">Ciclo ${esc(nombreCiclo(estado.cicloActual))} · ${esc(estado.nombre)}</p>
        <h1 class="titulo-grande">${tituloMotivador(R, examenes)}</h1>
      </div>
      ${botonAjustesCelular()}
    </div>

    <div class="fila-tarjetas">
      <section class="tarjeta tarjeta-principal" aria-label="Resumen de tu promedio">
        <svg class="flor-esquina" viewBox="-40 -40 80 80" aria-hidden="true"><use href="#flor-grande"></use></svg>
        <div class="resumen">
          <div class="circulo"><b data-contar="${R.promedio.toFixed(2)}">${f2(R.promedio)}</b><span>promedio</span></div>
          <div class="necesitas">${textoNecesario}</div>
        </div>
        <div class="barra" role="img" aria-label="${Math.round(R.avance * 100)} % de la carrera aprobada"><div style="width:${(R.avance * 100).toFixed(1)}%"></div></div>
        <p class="nota-pie">${R.creditos} de ${estado.totalCreditos} créditos · ${Math.round(R.avance * 100)} % del camino</p>
      </section>
      ${escenarios ? `<section class="tarjeta tarjeta-lado">
        <h2>¿Y si cambio la meta?</h2>
        <p class="ayuda">Lo que necesitarías en los ${R.restantes} créditos restantes. Toca una para usarla.</p>
        <div class="escenarios">${escenarios}</div>
      </section>` : ""}
    </div>

    ${panel({
      num: 1, titulo: `Este ciclo · ${esc(nombreCiclo(estado.cicloActual))}`, sub: "Tus cursos de ahora y cómo vas en cada uno", color: "rosa",
      chips: `${delCiclo.length ? `<span class="chip-panel">${delCiclo.length} curso${delCiclo.length === 1 ? "" : "s"} · ${promCiclo.total} créditos</span>
        <span class="chip-panel amarillo">${promCiclo.promedio == null ? "Sin notas aún" : `Promedio del ciclo: ${f2(promCiclo.promedio)}`}</span>` : ""}${navCiclo()}`,
      cuerpo: delCiclo.length
        ? `${tablaCursos(delCiclo, R, { cicloId: estado.cicloActual })}${LEYENDA}${cicloCompleto && sig ? `<div class="acciones"><button class="boton boton-vino" data-accion="ciclo-actual" data-id="${esc(sig.id)}">Ciclo completo: pasar a ${esc(sig.nombre)} →</button></div>` : ""}`
        : `<p class="vacio">No hay cursos en el ciclo ${esc(nombreCiclo(estado.cicloActual))}. Agrégalos o muévelos desde <a href="#plan">Mi plan</a>.</p>`,
    })}

    ${panel({
      num: 2, titulo: "Lo que viene", sub: "Exámenes con fecha y cuenta regresiva", color: "vino",
      cuerpo: `<div class="lo-que-viene">
        <div class="examenes-caja">
          ${examenes.length ? `<ul class="examenes">${examenes.slice(0, 4).map((x) => `<li>
              <a href="#curso/${encodeURIComponent(x.curso.id)}"><span class="ex-nombre">${esc(x.ev.nombre || "Evaluación")}</span><span class="ex-curso">${esc(x.curso.nombre)} · ${esc(formatoFecha(x.ev.fecha))}</span></a>
              <span class="ex-lado"><span class="ex-dias ${x.dias <= 3 ? "pronto" : ""}">${textoDias(x.dias)}</span>${textoNecesitaEv(x.curso, R)}</span>
            </li>`).join("")}</ul>`
            : `<div class="sin-examenes"><p><strong>Todavía no hay exámenes</strong></p><p class="ayuda">Agrega las evaluaciones de tus cursos con su peso y su fecha.</p></div>`}
          <div class="acciones"><button class="boton boton-amarillo" data-accion="nuevo-examen">+ Agregar examen</button></div>
        </div>
        <div class="mascota-mini">
          <div class="mascota-caja">${mascotaSVG(animo, 92)}</div>
          <div>
            <p class="mascota-texto">${mensajeMascota(animo, R, examenes)}</p>
            ${diasInternado != null && diasInternado > 0 ? `<p class="contador-internado"><b data-contar="${diasInternado}" data-dec="0">${diasInternado}</b> días para el internado</p>` : ""}
          </div>
        </div>
      </div>`,
    })}

    ${panel({
      num: 3, titulo: "Tu camino", sub: "Promedio de cada semestre: rosado del récord, naranja de lo que registras aquí", color: "rosa",
      cuerpo: graficoSVG(),
    })}
  `;
}

function vistaPlan() {
  const R = resumen();
  const opciones = (sel) => estado.ciclos.map((ci) => `<option value="${esc(ci.id)}" ${ci.id === sel ? "selected" : ""}>${esc(ci.nombre)}</option>`).join("");

  const tarjetas = estado.ciclos.map((ci) => {
    const cursos = estado.cursos.filter((c) => c.ciclo === ci.id);
    const creditos = cursos.reduce((s, c) => s + c.creditos, 0);
    const actual = ci.id === estado.cicloActual;
    const filas = cursos.map((c) => {
      const est = estadoCurso(c);
      const sello = est === "aprobado" ? `<span class="sello ok">Nota ${f1(c.notaFinal)}</span>`
        : est === "curso" ? `<span class="sello curso">En curso</span>`
        : `<span class="sello">Meta ${f1(objetivoDe(c, R.necesario))}</span>`;
      return `<div class="ciclo-curso">
        <div><a href="#curso/${encodeURIComponent(c.id)}">${esc(c.nombre)}</a><p class="detalle">${creditosTxt(c.creditos)}</p></div>
        ${sello}
        <label class="oculto-visual" for="mover-${esc(c.id)}">Mover ${esc(c.nombre)} a otro ciclo</label>
        <select class="selector-ciclo" id="mover-${esc(c.id)}" data-accion="mover" data-id="${esc(c.id)}">${opciones(c.ciclo)}</select>
      </div>`;
    }).join("");
    return `<section class="ciclo ${actual ? "actual" : ""}">
      <div class="ciclo-cabeza"><h2>${esc(ci.nombre)}</h2><span>${creditos} créditos</span></div>
      ${filas || `<p class="ayuda">Sin cursos todavía.</p>`}
      ${adelantadosDe(ci.id).map((c) => `<div class="ciclo-curso adelantado-plan">
        <div><a href="#curso/${encodeURIComponent(c.id)}">${esc(c.nombre)}</a><p class="detalle">Ya lo llevaste en ${esc(nombreCiclo(c.ciclo))}</p></div>
        <span class="sello adelantado">${c.notaFinal != null ? `Adelantado · ${f1(c.notaFinal)}` : "Adelantado"}</span>
      </div>`).join("")}
      <div class="acciones">${actual ? `<span class="sello curso">Ciclo actual</span>` : `<button class="boton boton-claro" data-accion="ciclo-actual" data-id="${esc(ci.id)}">Es mi ciclo actual</button>`}</div>
    </section>`;
  }).join("");

  const totalPlan = estado.cursos.filter((c) => c.notaFinal == null).reduce((s, c) => s + c.creditos, 0);
  const avisoPlan = totalPlan !== R.restantes
    ? `<p class="mensaje alerta">Tu plan suma ${totalPlan} créditos pendientes, pero te faltan ${R.restantes} para llegar a ${estado.totalCreditos}. Revisa si falta o sobra algún curso.</p>`
    : "";

  return `
    <div class="encabezado">
      <div><p class="saludo">Así vas a llevar tus cursos</p><h1 class="titulo-pagina">Mi plan</h1></div>
      ${botonAjustesCelular()}
    </div>
    <section class="tarjeta tarjeta-tablero"><h2>Tu tablero</h2>${tableroHTML()}</section>
    ${avisoPlan}
    <div class="ciclos">${tarjetas}</div>

    <section class="tarjeta" style="margin-top: 24px">
      <h2 style="font-size: 22px; color: var(--vino-medio)">Agregar un curso</h2>
      <p class="ayuda" style="margin: 4px 0 12px">Por ejemplo, si cambia la malla o tienes que volver a llevar uno.</p>
      <form class="grupo" data-form="nuevo-curso">
        <label class="campo">Nombre<input class="entrada" name="nombre" required></label>
        <label class="campo">Créditos<input class="entrada" name="creditos" type="number" min="1" max="30" step="1" required></label>
        <label class="campo">Ciclo<select class="entrada" name="ciclo">${opciones(estado.cicloActual)}</select></label>
        <div class="campo" style="justify-content: flex-end"><button class="boton">Agregar</button></div>
      </form>
    </section>
  `;
}

let verTodosProximos = false;

function vistaCursos(pestana) {
  const R = resumen();
  const idxActual = estado.ciclos.findIndex((ci) => ci.id === estado.cicloActual);
  const delCiclo = estado.cursos.filter((c) => c.ciclo === estado.cicloActual);
  const pendientesCiclo = delCiclo.filter((c) => c.notaFinal == null);
  const futuros = estado.ciclos.filter((ci, i) => i > idxActual && estado.cursos.some((c) => c.ciclo === ci.id && c.notaFinal == null));
  const aprobados = estado.cursos.filter((c) => c.notaFinal != null);
  const nProximos = futuros.reduce((s, ci) => s + estado.cursos.filter((c) => c.ciclo === ci.id && c.notaFinal == null).length, 0);
  const activa = ["ciclo", "proximos", "aprobados"].includes(pestana) ? pestana : (pendientesCiclo.length ? "ciclo" : "proximos");
  const colores = ["rosa", "vino"];

  let cuerpo = "";
  if (activa === "ciclo") {
    const p = promedioDeCursos(delCiclo);
    cuerpo = delCiclo.length ? panel({ titulo: esc(nombreCiclo(estado.cicloActual)), color: "rosa",
      chips: `<span class="chip-panel">${delCiclo.length} cursos · ${p.total} créditos</span>${p.promedio != null ? `<span class="chip-panel amarillo">Promedio: ${f2(p.promedio)}</span>` : ""}${navCiclo()}`,
      cuerpo: tablaCursos(delCiclo, R, { columnaSilabo: true, cicloId: estado.cicloActual }) + LEYENDA })
      : `<p class="vacio">No hay cursos en el ciclo actual.</p>`;
  } else if (activa === "proximos") {
    const visibles = verTodosProximos ? futuros : futuros.slice(0, 2);
    cuerpo = visibles.map((ci, k) => {
      const cs = estado.cursos.filter((c) => c.ciclo === ci.id && c.notaFinal == null);
      return panel({ titulo: esc(ci.nombre), color: colores[k % 2],
        chips: `<span class="chip-panel">${cs.length} curso${cs.length === 1 ? "" : "s"} · ${cs.reduce((t, c) => t + c.creditos, 0)} créditos${k === 0 ? " · siguiente ciclo" : ""}</span>`,
        cuerpo: tablaCursos(cs, R, { columnaSilabo: true, cicloId: ci.id }) });
    }).join("") || `<p class="vacio">No quedan cursos pendientes.</p>`;
    if (futuros.length > 2) cuerpo += `<div class="acciones centrado"><button class="boton boton-claro" data-accion="ver-proximos">${verTodosProximos ? "Ver solo los dos siguientes" : `Ver los ciclos siguientes (${esc(futuros[2].nombre)} al ${esc(futuros[futuros.length - 1].nombre.includes("Internado") ? "internado" : futuros[futuros.length - 1].nombre)})`}</button></div>`;
  } else {
    const ciclosAprob = estado.ciclos.filter((ci) => aprobados.some((c) => c.ciclo === ci.id));
    cuerpo = ciclosAprob.map((ci, k) => {
      const cs = aprobados.filter((c) => c.ciclo === ci.id);
      const p = promedioDeCursos(cs);
      return panel({ titulo: esc(ci.nombre), color: colores[k % 2],
        chips: `<span class="chip-panel">${cs.length} curso${cs.length === 1 ? "" : "s"}</span><span class="chip-panel amarillo">Promedio: ${f2(p.promedio)}</span>`,
        cuerpo: tablaCursos(cs, R) });
    }).join("") || `<p class="vacio">Cuando registres la nota final de un curso, aparecerá aquí.</p>`;
  }

  const pest = (id, txt, n) => `<a role="tab" href="#cursos/${id}" aria-selected="${activa === id}" class="pestana ${activa === id ? "activa" : ""}">${txt} <span>${n}</span></a>`;
  return `
    <div class="encabezado">
      <div><p class="saludo">Toca un curso para poner sus evaluaciones y notas</p><h1 class="titulo-pagina">Cursos</h1></div>
      ${botonAjustesCelular()}
    </div>
    <div class="pestanas" role="tablist" aria-label="Filtrar cursos">
      ${pest("ciclo", "Este ciclo", delCiclo.length)}${pest("proximos", "Próximos", nProximos)}${pest("aprobados", "Aprobados", aprobados.length)}
    </div>
    ${cuerpo}
  `;
}

function resumenCursoHTML(c) {
  const R = resumen();
  const obj = objetivoDe(c, R.necesario);
  const info = infoEvaluaciones(c, obj);
  let html = "";

  if (c.notaFinal != null) {
    return `<p class="mensaje">Cerraste el curso con <b>${f1(c.notaFinal)}</b>. ${c.enRecord ? "Ya está incluida en tu récord oficial." : `Ya está sumado a tu promedio (${f2(R.promedio)}).`}</p>`;
  }

  if (info.pesoTotal > 100.01) {
    html += `<p class="mensaje alerta">Los pesos suman ${f1(info.pesoTotal)} %. Revisa el sílabo: deberían sumar 100 %.</p>`;
  } else if (c.evaluaciones.length && info.pesoTotal < 99.99) {
    html += `<p class="ayuda" style="margin-top: 12px">Pesos puestos: ${f1(info.pesoTotal)} % de 100 %. Si te falta alguna evaluación del sílabo, agrégala para que el cálculo sea exacto.</p>`;
  }

  if (info.pesoEvaluado === 0) {
    html += `<p class="mensaje">Tu objetivo es <b>${f1(obj)}</b>. Cuando pongas notas en las evaluaciones, aquí verás cuánto te falta.</p>`;
  } else if (info.pesoRestante === 0) {
    html += `<p class="mensaje">Con todo evaluado, tu nota del curso sería <b>${f1(info.llevas)}</b>. Regístrala abajo como nota final.</p>`;
  } else if (info.necesitaResto <= 0) {
    html += `<p class="mensaje">Llevas ${f1(info.llevas)} con ${f1(info.pesoEvaluado)} % evaluado. ¡Tu objetivo de ${f1(obj)} ya está asegurado!</p>`;
  } else if (info.necesitaResto > 20) {
    html += `<p class="mensaje alerta">Llevas ${f1(info.llevas)} con ${f1(info.pesoEvaluado)} % evaluado. Para llegar a ${f1(obj)} necesitarías más de 20 en lo que falta. Prueba con un objetivo más bajo.</p>`;
  } else {
    html += `<p class="mensaje">Llevas ${f1(info.llevas)} con ${f1(info.pesoEvaluado)} % evaluado. Para cerrar con ${f1(obj)} necesitas <b>${f1(info.necesitaResto)}</b> en el ${f1(info.pesoRestante)} % que falta.</p>`;
  }

  if (obj != null) {
    const con = resumen([{ creditos: c.creditos, nota: obj }]);
    html += `<p class="ayuda" style="margin-top: 10px">Si cierras con ${f1(obj)}, tu promedio pasa de ${f2(R.promedio)} a <strong>${f2(con.promedio)}</strong>.</p>`;
  }
  return html;
}

// Lo que dice debajo de cada evaluación.
function chipEvaluacion(c, e) {
  if (c.notaFinal != null) return "";
  const peso = num(e.peso), nota = num(e.nota);
  if (peso == null) return "Ponle su peso (%) para calcular.";
  const R = resumen();
  const info = infoEvaluaciones(c, objetivoDe(c, R.necesario));
  const vale = `Vale ${f1(peso)} % del curso`;
  if (nota != null) return `${vale} · aporta ${f2((peso * nota) / 100)} puntos a tu nota`;
  if (info.necesitaResto == null) return vale;
  if (info.necesitaResto <= 0) return `${vale} · tu objetivo ya está asegurado`;
  if (info.necesitaResto > 20) return `${vale} · con este objetivo necesitarías más de 20`;
  return `${vale} · <strong>necesitas ${f1(info.necesitaResto)}</strong>`;
}

function actualizarChips(c) {
  document.querySelectorAll("[data-necesita]").forEach((el) => {
    const e = c.evaluaciones[Number(el.dataset.necesita)];
    if (e) el.innerHTML = chipEvaluacion(c, e);
  });
}

function vistaCurso(id) {
  const c = cursoPorId(id);
  if (!c) return `<p class="vacio">No encontré ese curso. <a href="#cursos">Volver a Cursos</a></p>`;
  const R = resumen();
  const objSugerido = R.necesario == null ? "" : f1(limitar(Math.ceil(R.necesario * 10) / 10, 0, 20));

  const filasEval = c.evaluaciones.map((e, i) => `<div class="evaluacion">
      <input class="entrada" aria-label="Nombre de la evaluación ${i + 1}" data-ev="${i}" data-campo="nombre" value="${esc(e.nombre)}" placeholder="Ej. Parcial">
      <input class="entrada" aria-label="Peso en porcentaje" data-ev="${i}" data-campo="peso" value="${esc(e.peso ?? "")}" inputmode="decimal" placeholder="%">
      <input class="entrada" aria-label="Nota" data-ev="${i}" data-campo="nota" value="${esc(e.nota ?? "")}" inputmode="decimal" placeholder="Nota">
      <input class="entrada" type="date" aria-label="Fecha de ${esc(e.nombre || "la evaluación")}" data-ev="${i}" data-campo="fecha" value="${esc(e.fecha ?? "")}">
      <button class="quitar" data-accion="quitar-ev" data-indice="${i}" aria-label="Quitar ${esc(e.nombre || "evaluación")}">×</button>
      <p class="ev-necesita" data-necesita="${i}">${chipEvaluacion(c, e)}</p>
    </div>`).join("");

  return `
    ${botonVolver("cursos")}
    <div class="encabezado" style="margin-top: 6px">
      <div>
        <h1 class="titulo-pagina">${esc(c.nombre)}</h1>
        <p class="saludo" style="margin-top: 6px">${creditosTxt(c.creditos)} · ${esc(nombreCiclo(c.ciclo))}</p>
      </div>
    </div>

    <div class="fila-tarjetas" style="margin-top: 32px">
      <section class="tarjeta tarjeta-principal">
        <svg class="flor-esquina" viewBox="-40 -40 80 80" aria-hidden="true"><use href="#flor-grande"></use></svg>
        <h2 style="font-size: 22px; color: var(--vino-medio)">Evaluaciones del sílabo</h2>
        <p class="ayuda" style="margin-top: 4px">Pon cada evaluación con su peso (%), su fecha y la nota cuando la tengas.</p>
        <div class="evaluaciones">
          ${c.evaluaciones.length ? `<div class="evaluacion evaluacion-cabeza"><span>Evaluación</span><span>Peso %</span><span>Nota</span><span>Fecha</span><span></span></div>` : ""}
          ${filasEval}
        </div>
        <div class="acciones">
          <button class="boton boton-amarillo" data-accion="agregar-ev">+ Agregar evaluación</button>
        </div>
        <div class="rapidos" aria-label="Agregar rápido">
          ${["Parcial", "Final", "Práctica", "Seminario", "Exposición", "Caso clínico"].map((n) => `<button class="rapido" data-accion="agregar-ev" data-nombre="${n}">+ ${n}</button>`).join("")}
        </div>
        <div id="resumen-curso">${resumenCursoHTML(c)}</div>
      </section>

      <section class="tarjeta tarjeta-lado">
        <h2>Tu objetivo</h2>
        <p class="ayuda">Vacío = el que necesitas según tu meta (${esc(objSugerido || "–")}).</p>
        <label class="campo">Nota que quiero en este curso
          <input class="entrada" data-curso-campo="objetivo" value="${esc(c.objetivo ?? "")}" inputmode="decimal" placeholder="${esc(objSugerido)}">
        </label>

        <h2 style="margin-top: 22px">Nota final</h2>
        ${c.notaFinal != null
          ? `<p class="ayuda">Registrada: <strong>${f1(c.notaFinal)}</strong></p>
             <div class="acciones"><button class="boton boton-claro" data-accion="quitar-final">Quitar nota final</button></div>`
          : `<form data-form="nota-final" class="acciones" style="align-items: flex-end">
               <label class="campo" style="flex: 1 1 120px">Nota del acta<input class="entrada" name="nota" inputmode="decimal" required placeholder="0 a 20"></label>
               <button class="boton">Registrar</button>
             </form>`}

        <h2 style="margin-top: 22px">Ciclo</h2>
        <label class="campo"><span class="oculto-visual">Ciclo del curso</span>
          <select class="entrada" data-accion="mover" data-id="${esc(c.id)}">${estado.ciclos.map((ci) => `<option value="${esc(ci.id)}" ${ci.id === c.ciclo ? "selected" : ""}>${esc(ci.nombre)}</option>`).join("")}</select>
        </label>
        <div class="acciones"><button class="boton boton-claro" data-accion="eliminar-curso">Eliminar curso</button></div>
      </section>
    </div>
  `;
}

// Nota que usa el simulador: la de prueba si escribió una; si no, la registrada.
function notaSimulada(c) {
  const n = num(simulacion[c.id]);
  return n != null ? limitar(n, 0, 20) : c.notaFinal;
}

let simCiclos = null; // ciclos elegidos en el simulador

function cicloCompletoId(id) {
  const cs = estado.cursos.filter((c) => c.ciclo === id);
  return cs.length > 0 && cs.every((c) => c.notaFinal != null);
}

// Por defecto: los dos primeros ciclos (desde el actual) que todavía tienen cursos sin nota.
function ciclosPorDefecto() {
  const desde = Math.max(0, estado.ciclos.findIndex((ci) => ci.id === estado.cicloActual));
  return estado.ciclos.slice(desde).filter((ci) => estado.cursos.some((c) => c.ciclo === ci.id && c.notaFinal == null)).slice(0, 2).map((ci) => ci.id);
}

function ciclosDelSimulador() {
  if (!simCiclos) simCiclos = ciclosPorDefecto();
  return estado.ciclos.filter((ci) => simCiclos.includes(ci.id));
}

function actualizarPromCiclos() {
  document.querySelectorAll("[data-prom-ciclo]").forEach((el) => {
    const p = promedioDeCursos(estado.cursos.filter((c) => c.ciclo === el.dataset.promCiclo), notaSimulada);
    el.textContent = p.promedio == null ? "Sin notas" : `Promedio del ciclo: ${f2(p.promedio)}`;
  });
}

function resultadoSimHTML() {
  // Promedio simulado: récord + todos los cursos con nota (de prueba o registrada).
  let puntos = estado.base.promedio * estado.base.creditos;
  let creditos = estado.base.creditos;
  for (const c of estado.cursos) {
    const n = notaSimulada(c);
    if (c.enRecord) { if (n != null) puntos += (n - c.notaFinal) * c.creditos; continue; }
    if (n != null) { puntos += n * c.creditos; creditos += c.creditos; }
  }
  const promedio = puntos / creditos;
  const restantes = estado.totalCreditos - creditos;
  const necesario = necesarioPara(estado.meta, puntos, restantes);
  const R = resumen();
  const dif = promedio - R.promedio;

  const porCiclo = ciclosDelSimulador().map((ci) => {
    const cursos = estado.cursos.filter((c) => c.ciclo === ci.id);
    const total = cursos.reduce((s, c) => s + c.creditos, 0);
    let p = 0, cr = 0;
    for (const c of cursos) { const n = notaSimulada(c); if (n != null) { p += n * c.creditos; cr += c.creditos; } }
    if (cr === 0) return "";
    return `<div class="linea-sim"><span>Promedio del ciclo ${esc(ci.nombre)}</span><b>${f2(p / cr)}</b>
      <small>${cr === total ? "ciclo completo" : `con ${cr} de ${total} créditos`}</small></div>`;
  }).join("");

  return `<div class="resultado-sim">
      <div class="circulo"><b>${f2(promedio)}</b><span>acumulado</span></div>
      <div>
        <p class="variacion">${Math.abs(dif) < 0.005 ? "Igual que hoy" : `${dif > 0 ? "Sube" : "Baja"} ${Math.abs(dif).toFixed(2)} respecto a hoy`}</p>
        <p class="ayuda" style="margin-top: 6px">${necesario == null ? "Con esto completarías todos tus créditos." : `Después necesitarías <strong>${f2(necesario)}</strong> en los ${restantes} créditos restantes para llegar a ${f2(estado.meta)}.`}</p>
      </div>
    </div>
    <div class="lineas-sim">
      ${porCiclo}
      <div class="linea-sim"><span>Hoy, con tus notas registradas</span><b>${f2(R.promedio)}</b><small>${R.creditos} créditos</small></div>
      <div class="linea-sim"><span>Récord oficial (punto de partida)</span><b>${f2(estado.base.promedio)}</b><small>${estado.base.creditos} créditos</small></div>
    </div>`;
}

function vistaSimular() {
  const elegidos = ciclosDelSimulador();
  const chips = estado.ciclos.filter((ci) => estado.cursos.some((c) => c.ciclo === ci.id)).map((ci) => {
    const on = simCiclos.includes(ci.id), completo = cicloCompletoId(ci.id);
    return `<button class="chip-ciclo ${on ? "activo" : ""} ${completo ? "completo" : ""}" data-accion="sim-ciclo" data-id="${esc(ci.id)}" aria-pressed="${on}">${esc(ci.nombre.includes("Internado") ? "Internado" : ci.nombre)}${completo ? " · completo" : ""}</button>`;
  }).join("");

  const bloques = elegidos.map((ci, k) => {
    const cs = estado.cursos.filter((c) => c.ciclo === ci.id);
    const p = promedioDeCursos(cs, notaSimulada);
    const filas = cs.map((c) => {
      const registrada = c.notaFinal != null;
      const valor = simulacion[c.id] ?? (registrada ? String(c.notaFinal) : "");
      return `<div class="sim-fila">
        <label for="sim-${esc(c.id)}">${esc(c.nombre)}<span class="detalle">${creditosTxt(c.creditos)}${registrada ? ` · nota registrada: ${f1(c.notaFinal)}` : ""}</span></label>
        <input class="entrada ${registrada ? "registrada" : ""}" id="sim-${esc(c.id)}" data-sim="${esc(c.id)}" inputmode="decimal" placeholder="${registrada ? esc(f1(c.notaFinal)) : "Nota"}" value="${esc(valor)}">
      </div>`;
    }).join("");
    return panel({ titulo: esc(ci.nombre), color: ["rosa", "vino"][k % 2],
      chips: `<span class="chip-panel amarillo" data-prom-ciclo="${esc(ci.id)}">${p.promedio == null ? "Sin notas" : `Promedio del ciclo: ${f2(p.promedio)}`}</span>`,
      cuerpo: `<div class="sim-grilla">${filas}</div>` });
  }).join("");

  return `
    <div class="encabezado">
      <div><p class="saludo">Prueba notas antes de que lleguen</p><h1 class="titulo-pagina">Simular</h1></div>
      ${botonAjustesCelular()}
    </div>
    <section class="elegir-ciclos">
      <p><strong>¿Qué ciclos quieres simular?</strong> <span>Puedes elegir uno o varios.</span></p>
      <div class="chips-ciclos">${chips}</div>
    </section>
    <div class="sim-cuerpo">
      <div class="sim-izquierda">
        ${bloques || `<p class="vacio">Elige al menos un ciclo arriba para probar notas.</p>`}
        <div class="acciones"><button class="boton boton-claro" data-accion="limpiar-sim">Borrar notas de prueba</button></div>
      </div>
      <section class="tarjeta tarjeta-resultado">
        <h2>Resultado</h2>
        <div id="resultado-sim" style="margin-top: 12px">${resultadoSimHTML()}</div>
      </section>
    </div>
  `;
}

function vistaAjustes() {
  return `
    <div class="encabezado">
      <div>${botonVolver("inicio")}<p class="saludo">Tus datos de partida</p><h1 class="titulo-pagina">Ajustes</h1></div>
    </div>
    <section class="tarjeta" style="margin-top: 32px">
      <form class="grupo" data-form="ajustes">
        <label class="campo">Tu nombre<input class="entrada" name="nombre" value="${esc(estado.nombre)}"></label>
        <label class="campo">Meta de promedio final<input class="entrada" name="meta" inputmode="decimal" value="${esc(estado.meta)}"></label>
        <label class="campo">Ciclo actual<select class="entrada" name="cicloActual">${estado.ciclos.map((ci) => `<option value="${esc(ci.id)}" ${ci.id === estado.cicloActual ? "selected" : ""}>${esc(ci.nombre)}</option>`).join("")}</select></label>
        <label class="campo">Promedio del récord<input class="entrada" name="promedio" inputmode="decimal" value="${esc(estado.base.promedio)}"></label>
        <label class="campo">Créditos aprobados del récord<input class="entrada" name="creditos" inputmode="numeric" value="${esc(estado.base.creditos)}"></label>
        <label class="campo">Créditos de toda la carrera<input class="entrada" name="totalCreditos" inputmode="numeric" value="${esc(estado.totalCreditos)}"></label>
        <label class="campo">Inicio del internado<input class="entrada" type="date" name="fechaInternado" value="${esc(estado.fechaInternado ?? "")}"></label>
        <div class="campo" style="justify-content: flex-end"><button class="boton">Guardar</button></div>
      </form>
      <p class="ayuda" style="margin-top: 12px">El promedio y los créditos del récord son tu punto de partida. Si actualizas el récord con notas que ya registraste aquí, quita esas notas finales de la app para no contarlas dos veces.</p>
    </section>

    ${seccionRecord()}

    <section class="tarjeta" style="margin-top: 20px">
      <h2 style="font-size: 22px; color: var(--vino-medio)">Tema</h2>
      <p class="ayuda" style="margin: 4px 0 12px">Cambia el look de toda la app.</p>
      <div class="temas">${TEMAS.map((t) => `<button class="tema ${estado.tema === t.id ? "activo" : ""}" data-accion="tema" data-id="${t.id}" aria-pressed="${estado.tema === t.id}">
        <span class="tema-muestra">${t.colores.map((c) => `<i style="background:${c}"></i>`).join("")}</span>${esc(t.nombre)}</button>`).join("")}</div>
    </section>

    <section class="tarjeta" style="margin-top: 20px">
      <h2 style="font-size: 22px; color: var(--vino-medio)">Respaldo</h2>
      <p class="ayuda" style="margin: 4px 0 12px">Tus notas se guardan en este navegador. Para pasarlas al celular o a la compu, exporta aquí e importa allá.</p>
      <div class="acciones">
        <button class="boton" data-accion="exportar">Exportar mis datos</button>
        <label class="boton boton-amarillo" style="display: inline-flex; align-items: center">Importar respaldo<input type="file" accept="application/json,.json" data-accion="importar" class="oculto-visual"></label>
        <button class="boton boton-claro" data-accion="reiniciar">Volver a los datos iniciales</button>
      </div>
    </section>
  `;
}

function vistaLogros() {
  const ganados = LOGROS.filter((l) => estado.logros[l.id]).length;
  return `
    <div class="encabezado">
      <div><p class="saludo">${ganados} de ${LOGROS.length} stickers</p><h1 class="titulo-pagina">Mis stickers</h1></div>
      ${botonAjustesCelular()}
    </div>
    <section class="tarjeta" style="margin-top: 32px">
      <div class="album">${LOGROS.map((l) => stickerHTML(l)).join("")}</div>
    </section>
    <section class="tarjeta tarjeta-lado" style="margin-top: 20px">
      <h2>Comparte tu avance</h2>
      <p class="ayuda">Crea una imagen con tu promedio, tus créditos y tus stickers, lista para historias.</p>
      <div class="acciones"><button class="boton" data-accion="compartir">Crear mi tarjeta</button></div>
      <div id="vista-tarjeta"></div>
    </section>
  `;
}

function seccionRecord() {
  const nuevas = estado.cursos.filter((c) => c.notaFinal != null && !c.enRecord);
  const incluidas = estado.cursos.filter((c) => c.enRecord);
  const R = resumen();
  return `<section class="tarjeta tarjeta-record" style="margin-top: 20px">
    <h2 style="font-size: 22px; color: var(--vino-medio)">Actualizar con mi récord oficial</h2>
    <p class="ayuda" style="margin: 4px 0 12px">Cuando salgan tus notas en el intranet, copia aquí tu promedio ponderado y tus créditos aprobados. Así la app queda igual que la universidad.</p>
    <form data-form="record" class="grupo">
      <label class="campo">Promedio ponderado acumulado<input class="entrada" name="promedio" inputmode="decimal" placeholder="Ej. 14.90" required></label>
      <label class="campo">Créditos aprobados<input class="entrada" name="creditos" inputmode="numeric" placeholder="Ej. ${R.creditos}" required></label>
      ${nuevas.length ? `<fieldset class="campo cursos-record">
        <legend>¿Qué notas ya aparecen en el intranet?</legend>
        ${nuevas.map((c) => `<label class="check"><input type="checkbox" name="curso" value="${esc(c.id)}" checked> ${esc(c.nombre)} · ${f1(c.notaFinal)} <span>(${creditosTxt(c.creditos)})</span></label>`).join("")}
        <p class="ayuda">Las marcadas ya no se suman aparte, porque vienen dentro del promedio oficial.</p>
      </fieldset>` : ""}
      <div class="campo" style="justify-content: flex-end"><button class="boton">Actualizar</button></div>
    </form>
    ${incluidas.length ? `<p class="ayuda" style="margin-top: 12px">Ya incluidas en el récord: ${incluidas.map((c) => esc(c.nombre)).join(", ")}.</p>` : ""}
  </section>`;
}

/* ================= Diálogo de explicación ================= */

function explicar() {
  const R = resumen();
  const total = estado.totalCreditos;
  const puntosMeta = estado.meta * total;
  const html = `<h2>¿Cómo se calcula?</h2>
    <p>Tu promedio es ponderado: cada nota pesa según los créditos del curso.</p>
    <ol>
      <li>Para terminar con ${f2(estado.meta)} en ${total} créditos necesitas ${f2(estado.meta)} × ${total} = <strong>${Math.round(puntosMeta)} puntos</strong>.</li>
      <li>Hoy llevas ${f2(R.promedio)} × ${R.creditos} = <strong>${Math.round(R.puntos)} puntos</strong>.</li>
      <li>Te faltan ${Math.round(puntosMeta - R.puntos)} puntos en ${R.restantes} créditos: ${Math.round(puntosMeta - R.puntos)} ÷ ${R.restantes} = <strong>${f2(R.necesario)}</strong>.</li>
    </ol>
    <p>No tienes que sacar exactamente eso en cada curso. Es un promedio: un 17 en un curso de 10 créditos compensa de sobra un 15 en uno de 2.</p>
    <p>Cada nota que registres cambia este número. Si sacas más, baja; si sacas menos, sube.</p>`;
  document.getElementById("dialogo-contenido").innerHTML = html;
  document.getElementById("dialogo").showModal();
}

function abrirNuevoExamen() {
  const R = resumen();
  const pendientes = estado.cursos.filter((c) => c.notaFinal == null);
  const actuales = pendientes.filter((c) => c.ciclo === estado.cicloActual);
  const otros = pendientes.filter((c) => c.ciclo !== estado.cicloActual);
  const op = (c) => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`;
  document.getElementById("dialogo-contenido").innerHTML = `<h2>Nuevo examen</h2>
    <form data-form="examen" class="form-examen">
      <label class="campo">Curso<select class="entrada" name="curso" required>
        ${actuales.length ? `<optgroup label="Este ciclo">${actuales.map(op).join("")}</optgroup>` : ""}
        ${otros.length ? `<optgroup label="Otros ciclos">${otros.map(op).join("")}</optgroup>` : ""}
      </select></label>
      <label class="campo">Nombre<input class="entrada" name="nombre" list="nombres-examen" placeholder="Ej. Parcial 1" required></label>
      <datalist id="nombres-examen"><option value="Parcial 1"><option value="Parcial 2"><option value="Examen final"><option value="Práctica"><option value="Seminario"><option value="Exposición"><option value="Caso clínico"></datalist>
      <div class="grupo-dos">
        <label class="campo">Peso en el curso (%)<input class="entrada" name="peso" inputmode="decimal" placeholder="Ej. 30" required></label>
        <label class="campo">Fecha<input class="entrada" type="date" name="fecha"></label>
      </div>
      <label class="campo">Nota (si ya la tienes)<input class="entrada" name="nota" inputmode="decimal" placeholder="Opcional"></label>
      <p class="ayuda">El peso es cuánto vale el examen dentro del curso según el sílabo (por ejemplo, el parcial 30 %).</p>
      <div class="acciones"><button class="boton">Guardar examen</button></div>
    </form>`;
  document.getElementById("dialogo").showModal();
}

/* ================= Enrutador ================= */

function ruta() {
  const h = decodeURIComponent(location.hash.replace(/^#/, "")) || "inicio";
  const [nombre, ...resto] = h.split("/");
  return { nombre, id: resto.join("/") };
}

function render() {
  const { nombre, id } = ruta();
  const vistas = { inicio: vistaInicio, plan: vistaPlan, cursos: () => vistaCursos(id), simular: vistaSimular, ajustes: vistaAjustes, logros: vistaLogros, jugar: () => vistaJugar(id) };
  if (nombre !== "jugar") pararJuego();
  aplicarTema();
  const pagina = document.getElementById("pagina");
  pagina.innerHTML = nombre === "curso" ? vistaCurso(id) : (vistas[nombre] || vistaInicio)();
  if (nombre === "jugar" && id) montarJuego();

  const activa = nombre === "curso" ? "cursos" : (vistas[nombre] ? nombre : "inicio");
  document.querySelectorAll(".menu a").forEach((a) => {
    const es = a.dataset.ruta === activa;
    a.classList.toggle("activo", es);
    if (es) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  document.getElementById("lateral-ciclo").textContent = nombreCiclo(estado.cicloActual);
}

function cambiarRuta() {
  render();
  animarNumeros();
  const pag = document.getElementById("pagina");
  pag.classList.add("entrando");
  setTimeout(() => pag.classList.remove("entrando"), 900);
  window.scrollTo(0, 0);
  document.getElementById("pagina").focus({ preventScroll: true });
}

/* ================= Eventos ================= */

document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-accion]");
  if (!el || el.tagName === "SELECT" || el.tagName === "INPUT") return;
  const accion = el.dataset.accion;
  const { id } = ruta();
  const curso = cursoPorId(id);

  switch (accion) {
    case "volver":
      if (anterior) history.back();
      else location.hash = "#" + el.dataset.defecto;
      break;
    case "explicar": explicar(); break;
    case "nuevo-examen": abrirNuevoExamen(); break;
    case "ver-proximos": verTodosProximos = !verTodosProximos; render(); break;
    case "sim-ciclo": {
      ciclosDelSimulador();
      const cid = el.dataset.id;
      simCiclos = simCiclos.includes(cid) ? simCiclos.filter((x) => x !== cid) : [...simCiclos, cid];
      render();
      break;
    }
    case "pantalla-completa": {
      const el2 = document.getElementById("pantalla-juego");
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else el2?.requestFullscreen?.().catch(() => {});
      break;
    }
    case "tema": estado.tema = el.dataset.id; guardar(); render(); break;
    case "compartir":
      el.disabled = true; el.textContent = "Creando…";
      compartirTarjeta().finally(() => { el.disabled = false; el.textContent = "Crear otra vez"; });
      break;
    case "meta": estado.meta = Number(el.dataset.valor); guardar(); render(); break;
    case "ciclo-actual": estado.cicloActual = el.dataset.id; simCiclos = null; guardar(); render(); break;
    case "agregar-ev":
      curso.evaluaciones.push({ nombre: el.dataset.nombre || "", peso: null, nota: null, fecha: "" }); guardar(); render();
      document.querySelector(`[data-ev="${curso.evaluaciones.length - 1}"][data-campo="${el.dataset.nombre ? "peso" : "nombre"}"]`)?.focus();
      break;
    case "quitar-ev": curso.evaluaciones.splice(Number(el.dataset.indice), 1); guardar(); render(); break;
    case "quitar-final":
      if (curso.enRecord && !confirm("Esta nota ya está en tu récord oficial. Si la quitas, actualiza también el promedio y los créditos del récord en Ajustes. ¿Quitarla?")) break;
      curso.notaFinal = null; curso.enRecord = false; guardar(); render(); break;
    case "eliminar-curso":
      if (confirm(`¿Eliminar ${curso.nombre} de tu plan?`)) {
        estado.cursos = estado.cursos.filter((c) => c !== curso); guardar(); location.hash = "#plan";
      }
      break;
    case "limpiar-sim": simulacion = {}; render(); break;
    case "exportar": exportar(); break;
    case "reiniciar":
      if (confirm("Esto borra todas las notas y cambios que hiciste en la app. ¿Seguro?")) {
        estado = migrar(JSON.parse(JSON.stringify(DATOS_INICIALES))); guardar(); render();
      }
      break;
  }
  premiar();
});

// Revisa si ganó stickers nuevos y los celebra.
function premiar() {
  const nuevos = revisarLogros();
  if (nuevos.length) { celebrar(); anunciarLogros(nuevos); }
}
let esperaPremio;

document.addEventListener("input", (ev) => {
  const el = ev.target;
  const { id } = ruta();
  const curso = cursoPorId(id);

  if (el.dataset.ev !== undefined && curso) {
    const e = curso.evaluaciones[Number(el.dataset.ev)];
    e[el.dataset.campo] = el.dataset.campo === "nombre" || el.dataset.campo === "fecha" ? el.value : num(el.value);
    guardar();
    document.getElementById("resumen-curso").innerHTML = resumenCursoHTML(curso);
    actualizarChips(curso);
  } else if (el.dataset.cursoCampo === "objetivo" && curso) {
    const n = num(el.value);
    curso.objetivo = n == null ? null : limitar(n, 0, 20);
    guardar();
    document.getElementById("resumen-curso").innerHTML = resumenCursoHTML(curso);
    actualizarChips(curso);
  } else if (el.dataset.sim !== undefined) {
    simulacion[el.dataset.sim] = el.value;
    actualizarPromCiclos();
    if (!estado.usoSimulador) { estado.usoSimulador = true; guardar(); }
    document.getElementById("resultado-sim").innerHTML = resultadoSimHTML();
  }
});

document.addEventListener("change", (ev) => {
  const el = ev.target;
  clearTimeout(esperaPremio);
  esperaPremio = setTimeout(premiar, 300);
  if (el.dataset.accion === "mover") {
    const c = cursoPorId(el.dataset.id);
    if (c) { c.ciclo = el.value; guardar(); render(); }
  } else if (el.dataset.accion === "importar" && el.files?.[0]) {
    importar(el.files[0]);
  }
});

document.addEventListener("submit", (ev) => {
  const form = ev.target.closest("[data-form]");
  if (!form) return;
  ev.preventDefault();
  const datos = Object.fromEntries(new FormData(form));
  const { id } = ruta();

  if (form.dataset.form === "record") {
    const prom = num(datos.promedio), cr = Math.round(num(datos.creditos) ?? 0);
    if (prom == null || prom <= 0 || prom > 20 || cr <= 0 || cr >= estado.totalCreditos + 1) { alert("Revisa los datos: el promedio va de 0 a 20 y los créditos deben ser los aprobados que dice el intranet."); return; }
    const marcadas = new FormData(form).getAll("curso");
    const antes = resumen().promedio;
    for (const c of estado.cursos) if (marcadas.includes(c.id)) c.enRecord = true;
    estado.base = { promedio: prom, creditos: cr };
    guardar(); render(); premiar();
    const ahora = resumen();
    aviso(`Listo. Tu promedio ahora es <strong>${f2(ahora.promedio)}</strong>${Math.abs(ahora.promedio - antes) >= 0.005 ? ` (antes ${f2(antes)})` : ""}, igual que el intranet.`, dibujo("corazon", "#EC3E8C", "#FBCFE8", 40));
    return;
  } else if (form.dataset.form === "examen") {
    const c = cursoPorId(datos.curso), peso = num(datos.peso), nota = num(datos.nota);
    if (!c || peso == null || peso <= 0 || peso > 100) { alert("Revisa el peso: va de 1 a 100 %."); return; }
    if (nota != null && (nota < 0 || nota > 20)) { alert("La nota va de 0 a 20."); return; }
    c.evaluaciones.push({ nombre: datos.nombre.trim(), peso, nota, fecha: datos.fecha || "" });
    document.getElementById("dialogo").close();
    guardar(); render(); premiar();
    const R2 = resumen();
    const info = infoEvaluaciones(c, objetivoDe(c, R2.necesario));
    aviso(info.necesitaResto != null && info.necesitaResto > 0 && info.necesitaResto <= 20
      ? `Guardado. En lo que falta de ${esc(c.nombre)} necesitas <strong>${f1(info.necesitaResto)}</strong>.`
      : `Guardado en ${esc(c.nombre)}.`, dibujo("flor", "#FF7A3D", "#FFC857", 40));
    return;
  } else if (form.dataset.form === "nota-final") {
    const n = num(datos.nota);
    if (n == null || n < 0 || n > 20) { alert("Escribe una nota entre 0 y 20."); return; }
    const antes = resumen().promedio;
    cursoPorId(id).notaFinal = n;
    const despues = resumen().promedio;
    if (despues > antes + 0.0001) {
      celebrar();
      aviso(`¡Tu promedio sube a <strong>${f2(despues)}</strong>!`, dibujo("cereza", "#EC3E8C", "#5E0B2B", 44));
    } else if (despues < antes - 0.0001) {
      aviso(`Aprobaste. Tu promedio queda en <strong>${f2(despues)}</strong>; lo recuperas en el próximo, reina.`, dibujo("corazon", "#F9A8C9", "#FFF6F0", 44));
    } else {
      aviso(`¡Aprobado! Tu promedio se mantiene en <strong>${f2(despues)}</strong>.`, dibujo("flor", "#FF7A3D", "#FFC857", 44));
    }
  } else if (form.dataset.form === "nuevo-curso") {
    const cr = Math.round(num(datos.creditos) ?? 0);
    if (!datos.nombre.trim() || cr <= 0) return;
    estado.cursos.push({ id: "c" + Date.now(), nombre: datos.nombre.trim(), creditos: cr, ciclo: datos.ciclo, notaFinal: null, objetivo: null, evaluaciones: [] });
  } else if (form.dataset.form === "ajustes") {
    const meta = num(datos.meta), prom = num(datos.promedio), cr = num(datos.creditos), tot = num(datos.totalCreditos);
    if ([meta, prom, cr, tot].some((v) => v == null) || meta > 20 || prom > 20 || cr <= 0 || tot <= cr) {
      alert("Revisa los números: la meta y el promedio van de 0 a 20, y los créditos de la carrera deben ser más que los aprobados.");
      return;
    }
    Object.assign(estado, { nombre: datos.nombre.trim() || "Dalia", meta, cicloActual: datos.cicloActual, totalCreditos: Math.round(tot), fechaInternado: datos.fechaInternado || null });
    aviso("Guardado.");
    estado.base = { promedio: prom, creditos: Math.round(cr) };
  }
  guardar();
  render();
  premiar();
});

/* ================= Respaldo ================= */

function exportar() {
  const blob = new Blob([JSON.stringify(estado, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `medtracker-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function importar(archivo) {
  const lector = new FileReader();
  lector.onload = () => {
    try {
      const datos = JSON.parse(lector.result);
      if (!Array.isArray(datos.cursos) || !datos.base || !Array.isArray(datos.ciclos)) throw new Error("formato");
      estado = migrar(datos); guardar(); render();
      alert("Listo, tus datos se importaron.");
    } catch (e) {
      alert("Ese archivo no parece un respaldo de Med Tracker.");
    }
  };
  lector.readAsText(archivo);
}

/* ================= Inicio ================= */

window.addEventListener("hashchange", (ev) => {
  const viejo = decodeURIComponent(new URL(ev.oldURL).hash.replace(/^#/, "")) || "inicio";
  const nuevo = decodeURIComponent(location.hash.replace(/^#/, "")) || "inicio";
  // Pila de pantallas visitadas: si regresa a la última, la saca; si no, guarda de dónde viene.
  if (pila.length && pila[pila.length - 1] === nuevo) pila.pop();
  else if (viejo !== nuevo) pila.push(viejo);
  if (pila.length > 30) pila.shift();
  anterior = pila[pila.length - 1] ?? null;
  cambiarRuta();
});
render();
animarNumeros();
document.getElementById("pagina").classList.add("entrando");
setTimeout(() => document.getElementById("pagina").classList.remove("entrando"), 900);
setTimeout(premiar, 900);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
