"use strict";
// Sección "Jugar": cuatro minijuegos con la cereza sonriente.
// Usa estado, guardar, esc, dibujo, premiar y aviso de los otros archivos.

const JUEGOS = [
  { id: "atrapa", nombre: "Atrapa las notas", desc: "Tienes 60 segundos: atrapa los 16 a 20 y esquiva los 10.", meta: "60 segundos · oro con 1200 puntos", motivo: "cereza", a: "#EC3E8C", b: "#5E0B2B", unidad: "puntos", medallas: [400, 800, 1200] },
  { id: "salta", nombre: "Cereza saltarina", desc: "Toca para volar entre las pilas de libros. Ganas al pasar 20.", meta: "Ganas al pasar 20 libros", motivo: "mariposa", a: "#F472B6", b: "#FF9F1C", unidad: "libros", medallas: [5, 10, 20], gana: 20 },
  { id: "corre", nombre: "Cereza corredora", desc: "Salta los libros y cafecitos. Ganas al llegar a clase: 1000 metros.", meta: "Ganas al llegar a 1000 metros", motivo: "sol", a: "#FF9F1C", b: "#FFC857", unidad: "metros", medallas: [300, 600, 1000], gana: 1000 },
  { id: "memoria", nombre: "Memoria de stickers", desc: "Tienes 90 segundos para encontrar los 8 pares. Menos jugadas, mejor medalla.", meta: "90 segundos · oro con 12 jugadas o menos", motivo: "carta", a: "#EC3E8C", b: "#F7931E", unidad: "jugadas", menorEsMejor: true, medallas: [20, 16, 12] },
];

const NOMBRE_MEDALLA = { bronce: "Bronce", plata: "Plata", oro: "Oro" };
const COLOR_MEDALLA = { bronce: "#C2703D", plata: "#A9B4C2", oro: "#FFC857" };

function medallaDe(id, valor) {
  const j = JUEGOS.find((x) => x.id === id);
  if (valor == null || !j.medallas) return null;
  const [b, p, o] = j.medallas;
  const ok = (umbral) => (j.menorEsMejor ? valor <= umbral : valor >= umbral);
  return ok(o) ? "oro" : ok(p) ? "plata" : ok(b) ? "bronce" : null;
}

function guardarMedalla(id, medalla) {
  if (!medalla) return;
  const orden = ["bronce", "plata", "oro"];
  estado.medallas = estado.medallas || {};
  if (orden.indexOf(medalla) > orden.indexOf(estado.medallas[id] ?? "")) { estado.medallas[id] = medalla; guardar(); premiar(); }
}

function medallaHTML(m) {
  return m ? `<span class="medalla medalla-${m}"><svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="${COLOR_MEDALLA[m]}" stroke="#5E0B2B" stroke-width="1.5"></circle></svg>${NOMBRE_MEDALLA[m]}</span>` : "";
}

let juegoActivo = null; // { parar() }

function recordDe(id) { return estado.juegos?.[id] ?? null; }

function guardarRecord(id, valor) {
  const j = JUEGOS.find((x) => x.id === id);
  const actual = recordDe(id);
  const mejor = actual == null || (j.menorEsMejor ? valor < actual : valor > actual);
  estado.juegos = estado.juegos || {};
  estado.jugo = true;
  if (mejor && valor > 0) estado.juegos[id] = valor;
  guardar();
  premiar();
  return mejor && valor > 0;
}

/* ================= Vistas ================= */

