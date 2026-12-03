"use strict";
// Lo bonito: stickers, mascota, confeti, gráfico, tablero, temas y tarjeta para compartir.
// Usa funciones de app.js (estado, resumen, esc, f1, f2...) solo dentro de funciones.

/* ================= Dibujos ================= */

const DIBUJOS = {
  cereza: (a, b) => `<path d="M-14 -2 C -16 -20, -4 -30, 8 -34 M14 2 C 14 -16, 12 -26, 8 -34" stroke="${b}" stroke-width="4" fill="none" stroke-linecap="round"></path>
    <circle cx="-14" cy="10" r="16" fill="${a}"></circle><circle cx="16" cy="14" r="16" fill="${a}"></circle>
    <rect x="-22" y="0" width="6" height="6" fill="#fff"></rect><rect x="8" y="4" width="6" height="6" fill="#fff"></rect>`,
  flor: (a, b) => `<g fill="${a}"><ellipse rx="12" ry="20" cy="-16"></ellipse><ellipse rx="12" ry="20" cy="-16" transform="rotate(72)"></ellipse><ellipse rx="12" ry="20" cy="-16" transform="rotate(144)"></ellipse><ellipse rx="12" ry="20" cy="-16" transform="rotate(216)"></ellipse><ellipse rx="12" ry="20" cy="-16" transform="rotate(288)"></ellipse></g><circle r="9" fill="${b}"></circle>`,
  mariposa: (a, b) => `<ellipse cx="-16" cy="-12" rx="17" ry="20" fill="${a}" transform="rotate(-20 -16 -12)"></ellipse><ellipse cx="16" cy="-12" rx="17" ry="20" fill="${a}" transform="rotate(20 16 -12)"></ellipse>
    <ellipse cx="-12" cy="14" rx="12" ry="14" fill="${b}" transform="rotate(20 -12 14)"></ellipse><ellipse cx="12" cy="14" rx="12" ry="14" fill="${b}" transform="rotate(-20 12 14)"></ellipse>
    <rect x="-3" y="-24" width="6" height="46" rx="3" fill="#5E0B2B"></rect><path d="M-2 -24 L-10 -36 M2 -24 L10 -36" stroke="#5E0B2B" stroke-width="3" stroke-linecap="round"></path>`,
  carta: (a, b) => `<rect x="-24" y="-32" width="48" height="64" rx="8" fill="#FFF6F0" stroke="${a}" stroke-width="4" transform="rotate(-8)"></rect>
    <path d="M0 14 L-13 1 A7.5 7.5 0 0 1 0 -10 A7.5 7.5 0 0 1 13 1 Z" fill="${a}" transform="rotate(-8)"></path>
    <text x="-14" y="-16" font-family="Shrikhand, serif" font-size="14" fill="${b}" transform="rotate(-8)">A</text>`,
  sol: (a, b) => `<circle r="32" fill="${b}"></circle><circle r="24" fill="${a}"></circle>
    <path d="M-34 18 Q -17 10 0 18 T 34 18 V 34 H -34 Z" fill="#EC3E8C"></path>`,
  corazon: (a, b) => `<path d="M0 30 L-26 4 A15 15 0 0 1 0 -18 A15 15 0 0 1 26 4 Z" fill="${a}"></path><path d="M-14 -4 A6 6 0 0 1 -4 -10" stroke="${b}" stroke-width="4" fill="none" stroke-linecap="round"></path>`,
  estrella: (a, b) => `<path d="M0 -34 L8 -8 L34 0 L8 8 L0 34 L-8 8 L-34 0 L-8 -8 Z" fill="${a}"></path><circle r="7" fill="${b}"></circle>`,
  fresa: (a, b) => `<path d="M0 32 C -26 18, -30 -6, -18 -14 C -8 -20, 8 -20, 18 -14 C 30 -6, 26 18, 0 32 Z" fill="${a}"></path>
    <path d="M-16 -16 L-6 -24 L0 -16 L6 -24 L16 -16 L0 -10 Z" fill="${b}"></path>
    <g fill="#FFE9A8"><circle cx="-8" cy="0" r="2"></circle><circle cx="6" cy="-2" r="2"></circle><circle cx="-2" cy="12" r="2"></circle><circle cx="10" cy="12" r="2"></circle><circle cx="-12" cy="12" r="2"></circle></g>`,
  disco: (a, b) => `<circle r="30" fill="${a}"></circle>
    <path d="M-30 0 H30 M0 -30 V30 M-26 -14 H26 M-26 14 H26 M-14 -26 V26 M14 -26 V26" stroke="${b}" stroke-width="1.5"></path>
    <rect x="-16" y="-20" width="8" height="8" fill="#fff"></rect><rect x="6" y="6" width="5" height="5" fill="#fff"></rect>`,
};

