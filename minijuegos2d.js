// HORINSA — dos minijuegos cortos en 2D (sin Three.js, ligeros para el móvil):
//  · window.abrirAbrams({ dif, cliente, chofer, consistencia, alTerminar }) → Promise   Control de calidad con el cono de Abrams
//  · window.abrirManiobra({ dif, cliente, chofer, alTerminar }) → Promise              Entrar marcha atrás por un acceso estrecho
// Ambos devuelven { nota: 'perfecto' | 'bien' | 'mal' | 'nada', ... } y alTerminar(r) puede devolver un texto para el resumen.

const CSS = `
#m2Capa{position:fixed;inset:0;z-index:200;background:#10151b;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;font-family:system-ui,sans-serif;color:#fff}
#m2Capa canvas{display:block;width:100%;height:100%}
#m2Hud{position:absolute;left:0;right:0;top:0;padding:10px 12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;pointer-events:none;background:linear-gradient(#000b,#0000)}
#m2Hud .tit{font-weight:800;font-size:15px;text-shadow:0 1px 3px #000;width:100%}
#m2Hud .chip{background:#000a;border:1px solid #fff3;border-radius:7px;padding:3px 8px;font-size:12.5px;font-weight:700}
#m2Hud .chip.mal{border-color:#ff5a4f;color:#ffb3ad}#m2Hud .chip.ok{border-color:#3fae5a;color:#9ff0ae}
#m2Paso{position:absolute;left:50%;top:84px;transform:translateX(-50%);width:min(520px,calc(100% - 24px));text-align:center;font-size:14px;font-weight:700;background:#000a;border:1px solid #f2b70588;border-radius:10px;padding:7px 10px;pointer-events:none;line-height:1.35}
#m2Bots{position:absolute;left:0;right:0;bottom:18px;display:flex;justify-content:space-between;padding:0 14px;pointer-events:none}
#m2Bots .grupo{display:flex;gap:10px;pointer-events:auto}
#m2Bots button{min-width:86px;height:70px;border-radius:16px;border:4px solid #f2b705;background:radial-gradient(circle at 45% 40%,#4b525a,#1f2327);color:#fff;font-weight:900;font-size:14px;touch-action:none;box-shadow:0 4px 12px #000a;padding:0 12px}
#m2Bots button.on{background:radial-gradient(circle at 45% 40%,#7dff8a,#178a2c)}
#m2Bots button.rojo{background:radial-gradient(circle at 45% 40%,#ff6b5a,#b3160f)}
#m2Bots button:disabled{opacity:.35}
#m2Fin{position:absolute;right:12px;top:12px;background:#000b;border:1px solid #fff4;color:#fff;border-radius:8px;padding:6px 10px;font-weight:700;font-size:12.5px;z-index:2}
#m2Panel{position:absolute;inset:0;display:grid;place-items:center;background:#0009;z-index:3}
#m2Panel .caja{width:min(440px,calc(100% - 32px));max-height:calc(100% - 40px);overflow:auto;background:#151a21;border:1px solid #33404d;border-radius:14px;padding:18px;box-shadow:0 20px 50px #000c}
#m2Panel h3{margin:0 0 8px;font-size:19px}#m2Panel p{margin:6px 0;font-size:14px;line-height:1.45;color:#d6dde4}
#m2Panel button{margin-top:10px;width:100%;border:0;border-radius:9px;padding:12px;font-weight:800;font-size:15px;background:#d2201f;color:#fff;cursor:pointer}
#m2Panel button.sec{background:#2a333d}
#m2Panel .nota{font-size:40px;text-align:center;margin:4px 0}
#m2Panel .tab{width:100%;border-collapse:collapse;font-size:13.5px;margin-top:6px}#m2Panel .tab td{padding:3px 0;border-bottom:1px solid #26303a}#m2Panel .tab td:last-child{text-align:right;font-weight:700}
@media (max-width:600px){#m2Bots button{min-width:72px;height:62px;font-size:12.5px}#m2Paso{top:96px;font-size:13px}}
`;
let S = null;
const $ = id => S.capa.querySelector('#' + id);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function base(op, res, tit){
  if (!document.getElementById('m2Css')){ const st = document.createElement('style'); st.id = 'm2Css'; st.textContent = CSS; document.head.appendChild(st); }
  window.MINIJUEGO = true;
  const capa = document.createElement('div'); capa.id = 'm2Capa';
  capa.innerHTML = `<canvas></canvas><div id="m2Hud"><span class="tit">${tit}</span></div><div id="m2Paso"></div><div id="m2Bots"></div><button id="m2Fin">Terminar</button>`;
  document.body.appendChild(capa);
  const cv = capa.querySelector('canvas'), g = cv.getContext('2d');
  S = { op, res, capa, cv, g, dif: clamp(op.dif || 1, 1, 3), t: 0, fin: false, teclas: new Set(), audio: null };
  const rs = () => { const d = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; S.d = d; };
  rs(); S.rs = rs; addEventListener('resize', rs);
  S.kd = e => { S.teclas.add(e.key.toLowerCase()); if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault(); };
  S.ku = e => S.teclas.delete(e.key.toLowerCase());
  addEventListener('keydown', S.kd); addEventListener('keyup', S.ku);
  capa.addEventListener('contextmenu', e => e.preventDefault());
  $('m2Fin').onclick = () => S.terminar && S.terminar(true);
  try { S.audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
  return S;
}
function bip(fr, dur = .08, vol = .08, tipo = 'sine'){
  const A = S && S.audio; if (!A) return;
  try { const o = A.createOscillator(), gn = A.createGain(); o.type = tipo; o.frequency.value = fr; gn.gain.setValueAtTime(vol, A.currentTime); gn.gain.exponentialRampToValueAtTime(.001, A.currentTime + dur);
    o.connect(gn).connect(A.destination); o.start(); o.stop(A.currentTime + dur + .02); } catch (e) {}
}
function botonMantener(b, on, off){
  b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_){} b.classList.add('on'); on(); });
  const f = () => { b.classList.remove('on'); off(); };
  b.addEventListener('pointerup', f); b.addEventListener('pointercancel', f);
}
function panel(html){ const p = document.createElement('div'); p.id = 'm2Panel'; p.innerHTML = `<div class="caja">${html}</div>`; S.capa.appendChild(p); return p; }
function bucle(fn){ let ant = performance.now(); const paso = ahora => { if (!S) return; const dt = Math.min(.05, (ahora - ant) / 1000); ant = ahora; S.t += dt; fn(dt); S.raf = requestAnimationFrame(paso); }; S.raf = requestAnimationFrame(paso); }
function cerrar(){
  if (!S){ window.MINIJUEGO = false; return; }
  cancelAnimationFrame(S.raf); removeEventListener('keydown', S.kd); removeEventListener('keyup', S.ku); removeEventListener('resize', S.rs);
  try { S.audio && S.audio.close(); } catch (e) {}
  S.capa.remove(); S = null; window.MINIJUEGO = false;
}
function resultado(r, tit, filas){
  let resumen = ''; try { resumen = S.op.alTerminar ? (S.op.alTerminar(r) || '') : ''; } catch (e) { console.error(e); }
  const cara = r.nota === 'perfecto' ? '🏆' : r.nota === 'bien' ? '👍' : r.nota === 'nada' ? '🤷' : '😬';
  const est = r.nota === 'perfecto' ? 3 : r.nota === 'bien' ? 2 : r.nota === 'mal' ? 1 : 0;
  const p = panel(`<div class="nota">${cara}</div><h3 style="text-align:center">${tit}</h3><table class="tab">${filas.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>
    <div style="text-align:center;font-size:30px;letter-spacing:4px;margin-top:6px">${'★'.repeat(est)}<span style="opacity:.25">${'★'.repeat(3 - est)}</span></div>${resumen ? `<p>${resumen}</p>` : ''}<button id="m2Volver">Volver a la planta</button>`);
  p.querySelector('#m2Volver').onclick = () => { const res = S.res; cerrar(); res(r); };
}