function vistaJugar(id) {
  pararJuego();
  if (id) {
    const j = JUEGOS.find((x) => x.id === id);
    if (!j) return `<p class="vacio">Ese juego no existe. <a href="#jugar">Ver juegos</a></p>`;
    const rec = recordDe(id);
    return `<div class="pantalla-juego" id="pantalla-juego">
      <div class="juego-barra">
        <a class="volver" href="#jugar" style="text-decoration: none">← Juegos</a>
        <div class="juego-titulo"><h1>${esc(j.nombre)}</h1><p>Récord: <span id="record-juego">${rec == null ? "–" : `${rec} ${j.unidad}`}</span></p></div>
        <button class="boton-icono pantalla-completa" data-accion="pantalla-completa" aria-label="Pantalla completa">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8A1240" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"></path></svg>
        </button>
      </div>
      <div class="zona-juego" id="zona-juego" data-juego="${esc(id)}"></div>
      <p class="ayuda-juego">${esc(j.desc)}${id === "memoria" ? "" : " En la compu también puedes usar las flechas o la barra espaciadora."}</p>
    </div>`;
  }
  return `
    <div class="encabezado">
      <div><p class="saludo">Un recreo entre clases</p><h1 class="titulo-pagina">Jugar</h1></div>
      ${botonAjustesCelular()}
    </div>
    <div class="juegos">
      ${JUEGOS.map((j) => {
        const rec = recordDe(j.id);
        return `<a class="juego-carta" href="#jugar/${j.id}">
          <span class="juego-dibujo">${dibujo(j.motivo, j.a, j.b, 70)}</span>
          <span class="juego-nombre">${esc(j.nombre)}</span>
          <span class="juego-desc">${esc(j.desc)}</span>
          <span class="juego-meta">${esc(j.meta)}</span>
          <span class="juego-record">${rec == null ? "Sin récord todavía" : `Récord: ${rec} ${j.unidad}`}${medallaHTML(estado.medallas?.[j.id])}</span>
        </a>`;
      }).join("")}
    </div>`;
}

function montarJuego() {
  const zona = document.getElementById("zona-juego");
  if (!zona) return;
  const id = zona.dataset.juego;
  if (id === "memoria") juegoActivo = memoria(zona);
  else juegoActivo = juegoLienzo(zona, id);
}

function pararJuego() {
  if (juegoActivo) { juegoActivo.parar(); juegoActivo = null; }
}

/* ================= Dibujo de la cereza en el lienzo ================= */