function dibujo(motivo, a, b, tam = 64) {
  return `<svg width="${tam}" height="${tam}" viewBox="-40 -40 80 80" aria-hidden="true">${DIBUJOS[motivo](a, b)}</svg>`;
}

/* ================= Stickers (logros) ================= */

const LOGROS = [
  { id: "mitad", nombre: "Mitad del camino", desc: "Aprobaste la mitad de los créditos de la carrera.", motivo: "sol", a: "#FF9F1C", b: "#FFC857", cumple: (x) => x.R.creditos >= estado.totalCreditos / 2 },
  { id: "primera", nombre: "Primera nota", desc: "Registraste tu primera nota final en la app.", motivo: "corazon", a: "#EC3E8C", b: "#FBCFE8", cumple: (x) => x.notas.length >= 1 },
  { id: "diecisiete", nombre: "Primer 17", desc: "Cerraste un curso con 17 o más.", motivo: "cereza", a: "#EC3E8C", b: "#5E0B2B", cumple: (x) => x.notas.some((c) => c.notaFinal >= 17) },
  { id: "dieciocho", nombre: "Dieciocho dorado", desc: "Cerraste un curso con 18 o más.", motivo: "estrella", a: "#FFC857", b: "#F7931E", cumple: (x) => x.notas.some((c) => c.notaFinal >= 18) },
  { id: "racha", nombre: "Racha de tres", desc: "Tres cursos cerrados con 16 o más.", motivo: "fresa", a: "#EC3E8C", b: "#22A06B", cumple: (x) => x.notas.filter((c) => c.notaFinal >= 16).length >= 3 },
  { id: "meta-curso", nombre: "Meta cumplida", desc: "Cerraste un curso con tu objetivo o más.", motivo: "flor", a: "#FF7A3D", b: "#EC3E8C", cumple: (x) => x.notas.some((c) => c.objetivo != null && c.notaFinal >= c.objetivo) },
  { id: "ciclo", nombre: "Ciclo completo", desc: "Todos los cursos de un ciclo con nota final.", motivo: "carta", a: "#EC3E8C", b: "#F7931E", cumple: () => estado.ciclos.some((ci) => { const cs = estado.cursos.filter((c) => c.ciclo === ci.id); return cs.length > 0 && cs.every((c) => c.notaFinal != null); }) },
  { id: "sube", nombre: "Para arriba", desc: "Tu promedio superó el de tu récord.", motivo: "mariposa", a: "#F472B6", b: "#FF9F1C", cumple: (x) => x.R.promedio > estado.base.promedio + 0.004 },
  { id: "meta", nombre: "Lucky girl", desc: "Llegaste a tu meta de promedio.", motivo: "disco", a: "#EC3E8C", b: "#FBCFE8", cumple: (x) => x.R.promedio >= estado.meta },
  { id: "planner", nombre: "Planificadora", desc: "Pusiste tres evaluaciones con su peso en un curso.", motivo: "flor", a: "#F9A8C9", b: "#FFC857", cumple: () => estado.cursos.some((c) => c.evaluaciones.filter((e) => num(e.peso) != null).length >= 3) },
  { id: "simula", nombre: "Bola de cristal", desc: "Probaste notas en el simulador.", motivo: "disco", a: "#F7931E", b: "#FDE2EA", cumple: () => estado.usoSimulador },
  { id: "recreo", nombre: "Hora del recreo", desc: "Jugaste tu primer juego.", motivo: "corazon", a: "#F7931E", b: "#FFF6F0", cumple: () => estado.jugo },
  { id: "campeona", nombre: "Campeona del recreo", desc: "300 puntos atrapando notas, 15 libros, 800 metros o memoria en 14 jugadas.", motivo: "estrella", a: "#EC3E8C", b: "#FFC857", cumple: () => { const j = estado.juegos || {}; return (j.atrapa ?? 0) >= 300 || (j.salta ?? 0) >= 15 || (j.corre ?? 0) >= 800 || (j.memoria != null && j.memoria <= 14); } },
  { id: "internado", nombre: "Rumbo al internado", desc: "Aprobaste todos los cursos antes del internado.", motivo: "cereza", a: "#F7931E", b: "#5E0B2B", cumple: () => { const ult = estado.ciclos[estado.ciclos.length - 1]?.id; const cs = estado.cursos.filter((c) => c.ciclo !== ult); return cs.length > 0 && cs.every((c) => c.notaFinal != null); } },
];