/* =====================================================================
   1) CONO DE ABRAMS — control de consistencia del hormigón en obra
   Llenar en 3 capas picando con la barra (al ritmo), levantar el cono despacio
   y a velocidad constante, y medir el asiento. Si no está en lo pedido, se
   puede corregir una vez con aditivo superplastificante.
   ===================================================================== */
const CONSIST = { S2: { n: 'plástica (S2)', a: 5, b: 9 }, S3: { n: 'blanda (S3)', a: 10, b: 15 }, S4: { n: 'fluida (S4)', a: 16, b: 20 } };
window.abrirAbrams = function (op){
  return new Promise(res => { try { iniciarAbrams(op || {}, res); } catch (e) { console.error(e); cerrar(); res(null); } });
};
function iniciarAbrams(op, res){
  base(op, res, `🧪 Control de calidad · ${esc(op.cliente || 'Obra')}`);
  const C = CONSIST[op.consistencia] || CONSIST.S3, dif = S.dif;
  // asiento real que tiene el hormigón que trae el camión (a veces sale de planta algo seco)
  const centro = (C.a + C.b) / 2, real0 = centro + (Math.random() < .45 ? -(C.b - C.a) * (.75 + Math.random() * .5) : (Math.random() - .5) * (C.b - C.a) * .6);
  const A = S.A = { fase: 'intro', capa: 0, golpes: 0, buenos: 0, total: 0, cur: 0, dir: 1, relleno: 0, alza: 0, vel: 0, velOk: 0, velT: 0, cortante: false,
    asiento: real0, asientoVis: 0, medida: null, marca: 12, aditivo: false, apto: false, intentos: 0, flash: 0, objetivo: C };
  const GOLPES = 10, VEL_CUR = [1.1, 1.45, 1.8][dif - 1], ZONA = [.26, .2, .15][dif - 1];
  const bots = $('m2Bots');
  const paso = t => { $('m2Paso').innerHTML = t; };
  const hud = () => { $('m2Hud').innerHTML = `<span class="tit">🧪 Cono de Abrams · ${esc(op.cliente || 'Obra')}</span><span class="chip">Pide: ${C.n} · ${C.a}–${C.b} cm</span>${A.total ? `<span class="chip ${A.buenos / A.total >= .7 ? 'ok' : 'mal'}">Picado ${Math.round(A.buenos / Math.max(1, A.total) * 100)} %</span>` : ''}${A.medida !== null ? `<span class="chip">Medido: ${A.medida.toFixed(1)} cm</span>` : ''}`; };
  const ponerBotones = html => { bots.innerHTML = html; };
  hud();
  // ---- fases ----
  const faseLlenar = () => {
    A.fase = 'llenar'; A.golpes = 0; A.relleno = (A.capa + .2) / 3;
    paso(`Capa <b>${A.capa + 1} de 3</b>: pica <b>${GOLPES} veces</b> con la barra. Pulsa <b>PICAR</b> cuando la aguja esté en la zona verde.`);
    ponerBotones(`<span class="grupo"></span><span class="grupo"><button id="bPicar" class="rojo">PICAR</button></span>`);
    $('bPicar').addEventListener('pointerdown', e => { e.preventDefault(); picar(); });
  };
  const picar = () => {
    if (A.fase !== 'llenar') return;
    const ok = Math.abs(A.cur) <= ZONA; A.total++; if (ok) A.buenos++; A.golpes++; A.barra = .25; A.flash = ok ? .25 : -.25;
    bip(ok ? 520 : 180, .07, .1, ok ? 'triangle' : 'square'); hud();
    A.relleno = (A.capa + .2 + .8 * A.golpes / GOLPES) / 3;
    if (A.golpes >= GOLPES){ A.capa++; if (A.capa >= 3){ A.relleno = 1; faseLevantar(); } else faseLlenar(); }
  };
  const faseLevantar = () => {
    A.fase = 'levantar'; A.alza = 0; A.vel = 0;
    paso(`Enrasado. Ahora <b>levanta el cono</b>: mantén pulsado <b>LEVANTAR</b> y suelta a ratos para que la velocidad quede en la <b>zona verde</b> (ni de golpe ni a tirones).`);
    ponerBotones(`<span class="grupo"></span><span class="grupo"><button id="bLev">LEVANTAR</button></span>`);
    botonMantener($('bLev'), () => A.subiendo = true, () => A.subiendo = false);
  };
  const faseMedir = () => {
    A.fase = 'medir'; A.marca = 3;
    paso(`El hormigón se ha asentado. <b>Mide el asiento</b>: baja la regla (▲ ▼ o arrastrando) hasta tocar la parte de arriba del hormigón y pulsa <b>ANOTAR</b>.`);
    ponerBotones(`<span class="grupo"><button id="bSub">▲</button><button id="bBaj">▼</button></span><span class="grupo"><button id="bAnot" class="rojo">ANOTAR</button></span>`);
    botonMantener($('bSub'), () => A.mov = -1, () => A.mov = 0); botonMantener($('bBaj'), () => A.mov = 1, () => A.mov = 0);
    $('bAnot').onclick = anotar;
  };
  const anotar = () => {
    if (A.fase !== 'medir') return;
    A.medida = A.marca; A.intentos++; hud(); bip(660, .12, .1, 'triangle');
    A.errMed = Math.abs(A.medida - A.asiento);
    A.apto = A.asiento >= C.a - .01 && A.asiento <= C.b + .01 && !A.cortante;
    const dentroMedido = A.medida >= C.a - .5 && A.medida <= C.b + .5;
    A.fase = 'decidir';
    const real = A.asiento.toFixed(1), seco = A.asiento < C.a;
    const msg = A.cortante ? `El cono se levantó de golpe y el hormigón <b>se cortó de lado</b>: el ensayo no vale. ` : '';
    if (A.cortante && !A.repetido){
      paso(`${msg}Has medido <b>${A.medida.toFixed(1)} cm</b>, pero así no cuenta. Puedes <b>repetir el ensayo</b> una vez con otra muestra.`);
      ponerBotones(`<span class="grupo"><button id="bNo">DEJARLO</button></span><span class="grupo"><button id="bRep" class="rojo">REPETIR</button></span>`);
      $('bNo').onclick = () => S.terminar(); $('bRep').onclick = () => { A.repetido = true; A.capa = 0; A.alza = 0; A.asientoVis = 0; A.medida = null; A.cortante = false; A.rapido = 0; A.velOk = 0; A.velT = 0; hud(); faseLlenar(); };
    } else if (A.apto || A.aditivo || A.cortante || !seco){
      paso(`${msg}Has medido <b>${A.medida.toFixed(1)} cm</b> (real ${real} cm). ${A.apto ? '✅ <b>Hormigón apto</b>: se puede descargar.' : seco ? '❌ Sigue demasiado seco.' : '❌ Demasiado blando: el director de obra no lo acepta.'}`);
      ponerBotones(`<span class="grupo"></span><span class="grupo"><button id="bOk" class="rojo">TERMINAR</button></span>`); $('bOk').onclick = () => S.terminar();
    } else {
      paso(`Has medido <b>${A.medida.toFixed(1)} cm</b>${dentroMedido ? '' : ''}: está <b>demasiado seco</b> (pide ${C.a}–${C.b} cm). Puedes añadir <b>superplastificante</b> en la cuba, girar el bombo y repetir el ensayo una vez.`);
      ponerBotones(`<span class="grupo"><button id="bNo">RECHAZAR</button></span><span class="grupo"><button id="bAd" class="rojo">ADITIVO Y REPETIR</button></span>`);
      $('bNo').onclick = () => S.terminar(); $('bAd').onclick = () => { A.aditivo = true; A.asiento = centro + (Math.random() - .5) * (C.b - C.a) * .5; A.capa = 0; A.alza = 0; A.asientoVis = 0; A.medida = null; A.cortante = false; A.rapido = 0; A.velOk = 0; A.velT = 0; hud(); faseLlenar(); };
    }
  };
  S.terminar = (abandono) => {
    if (S.fin) return; S.fin = true;
    const pic = A.total ? A.buenos / A.total : 0, lev = A.velT ? A.velOk / A.velT : 0;
    let nota;
    if (abandono && A.medida === null) nota = 'nada';
    else if (!A.apto) nota = 'mal';
    else if (!A.aditivo && pic >= .75 && lev >= .7 && A.errMed <= 1) nota = 'perfecto';
    else nota = pic >= .45 && A.errMed <= 2.5 ? 'bien' : 'mal';
    const r = { nota, modo: 'abrams', picado: pic, levantado: lev, asiento: A.asiento, medido: A.medida, aditivo: A.aditivo, apto: A.apto };
    resultado(r, nota === 'perfecto' ? '¡Ensayo de libro!' : nota === 'bien' ? 'Hormigón aceptado' : nota === 'nada' ? 'Lo hace el chófer' : 'Ensayo fallido',
      [['Pide', `${C.n}`], ['Asiento real', `${A.asiento.toFixed(1)} cm`], ['Tu medida', A.medida === null ? '—' : `${A.medida.toFixed(1)} cm`], ['Picado al ritmo', `${Math.round(pic * 100)} %`], ['Levantado suave', `${Math.round(lev * 100)} %`], ['Aditivo', A.aditivo ? 'sí' : 'no'], ['Resultado', A.apto ? '✅ apto' : '❌ no apto']]);
  };
  // pantalla de inicio
  const pin = panel(`<h3>🧪 Te toca el control de calidad</h3><p>El director de obra de <b>${esc(op.cliente || 'la obra')}</b> quiere comprobar la consistencia antes de descargar: pide hormigón <b>${C.n}</b>, con un asiento de <b>${C.a} a ${C.b} cm</b> en el cono de Abrams.</p>
    <p>1️⃣ Llena el cono en <b>3 capas</b> y pica cada una con la barra <b>al ritmo</b> (zona verde).<br>2️⃣ <b>Levanta el cono</b> despacio y sin tirones.<br>3️⃣ <b>Mide</b> cuánto ha bajado el hormigón.</p>
    <p>Si sale seco puedes echarle aditivo una vez. Si lo haces bien: propina y reputación.</p><button id="m2Emp">¡Empezar!</button>`);
  pin.querySelector('#m2Emp').onclick = () => { pin.remove(); faseLlenar(); };
  // arrastrar la regla con el dedo en la fase de medir
  S.cv.addEventListener('pointerdown', e => { if (A.fase === 'medir'){ A.arr = e.clientY; } });
  S.cv.addEventListener('pointermove', e => { if (A.fase === 'medir' && A.arr !== undefined && A.arr !== null && e.buttons){ A.marca = clamp(A.marca + (e.clientY - A.arr) / (S.k || 10), 0, 29); A.arr = e.clientY; } });
  S.cv.addEventListener('pointerup', () => A.arr = null);
  bucle(dt => {
    const k = S.teclas;
    if (A.fase === 'llenar'){ A.cur += A.dir * VEL_CUR * dt * 2; if (A.cur > 1){ A.cur = 1; A.dir = -1; } if (A.cur < -1){ A.cur = -1; A.dir = 1; } if (k.has(' ')){ k.delete(' '); picar(); } }
    if (A.fase === 'levantar'){
      if (k.has(' ') || k.has('arrowup')) A.subiendo = true; else if (!$('bLev') || !$('bLev').classList.contains('on')) A.subiendo = false;
      const ruido = Math.sin(S.t * 3.1) * .25 + Math.sin(S.t * 7.3) * .15;
      A.vel = clamp(A.vel + (A.subiendo ? (1.25 - A.vel) * (1 + dif * .25) : -A.vel * 2.4 - .1) * dt + ruido * dt * dif * .5, 0, 1.2);
      const ok = A.vel >= .35 && A.vel <= .7; A.velT += dt; if (ok) A.velOk += dt;
      A.rapido = A.vel > 1.02 ? (A.rapido || 0) + dt : 0; if (A.rapido > .5 && !A.cortante){ A.cortante = true; bip(150, .2, .1, 'sawtooth'); }
      A.alza += A.vel * dt * 6;                                  // cm/s aprox.
      A.asientoVis = Math.min(A.asiento, A.asiento * clamp(A.alza / 30, 0, 1));
      if (A.alza >= 34){ A.asientoVis = A.asiento; faseMedir(); }
    }
    if (A.fase === 'medir'){ if (k.has('arrowdown')) A.mov = 1; else if (k.has('arrowup')) A.mov = -1; else if (!S.capa.querySelector('#m2Bots .on')) A.mov = 0;
      A.marca = clamp(A.marca + (A.mov || 0) * dt * 6, 0, 29); if (k.has('enter')){ k.delete('enter'); anotar(); } }
    if (A.barra > 0) A.barra -= dt; if (A.flash > 0) A.flash = Math.max(0, A.flash - dt); if (A.flash < 0) A.flash = Math.min(0, A.flash + dt);
    dibujarAbrams();
  });
}
function dibujarAbrams(){
  const { g, cv, d } = S, A = S.A, W = cv.width, H = cv.height;
  g.setTransform(1, 0, 0, 1, 0, 0);
  // cielo y obra al fondo
  const cielo = g.createLinearGradient(0, 0, 0, H * .6); cielo.addColorStop(0, '#5fa3d6'); cielo.addColorStop(1, '#cfe6f2'); g.fillStyle = cielo; g.fillRect(0, 0, W, H);
  g.fillStyle = '#e9e4d8'; g.fillRect(W * .05, H * .28, W * .25, H * .3); g.fillStyle = '#b8b2a6'; for (let i = 0; i < 4; i++) g.fillRect(W * .07 + i * W * .055, H * .33, W * .035, H * .05);
  g.fillStyle = '#c9c3b8'; g.fillRect(W * .72, H * .22, W * .2, H * .36); g.fillStyle = '#9d9a93'; for (let i = 0; i < 3; i++) g.fillRect(W * .72, H * .22 + i * H * .12, W * .2, H * .012);
  const suelo = g.createLinearGradient(0, H * .58, 0, H); suelo.addColorStop(0, '#a08b70'); suelo.addColorStop(1, '#7b6a55'); g.fillStyle = suelo; g.fillRect(0, H * .58, W, H * .42);
  // escala: 30 cm de cono = 32 % del alto de pantalla
  const k = H * .32 / 30; S.k = k / d; const cx = W * .42, y0 = H * .8;
  // chapa base
  g.fillStyle = '#5b6168'; g.fillRect(cx - 34 * k, y0, 68 * k, 1.6 * k); g.fillStyle = '#80878f'; g.fillRect(cx - 34 * k, y0, 68 * k, .5 * k);
  const gris = (y, h, w0, w1) => { g.beginPath(); g.moveTo(cx - w0, y); g.lineTo(cx + w0, y); g.lineTo(cx + w1, y - h); g.lineTo(cx - w1, y - h); g.closePath(); };
  const hormigon = () => { const gr = g.createLinearGradient(0, y0 - 30 * k, 0, y0); gr.addColorStop(0, '#9a9893'); gr.addColorStop(1, '#7d7b76'); return gr; };
  if (A.fase === 'intro' || A.fase === 'llenar' || A.fase === 'levantar' || A.alza < 1){
    // hormigón dentro del cono (o ya suelto si se está levantando)
    const hh = 30 * k * (A.fase === 'levantar' ? 1 : A.relleno);
    if (hh > 0){
      if (A.fase === 'levantar'){ dibujarMonton(cx, y0, k, A.asientoVis, A.cortante && A.alza > 12); }
      else { gris(y0, hh, 10 * k, 10 * k - 5 * k * hh / (30 * k)); g.fillStyle = hormigon(); g.fill(); punteado(cx, y0, hh, k); }
    }
  } else dibujarMonton(cx, y0, k, A.asientoVis, A.cortante);
  // cono metálico (sube al levantarlo; en la fase de medir está boca abajo al lado)
  if (A.fase !== 'medir' && A.fase !== 'decidir'){
    const dy = A.fase === 'levantar' ? A.alza * k : 0;
    g.save(); g.translate(0, -dy); gris(y0, 30 * k, 10 * k, 5 * k);
    const met = g.createLinearGradient(cx - 10 * k, 0, cx + 10 * k, 0); met.addColorStop(0, '#6d757d'); met.addColorStop(.35, '#dfe5ea'); met.addColorStop(.6, '#a9b1b8'); met.addColorStop(1, '#5c646b');
    g.fillStyle = met; g.globalAlpha = A.fase === 'llenar' ? .55 : .95; g.fill(); g.globalAlpha = 1; g.strokeStyle = '#3d444b'; g.lineWidth = 2 * d; g.stroke();
    g.fillStyle = '#4a5157'; g.fillRect(cx - 14 * k, y0 - 22 * k, 4 * k, 1.2 * k); g.fillRect(cx + 10 * k, y0 - 22 * k, 4 * k, 1.2 * k);   // asas
    g.restore();
  } else {
    // cono boca abajo junto al hormigón y regla apoyada encima para medir
    const cx2 = cx + 26 * k; gris(y0, 30 * k, 5 * k, 10 * k);
    const met = g.createLinearGradient(cx2 - 10 * k, 0, cx2 + 10 * k, 0); met.addColorStop(0, '#6d757d'); met.addColorStop(.4, '#dfe5ea'); met.addColorStop(1, '#5c646b');
    g.save(); g.translate(26 * k, 0); gris(y0, 30 * k, 5 * k, 10 * k); g.fillStyle = met; g.fill(); g.strokeStyle = '#3d444b'; g.lineWidth = 2 * d; g.stroke(); g.restore();
    const yTop = y0 - 30 * k;
    g.fillStyle = '#c8a23a'; g.fillRect(cx - 12 * k, yTop - 1.2 * k, 48 * k, 1.2 * k);                         // barra apoyada sobre el cono
    // cinta métrica que baja desde la barra hasta la marca
    const ym = yTop + A.marca * k;
    g.fillStyle = '#f2d03b'; g.fillRect(cx - 1.4 * k, yTop, 2.8 * k, A.marca * k);
    g.fillStyle = '#222'; g.font = `${Math.round(1.6 * k)}px system-ui`; g.textAlign = 'right';
    for (let c = 0; c <= Math.floor(A.marca); c++){ g.fillRect(cx - 1.4 * k, yTop + c * k, c % 5 ? .9 * k : 1.8 * k, Math.max(1, .12 * k)); }
    g.fillStyle = '#e53935'; g.fillRect(cx - 7 * k, ym - .18 * k, 14 * k, .36 * k);
    g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 3 * d; g.font = `800 ${Math.round(2.4 * k)}px system-ui`; g.textAlign = 'left';
    const t = `${A.marca.toFixed(1)} cm`; g.strokeText(t, cx + 8 * k, ym + .8 * k); g.fillText(t, cx + 8 * k, ym + .8 * k);
  }
  // barra de picar
  if (A.fase === 'llenar'){
    const by = y0 - 30 * k * A.relleno - (A.barra > 0 ? 0 : 6 * k);
    g.fillStyle = '#3a3f45'; g.fillRect(cx + 3 * k, by - 40 * k, 1.6 * k, 40 * k);
    // indicador de ritmo
    const bx = W * .5 - 120 * d, bw = 240 * d, byy = H * .2, z = [.26, .2, .15][S.dif - 1];
    g.fillStyle = '#000a'; g.fillRect(bx - 6 * d, byy - 6 * d, bw + 12 * d, 30 * d);
    g.fillStyle = '#d9534f'; g.fillRect(bx, byy, bw, 18 * d); g.fillStyle = '#3fae5a'; g.fillRect(bx + bw / 2 - bw / 2 * z, byy, bw * z, 18 * d);
    g.fillStyle = '#fff'; g.fillRect(bx + bw / 2 + A.cur * bw / 2 - 3 * d, byy - 4 * d, 6 * d, 26 * d);
    g.font = `700 ${13 * d}px system-ui`; g.textAlign = 'center'; g.fillText(`${A.golpes}/10 golpes`, W * .5, byy + 40 * d);
  }
  // medidor de velocidad al levantar
  if (A.fase === 'levantar'){
    const bx = W * .82, by = H * .3, bh = H * .4;
    g.fillStyle = '#000a'; g.fillRect(bx - 18 * d, by - 10 * d, 36 * d, bh + 20 * d);
    g.fillStyle = '#d9534f'; g.fillRect(bx - 10 * d, by, 20 * d, bh); g.fillStyle = '#3fae5a'; g.fillRect(bx - 10 * d, by + bh * (1 - .7 / 1.2), 20 * d, bh * (.35 / 1.2));
    g.fillStyle = '#fff'; g.fillRect(bx - 16 * d, by + bh * (1 - A.vel / 1.2) - 2 * d, 32 * d, 4 * d);
    g.font = `700 ${12 * d}px system-ui`; g.textAlign = 'center'; g.fillText('velocidad', bx, by + bh + 26 * d);
  }
  if (A.flash){ g.fillStyle = A.flash > 0 ? `rgba(80,220,120,${A.flash})` : `rgba(255,80,80,${-A.flash})`; g.fillRect(0, 0, W, H); }
}
function punteado(cx, y0, hh, k){ const g = S.g; g.fillStyle = 'rgba(60,58,55,.35)'; for (let i = 0; i < 60; i++){ const y = y0 - Math.random() * hh, w = (10 - 5 * (y0 - y) / (30 * k)) * k; g.fillRect(cx + (Math.random() * 2 - 1) * w * .9, y, 2 * S.d, 2 * S.d); } }
// montón de hormigón tras quitar el cono: baja «asiento» cm y se ensancha
function dibujarMonton(cx, y0, k, asiento, cortado){
  const g = S.g, h = (30 - asiento) * k, wb = (10 + asiento * .45) * k, wt = Math.max(3 * k, (5 + asiento * .35) * k);
  g.beginPath(); g.moveTo(cx - wb, y0);
  if (cortado){ g.lineTo(cx - wb * .4, y0 - h * .55); g.lineTo(cx + wt, y0 - h); g.quadraticCurveTo(cx + wb, y0 - h * .5, cx + wb * 1.2, y0); }
  else { g.bezierCurveTo(cx - wb, y0 - h * .55, cx - wt * 1.2, y0 - h, cx, y0 - h); g.bezierCurveTo(cx + wt * 1.2, y0 - h, cx + wb, y0 - h * .55, cx + wb, y0); }
  g.closePath(); const gr = g.createLinearGradient(0, y0 - h, 0, y0); gr.addColorStop(0, '#a3a19c'); gr.addColorStop(1, '#7a7873'); g.fillStyle = gr; g.fill();
  g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(cx - wt * .3, y0 - h + 1.2 * k, wt * .6, .8 * k, 0, 0, 7); g.fill();
}