function cerezaLienzo(g, x, y, s = 1, cara = "feliz") {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.strokeStyle = "#5E0B2B"; g.lineWidth = 3; g.lineCap = "round";
  g.beginPath(); g.moveTo(-12, -4); g.quadraticCurveTo(-12, -26, 4, -36); g.moveTo(14, -2); g.quadraticCurveTo(14, -22, 4, -36); g.stroke();
  g.fillStyle = "#22A06B"; g.beginPath(); g.ellipse(14, -38, 10, 5, -0.4, 0, 7); g.fill();
  for (const [cx, cy] of [[-13, 8], [14, 11]]) {
    g.fillStyle = "#EC3E8C"; g.beginPath(); g.arc(cx, cy, 15, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.fillRect(cx - 9, cy - 9, 4, 4);
    g.fillStyle = "#3D0A1E";
    if (cara === "triste") { g.beginPath(); g.arc(cx - 4, cy - 1, 1.8, 0, 7); g.arc(cx + 4, cy - 1, 1.8, 0, 7); g.fill(); g.strokeStyle = "#3D0A1E"; g.lineWidth = 1.8; g.beginPath(); g.arc(cx, cy + 8, 3.5, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    else {
      g.strokeStyle = "#3D0A1E"; g.lineWidth = 1.8;
      g.beginPath(); g.arc(cx - 4, cy, 2.4, Math.PI, 0); g.stroke(); g.beginPath(); g.arc(cx + 4, cy, 2.4, Math.PI, 0); g.stroke();
      g.beginPath(); g.arc(cx, cy + 3, 3.6, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    }
    g.fillStyle = "#F9A8C9"; g.beginPath(); g.ellipse(cx - 8, cy + 4, 2.6, 1.6, 0, 0, 7); g.ellipse(cx + 8, cy + 4, 2.6, 1.6, 0, 0, 7); g.fill();
  }
  g.restore();
}

function fondoAtardecer(g, W, H, desplazar = 0) {
  g.fillStyle = "#FBD3DF"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#FFC857"; g.beginPath(); g.arc(W * 0.75, H * 0.28, 46, 0, 7); g.fill();
  g.fillStyle = "#FF9F1C"; g.beginPath(); g.arc(W * 0.75, H * 0.28, 35, 0, 7); g.fill();
  const olas = [["#F9A8C9", 0.52], ["#EC3E8C", 0.56], ["#FDBA74", 0.6], ["#F7931E", 0.64]];
  olas.forEach(([c, k], i) => {
    g.fillStyle = c; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 6) g.lineTo(x, H * k + Math.sin((x + desplazar * (0.3 + i * 0.15)) / 38) * 7);
    g.lineTo(W, H); g.closePath(); g.fill();
  });
}

function textoCentrado(g, texto, x, y, tam, color, fuente = "Shrikhand, Georgia, serif") {
  g.font = `${tam}px ${fuente}`; g.textAlign = "center"; g.fillStyle = color; g.fillText(texto, x, y);
}

function cartelLienzo(g, W, H, titulo, lineas, medalla = null, suave = false) {
  g.fillStyle = suave ? "rgba(61, 10, 30, 0.18)" : "rgba(61, 10, 30, 0.35)"; g.fillRect(0, 0, W, H);
  const m = W < 300 ? 16 : 30, cw = W - m * 2, ch = 120 + lineas.length * 28, cx = m, cy = H / 2 - ch / 2;
  redondo(g, cx, cy + 6, cw, ch, 26); g.fillStyle = "#C2410C"; g.fill();
  redondo(g, cx, cy, cw, ch, 26); g.fillStyle = "#FFF6F0"; g.fill(); g.lineWidth = 4; g.strokeStyle = "#EC3E8C"; g.stroke();
  textoCentrado(g, titulo, W / 2, cy + 52, Math.min(30, W / 9), "#EC3E8C");
  g.font = `900 ${W < 300 ? 15 : 17}px Nunito, sans-serif`; g.textAlign = "center"; g.fillStyle = "#5E0B2B";
  lineas.forEach((l, i) => g.fillText(l, W / 2, cy + 92 + i * 28));
  if (medalla) {
    const mx = cx + cw - 26, my = cy + 6;
    g.fillStyle = "#EC3E8C"; g.beginPath(); g.moveTo(mx - 12, my - 30); g.lineTo(mx - 2, my); g.lineTo(mx + 2, my); g.lineTo(mx + 12, my - 30); g.closePath(); g.fill();
    g.fillStyle = COLOR_MEDALLA[medalla]; g.strokeStyle = "#5E0B2B"; g.lineWidth = 3; g.beginPath(); g.arc(mx, my + 16, 20, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#5E0B2B"; g.beginPath(); g.moveTo(mx, my + 6); g.lineTo(mx + 3, my + 13); g.lineTo(mx + 10, my + 14); g.lineTo(mx + 5, my + 19); g.lineTo(mx + 6, my + 26); g.lineTo(mx, my + 22); g.lineTo(mx - 6, my + 26); g.lineTo(mx - 5, my + 19); g.lineTo(mx - 10, my + 14); g.lineTo(mx - 3, my + 13); g.closePath(); g.fill();
  }
}

/* ================= Juegos de lienzo ================= */

function juegoLienzo(zona, id) {
  // El lienzo llena todo el espacio disponible: alto lógico fijo (560) y ancho según la pantalla.
  const H = 560;
  let W = 360;
  const lienzo = document.createElement("canvas");
  lienzo.className = "lienzo-juego";
  lienzo.setAttribute("aria-label", "Área de juego");
  lienzo.tabIndex = 0;
  zona.appendChild(lienzo);
  const g = lienzo.getContext("2d");
  function ajustar() {
    const aw = Math.max(200, zona.clientWidth), ah = Math.max(200, zona.clientHeight);
    W = Math.round(Math.max(220, Math.min(1500, (H * aw) / ah)));
    const escala = (ah / H) * devicePixelRatio;
    lienzo.width = Math.round(W * escala); lienzo.height = Math.round(H * escala);
    lienzo.style.width = aw + "px"; lienzo.style.height = ah + "px";
    g.setTransform(escala, 0, 0, escala, 0, 0);
  }
  ajustar();
  const alRedimensionar = () => ajustar();
  window.addEventListener("resize", alRedimensionar);

  const juego = { atrapa: atrapaLasNotas, salta: cerezaSaltarina, corre: cerezaCorredora }[id]();
  let fase = "inicio", cuadro = 0, ultimo = performance.now(), pid = 0, nuevoRecord = false;

  let medalla = null, gano = false, motivo = "";
  function terminar() {
    fase = "fin";
    motivo = juego.motivo();
    gano = motivo === "gano";
    medalla = medallaDe(id, juego.puntaje());
    guardarMedalla(id, medalla);
    nuevoRecord = guardarRecord(id, juego.puntaje());
    if (gano && !nuevoRecord) celebrar();
    const rec = recordDe(id);
    const el = document.getElementById("record-juego");
    if (el && rec != null) el.textContent = `${rec} ${JUEGOS.find((x) => x.id === id).unidad}`;
    if (nuevoRecord) { celebrar(); aviso(`¡Nuevo récord: <strong>${juego.puntaje()}</strong>!`, dibujo("estrella", "#FFC857", "#EC3E8C", 40)); }
  }

  function bucle(ahora) {
    const dt = Math.min(2.5, (ahora - ultimo) / 16.67); ultimo = ahora; cuadro++;
    if (fase === "jugando") { juego.actualizar(dt, W, H); if (juego.motivo()) terminar(); }
    juego.dibujar(g, W, H, cuadro);
    if (fase === "inicio") cartelLienzo(g, W, H, "¿Lista?", [JUEGOS.find((x) => x.id === id).meta, "Toca para empezar"], null, true);
    if (fase === "fin") {
      const titulo = gano ? "¡Ganaste!" : motivo === "tiempo" ? "¡Tiempo!" : nuevoRecord ? "¡Nuevo récord!" : "¡Ups!";
      cartelLienzo(g, W, H, titulo, [`${juego.puntaje()} ${JUEGOS.find((x) => x.id === id).unidad}${nuevoRecord ? " · ¡récord!" : ""}`, medalla ? `Medalla de ${NOMBRE_MEDALLA[medalla].toLowerCase()}` : "Sin medalla esta vez", "Toca para jugar otra vez"], medalla);
    }
    pid = requestAnimationFrame(bucle);
  }

  function accion(tipo, valor) {
    if (fase !== "jugando") {
      if (tipo === "tocar" || tipo === "tecla") { juego.reiniciar(W, H); fase = "jugando"; nuevoRecord = false; }
      return;
    }
    juego.entrada(tipo, valor, W, H);
  }

  const posX = (ev) => { const r = lienzo.getBoundingClientRect(); return ((ev.clientX - r.left) / r.width) * W; };
  const alTocar = (ev) => { ev.preventDefault(); lienzo.focus({ preventScroll: true }); accion("tocar", posX(ev)); };
  const alMover = (ev) => { if (ev.pointerType === "mouse" || ev.buttons || ev.pointerType === "touch") accion("mover", posX(ev)); };
  const alTecla = (ev) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", " ", "Spacebar"].includes(ev.key)) { ev.preventDefault(); accion("tecla", ev.key); }
  };
  const alSoltar = (ev) => { if (["ArrowLeft", "ArrowRight"].includes(ev.key)) accion("soltar", ev.key); };
  lienzo.addEventListener("pointerdown", alTocar);
  lienzo.addEventListener("pointermove", alMover);
  window.addEventListener("keydown", alTecla);
  window.addEventListener("keyup", alSoltar);
  juego.reiniciar(W, H);
  pid = requestAnimationFrame(bucle);

  return {
    parar() {
      cancelAnimationFrame(pid);
      window.removeEventListener("keydown", alTecla);
      window.removeEventListener("keyup", alSoltar);
      window.removeEventListener("resize", alRedimensionar);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    },
  };
}

/* ---------- Atrapa las notas ---------- */
function atrapaLasNotas() {
  const DURACION = 60;
  let x, objetivoX, cosas, puntos, vidas, tiempo, flechas;
  const restante = () => Math.max(0, DURACION - tiempo / 60);
  return {
    reiniciar(W, H) { x = W / 2; objetivoX = x; cosas = []; puntos = 0; vidas = 3; tiempo = 0; flechas = 0; },
    puntaje: () => puntos,
    motivo: () => (vidas <= 0 ? "vidas" : restante() <= 0 ? "tiempo" : ""),
    entrada(tipo, v) {
      if (tipo === "mover" || tipo === "tocar") objetivoX = v;
      if (tipo === "tecla") flechas = v === "ArrowLeft" ? -1 : v === "ArrowRight" ? 1 : flechas;
      if (tipo === "soltar") flechas = 0;
    },
    actualizar(dt, W, H) {
      tiempo += dt;
      const vel = 2.4 + Math.min(4, tiempo / 600);
      if (flechas) objetivoX = x + flechas * 40;
      objetivoX = Math.max(30, Math.min(W - 30, objetivoX));
      x = Math.max(30, Math.min(W - 30, x));
      x += (objetivoX - x) * Math.min(1, 0.22 * dt);
      if (Math.random() < 0.028 * dt * (1 + tiempo / 2500)) {
        const r = Math.random();
        const tipo = r < 0.72 ? "buena" : r < 0.95 ? "mala" : "corazon";
        cosas.push({ x: 24 + Math.random() * (W - 48), y: -24, tipo, n: tipo === "buena" ? 16 + Math.floor(Math.random() * 5) : tipo === "mala" ? 10 : 0, v: vel * (0.85 + Math.random() * 0.4) });
      }
      const cy = H - 70;
      for (const c of cosas) {
        c.y += c.v * dt;
        if (!c.fuera && Math.abs(c.x - x) < 38 && Math.abs(c.y - cy) < 30) {
          c.fuera = true;
          if (c.tipo === "buena") puntos += (c.n - 15) * 10;
          else if (c.tipo === "mala") vidas--;
          else vidas = Math.min(5, vidas + 1);
        }
      }
      cosas = cosas.filter((c) => !c.fuera && c.y < H + 30);
    },
    dibujar(g, W, H, k) {
      fondoAtardecer(g, W, H, k);
      for (const c of cosas) {
        if (c.tipo === "corazon") {
          g.fillStyle = "#EC3E8C"; g.beginPath(); g.moveTo(c.x, c.y + 12); g.lineTo(c.x - 13, c.y); g.arc(c.x - 6.5, c.y - 5, 7.5, Math.PI * 0.75, Math.PI * 1.95); g.arc(c.x + 6.5, c.y - 5, 7.5, Math.PI * 1.05, Math.PI * 0.25); g.closePath(); g.fill();
        } else {
          g.fillStyle = c.tipo === "buena" ? "#FFF6F0" : "#5E0B2B"; g.beginPath(); g.arc(c.x, c.y, 21, 0, 7); g.fill();
          g.lineWidth = 3; g.strokeStyle = c.tipo === "buena" ? "#EC3E8C" : "#3D0A1E"; g.stroke();
          textoCentrado(g, String(c.n), c.x, c.y + 8, 21, c.tipo === "buena" ? "#EC3E8C" : "#FDE2EA");
        }
      }
      cerezaLienzo(g, x, H - 70, 1.25, vidas <= 1 ? "triste" : "feliz");
      barraJuego(g, W, `${puntos} puntos`, vidas);
      relojJuego(g, W, restante(), DURACION);
    },
  };
}

/* ---------- Cereza saltarina ---------- */
function cerezaSaltarina() {
  let y, vy, pilas, puntos, choco, recorrido;
  const X = 90, HUECO = 175, ANCHO = 62;
  return {
    reiniciar(W, H) { y = H / 2; vy = 0; pilas = []; puntos = 0; choco = false; recorrido = 0; },
    puntaje: () => puntos,
    motivo: () => (puntos >= 20 ? "gano" : choco ? "choco" : ""),
    entrada(tipo, v) { if (tipo === "tocar" || (tipo === "tecla" && (v === " " || v === "ArrowUp" || v === "Spacebar"))) vy = -7.2; },
    actualizar(dt, W, H) {
      vy += 0.42 * dt; y += vy * dt; recorrido += dt;
      const vel = 2.4 + Math.min(1.4, puntos / 25);
      if (!pilas.length || pilas[pilas.length - 1].x < W - 210) pilas.push({ x: W + 20, hueco: 110 + Math.random() * (H - 300), paso: false });
      for (const p of pilas) {
        p.x -= vel * dt;
        if (!p.paso && p.x + ANCHO < X - 20) { p.paso = true; puntos++; }
        const dentroX = X + 24 > p.x && X - 24 < p.x + ANCHO;
        if (dentroX && (y - 22 < p.hueco || y + 24 > p.hueco + HUECO)) choco = true;
      }
      pilas = pilas.filter((p) => p.x > -ANCHO - 10);
      if (y > H - 30 || y < 10) choco = true;
    },
    dibujar(g, W, H, k) {
      fondoAtardecer(g, W, H, k * 2);
      for (const p of pilas) { pilaLibros(g, p.x, 0, ANCHO, p.hueco, true); pilaLibros(g, p.x, p.hueco + HUECO, ANCHO, H - p.hueco - HUECO, false); }
      g.save(); g.translate(X, y); g.rotate(Math.max(-0.5, Math.min(0.6, vy / 12))); cerezaLienzo(g, 0, 6, 1, choco ? "triste" : "feliz"); g.restore();
      barraJuego(g, W, `${puntos} de 20 libros`);
      progresoJuego(g, W, puntos / 20);
    },
  };
}

function pilaLibros(g, x, y, w, h, arriba) {
  const colores = ["#EC3E8C", "#F7931E", "#5E0B2B", "#F9A8C9", "#FFC857", "#8A1240"];
  const alto = 22;
  const n = Math.ceil(h / alto);
  for (let i = 0; i < n; i++) {
    const yy = arriba ? y + h - (i + 1) * alto : y + i * alto;
    const desv = ((i * 7) % 5) - 2;
    g.fillStyle = colores[i % colores.length];
    redondo(g, x + desv, yy, w, alto - 2, 4); g.fill();
    g.fillStyle = "rgba(255,255,255,0.55)"; g.fillRect(x + desv + 6, yy + 7, w - 12, 3);
  }
}

/* ---------- Cereza corredora ---------- */
function cerezaCorredora() {
  let y, vy, obst, metros, choco, enSuelo, t;
  const X = 70;
  return {
    reiniciar(W, H) { y = H - 120; vy = 0; obst = []; metros = 0; choco = false; enSuelo = true; t = 0; },
    puntaje: () => Math.floor(metros),
    motivo: () => (metros >= 1000 ? "gano" : choco ? "choco" : ""),
    entrada(tipo, v) {
      if ((tipo === "tocar" || (tipo === "tecla" && (v === " " || v === "ArrowUp" || v === "Spacebar"))) && enSuelo) { vy = -10.5; enSuelo = false; }
    },
    actualizar(dt, W, H) {
      const suelo = H - 120;
      t += dt;
      const vel = 4 + Math.min(5, t / 600);
      metros += vel * dt * 0.1;
      vy += 0.55 * dt; y += vy * dt;
      if (y >= suelo) { y = suelo; vy = 0; enSuelo = true; }
      const ultimo = obst[obst.length - 1];
      if (!ultimo || ultimo.x < W - (180 + Math.random() * 160)) {
        const cafe = Math.random() < 0.35;
        obst.push({ x: W + 30, w: cafe ? 26 : 34, h: cafe ? 34 : 24 + Math.floor(Math.random() * 3) * 20, cafe });
      }
      for (const o of obst) {
        o.x -= vel * dt;
        if (X + 22 > o.x && X - 22 < o.x + o.w && y + 24 > suelo + 26 - o.h) choco = true;
      }
      obst = obst.filter((o) => o.x > -60);
    },
    dibujar(g, W, H, k) {
      fondoAtardecer(g, W, H, k * 3);
      const suelo = H - 120;
      g.fillStyle = "#C2410C"; g.fillRect(0, suelo + 26, W, H);
      g.fillStyle = "#E0600F"; for (let x = -((k * 4) % 40); x < W; x += 40) g.fillRect(x, suelo + 40, 20, 6);
      for (const o of obst) {
        if (o.cafe) {
          const yy = suelo + 26 - o.h;
          g.fillStyle = "#FFF6F0"; redondo(g, o.x, yy, o.w, o.h, 6); g.fill();
          g.strokeStyle = "#FFF6F0"; g.lineWidth = 4; g.beginPath(); g.arc(o.x + o.w, yy + 14, 7, -1.3, 1.3); g.stroke();
          g.fillStyle = "#8A4B2A"; g.fillRect(o.x + 3, yy + 3, o.w - 6, 6);
          g.strokeStyle = "#F9A8C9"; g.lineWidth = 2; g.beginPath(); g.moveTo(o.x + 9, yy - 4); g.quadraticCurveTo(o.x + 4, yy - 12, o.x + 10, yy - 18); g.stroke();
        } else pilaLibros(g, o.x, suelo + 26 - o.h, o.w, o.h, false);
      }
      const rebote = enSuelo ? Math.abs(Math.sin(k / 5)) * 3 : 0;
      cerezaLienzo(g, X, y - rebote, 1.05, choco ? "triste" : "feliz");
      barraJuego(g, W, `${Math.floor(metros)} de 1000 m`);
      progresoJuego(g, W, metros / 1000);
    },
  };
}

function relojJuego(g, W, seg, total) {
  const ancho = Math.min(240, W - 40), x = (W - ancho) / 2, y = 60;
  redondo(g, x, y, ancho, 12, 6); g.fillStyle = "rgba(94, 11, 43, 0.25)"; g.fill();
  redondo(g, x, y, Math.max(12, ancho * (seg / total)), 12, 6); g.fillStyle = seg <= 10 ? "#EC3E8C" : "#FFC857"; g.fill();
  const txt = `0:${String(Math.ceil(seg)).padStart(2, "0")}`;
  g.font = "900 16px Nunito, sans-serif"; g.textAlign = "center";
  g.fillStyle = seg <= 10 ? "#C21A66" : "#5E0B2B"; g.fillText(Math.ceil(seg) >= 60 ? "1:00" : txt, W / 2, y + 32);
}

function progresoJuego(g, W, k) {
  const ancho = Math.min(240, W - 40), x = (W - ancho) / 2, y = 60;
  redondo(g, x, y, ancho, 12, 6); g.fillStyle = "rgba(94, 11, 43, 0.25)"; g.fill();
  redondo(g, x, y, Math.max(12, ancho * Math.min(1, k)), 12, 6); g.fillStyle = "#EC3E8C"; g.fill();
}

function barraJuego(g, W, texto, vidas) {
  g.font = "900 17px Nunito, sans-serif";
  redondo(g, 12, 12, Math.max(150, g.measureText(texto).width + 34), 38, 19); g.fillStyle = "#5E0B2B"; g.fill();
  g.font = "900 17px Nunito, sans-serif"; g.textAlign = "left"; g.fillStyle = "#FFC857"; g.fillText(texto, 28, 37);
  if (vidas != null) {
    for (let i = 0; i < vidas; i++) {
      const cx = W - 26 - i * 26, cy = 30;
      g.fillStyle = "#EC3E8C"; g.beginPath(); g.moveTo(cx, cy + 9); g.lineTo(cx - 10, cy - 1); g.arc(cx - 5, cy - 4, 5.6, Math.PI * 0.75, Math.PI * 1.95); g.arc(cx + 5, cy - 4, 5.6, Math.PI * 1.05, Math.PI * 0.25); g.closePath(); g.fill();
    }
  }
}

/* ================= Memoria de stickers ================= */

function memoria(zona) {
  const pares = [
    ["cereza", "#EC3E8C", "#5E0B2B"], ["flor", "#FF7A3D", "#FFC857"], ["mariposa", "#F472B6", "#FF9F1C"], ["disco", "#EC3E8C", "#FBCFE8"],
    ["corazon", "#EC3E8C", "#FBCFE8"], ["estrella", "#FFC857", "#F7931E"], ["fresa", "#EC3E8C", "#22A06B"], ["sol", "#FF9F1C", "#FFC857"],
  ];
  const DURACION = 90;
  let cartas, abiertas, jugadas, encontradas, bloqueado, inicio, reloj, seAcabo;

  function segundosRestantes() { return inicio ? Math.max(0, DURACION - (Date.now() - inicio) / 1000) : DURACION; }
  function textoReloj() { const s = Math.ceil(segundosRestantes()); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }
  function tic() {
    const el = zona.querySelector("[data-reloj]");
    if (el) { el.textContent = textoReloj(); el.classList.toggle("urgente", segundosRestantes() <= 10); }
    if (segundosRestantes() <= 0 && !seAcabo && encontradas < pares.length) { seAcabo = true; clearInterval(reloj); estado.jugo = true; guardar(); premiar(); pintar(); }
  }

  function barajar() {
    cartas = [...pares, ...pares].map((p, i) => ({ id: i, motivo: p[0], a: p[1], b: p[2], vista: false, lista: false }));
    for (let i = cartas.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cartas[i], cartas[j]] = [cartas[j], cartas[i]]; }
    abiertas = []; jugadas = 0; encontradas = 0; bloqueado = false; inicio = null; seAcabo = false;
    clearInterval(reloj);
    pintar();
  }

  function pintar() {
    const medalla = encontradas === pares.length ? medallaDe("memoria", jugadas) : null;
    zona.innerHTML = `<div class="memoria-barra"><span>${jugadas} jugadas</span><span class="reloj-memoria" data-reloj>${textoReloj()}</span><span>${encontradas} de ${pares.length}</span></div>
      <div class="memoria">${cartas.map((c, i) => `<button class="carta-memoria ${c.vista || c.lista ? "volteada" : ""} ${c.lista ? "lista" : ""}" data-carta="${i}" aria-label="${c.vista || c.lista ? c.motivo : "Carta boca abajo"}" ${c.lista ? "disabled" : ""}>
        <span class="carta-cara carta-dorso"></span>
        <span class="carta-cara carta-frente">${dibujo(c.motivo, c.a, c.b, 52)}</span>
      </button>`).join("")}</div>
      ${encontradas === pares.length ? `<div class="memoria-fin"><p>¡Ganaste en ${jugadas} jugadas!</p><p>${medalla ? `Tu medalla: ${medallaHTML(medalla)}` : "Sin medalla esta vez: prueba con menos de 20 jugadas"}</p><button class="boton" data-memoria="otra">Jugar otra vez</button></div>` : ""}
      ${seAcabo ? `<div class="memoria-fin"><p>¡Se acabó el tiempo! Encontraste ${encontradas} de ${pares.length} pares.</p><button class="boton" data-memoria="otra">Intentar otra vez</button></div>` : ""}`;
  }

  function alClic(ev) {
    if (ev.target.closest("[data-memoria]")) { barajar(); return; }
    const b = ev.target.closest("[data-carta]");
    if (!b || bloqueado || seAcabo) return;
    if (!inicio) { inicio = Date.now(); reloj = setInterval(tic, 250); }
    const c = cartas[Number(b.dataset.carta)];
    if (c.vista || c.lista) return;
    c.vista = true; abiertas.push(c);
    if (abiertas.length === 2) {
      jugadas++;
      const [x, y] = abiertas;
      if (x.motivo === y.motivo) {
        x.lista = y.lista = true; abiertas = []; encontradas++;
        if (encontradas === pares.length) {
          clearInterval(reloj);
          guardarMedalla("memoria", medallaDe("memoria", jugadas));
          pintar();
          if (guardarRecord("memoria", jugadas)) { celebrar(); aviso(`¡Nuevo récord: <strong>${jugadas} jugadas</strong>!`, dibujo("estrella", "#FFC857", "#EC3E8C", 40)); }
          const el = document.getElementById("record-juego"); if (el) el.textContent = `${recordDe("memoria")} jugadas`;
          return;
        }
      } else {
        bloqueado = true;
        setTimeout(() => { x.vista = y.vista = false; abiertas = []; bloqueado = false; pintar(); }, 850);
      }
    }
    pintar();
  }

  zona.addEventListener("click", alClic);
  barajar();
  return { parar() { clearInterval(reloj); zona.removeEventListener("click", alClic); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } };
}