function contextoLogros() {
  return { R: resumen(), notas: estado.cursos.filter((c) => c.notaFinal != null) };
}

// Revisa los stickers y devuelve los que se acaban de ganar.
function revisarLogros() {
  const x = contextoLogros();
  const nuevos = [];
  for (const l of LOGROS) {
    const tiene = !!estado.logros[l.id];
    if (!tiene && l.cumple(x)) { estado.logros[l.id] = new Date().toISOString().slice(0, 10); nuevos.push(l); }
  }
  if (nuevos.length) guardar();
  return nuevos;
}

function stickerHTML(l, chico = false) {
  const ganado = estado.logros[l.id];
  return `<div class="sticker ${ganado ? "ganado" : "bloqueado"} ${chico ? "chico" : ""}">
    <div class="sticker-dibujo">${dibujo(l.motivo, ganado ? l.a : "#E9C8D3", ganado ? l.b : "#F5DEE6", chico ? 48 : 72)}</div>
    <p class="sticker-nombre">${esc(l.nombre)}</p>
    ${chico ? "" : `<p class="sticker-desc">${ganado ? `Ganado el ${esc(formatoFecha(ganado))}` : esc(l.desc)}</p>`}
  </div>`;
}

function formatoFecha(iso) {
  const [a, m, d] = iso.split("-").map(Number);
  const meses = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "set", "oct", "nov", "dic"];
  return `${d} ${meses[m - 1]} ${a}`;
}

/* ================= Fechas ================= */

function hoy() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
function diasHasta(iso) {
  if (!iso) return null;
  const [a, m, d] = iso.split("-").map(Number);
  return Math.round((new Date(a, m - 1, d) - hoy()) / 86400000);
}
function textoDias(n) {
  if (n === 0) return "¡Es hoy!";
  if (n === 1) return "Mañana";
  return `Faltan ${n} días`;
}

function proximosExamenes() {
  const lista = [];
  for (const c of estado.cursos) {
    if (c.notaFinal != null) continue;
    for (const e of c.evaluaciones) {
      const dias = diasHasta(e.fecha);
      if (dias != null && dias >= 0 && num(e.nota) == null) lista.push({ curso: c, ev: e, dias });
    }
  }
  return lista.sort((a, b) => a.dias - b.dias);
}

/* ================= Mascota ================= */

function animoMascota(R, examenes) {
  if (R.promedio >= estado.meta) return "emocion";
  if (examenes[0] && examenes[0].dias <= 7) return "estudio";
  if (R.necesario != null && R.necesario <= 16.2) return "feliz";
  return "animo";
}