/* =====================================================================
   2) MANIOBRA MARCHA ATRÁS — meter la hormigonera por un acceso estrecho
   Vista desde arriba. La obra está en una parcela al fondo de una calle estrecha
   con coches aparcados; hay que entrar marcha atrás por la puerta y dejar el camión
   dentro del recuadro verde, recto y sin golpes.
   ===================================================================== */
window.abrirManiobra = function (op){
  return new Promise(res => { try { iniciarManiobra(op || {}, res); } catch (e) { console.error(e); cerrar(); res(null); } });
};
function iniciarManiobra(op, res){
  base(op, res, `🚚 Marcha atrás · ${esc(op.cliente || 'Obra')}`);
  const dif = S.dif;
  const anchoPuerta = [5.6, 5.0, 4.6][dif - 1], tiempo = [100, 85, 70][dif - 1];
  // mundo en metros: calle horizontal (y de -4 a 4), parcela al norte (y < -4) con su puerta
  const px = 4 + Math.random() * 6;                            // posición de la puerta en la calle
  const muros = [], coches = [];
  const rect = (x, y, w, h, tipo) => ({ x, y, w, h, tipo });
  // fachadas al sur de la calle y al norte (salvo la puerta)
  muros.push(rect(-40, 4.6, 90, 12, 'casa'));
  muros.push(rect(-40, -16, 40 + px - anchoPuerta / 2, 11.6, 'casa'));
  muros.push(rect(px + anchoPuerta / 2, -16, 50 - px - anchoPuerta / 2, 11.6, 'casa'));
  muros.push(rect(px - anchoPuerta / 2 - 6, -30, 1, 14.4, 'tapia')); muros.push(rect(px + anchoPuerta / 2 + 5, -30, 1, 14.4, 'tapia')); muros.push(rect(px - anchoPuerta / 2 - 6, -31, anchoPuerta + 12, 1, 'tapia'));
  // coches aparcados en la acera de enfrente (y el hueco justo frente a la puerta, más estrecho en difícil)
  for (let x = -30; x < 40; x += 5.6){ if (Math.abs(x + 2.2 - px) < 6 + (3 - dif) * 1.5) continue; if (Math.random() < .2) continue; coches.push(rect(x, 2.4, 4.3, 1.9, 'coche')); }
  const obs = [...muros, ...coches, rect(px - anchoPuerta / 2 - .5, -4.7, .5, .5, 'farola'), rect(px + anchoPuerta / 2, -4.7, .5, .5, 'farola')];
  const meta = { x: px - 1.7, y: -26, w: 3.4, h: 9.6 };
  // camión: centro del eje trasero (x, y), rumbo a (0 = mirando a +x), largo 9 m, ancho 2.5 m
  const T = S.T = { x: px - 16, y: 0, a: 0, v: 0, dir: 0, gira: 0, golpes: 0, tGolpe: 0, t: 0, dentro: 0, L: 4.6, largo: 9.2, ancho: 2.5, voladizo: 1.6, tiempo, meta, obs, muros, coches, px, anchoPuerta, aviso: '' };
  const hud = () => { $('m2Hud').innerHTML = `<span class="tit">🚚 Marcha atrás · ${esc(op.cliente || 'Obra')}</span><span class="chip ${T.tiempo - T.t < 15 ? 'mal' : ''}">⏱ ${Math.max(0, Math.ceil(T.tiempo - T.t))} s</span><span class="chip ${T.golpes ? 'mal' : 'ok'}">Golpes: ${T.golpes}</span>`; };
  hud(); S.hud = hud;
  $('m2Paso').innerHTML = 'Mete la hormigonera <b>marcha atrás</b> por la puerta de la obra y déjala dentro del <b>recuadro verde</b>. Las líneas amarillas te enseñan por dónde irás.';
  $('m2Bots').innerHTML = `<span class="grupo"><button id="bIzq">◀</button><button id="bDer">▶</button></span><span class="grupo"><button id="bAde">ADELANTE</button><button id="bAtr" class="rojo">ATRÁS</button></span>`;
  botonMantener($('bIzq'), () => T.bIzq = 1, () => T.bIzq = 0); botonMantener($('bDer'), () => T.bDer = 1, () => T.bDer = 0);
  botonMantener($('bAde'), () => T.bAde = 1, () => T.bAde = 0); botonMantener($('bAtr'), () => T.bAtr = 1, () => T.bAtr = 0);
  const pin = panel(`<h3>🚚 Acceso estrecho</h3><p>La obra de <b>${esc(op.cliente || 'la obra')}</b> está al fondo de una parcela con una puerta de <b>${anchoPuerta.toFixed(1)} m</b>, en una calle llena de coches. ${esc(op.chofer || 'El chófer')} te deja el volante.</p>
    <p>◀ ▶ giran el volante · <b>ADELANTE</b> / <b>ATRÁS</b> mueven el camión (o flechas del teclado). Entra marcha atrás y para dentro del recuadro verde, lo más recto posible. Cada golpe cuenta.</p><button id="m2Emp">¡Al volante!</button>`);
  S.pausa = true; pin.querySelector('#m2Emp').onclick = () => { pin.remove(); S.pausa = false; };
  S.terminar = (abandono) => {
    if (S.fin) return; S.fin = true;
    const ok = T.dentro >= 1.2, ang = Math.abs(((T.a + Math.PI / 2) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI) * 180 / Math.PI;
    let nota = abandono && !ok ? 'nada' : !ok ? 'mal' : T.golpes === 0 && T.t < T.tiempo * .75 && ang < 10 ? 'perfecto' : T.golpes <= 1 ? 'bien' : 'mal';
    const r = { nota, modo: 'maniobra', golpes: T.golpes, tiempo: T.t, dentro: ok };
    resultado(r, nota === 'perfecto' ? '¡Maniobra de maestro!' : nota === 'bien' ? 'Dentro, bien aparcado' : nota === 'nada' ? 'El chófer termina la maniobra' : 'Maniobra con problemas',
      [['Dentro de la obra', ok ? '✅ sí' : '❌ no'], ['Golpes', T.golpes], ['Tiempo', `${Math.round(T.t)} s de ${T.tiempo}`], ['Puerta', `${anchoPuerta.toFixed(1)} m`]]);
  };
  bucle(dt => {
    if (!S.pausa && !S.fin){
      const k = S.teclas, izq = T.bIzq || k.has('arrowleft') || k.has('a'), der = T.bDer || k.has('arrowright') || k.has('d');
      const ade = T.bAde || k.has('arrowup') || k.has('w'), atr = T.bAtr || k.has('arrowdown') || k.has('s');
      T.gira = clamp(T.gira + ((der ? 1 : 0) - (izq ? 1 : 0)) * dt * 1.6 - (!izq && !der ? T.gira * dt * .8 : 0), -.6, .6);
      const obj = ade ? 2.6 : atr ? -2.1 : 0; T.v += clamp(obj - T.v, -dt * 3.5, dt * 3.5);
      const x0 = T.x, y0 = T.y, a0 = T.a;
      T.a += T.v / T.L * Math.tan(T.gira) * dt; T.x += Math.cos(T.a) * T.v * dt; T.y += Math.sin(T.a) * T.v * dt;
      if (choca(T)){ T.x = x0; T.y = y0; T.a = a0; if (Math.abs(T.v) > .3 && T.t - T.tGolpe > .8){ T.golpes++; T.tGolpe = T.t; bip(110, .25, .2, 'square'); S.flash = .35; hud(); } T.v = 0; }
      T.t += dt; if (Math.floor(T.t) !== Math.floor(T.t - dt)) hud();
      // ¿dentro del recuadro, recto y parado?
      const dentro = esquinas(T).every(([x, y]) => x > meta.x - .25 && x < meta.x + meta.w + .25 && y > meta.y - .25 && y < meta.y + meta.h + .25);
      T.dentro = dentro && Math.abs(T.v) < .15 ? T.dentro + dt : 0;
      if (T.dentro >= 1.2){ bip(880, .2, .12, 'triangle'); S.terminar(); }
      if (T.t >= T.tiempo) S.terminar();
    }
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt);
    dibujarManiobra();
  });
}
function esquinas(T, extra = 0){
  const c = Math.cos(T.a), s = Math.sin(T.a), atras = -T.voladizo - extra, delante = T.largo - T.voladizo + extra, w = T.ancho / 2 + extra;
  return [[atras, -w], [delante, -w], [delante, w], [atras, w]].map(([u, v]) => [T.x + u * c - v * s, T.y + u * s + v * c]);
}
function choca(T){
  const P = esquinas(T);
  // SAT simplificado: esquina del camión dentro de un obstáculo, o esquina del obstáculo dentro del camión
  const dentroCam = (x, y) => { const c = Math.cos(-T.a), s = Math.sin(-T.a), dx = x - T.x, dy = y - T.y, u = dx * c - dy * s, v = dx * s + dy * c; return u > -T.voladizo && u < T.largo - T.voladizo && Math.abs(v) < T.ancho / 2; };
  for (const o of T.obs){
    for (const [x, y] of P) if (x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h) return true;
    // puntos medios de los lados largos del camión
    for (let i = 0; i < 4; i++){ const [ax, ay] = P[i], [bx, by] = P[(i + 1) % 4]; for (const f of [.25, .5, .75]){ const x = ax + (bx - ax) * f, y = ay + (by - ay) * f; if (x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h) return true; } }
    for (const [x, y] of [[o.x, o.y], [o.x + o.w, o.y], [o.x, o.y + o.h], [o.x + o.w, o.y + o.h]]) if (dentroCam(x, y)) return true;
  }
  return false;
}
function dibujarManiobra(){
  const { g, cv, d } = S, T = S.T, W = cv.width, H = cv.height;
  const esc = Math.min(W, H) / 30;                             // ~30 m en el lado corto de la pantalla
  // cámara: sigue al camión, algo adelantada hacia la puerta
  const cx = T.x * .6 + T.px * .4, cy = T.y * .6 + (-8) * .4;
  g.setTransform(esc, 0, 0, esc, W / 2 - cx * esc, H / 2 - cy * esc);
  // suelo: parcela de tierra, aceras y asfalto
  g.fillStyle = '#a5927a'; g.fillRect(-60, -40, 140, 80);
  g.fillStyle = '#4a4b4f'; g.fillRect(-60, -4, 140, 8);
  g.fillStyle = '#c9c3b8'; g.fillRect(-60, -4.6, 140, .6); g.fillRect(-60, 4, 140, .6);
  g.fillStyle = '#eee'; for (let x = -60; x < 80; x += 6) g.fillRect(x, -.08, 3, .16);
  g.fillStyle = '#8a7457'; g.fillRect(T.px - T.anchoPuerta / 2 - 5, -30, T.anchoPuerta + 10, 26);   // parcela
  g.fillStyle = 'rgba(70,55,40,.35)'; g.fillRect(T.px - 1.6, -24, 1, 20); g.fillRect(T.px + .6, -24, 1, 20);   // rodadas
  // recuadro de destino
  const m = T.meta; g.strokeStyle = T.dentro > 0 ? '#7dff8a' : '#3fae5a'; g.lineWidth = .18; g.setLineDash([.6, .4]); g.strokeRect(m.x, m.y, m.w, m.h); g.setLineDash([]);
  g.fillStyle = 'rgba(63,174,90,.18)'; g.fillRect(m.x, m.y, m.w, m.h);
  // encofrado y caseta dentro de la parcela
  g.fillStyle = '#9a6a3a'; g.fillRect(T.px - T.anchoPuerta / 2 - 4.4, -28.5, 3.2, 6); g.fillStyle = '#e9e4d8'; g.fillRect(T.px + T.anchoPuerta / 2 + 1, -28, 3.4, 2.4); g.fillStyle = '#3a6fb0'; g.fillRect(T.px + T.anchoPuerta / 2 + 1, -28, 3.4, .4);
  // obstáculos
  for (const o of T.muros){
    if (o.tipo === 'casa'){ g.fillStyle = '#f4f1ea'; g.fillRect(o.x, o.y, o.w, o.h); g.strokeStyle = '#d9d2c4'; g.lineWidth = .12;
      for (let x = o.x; x < o.x + o.w - .5; x += 7.5){ g.strokeRect(x + .2, o.y + .2, 7.1, o.h - .4); g.fillStyle = '#2f7d4a'; g.fillRect(x + 3, o.y < 0 ? o.y + o.h - .25 : o.y, 1.4, .25); g.fillStyle = '#f4f1ea'; } }
    else { g.fillStyle = '#6b625a'; g.fillRect(o.x, o.y, o.w, o.h); }
  }
  for (const o of T.coches){ const col = ['#c0392b', '#2c6fbb', '#e8e8e8', '#333a40', '#d4a017'][Math.abs(Math.round(o.x * 7)) % 5];
    g.fillStyle = col; rr(g, o.x, o.y, o.w, o.h, .5); g.fill(); g.fillStyle = 'rgba(20,30,40,.7)'; g.fillRect(o.x + 1, o.y + .2, 2.2, o.h - .4); }
  g.fillStyle = '#ffd84a'; for (const o of T.obs) if (o.tipo === 'farola'){ g.beginPath(); g.arc(o.x + .25, o.y + .25, .3, 0, 7); g.fill(); }
  // guía: trayectoria prevista marcha atrás (como la cámara de aparcar)
  { const sim = { ...T }; g.strokeStyle = 'rgba(255,216,74,.75)'; g.lineWidth = .12; for (const lado of [-1, 1]){ g.beginPath(); const s2 = { x: T.x, y: T.y, a: T.a };
      for (let i = 0; i < 30; i++){ const vv = -1; s2.a += vv / T.L * Math.tan(T.gira) * .25; s2.x += Math.cos(s2.a) * vv * .25; s2.y += Math.sin(s2.a) * vv * .25;
        const c = Math.cos(s2.a), s = Math.sin(s2.a), px = s2.x - (-T.voladizo) * 0 - lado * T.ancho / 2 * -s, py = s2.y + lado * T.ancho / 2 * c; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); } }
  // camión (rumbo a = hacia donde mira la cabina)
  g.save(); g.translate(T.x, T.y); g.rotate(T.a);
  const L = T.largo, V = T.voladizo, w = T.ancho;
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-V + .2, -w / 2 + .3, L, w);
  g.fillStyle = '#1b1b1b'; for (const u of [0, -1.4, T.L]) for (const s of [-1, 1]) g.fillRect(u - .5, s * (w / 2) - (s > 0 ? .35 : -.05) - .15, 1, .45);
  g.fillStyle = '#d6d9dc'; g.fillRect(-V, -w / 2, L - 2.4, w);                                  // chasis
  g.save(); g.beginPath(); g.ellipse(-V + (L - 2.4) / 2, 0, (L - 2.6) / 2, w / 2 - .1, 0, 0, 7); g.clip();
  g.fillStyle = '#b9bec3'; g.fillRect(-V, -w, L, 2 * w); g.strokeStyle = '#d2201f'; g.lineWidth = .35;
  for (let i = -6; i < 8; i++){ const o = (S.t * .8 % 1.2) + i * 1.2; g.beginPath(); g.moveTo(-V + o, -w); g.lineTo(-V + o + 1.6, w); g.stroke(); }
  g.restore();
  g.fillStyle = '#d2201f'; rr(g, L - V - 2.4, -w / 2, 2.4, w, .35); g.fill();                    // cabina
  g.fillStyle = '#1d2a33'; g.fillRect(L - V - .7, -w / 2 + .2, .45, w - .4);
  g.fillStyle = '#fff'; g.font = '700 .9px system-ui'; g.textAlign = 'center'; g.save(); g.translate(L - V - 1.5, 0); g.rotate(Math.PI / 2); g.fillText('H', 0, .3); g.restore();
  // ruedas delanteras giradas
  g.fillStyle = '#111'; for (const s of [-1, 1]){ g.save(); g.translate(T.L, s * (w / 2 - .1)); g.rotate(T.gira); g.fillRect(-.5, -.18, 1, .36); g.restore(); }
  // luces de marcha atrás
  if (T.v < -.05){ g.fillStyle = '#fff6c0'; g.fillRect(-V - .15, -w / 2 + .1, .15, .5); g.fillRect(-V - .15, w / 2 - .6, .15, .5); }
  g.restore();
  g.setTransform(1, 0, 0, 1, 0, 0);
  // volante en pantalla
  { const r = 34 * d, x = W - 60 * d, y = H - 180 * d; g.strokeStyle = '#ffffffcc'; g.lineWidth = 6 * d; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
    g.save(); g.translate(x, y); g.rotate(T.gira * 3); g.fillStyle = '#ffffffcc'; g.fillRect(-r, -3 * d, 2 * r, 6 * d); g.fillRect(-3 * d, 0, 6 * d, r); g.restore(); }
  if (S.flash){ g.fillStyle = `rgba(255,60,60,${S.flash})`; g.fillRect(0, 0, W, H); }
}
function rr(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); }