function mensajeMascota(animo, R, examenes) {
  const ex = examenes[0];
  switch (animo) {
    case "emocion": return `¡Ya estás en tu meta! Ahora a cuidarla, reina.`;
    case "estudio": return `${ex.dias === 0 ? "¡Hoy es" : ex.dias === 1 ? "¡Mañana es" : `¡En ${ex.dias} días es`} ${esc(ex.ev.nombre || "tu evaluación")} de ${esc(ex.curso.nombre)}! Tú puedes.`;
    case "feliz": return `Vas muy bien. Con ${f1(R.necesario)} de promedio en lo que queda llegas a tu meta.`;
    default: return `Paso a paso: los cursos grandes son los que más mueven tu promedio.`;
  }
}

function mascotaSVG(animo, tam = 110) {
  const ojos = {
    feliz: `<path d="M-8 2 Q -5 -2 -2 2 M4 2 Q 7 -2 10 2" stroke="#3D0A1E" stroke-width="2.4" fill="none" stroke-linecap="round"></path>`,
    emocion: `<path d="M-9 -1 L-5 3 L-1 -1 M3 -1 L7 3 L11 -1" stroke="#3D0A1E" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"></path>`,
    estudio: `<circle cx="-5" cy="1" r="5" fill="#fff" stroke="#3D0A1E" stroke-width="2"></circle><circle cx="7" cy="1" r="5" fill="#fff" stroke="#3D0A1E" stroke-width="2"></circle><path d="M0 1 H2" stroke="#3D0A1E" stroke-width="2"></path><circle cx="-5" cy="2" r="1.8" fill="#3D0A1E"></circle><circle cx="7" cy="2" r="1.8" fill="#3D0A1E"></circle>`,
    animo: `<circle cx="-5" cy="1" r="2.4" fill="#3D0A1E"></circle><circle cx="7" cy="1" r="2.4" fill="#3D0A1E"></circle>`,
  }[animo];
  const boca = {
    feliz: `<path d="M-3 9 Q 1 13 5 9" stroke="#3D0A1E" stroke-width="2.2" fill="none" stroke-linecap="round"></path>`,
    emocion: `<path d="M-4 8 Q 1 16 6 8 Z" fill="#3D0A1E"></path>`,
    estudio: `<path d="M-2 11 H4" stroke="#3D0A1E" stroke-width="2.2" stroke-linecap="round"></path>`,
    animo: `<path d="M-3 10 Q 1 13 5 10" stroke="#3D0A1E" stroke-width="2.2" fill="none" stroke-linecap="round"></path>`,
  }[animo];
  const cara = (x, y) => `<g transform="translate(${x} ${y})">${ojos}${boca}<ellipse cx="-11" cy="8" rx="3.5" ry="2.2" fill="#F9A8C9"></ellipse><ellipse cx="13" cy="8" rx="3.5" ry="2.2" fill="#F9A8C9"></ellipse></g>`;
  return `<svg class="mascota mascota-${animo}" width="${tam}" height="${tam}" viewBox="-60 -64 120 120" role="img" aria-label="Mascota cereza">
    <path d="M-20 -4 C -24 -30, -6 -48, 6 -56 M24 0 C 24 -26, 16 -44, 6 -56" stroke="#5E0B2B" stroke-width="4" fill="none" stroke-linecap="round"></path>
    <path d="M6 -56 C 18 -66, 34 -60, 36 -50 C 24 -46, 14 -48, 6 -56 Z" fill="#22A06B"></path>
    <circle cx="-22" cy="16" r="26" fill="#EC3E8C"></circle><circle cx="24" cy="20" r="26" fill="#EC3E8C"></circle>
    <rect x="-36" y="0" width="7" height="7" fill="#fff" opacity="0.9"></rect><rect x="10" y="4" width="7" height="7" fill="#fff" opacity="0.9"></rect>
    ${cara(-22, 16)}${cara(24, 20)}
  </svg>`;
}

/* ================= Títulos ================= */

function tituloMotivador(R, examenes) {
  if (R.necesario == null) return "¡Lo lograste, doctora!";
  if (R.necesario > 20) return "Ajustemos la meta";
  if (R.promedio >= estado.meta) return "Lucky girl era";
  if (examenes[0] && examenes[0].dias <= 2) return "Hoy toca brillar";
  const entero = limitar(Math.round(R.necesario), 11, 20);
  const mas = `Más ${PALABRAS[entero]}, por favor`;
  const frases = [mas, "Ya casi, reina", mas, "Cerezas y buenas notas", mas, "Paso a paso, doctora"];
  const inicioAnio = new Date(new Date().getFullYear(), 0, 0);
  const diaDelAnio = Math.floor((hoy() - inicioAnio) / 86400000);
  return frases[diaDelAnio % frases.length];
}

/* ================= Gráfico ================= */

function puntosGrafico() {
  const pts = HISTORIAL.map((h) => ({ etiqueta: h.semestre, valor: h.promedio, app: false }));
  for (const ci of estado.ciclos) {
    const cs = estado.cursos.filter((c) => c.ciclo === ci.id && c.notaFinal != null);
    if (!cs.length) continue;
    const cr = cs.reduce((s, c) => s + c.creditos, 0);
    pts.push({ etiqueta: ci.nombre.replace("Verano ", "Ver. ").replace(" · Internado", ""), valor: cs.reduce((s, c) => s + c.notaFinal * c.creditos, 0) / cr, app: true });
  }
  return pts;
}

function graficoSVG() {
  const pts = puntosGrafico();
  const W = Math.max(560, pts.length * 52), H = 250, izq = 34, der = 24, arr = 22, abj = 46, margen = 22;
  const valores = pts.map((p) => p.valor).concat([estado.meta]);
  const min = Math.floor(Math.min(...valores) - 0.5), max = Math.ceil(Math.max(...valores) + 0.5);
  const x = (i) => izq + margen + (pts.length === 1 ? 0 : (i * (W - izq - der - margen * 2)) / (pts.length - 1));
  const y = (v) => arr + ((max - v) * (H - arr - abj)) / (max - min);
  const linea = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.valor).toFixed(1)}`).join(" ");
  const area = `${linea} L${x(pts.length - 1).toFixed(1)} ${H - abj} L${x(0).toFixed(1)} ${H - abj} Z`;
  const guias = [];
  for (let v = min; v <= max; v++) guias.push(`<line x1="${izq}" x2="${W - der}" y1="${y(v)}" y2="${y(v)}" stroke="#F9D2DE" stroke-width="1"></line><text x="${izq - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" font-weight="800" fill="#8A1240">${v}</text>`);
  const corazones = pts.map((p, i) => `<g transform="translate(${x(i).toFixed(1)} ${y(p.valor).toFixed(1)})">
      <path d="M0 8 L-8 0 A4.6 4.6 0 0 1 0 -6.5 A4.6 4.6 0 0 1 8 0 Z" fill="${p.app ? "#F7931E" : "#EC3E8C"}" stroke="#FFF6F0" stroke-width="2"></path>
      <text y="-12" text-anchor="middle" font-size="11" font-weight="900" fill="#5E0B2B">${f1(p.valor)}</text>
    </g>
    <text x="${x(i).toFixed(1)}" y="${H - abj + 18}" text-anchor="end" font-size="10.5" font-weight="800" fill="#5E0B2B" transform="rotate(-35 ${x(i).toFixed(1)} ${H - abj + 18})">${esc(p.etiqueta)}</text>`).join("");
  return `<div class="grafico-caja"><svg class="grafico" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Promedio de cada semestre">
    ${guias.join("")}
    <path d="${area}" fill="#FBD3DF" opacity="0.7"></path>
    <line x1="${izq}" x2="${W - der}" y1="${y(estado.meta)}" y2="${y(estado.meta)}" stroke="#F7931E" stroke-width="2.5" stroke-dasharray="7 6"></line>
    <rect x="${izq + 4}" y="${y(estado.meta) + 4}" width="62" height="17" rx="8" fill="#FFF6F0"></rect><text x="${izq + 10}" y="${y(estado.meta) + 16}" font-size="11" font-weight="900" fill="#C2410C">meta ${f1(estado.meta)}</text>
    <path d="${linea}" fill="none" stroke="#EC3E8C" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"></path>
    ${corazones}
  </svg></div>`;
}

/* ================= Tablero de la carrera ================= */

function tableroHTML() {
  const casillas = estado.ciclos.map((ci) => {
    const cs = estado.cursos.filter((c) => c.ciclo === ci.id);
    const hecho = cs.length > 0 && cs.every((c) => c.notaFinal != null);
    const actual = ci.id === estado.cicloActual;
    return `<li class="casilla ${hecho ? "hecha" : ""} ${actual ? "actual" : ""}">
      ${actual ? `<span class="ficha">${dibujo("cereza", "#EC3E8C", "#5E0B2B", 40)}</span>` : ""}
      ${hecho ? `<span class="sello-casilla">${dibujo("flor", "#FF7A3D", "#FFC857", 30)}</span>` : ""}
      <span class="casilla-nombre">${esc(ci.nombre.replace(" · Internado", ""))}</span>
      <span class="casilla-cr">${cs.reduce((s, c) => s + c.creditos, 0)} cr.</span>
    </li>`;
  }).join("");
  return `<ol class="tablero" aria-label="Tu camino por ciclos">
    <li class="casilla salida"><span class="casilla-nombre">Récord</span><span class="casilla-cr">${estado.base.creditos} cr.</span></li>
    ${casillas}
    <li class="casilla meta-final"><span class="casilla-nombre">¡Médica!</span>${dibujo("estrella", "#EC3E8C", "#FFF6F0", 34)}</li>
  </ol>`;
}

/* ================= Confeti y avisos ================= */

const sinMovimiento = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function celebrar() {
  if (sinMovimiento() || document.querySelector(".confeti")) return;
  const lienzo = document.createElement("canvas");
  lienzo.className = "confeti";
  lienzo.width = innerWidth * devicePixelRatio; lienzo.height = innerHeight * devicePixelRatio;
  document.body.appendChild(lienzo);
  const ctx = lienzo.getContext("2d");
  ctx.scale(devicePixelRatio, devicePixelRatio);
  const colores = ["#EC3E8C", "#F7931E", "#FFC857", "#F9A8C9", "#FF7A3D", "#FDE2EA"];
  const piezas = Array.from({ length: 140 }, () => ({
    x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.6,
    vx: (Math.random() - 0.5) * 2.4, vy: 2 + Math.random() * 3.5,
    r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.2,
    tipo: ["papel", "papel", "corazon", "cereza"][Math.floor(Math.random() * 4)],
    color: colores[Math.floor(Math.random() * colores.length)], t: 7 + Math.random() * 7,
  }));
  const inicio = performance.now();
  function cuadro(ahora) {
    const pasado = ahora - inicio;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of piezas) {
      p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vy += 0.03;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.color;
      if (p.tipo === "papel") ctx.fillRect(-p.t / 2, -p.t / 4, p.t, p.t / 2);
      else if (p.tipo === "corazon") {
        const s = p.t / 7; ctx.beginPath(); ctx.moveTo(0, 6 * s); ctx.lineTo(-6 * s, 0); ctx.arc(-3 * s, -2 * s, 3.4 * s, Math.PI * 0.8, Math.PI * 1.9); ctx.arc(3 * s, -2 * s, 3.4 * s, Math.PI * 1.1, Math.PI * 0.2); ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = "#EC3E8C"; ctx.beginPath(); ctx.arc(-4, 4, 5, 0, 7); ctx.arc(5, 5, 5, 0, 7); ctx.fill();
        ctx.strokeStyle = "#5E0B2B"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.quadraticCurveTo(0, -8, 2, -10); ctx.moveTo(5, 1); ctx.lineTo(2, -10); ctx.stroke();
      }
      ctx.restore();
    }
    if (pasado < 3200) requestAnimationFrame(cuadro); else lienzo.remove();
  }
  requestAnimationFrame(cuadro);
}

function aviso(html, conDibujo = "") {
  const caja = document.getElementById("avisos");
  while (caja.children.length >= 2) caja.firstElementChild.remove();
  const el = document.createElement("div");
  el.className = "aviso";
  el.setAttribute("role", "status");
  el.innerHTML = `${conDibujo}<p>${html}</p>`;
  caja.appendChild(el);
  setTimeout(() => el.classList.add("saliendo"), 4200);
  setTimeout(() => el.remove(), 4700);
}

function anunciarLogros(nuevos) {
  if (!nuevos.length) return;
  const l = nuevos[0];
  const texto = nuevos.length === 1
    ? `¡Nuevo sticker! <strong>${esc(l.nombre)}</strong>`
    : `¡${nuevos.length} stickers nuevos! <strong>${nuevos.map((n) => esc(n.nombre)).join(", ")}</strong>`;
  setTimeout(() => aviso(texto, dibujo(l.motivo, l.a, l.b, 44)), 500);
}

/* ================= Animaciones al entrar ================= */

function animarNumeros() {
  if (sinMovimiento()) return;
  document.querySelectorAll("[data-contar]").forEach((el) => {
    const fin = parseFloat(el.dataset.contar), dec = Number(el.dataset.dec ?? 2);
    const desde = Math.max(0, fin - 6), dur = 900, inicio = performance.now();
    const paso = (t) => {
      const k = Math.min(1, (t - inicio) / dur), suave = 1 - Math.pow(1 - k, 3);
      el.textContent = (desde + (fin - desde) * suave).toFixed(dec);
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  });
}

/* ================= Temas ================= */

const TEMAS = [
  { id: "atardecer", nombre: "Atardecer", colores: ["#FBD3DF", "#EC3E8C", "#F7931E"] },
  { id: "disco", nombre: "Disco cereza", colores: ["#F7931E", "#EC3E8C", "#FDE2EA"] },
  { id: "lucky", nombre: "Lucky", colores: ["#F472B6", "#FFF6F0", "#F7931E"] },
  { id: "noche", nombre: "Noche rosa", colores: ["#2A0A1C", "#8A1240", "#EC3E8C"] },
];

function aplicarTema() { document.body.dataset.tema = estado.tema || "atardecer"; }

/* ================= Tarjeta para compartir ================= */

async function crearTarjeta() {
  const R = resumen();
  try { await Promise.all([document.fonts.load("120px Shrikhand"), document.fonts.load("900 40px Nunito"), document.fonts.load("800 30px Nunito")]); } catch (e) { /* sigue con fuentes del sistema */ }
  const c = document.createElement("canvas");
  c.width = 1080; c.height = 1350;
  const g = c.getContext("2d");
  const ola = (yb, color) => {
    g.fillStyle = color; g.beginPath(); g.moveTo(0, yb);
    for (let x = 0; x <= 1080; x += 10) g.lineTo(x, yb + Math.sin((x / 1080) * Math.PI * 4) * 22);
    g.lineTo(1080, 1350); g.lineTo(0, 1350); g.closePath(); g.fill();
  };
  g.fillStyle = "#FBD3DF"; g.fillRect(0, 0, 1080, 1350);
  g.fillStyle = "#FFC857"; g.beginPath(); g.arc(820, 330, 150, 0, 7); g.fill();
  g.fillStyle = "#FF9F1C"; g.beginPath(); g.arc(820, 330, 116, 0, 7); g.fill();
  ola(420, "#F9A8C9"); ola(470, "#EC3E8C"); ola(520, "#FDBA74"); ola(570, "#F7931E");
  // cerezas
  g.strokeStyle = "#5E0B2B"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(130, 110); g.quadraticCurveTo(140, 50, 196, 30); g.moveTo(238, 120); g.quadraticCurveTo(236, 60, 196, 30); g.stroke();
  g.fillStyle = "#22A06B"; g.beginPath(); g.ellipse(226, 26, 30, 13, -0.3, 0, 7); g.fill();
  g.fillStyle = "#EC3E8C"; g.beginPath(); g.arc(130, 140, 42, 0, 7); g.fill(); g.beginPath(); g.arc(238, 150, 42, 0, 7); g.fill();
  g.fillStyle = "#fff"; g.fillRect(108, 116, 14, 14); g.fillRect(216, 126, 14, 14);
  // textos
  g.textAlign = "left"; g.fillStyle = "#8A1240"; g.font = "900 40px Nunito, sans-serif";
  g.fillText(`Ciclo ${nombreCiclo(estado.cicloActual)} · ${estado.nombre}`, 80, 260);
  const titulo = tituloMotivador(R, proximosExamenes());
  let tam = 86; g.font = `${tam}px Shrikhand, Georgia, serif`;
  while (g.measureText(titulo).width > 920 && tam > 40) { tam -= 4; g.font = `${tam}px Shrikhand, Georgia, serif`; }
  g.fillStyle = "#FFF6F0"; g.fillText(titulo, 86, 356);
  g.fillStyle = "#EC3E8C"; g.fillText(titulo, 80, 350);
  // tarjeta
  redondo(g, 80, 640, 920, 560, 60); g.fillStyle = "#C2410C"; g.fill();
  redondo(g, 80, 620, 920, 560, 60); g.fillStyle = "#FFF6F0"; g.fill(); g.lineWidth = 8; g.strokeStyle = "#EC3E8C"; g.stroke();
  g.fillStyle = "#EC3E8C"; g.beginPath(); g.arc(300, 840, 160, 0, 7); g.fill();
  g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "96px Shrikhand, Georgia, serif"; g.fillText(f2(R.promedio), 300, 860);
  g.font = "900 30px Nunito, sans-serif"; g.fillText("promedio", 300, 910);
  g.textAlign = "left"; g.fillStyle = "#5E0B2B"; g.font = "900 36px Nunito, sans-serif";
  g.fillText(`Meta: ${f2(estado.meta)}`, 510, 760);
  g.fillText(`${R.creditos} de ${estado.totalCreditos} créditos`, 510, 820);
  g.fillText(`${Object.keys(estado.logros).length} de ${LOGROS.length} stickers`, 510, 880);
  // barra
  redondo(g, 140, 1060, 800, 40, 20); g.fillStyle = "#FBD3DF"; g.fill();
  g.save(); redondo(g, 140, 1060, 800 * R.avance, 40, 20); g.clip();
  for (let x = 140; x < 140 + 800 * R.avance; x += 40) { g.fillStyle = ((x - 140) / 40) % 2 ? "#F7931E" : "#EC3E8C"; g.fillRect(x, 1060, 40, 40); }
  g.restore();
  g.fillStyle = "#5E0B2B"; g.font = "900 30px Nunito, sans-serif"; g.fillText(`${Math.round(R.avance * 100)} % de la carrera`, 140, 1140);
  g.fillStyle = "#5E0B2B"; g.textAlign = "center"; g.font = "56px Shrikhand, Georgia, serif"; g.fillText("Med Tracker", 540, 1290);
  return new Promise((ok) => c.toBlob((b) => ok(b), "image/png"));
}


function redondo(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

async function compartirTarjeta() {
  const blob = await crearTarjeta();
  const archivo = new File([blob], "mi-avance-medtracker.png", { type: "image/png" });
  const vista = document.getElementById("vista-tarjeta");
  if (vista) vista.innerHTML = `<img src="${URL.createObjectURL(blob)}" alt="Tarjeta con tu promedio y avance" class="tarjeta-imagen">`;
  if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo], title: "Mi avance" }); return; } catch (e) { /* canceló o no se pudo */ }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = archivo.name; a.click();
}
