// =====================================================================
//  HORINSA · Minijuego de la grúa torre con cubilote (3D)
//  Bajas el cubilote junto a la hormigonera, lo llenas, lo subes, giras la
//  pluma hasta el forjado en obra y viertes en el encofrado marcado.
//  Dos viajes como máximo, 1 minuto, balanceo suave y frenado automático.
//  window.abrirGrua({ dif, cliente, chofer, alTerminar }) → Promise
// =====================================================================
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { hormigonera } from './camiones3d.js';

const CSS = `
#grCapa{position:fixed;inset:0;z-index:200;background:#000;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;font-family:system-ui,sans-serif;color:#fff}
#grCapa canvas{display:block;width:100%;height:100%}
#grHud{position:absolute;left:0;right:0;top:0;padding:10px 12px;display:flex;flex-direction:column;gap:6px;pointer-events:none;background:linear-gradient(#000b,#0000)}
#grHud .fila{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#grHud .tit{font-weight:800;font-size:15px;text-shadow:0 1px 3px #000}
#grHud .chip{background:#000a;border:1px solid #fff3;border-radius:7px;padding:3px 8px;font-size:12.5px;font-weight:700}
#grHud .chip.mal{border-color:#ff5a4f;color:#ffb3ad}#grHud .chip.ok{border-color:#3fae5a;color:#9ff0ae}
.grBarra{display:inline-block;vertical-align:middle;width:120px;height:9px;border-radius:4px;background:#ffffff26;overflow:hidden}.grBarra i{display:block;height:100%;width:0;background:#8fd16f}
#grJoy{position:absolute;left:22px;bottom:26px;width:138px;height:138px;border-radius:50%;background:radial-gradient(circle at 50% 45%,#3a3f45,#1d2024);border:5px solid #f2b705;box-shadow:0 6px 18px #000a,inset 0 0 18px #000;touch-action:none}
#grJoy i{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#5b636b,#23272b);border:2px solid #111}
#grJoy span{position:absolute;left:0;right:0;top:-22px;text-align:center;font-size:11px;font-weight:800;color:#f2b705;text-shadow:0 1px 2px #000}
#grBots{position:absolute;right:16px;bottom:22px;display:grid;grid-template-columns:repeat(2,78px);gap:10px}
#grBots button{height:62px;border-radius:14px;border:4px solid #f2b705;background:radial-gradient(circle at 45% 40%,#4b525a,#1f2327);color:#fff;font-weight:900;font-size:13px;touch-action:none;box-shadow:0 4px 12px #000a}
#grBots button.on{background:radial-gradient(circle at 45% 40%,#7dff8a,#178a2c)}
#grBots #grAcc{grid-column:span 2;background:radial-gradient(circle at 45% 40%,#ff6b5a,#b3160f)}
#grBots #grAcc.on{background:radial-gradient(circle at 45% 40%,#7dff8a,#178a2c)}
#grCam{position:absolute;right:12px;top:100px;display:flex;flex-direction:column;gap:6px}#grCam button{background:#000b;border:1px solid #fff4;color:#fff;border-radius:8px;padding:6px 9px;font-weight:700;font-size:13px;touch-action:none}
#grFin{position:absolute;right:16px;top:64px;background:#000b;border:1px solid #fff4;color:#fff;border-radius:8px;padding:6px 10px;font-weight:700;font-size:12.5px}
#grPaso{position:absolute;left:50%;top:92px;transform:translateX(-50%);width:min(520px,calc(100% - 150px));text-align:center;font-size:14px;font-weight:700;background:#000a;border:1px solid #f2b70588;border-radius:10px;padding:7px 10px;pointer-events:none;line-height:1.35}
#grPanel{position:absolute;inset:0;display:grid;place-items:center;background:#0009}
#grPanel .caja{width:min(440px,calc(100% - 32px));max-height:calc(100% - 40px);overflow:auto;background:#151a21;border:1px solid #33404d;border-radius:14px;padding:18px;box-shadow:0 20px 50px #000c}
#grPanel h3{margin:0 0 8px;font-size:19px}#grPanel p{margin:6px 0;font-size:14px;line-height:1.45;color:#d6dde4}
#grPanel button{margin-top:12px;width:100%;border:0;border-radius:9px;padding:12px;font-weight:800;font-size:15px;background:#d2201f;color:#fff;cursor:pointer}
#grPanel .nota{font-size:40px;text-align:center;margin:4px 0}
#grPanel .tab{width:100%;border-collapse:collapse;font-size:13.5px;margin-top:6px}#grPanel .tab td{padding:3px 0;border-bottom:1px solid #26303a}#grPanel .tab td:last-child{text-align:right;font-weight:700}
#grAviso{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);font-size:22px;font-weight:900;color:#ffd84a;text-shadow:0 2px 6px #000;pointer-events:none;opacity:0;transition:opacity .3s;text-align:center}
@media (max-width:600px){#grJoy{width:118px;height:118px;left:12px}#grBots{grid-template-columns:repeat(2,64px);right:10px}#grBots button{height:54px;font-size:12px}#grPaso{top:104px;font-size:12.5px;width:calc(100% - 24px)}}
`;
let S = null;
window.abrirGrua = function (op){
  return new Promise(res => { try { iniciar(op || {}, res); } catch (e) { console.error(e); cerrar(); res(null); } });
};

function lienzo(w, h, fn, rep){ const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep){ t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
const ruido = (g, w, h, base, v, n, tam = 2) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++){ const q = (Math.random() - .5) * v; g.fillStyle = `rgba(${q > 0 ? '255,255,255' : '0,0,0'},${Math.abs(q)})`; const s = Math.random() * tam + .5; g.fillRect(Math.random() * w, Math.random() * h, s, s); } };
const std = (color, ex) => new THREE.MeshStandardMaterial({ color, roughness: .7, metalness: .1, ...(ex || {}) });
function caja(par, w, h, d, m, x, y, z){ const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; par.add(o); return o; }
function cil(par, r1, r2, h, m, x, y, z, seg = 14){ const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; par.add(o); return o; }
// barras de celosía: muchas vigas finas en un solo InstancedMesh (una llamada de dibujo)
function celosia(par, mat, barras, grosor = .09){
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, barras.length); im.castShadow = true;
  const o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
  barras.forEach(([a, b], i) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(up, d.normalize()); o.scale.set(grosor, L, grosor); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  par.add(im); return im;
}
function persona(par, x, y, z, color = 0xff7a1a){
  const g = new THREE.Group(); g.position.set(x, y, z); par.add(g);
  caja(g, .45, .55, .28, std(color), 0, 1.15, 0); caja(g, .16, .85, .2, std(0x2c3e5c), -.11, .43, 0); caja(g, .16, .85, .2, std(0x2c3e5c), .11, .43, 0);
  const cab = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), std(0xc89a7a)); cab.position.y = 1.6; g.add(cab);
  const casc = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), std(0xffffff)); casc.position.y = 1.64; g.add(casc);
  const brazo = new THREE.Group(); brazo.position.set(.3, 1.4, 0); g.add(brazo); caja(brazo, .11, .58, .11, std(color), 0, -.29, 0);
  g.brazo = brazo; return g;
}

function iniciar(op, res){
  if (!document.getElementById('grCss')){ const st = document.createElement('style'); st.id = 'grCss'; st.textContent = CSS; document.head.appendChild(st); }
  const dif = Math.max(1, Math.min(3, op.dif || 1));
  const capa = document.createElement('div'); capa.id = 'grCapa'; document.body.appendChild(capa); window.MINIJUEGO = true;
  const movil = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: !movil, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(movil ? 1.5 : 2, devicePixelRatio || 1)); renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace;
  capa.appendChild(renderer.domElement);
  const pmrem = new THREE.PMREMGenerator(renderer), envTex = pmrem.fromScene(new RoomEnvironment(), .04).texture; pmrem.dispose();
  const scene = new THREE.Scene(); scene.environment = envTex; scene.fog = new THREE.Fog(0xe9dcc6, 90, 420);
  const fovDe = a => a >= 1 ? 55 : Math.min(88, 55 * Math.pow(1 / a, .6));
  const camera = new THREE.PerspectiveCamera(fovDe(innerWidth / innerHeight), innerWidth / innerHeight, .1, 1500);
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h = max(vP.y, 0.0); vec3 c = mix(vec3(.93,.86,.74), vec3(.30,.55,.86), pow(h,.55)); c += vec3(1.,.95,.8)*pow(max(dot(vP, normalize(vec3(.5,.55,-.6))),0.0),300.0)*1.5; gl_FragColor = vec4(c,1.0); }' })));
  scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x6b5a48, .8));
  const sol = new THREE.DirectionalLight(0xfff1dc, 2.4); sol.position.set(26, 48, -20); sol.castShadow = true; sol.shadow.mapSize.set(movil ? 1024 : 2048, movil ? 1024 : 2048);
  Object.assign(sol.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 140 }); sol.shadow.bias = -.0004; sol.shadow.normalBias = .03; scene.add(sol, sol.target);

  // ---------------- entorno: picón, calle, casas blancas, volcanes y mar ----------------
  const picon = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ map: lienzo(256, 256, (g, w, h) => ruido(g, w, h, '#3b3330', .35, 9000, 2.5), [90, 90]), roughness: 1 }));
  picon.rotation.x = -Math.PI / 2; picon.receiveShadow = true; scene.add(picon);
  const solar = new THREE.Mesh(new THREE.PlaneGeometry(46, 40), new THREE.MeshStandardMaterial({ map: lienzo(256, 256, (g, w, h) => ruido(g, w, h, '#8f8778', .3, 8000, 2), [6, 6]), roughness: 1 }));
  solar.rotation.x = -Math.PI / 2; solar.position.set(2, .01, 4); solar.receiveShadow = true; scene.add(solar);
  const asf = new THREE.Mesh(new THREE.PlaneGeometry(140, 9), new THREE.MeshStandardMaterial({ map: lienzo(512, 64, (g, w, h) => { ruido(g, w, h, '#3a3b3d', .2, 9000, 1.5); g.fillStyle = '#e8e4d8'; for (let x = 0; x < w; x += 40) g.fillRect(x, h / 2 - 1, 22, 2); }, [7, 1]), roughness: .9 }));
  asf.rotation.x = -Math.PI / 2; asf.position.set(0, .015, -20.5); asf.receiveShadow = true; scene.add(asf);
  const cal = std(0xf4f1ea, { roughness: .9 }), verde = std(0x1f7a43);
  for (const [x, z, w, d, h] of [[-30, -32, 12, 9, 6.2], [-14, -32, 13, 9, 3.2], [2, -32, 12, 9, 6.2], [18, -32, 12, 9, 3.2], [34, -32, 12, 9, 6.2], [-30, 12, 10, 14, 3.2], [36, 14, 10, 14, 6.2], [-28, 34, 12, 10, 3.2]]){
    caja(scene, w, h, d, cal, x, h / 2, z); caja(scene, w + .25, .25, d + .25, cal, x, h + .12, z);
    for (let i = 0; i < Math.max(1, Math.floor(w / 3)); i++) caja(scene, 1, 1.2, .08, verde, x - w / 2 + (i + .5) * w / Math.max(1, Math.floor(w / 3)), h * .55, z + (z < 0 ? d / 2 + .04 : -d / 2 - .04)); }
  const volc = std(0x7a4b36, { roughness: 1 }), volc2 = std(0x5e3a2c, { roughness: 1 });
  for (const [x, z, r, h, m] of [[-160, 210, 70, 48, volc], [-60, 260, 90, 62, volc2], [80, 240, 60, 40, volc], [190, 180, 80, 55, volc2], [-230, 80, 60, 36, volc]]){
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r * .28, r, h, 22, 1, true), m); c.position.set(x, h / 2 - .5, z); scene.add(c); }
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(1800, 700), new THREE.MeshStandardMaterial({ color: 0x2a6f9a, roughness: .25, metalness: .2 }));
  mar.rotation.x = -Math.PI / 2; mar.position.set(0, -.3, -420); scene.add(mar);

  // ---------------- el edificio en estructura ----------------
  const plantas = 3 + dif, hp = 3.1, ty = plantas * hp;
  const E = { x: -6, z: 15, w: 16, d: 11 };                  // centro y tamaño de la planta del edificio
  const horm = std(0xbdb8ad, { roughness: .95 }), hormO = std(0xa39e93, { roughness: .95 });
  for (let p = 0; p < plantas; p++){
    caja(scene, E.w, .32, E.d, horm, E.x, (p + 1) * hp - .16, E.z);                             // forjado
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 2; j++) caja(scene, .38, hp - .32, .38, hormO, E.x - E.w / 2 + .3 + i * (E.w - .6) / 4, p * hp + (hp - .32) / 2, E.z - E.d / 2 + .3 + j * (E.d - .6) / 2);
  }
  // andamio y red de seguridad en la fachada que mira a la grúa
  { const tubo = std(0xd8d8d8, { metalness: .6, roughness: .4 }), b = [];
    const zf = E.z - E.d / 2 - 1.1;
    for (let x = E.x - E.w / 2; x <= E.x + E.w / 2 + .01; x += 2){ b.push([[x, 0, zf], [x, ty + 1, zf]], [[x, 0, zf + .9], [x, ty + 1, zf + .9]]); }
    for (let y = 1; y <= ty + 1; y += hp / 1.5){ b.push([[E.x - E.w / 2, y, zf], [E.x + E.w / 2, y, zf]]); }
    celosia(scene, tubo, b, .06);
    const red = new THREE.Mesh(new THREE.PlaneGeometry(E.w, ty + 1), new THREE.MeshStandardMaterial({ color: 0x3f8f52, transparent: true, opacity: .28, side: THREE.DoubleSide, depthWrite: false }));
    red.position.set(E.x, (ty + 1) / 2, zf - .05); scene.add(red); }
  // encofrado objetivo en lo alto
  const aw = [4.4, 3.6, 3][dif - 1];
  const tx = E.x + (Math.random() - .5) * (E.w - aw - 3), tz = E.z + (Math.random() - .5) * (E.d - aw - 2);
  const madera = std(0xa0703a, { roughness: .8 }), hf = .45;
  for (const [dx, dz, w, d] of [[0, -aw / 2, aw + .12, .08], [0, aw / 2, aw + .12, .08], [-aw / 2, 0, .08, aw], [aw / 2, 0, .08, aw]]) caja(scene, w, hf, d, madera, tx + dx, ty + hf / 2, tz + dz);
  { const fer = std(0x5a3b2a, { metalness: .6 }), b = []; for (let k = -2; k <= 2; k++){ const o = k * aw / 5; b.push([[tx - aw / 2 + .1, ty + .12, tz + o], [tx + aw / 2 - .1, ty + .12, tz + o]], [[tx + o, ty + .16, tz - aw / 2 + .1], [tx + o, ty + .16, tz + aw / 2 - .1]]); } celosia(scene, fer, b, .03); }
  const relleno = caja(scene, aw - .02, 1, aw - .02, std(0x8d9196, { roughness: .12, metalness: .05 }), tx, ty, tz); relleno.scale.y = .001; relleno.visible = false;
  const zonaObj = new THREE.Mesh(new THREE.BoxGeometry(aw + 1, 4, aw + 1), new THREE.MeshBasicMaterial({ color: 0x3fdc6a, transparent: true, opacity: .13, depthWrite: false }));
  zonaObj.position.set(tx, ty + 2.3, tz); scene.add(zonaObj);
  const flechaO = new THREE.Mesh(new THREE.ConeGeometry(.55, 1.1, 12), new THREE.MeshBasicMaterial({ color: 0x3fdc6a })); flechaO.rotation.x = Math.PI; scene.add(flechaO);
  const obreros = [persona(scene, tx + aw / 2 + 1, ty, tz - .6), persona(scene, tx - aw / 2 - 1.1, ty, tz + .8, 0xf2c230)];
  // material de obra en el forjado
  for (const [x, z] of [[E.x - E.w / 2 + 2, E.z + E.d / 2 - 2], [E.x + E.w / 2 - 2.2, E.z - E.d / 2 + 1.8]]){ caja(scene, 1.2, .15, 1.2, madera, x, ty + .08, z); caja(scene, 1.1, .7, 1.1, std(0xb5b3ad), x, ty + .5, z); }

  // ---------------- la hormigonera, con la canaleta hacia la zona de carga ----------------
  const T = hormigonera(scene); const camX = 13, camZ = -7; T.g.position.set(camX, 0, camZ); T.g.rotation.y = 0;
  const carga = { x: camX - 6.4, z: camZ, r: 2.2 };                       // donde se apoya el cubilote para llenarlo
  const zonaCarga = new THREE.Mesh(new THREE.CylinderGeometry(carga.r, carga.r, 3, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0x3fdc6a, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide }));
  zonaCarga.position.set(carga.x, 1.5, carga.z); scene.add(zonaCarga);
  const flechaC = flechaO.clone(); scene.add(flechaC);
  const chofer = persona(scene, camX - 4.6, 0, camZ + 2, 0xd2201f);

  // ---------------- grúa torre ----------------
  const amar = std(0xf2b705, { roughness: .45, metalness: .35 }), gris = std(0x6b7178, { roughness: .6, metalness: .3 });
  const H = ty + 13, LJ = 32, LC = 11, m = .8;
  caja(scene, 4.5, .6, 4.5, std(0x9a958b, { roughness: 1 }), 0, .3, 0);                               // zapata
  { const b = [], c = [[-m, -m], [m, -m], [m, m], [-m, m]];
    for (const [x, z] of c) b.push([[x, .6, z], [x, H, z]]);
    for (let y = .6; y < H - .1; y += 1.8){ for (let i = 0; i < 4; i++){ const [x1, z1] = c[i], [x2, z2] = c[(i + 1) % 4]; b.push([[x1, y, z1], [x2, Math.min(H, y + 1.8), z2]], [[x1, y, z1], [x2, y, z2]]); } }
    celosia(scene, amar, b, .12); }
  const giro = new THREE.Group(); giro.position.y = H; scene.add(giro);           // parte giratoria (pluma, contrapluma, cabina)
  caja(giro, 2, .5, 2, gris, 0, .25, 0);
  { const b = [], yb = .5, ya = 2.2, w = .7;
    // pluma: dos cordones inferiores y uno superior, con diagonales
    for (const s of [-1, 1]) b.push([[0, yb, s * w], [LJ, yb, s * w]]);
    b.push([[0, ya, 0], [LJ, yb + .5, 0]]);
    for (let x = 0; x < LJ - .1; x += 1.6){ const y1 = ya - (ya - yb - .5) * x / LJ, y2 = ya - (ya - yb - .5) * (x + .8) / LJ;
      for (const s of [-1, 1]) b.push([[x, yb, s * w], [x + .8, y2, 0]], [[x + .8, y2, 0], [x + 1.6, yb, s * w]]); b.push([[x, yb, -w], [x, yb, w]]); }
    // contrapluma
    for (const s of [-1, 1]) b.push([[0, yb, s * w], [-LC, yb, s * w]]);
    for (let x = 0; x > -LC + .1; x -= 1.6){ b.push([[x, yb, -w], [x - 1.6, yb, w]], [[x, yb, -w], [x, yb, w]]); }
    // torreta y tirantes
    b.push([[-.6, .5, -.6], [0, 6.5, 0]], [[.6, .5, .6], [0, 6.5, 0]], [[-.6, .5, .6], [0, 6.5, 0]], [[.6, .5, -.6], [0, 6.5, 0]]);
    celosia(giro, amar, b, .11);
    celosia(giro, std(0x333333, { metalness: .8 }), [[[0, 6.5, 0], [LJ * .62, ya - .6, 0]], [[0, 6.5, 0], [LJ * .3, ya - .3, 0]], [[0, 6.5, 0], [-LC + 1, yb + .4, 0]]], .04); }
  for (let i = 0; i < 4; i++) caja(giro, 1.1, 1.5, 1.9, std(0x8f9398, { roughness: .9 }), -LC + 1 + i * 1.15, -.4, 0);              // contrapesos
  { const cab = caja(giro, 1.6, 1.7, 1.5, amar, 1.4, -.6, -1.6); caja(cab, 1.3, .8, .04, std(0x223344, { roughness: .1, metalness: .5 }), .1, .25, .76);
    const r = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .9), new THREE.MeshStandardMaterial({ map: lienzo(256, 96, (g, w, h) => { g.fillStyle = '#d2201f'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '900 66px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HORINSA', w / 2, h / 2 + 4); }) }));
    r.position.set(-LC / 2, 1.6, .72); giro.add(r); const r2 = r.clone(); r2.rotation.y = Math.PI; r2.position.z = -.72; giro.add(r2); }
  const carro = new THREE.Group(); giro.add(carro); caja(carro, 1.2, .4, 1.6, gris, 0, .2, 0);
  // cable (2 ramales) y cubilote
  const cableM = std(0x222222, { metalness: .8, roughness: .3 });
  const cables = [cil(scene, .025, .025, 1, cableM, 0, 0, 0, 5), cil(scene, .025, .025, 1, cableM, 0, 0, 0, 5)];
  const cub = new THREE.Group(); scene.add(cub);
  caja(cub, .5, .35, .35, std(0xf2b705), 0, 1.55, 0);                                                   // gancho/polipasto
  { const cono = cil(cub, .85, .4, 1.4, std(0x7d858c, { metalness: .5, roughness: .4 }), 0, .55, 0, 20); cono.material.side = THREE.DoubleSide;
    celosia(cub, std(0xf2b705), [[[-.85, 1.25, 0], [0, 1.45, 0]], [[.85, 1.25, 0], [0, 1.45, 0]], [[0, 1.25, -.85], [0, 1.45, 0]], [[0, 1.25, .85], [0, 1.45, 0]]], .05);
    caja(cub, .5, .12, .5, std(0x333333), 0, -.18, 0); }
  const nivelCub = cil(cub, .8, .7, .12, std(0xa9adb1, { roughness: .3 }), 0, .4, 0, 18); nivelCub.visible = false;
  const sombra = new THREE.Mesh(new THREE.RingGeometry(.5, .75, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff4a3a, depthTest: false, transparent: true, opacity: .9 })); sombra.renderOrder = 5; scene.add(sombra);
  const plomada = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .45 })); scene.add(plomada);

  // ---------------- hormigón que cae y derrames ----------------
  const NP = 400, gotas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), std(0xa9adb1, { roughness: .3 }), NP); gotas.frustumCulled = false; scene.add(gotas);
  const gp = new Float32Array(NP * 3), gv = new Float32Array(NP), gviva = new Uint8Array(NP), gok = new Uint8Array(NP); let ng = 0; const o3 = new THREE.Object3D(), M0 = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < NP; i++) gotas.setMatrixAt(i, M0);
  const NDER = 60, derr = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 16), std(0x8a8e93, { roughness: .25 }), NDER); derr.count = 0; scene.add(derr); const derrames = [];

  // ---------------- estado ----------------
  const st = { giro: Math.atan2(-6, 9), r: 15, L: 8, vr: 0, vg: 0, vL: 0, sx: 0, sz: 0, svx: 0, svz: 0, carga: 0, viajes: 0, lleno: 0, derrame: 0, golpes: 0, t: 0, tiempo: 60, ty, tx, tz, aw, H };
  const rMin = 3.5, rMax = LJ - 1.5;
  S = { capa, renderer, scene, camera, res, op, st, fin: false, empezado: false, joy: new THREE.Vector2(), teclas: new Set(), bot: { sub: false, baj: false, acc: false }, raf: 0, dif };
  window.__grS = S;

  capa.insertAdjacentHTML('beforeend', `
    <div id="grHud"><div class="fila"><span class="tit">🏗️ Grúa torre · ${esc(op.cliente || 'Obra')} · ${['fácil', 'normal', 'difícil'][dif - 1]}</span></div>
      <div class="fila"><span class="chip" id="grT">⏱ 60 s</span><span class="chip" id="grV">Viajes 0/2</span><span class="chip">Encofrado <span class="grBarra" id="grB"><i></i></span></span><span class="chip" id="grC">Cubilote 0 %</span><span class="chip" id="grD" style="display:none"></span></div></div>
    <div id="grPaso"></div><div id="grAviso"></div><button id="grFin">Terminar</button>
    <div id="grCam"><button data-cam="vista">📷 Gruista</button><button data-cam="izq">⟲</button><button data-cam="der">⟳</button><button data-cam="mas">＋</button><button data-cam="menos">－</button></div>
    <div id="grJoy"><span>PLUMA Y CARRO</span><i></i></div>
    <div id="grBots"><button id="grSub">▲ SUBIR</button><button id="grBaj">▼ BAJAR</button><button id="grAcc">CARGAR</button></div>
    <div id="grPanel"><div class="caja"><h3>🏗️ ¡A la grúa!</h3>
      <p>El gruista de <b>${esc(op.cliente || 'la obra')}</b> te deja los mandos: hay que hormigonar el forjado de la <b>planta ${plantas}</b> con el <b>cubilote</b>.</p>
      <p>🕹️ <b>Joystick</b> (o flechas/WASD): empuja hacia donde quieras llevar el cubilote en la pantalla; la pluma gira y el carro avanza solos. ▲ ▼ suben y bajan el cable (R / F).</p>
      <p>1️⃣ Baja el cubilote en la <b>zona verde junto a la hormigonera</b> y mantén <b>CARGAR</b> (espacio).<br>2️⃣ Súbelo por encima del edificio y llévalo al <b>encofrado verde</b>.<br>3️⃣ Bájalo y mantén <b>SOLTAR</b>.</p>
      <p>Con <b>dos viajes</b> se llena. Tienes <b>1 minuto</b>. El cubilote frena solo al acercarse al suelo. 📷 Gira la cámara arrastrando.</p>
      <button id="grEmpezar">¡Empezar!</button></div></div>`);
  const $ = id => capa.querySelector('#' + id);
  $('grEmpezar').onclick = () => { $('grPanel').remove(); S.empezado = true; motor(); };
  $('grFin').onclick = () => terminar(true);
  const joy = $('grJoy'), knob = joy.querySelector('i'); let jid = null;
  const mj = e => { const r = joy.getBoundingClientRect(); let dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2); const L = Math.hypot(dx, dy); if (L > 1){ dx /= L; dy /= L; } S.joy.set(dx, dy); knob.style.transform = `translate(${dx * r.width * .32}px,${dy * r.height * .32}px)`; };
  joy.addEventListener('pointerdown', e => { jid = e.pointerId; joy.setPointerCapture(e.pointerId); mj(e); }); joy.addEventListener('pointermove', e => { if (e.pointerId === jid) mj(e); });
  const sj = e => { if (e.pointerId !== jid) return; jid = null; S.joy.set(0, 0); knob.style.transform = ''; }; joy.addEventListener('pointerup', sj); joy.addEventListener('pointercancel', sj);
  for (const [id, k] of [['grSub', 'sub'], ['grBaj', 'baj'], ['grAcc', 'acc']]){ const b = $(id), on = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_){} S.bot[k] = true; b.classList.add('on'); }, off = () => { S.bot[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); }
  S.kd = e => { const k = e.key.toLowerCase(); S.teclas.add(k); if (k === ' ' || k.startsWith('arrow')) e.preventDefault(); }; S.ku = e => S.teclas.delete(e.key.toLowerCase());
  addEventListener('keydown', S.kd); addEventListener('keyup', S.ku);
  S.rs = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.fov = fovDe(camera.aspect); camera.updateProjectionMatrix(); }; addEventListener('resize', S.rs);
  capa.addEventListener('contextmenu', e => e.preventDefault());
  const nomV = ['📷 Gruista', '📷 Desde arriba', '📷 Obra'];
  $('grCam').addEventListener('pointerdown', e => { const b = e.target.closest('[data-cam]'); if (!b) return; e.preventDefault(); const k = b.dataset.cam;
    if (k === 'vista'){ S.vista = ((S.vista || 0) + 1) % 3; S.yaw = 0; S.pitch = 0; S.zoom = 1; b.textContent = nomV[S.vista]; }
    else if (k === 'izq') S.yaw = (S.yaw || 0) + .4; else if (k === 'der') S.yaw = (S.yaw || 0) - .4;
    else if (k === 'mas') S.zoom = Math.max(.4, (S.zoom || 1) * .8); else S.zoom = Math.min(2.2, (S.zoom || 1) * 1.25); });
  let arr = null; const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => { arr = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointermove', e => { if (!arr || e.pointerId !== arr.id) return; S.yaw = (S.yaw || 0) - (e.clientX - arr.x) * .006; S.pitch = (S.pitch || 0) + (e.clientY - arr.y) * .004; arr.x = e.clientX; arr.y = e.clientY; });
  const fa = e => { if (arr && e.pointerId === arr.id) arr = null; }; cv.addEventListener('pointerup', fa); cv.addEventListener('pointercancel', fa);
  cv.addEventListener('wheel', e => { e.preventDefault(); S.zoom = Math.max(.4, Math.min(2.2, (S.zoom || 1) * (e.deltaY > 0 ? 1.1 : .9))); }, { passive: false });
  const aviso = t => { const a = $('grAviso'); a.textContent = t; a.style.opacity = 1; clearTimeout(S.tav); S.tav = setTimeout(() => a.style.opacity = 0, 1100); };
  const paso1 = t => { const p = $('grPaso'); if (p.__t !== t){ p.__t = t; p.innerHTML = t; } };

  // geometría: posición del carro y del cubilote
  const carroPos = () => new THREE.Vector3(Math.cos(st.giro) * st.r, H + .5, Math.sin(st.giro) * st.r);
  const cubPos = () => { const c = carroPos(); return new THREE.Vector3(c.x + st.sx, H + .5 - st.L, c.z + st.sz); };     // punto de enganche (arriba del cubilote)
  const dentroEdif = (x, z, mg = 0) => Math.abs(x - E.x) < E.w / 2 + mg && Math.abs(z - E.z) < E.d / 2 + 1.2 + mg;
  const dentroCamion = (x, z) => x > camX - 4.4 && x < camX + 4.4 && Math.abs(z - camZ) < 1.5;
  const suelo = (x, z) => dentroEdif(x, z, .6) ? ty : dentroCamion(x, z) ? 3.4 : 0;   // altura de lo que hay debajo
  const ALTO = 2.05;                                                                                   // del enganche al fondo del cubilote

  function paso(dt){
    if (!S.empezado || S.fin) return;
    st.t += dt; const K = S.teclas, B = S.bot;
    let jx = S.joy.x, jy = S.joy.y;
    if (K.has('a') || K.has('arrowleft')) jx = -1; if (K.has('d') || K.has('arrowright')) jx = 1; if (K.has('w') || K.has('arrowup')) jy = -1; if (K.has('s') || K.has('arrowdown')) jy = 1;
    const sub = B.sub || K.has('r') || K.has('pageup'), baj = B.baj || K.has('f') || K.has('pagedown'), acc = B.acc || K.has(' ');
    // joystick relativo a la cámara → velocidad horizontal deseada → giro de la pluma + carro
    const fw = new THREE.Vector3(); camera.getWorldDirection(fw); fw.y = 0; fw.normalize(); const rt = new THREE.Vector3(-fw.z, 0, fw.x);
    const want = rt.multiplyScalar(jx).add(fw.multiplyScalar(-jy)).multiplyScalar(7);
    const rad = new THREE.Vector3(Math.cos(st.giro), 0, Math.sin(st.giro)), tan = new THREE.Vector3(-rad.z, 0, rad.x);
    const vrO = want.dot(rad), vgO = want.dot(tan) / Math.max(4, st.r);
    const vr0 = st.vr, vg0 = st.vg;
    st.vr += Math.max(-dt * 10, Math.min(dt * 10, vrO - st.vr)); st.vg += Math.max(-dt * .9, Math.min(dt * .9, vgO - st.vg));
    // no atravesar el edificio por debajo del forjado: si el cubilote iría dentro, se para y avisa
    const c0 = cubPos(), fondo0 = c0.y - ALTO;
    let nr = Math.max(rMin, Math.min(rMax, st.r + st.vr * dt)), ng2 = st.giro + st.vg * dt;
    const nx = Math.cos(ng2) * nr + st.sx, nz = Math.sin(ng2) * nr + st.sz;
    if (fondo0 < suelo(nx, nz) - .05 && !(fondo0 < suelo(c0.x, c0.z) - .05)){ nr = st.r; ng2 = st.giro; st.vr = st.vg = 0; st.tope = st.t;
      if (st.t - (st.ultTope || -9) > 1.5){ st.ultTope = st.t; aviso('⬆️ Sube más el cubilote'); ton(140, .15, .08); } }
    st.r = nr; st.giro = ng2;
    // balanceo: se queda un poco atrás al acelerar y vuelve suave (muy amortiguado)
    const ax = (Math.cos(st.giro) * st.vr - Math.sin(st.giro) * st.r * st.vg) - (Math.cos(st.giro) * vr0 - Math.sin(st.giro) * st.r * vg0),
          az = (Math.sin(st.giro) * st.vr + Math.cos(st.giro) * st.r * st.vg) - (Math.sin(st.giro) * vr0 + Math.cos(st.giro) * st.r * vg0);
    const k = 9.8 / Math.max(3, st.L), amort = 2.6 - dif * .35;
    st.svx += (-k * st.sx - ax / Math.max(dt, 1e-3) * .05 - amort * st.svx) * dt; st.svz += (-k * st.sz - az / Math.max(dt, 1e-3) * .05 - amort * st.svz) * dt;
    st.sx = Math.max(-1.2, Math.min(1.2, st.sx + st.svx * dt)); st.sz = Math.max(-1.2, Math.min(1.2, st.sz + st.svz * dt));
    // cable: sube/baja con frenado automático cerca de lo que haya debajo
    const c1 = cubPos(), libre = c1.y - ALTO - suelo(c1.x, c1.z);
    let objL = (baj ? 5.5 : 0) - (sub ? 5.5 : 0);
    if (objL > 0) objL = Math.min(objL, .6 + Math.max(0, libre) * 1.1);
    st.vL += Math.max(-dt * 14, Math.min(dt * 14, objL - st.vL));
    st.L = Math.max(2.5, Math.min(H - .2, st.L + st.vL * dt));
    { const c2 = cubPos(), s2 = suelo(c2.x, c2.z); if (c2.y - ALTO < s2){ st.L = H + .5 - s2 - ALTO; st.vL = 0; } }
    // cargar y verter
    const p = cubPos(), fondo = p.y - ALTO;
    const enCarga = Math.hypot(p.x - carga.x, p.z - carga.z) < carga.r && fondo < 3.2;
    const sobre = Math.abs(p.x - tx) < aw / 2 + .7 && Math.abs(p.z - tz) < aw / 2 + .7 && fondo < ty + 3.6;
    st.enCarga = enCarga; st.sobre = sobre;
    st.cargando = acc && enCarga && st.carga < 1 && st.viajes < 2;
    if (st.cargando){ st.carga = Math.min(1, st.carga + dt / 2.2); T.piv.rotation.y = Math.sin(st.t * 2) * .1; if (st.carga >= 1){ st.viajes++; ton(660, .15, .1); aviso('¡Cubilote lleno! Súbelo'); } }
    st.vert = acc && !enCarga && st.carga > .001;
    if (st.vert){ const d = Math.min(st.carga, dt / 2.4); st.carga -= d; if (sobre) st.lleno = Math.min(1, st.lleno + d * .5); else st.derrame += d * .5;
      for (let j = 0; j < 3; j++){ const i = ng; ng = (ng + 1) % NP; gp[i * 3] = p.x + (Math.random() - .5) * .35; gp[i * 3 + 1] = fondo - .1; gp[i * 3 + 2] = p.z + (Math.random() - .5) * .35; gv[i] = -1 - Math.random() * 2; gviva[i] = 1; gok[i] = sobre ? 1 : 0; }
      if (!sobre && Math.random() < .04) aviso('¡Fuera del encofrado!'); }
    for (let i = 0; i < NP; i++){ if (!gviva[i]) continue; gv[i] -= 9.8 * dt; gp[i * 3 + 1] += gv[i] * dt; const x = gp[i * 3], z = gp[i * 3 + 2], sx = gok[i] ? ty + relleno.scale.y : suelo(x, z);
      if (gp[i * 3 + 1] <= sx){ gviva[i] = 0; gotas.setMatrixAt(i, M0); if (!gok[i]){ let dd = derrames.find(q => Math.hypot(q.x - x, q.z - z) < q.r + .2 && Math.abs(q.y - sx) < .1); if (!dd && derrames.length < NDER){ dd = { x, z, y: sx, r: .15 }; derrames.push(dd); } if (dd) dd.r = Math.min(1.6, dd.r + .006); } } }
    // guía
    if (st.lleno >= .995){ ton(880, .25, .12); aviso('¡Encofrado lleno!'); setTimeout(() => terminar(), 900); st.fin2 = true; S.fin = true; }
    else if (st.carga < .03 && st.viajes >= 2 && !st.vert){ setTimeout(() => terminar(), 900); S.fin = true; }
    else if (st.t - (st.tope || -9) < .8) paso1('⬆️ <b>Sube más el cubilote</b>: así no pasa por encima del edificio.');
    else if (st.cargando) paso1('Llenando el cubilote… mantén <b>CARGAR</b>.');
    else if (st.carga < .05) paso1(enCarga ? 'Mantén <b>CARGAR</b> para llenar el cubilote.' : `Lleva el cubilote a la <b>zona verde de la hormigonera</b> y bájalo (viaje ${st.viajes + 1} de 2).`);
    else if (!sobre) paso1(fondo < ty + 1.5 ? '⬆️ <b>Súbelo</b> por encima del edificio y llévalo al <b>encofrado verde</b>.' : 'Llévalo encima del <b>encofrado verde</b> y bájalo cerca.');
    else paso1('¡Ahí! Mantén <b>SOLTAR</b> para verter el hormigón.');
    const b = $('grAcc'), txt = enCarga && st.carga < 1 && st.viajes < 2 ? 'CARGAR' : 'SOLTAR'; if (b.textContent !== txt) b.textContent = txt;
    if (S.audio){ const mv = Math.abs(st.vr) + Math.abs(st.vg) * 8 + Math.abs(st.vL); S.audio.g.gain.value = .012 + Math.min(.03, mv * .004); S.audio.motor.frequency.value = 55 + mv * 6; }
    if (st.t >= st.tiempo){ S.fin = true; terminar(); }
  }
  function dibujar(dt){
    const tt = performance.now() / 1000;
    giro.rotation.y = -st.giro; carro.position.x = st.r;
    const c = carroPos(), p = cubPos();
    for (const [i, s] of [[0, -1], [1, 1]]){ const a = new THREE.Vector3(c.x + s * .18 * Math.sin(st.giro), c.y, c.z - s * .18 * Math.cos(st.giro)), b = new THREE.Vector3(p.x + s * .12 * Math.sin(st.giro), p.y - ALTO + 1.72, p.z - s * .12 * Math.cos(st.giro));
      const d = b.clone().sub(a); cables[i].position.copy(a).add(b).multiplyScalar(.5); cables[i].scale.set(1, d.length(), 1); cables[i].quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); }
    cub.position.set(p.x, p.y - ALTO, p.z); cub.rotation.set(st.sz * .25, -st.giro, -st.sx * .25);
    nivelCub.visible = st.carga > .02; nivelCub.position.y = .05 + st.carga * .9; nivelCub.scale.setScalar(.55 + st.carga * .45);
    const sY = suelo(p.x, p.z); sombra.position.set(p.x, sY + .04, p.z); sombra.material.color.setHex(st.sobre || st.enCarga ? 0x5fff7a : 0xff4a3a);
    plomada.position.set(p.x, (sY + p.y - ALTO) / 2, p.z); plomada.scale.y = Math.max(.01, p.y - ALTO - sY);
    relleno.visible = st.lleno > .005; relleno.scale.y = Math.max(.001, st.lleno * .42); relleno.position.y = ty + relleno.scale.y / 2;
    T.cuba.rotation.x += dt * (st.cargando ? -3 : .8);
    const vacia = st.carga < .05 && st.viajes < 2;
    zonaCarga.visible = flechaC.visible = vacia; zonaObj.visible = flechaO.visible = !vacia && st.lleno < .99;
    flechaO.position.set(tx, ty + 5.2 + Math.sin(tt * 4) * .3, tz); flechaC.position.set(carga.x, 4.3 + Math.sin(tt * 4) * .3, carga.z);
    for (const o of obreros){ o.rotation.y = Math.atan2(p.x - o.position.x, p.z - o.position.z); o.brazo.rotation.x = -2 + Math.sin(tt * 4 + o.position.x) * .5; }
    chofer.rotation.y = Math.atan2(p.x - chofer.position.x, p.z - chofer.position.z); chofer.brazo.rotation.x = st.cargando ? -1.4 : -.2;
    for (let i = 0; i < NP; i++){ if (!gviva[i]) continue; o3.position.set(gp[i * 3], gp[i * 3 + 1], gp[i * 3 + 2]); o3.scale.setScalar(.1); o3.updateMatrix(); gotas.setMatrixAt(i, o3.matrix); }
    gotas.instanceMatrix.needsUpdate = true;
    derr.count = derrames.length; derrames.forEach((d, i) => { o3.position.set(d.x, d.y + .02, d.z); o3.scale.set(d.r, .03, d.r * .85); o3.updateMatrix(); derr.setMatrixAt(i, o3.matrix); }); derr.instanceMatrix.needsUpdate = true;
    // cámara: 0 gruista (detrás del cubilote, mirando desde la torre), 1 desde arriba, 2 vista general de la obra
    const vista = S.vista || 0; S.yaw = S.yaw || 0; S.pitch = S.pitch || 0; S.zoom = S.zoom || 1;
    const fondo = p.y - ALTO;
    const tgt = vista === 2 ? new THREE.Vector3((p.x + tx) / 2, (fondo + ty) / 2, (p.z + tz) / 2) : new THREE.Vector3(p.x, fondo, p.z);
    const baseYaw = Math.atan2(-Math.cos(st.giro), -Math.sin(st.giro)) + (vista === 2 ? 1.6 : vista === 0 ? 1.0 : 0);
    const d0 = vista === 0 ? 21 : vista === 1 ? 16 : 38, p0 = vista === 0 ? .62 : vista === 1 ? 1.4 : .5;
    const yy = baseYaw + S.yaw, pp = Math.max(.08, Math.min(1.5, p0 + S.pitch)), dd = d0 * S.zoom;
    const cp = tgt.clone().add(new THREE.Vector3(Math.cos(pp) * Math.sin(yy), Math.sin(pp), Math.cos(pp) * Math.cos(yy)).multiplyScalar(dd));
    S.camP = S.camP ? S.camP.lerp(cp, Math.min(1, dt * 3)) : cp; S.camT = S.camT ? S.camT.lerp(tgt, Math.min(1, dt * 4)) : tgt.clone();
    camera.position.set(S.camP.x, Math.max(1, S.camP.y), S.camP.z); camera.lookAt(S.camT);
    sol.position.set(p.x + 26, 48, p.z - 20); sol.target.position.set(p.x, 0, p.z);
    if (S.empezado) hud();
    renderer.render(scene, camera);
  }
  function hud(){
    $('grT').textContent = `⏱ ${Math.max(0, Math.ceil(st.tiempo - st.t))} s`; $('grT').classList.toggle('mal', st.tiempo - st.t < 12);
    $('grV').textContent = `Viajes ${st.viajes}/2`; $('grB').firstChild.style.width = Math.round(st.lleno * 100) + '%';
    $('grC').textContent = `Cubilote ${Math.round(st.carga * 100)} %`;
    const dr = $('grD'); if (st.derrame > .03){ dr.style.display = ''; dr.textContent = `💦 Derramado ${Math.round(st.derrame * 100)} %`; dr.className = 'chip ' + (st.derrame > .1 ? 'mal' : ''); }
  }
  S.paso = paso; S.dibujar = dibujar;
  let tPrev = performance.now();
  function cuadro(){ if (!S) return; S.raf = requestAnimationFrame(cuadro); const ahora = performance.now(), dtR = Math.min(.2, (ahora - tPrev) / 1000); tPrev = ahora;
    const n = Math.max(1, Math.ceil(dtR / .02)); for (let k = 0; k < n; k++) paso(dtR / n); dibujar(dtR); }
  cuadro();
}

// motor eléctrico de la grúa: un zumbido grave y muy bajito (nada estridente)
function motor(){
  try { const ac = new (window.AudioContext || window.webkitAudioContext)(), o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
    o.type = 'triangle'; o.frequency.value = 55; f.type = 'lowpass'; f.frequency.value = 300; g.gain.value = .012; o.connect(f).connect(g).connect(ac.destination); o.start(); S.audio = { ac, motor: o, g }; } catch (e) { S.audio = null; }
}
function ton(fr, dur, vol = .14){ const A = S && S.audio; if (!A) return;
  try { const o = A.ac.createOscillator(), g = A.ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(fr, A.ac.currentTime);
    g.gain.setValueAtTime(vol, A.ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, A.ac.currentTime + dur); o.connect(g).connect(A.ac.destination); o.start(); o.stop(A.ac.currentTime + dur + .02); } catch (e) {} }

function terminar(abandono){
  if (!S || S.terminado) return; S.terminado = S.fin = true; const st = S.st, ll = st.lleno;
  const nota = abandono && ll < .05 ? 'nada' : ll >= .95 && st.derrame <= .08 ? 'perfecto' : ll >= .7 ? 'bien' : 'mal';
  const pts = Math.max(0, Math.round(ll * 1000 * (1 - Math.min(1, st.derrame * 1.5)) + (ll > .95 ? Math.max(0, st.tiempo - st.t) * 8 : 0)));
  const estrellas = nota === 'perfecto' ? 3 : nota === 'bien' ? 2 : nota === 'mal' && ll > .4 ? 1 : 0;
  let rec = null; try { const R0 = JSON.parse(localStorage.getItem('horinsa-records') || '{}'), k = 'grua-' + S.dif; rec = { antes: R0[k] || 0 }; if (pts > rec.antes && nota !== 'nada'){ R0[k] = pts; rec.nuevo = true; localStorage.setItem('horinsa-records', JSON.stringify(R0)); } } catch (e) {}
  const r = { nota, modo: 'grua', lleno: ll, derrame: st.derrame, golpes: st.golpes, tiempo: st.t, viajes: st.viajes, pts, estrellas };
  let resumen = ''; try { resumen = S.op.alTerminar ? (S.op.alTerminar(r) || '') : ''; } catch (e) { console.error(e); }
  const cara = nota === 'perfecto' ? '🏆' : nota === 'bien' ? '👍' : nota === 'nada' ? '🤷' : '😬';
  const tit = nota === 'perfecto' ? '¡Forjado de libro!' : nota === 'bien' ? 'Forjado hormigonado' : nota === 'nada' ? 'El gruista sigue él' : 'Se ha quedado a medias';
  S.capa.insertAdjacentHTML('beforeend', `<div id="grPanel"><div class="caja"><div class="nota">${cara}</div><h3 style="text-align:center">${tit}</h3>
    <table class="tab"><tr><td>Encofrado lleno</td><td>${Math.round(ll * 100)} %</td></tr><tr><td>Hormigón derramado</td><td>${Math.round(st.derrame * 100)} %</td></tr><tr><td>Viajes</td><td>${st.viajes} de 2</td></tr><tr><td>Tiempo</td><td>${Math.round(st.t)} s</td></tr><tr><td>Puntos</td><td>${pts}</td></tr>${rec ? `<tr><td>Récord en este nivel</td><td>${rec.nuevo ? '🏅 ¡Nuevo récord!' : rec.antes}</td></tr>` : ''}</table>
    <div style="text-align:center;font-size:30px;letter-spacing:4px;margin-top:6px">${'★'.repeat(estrellas)}<span style="opacity:.25">${'★'.repeat(3 - estrellas)}</span></div>
    ${resumen ? `<p>${resumen}</p>` : ''}<button id="grVolver">Volver a la planta</button></div></div>`);
  S.capa.querySelector('#grVolver').onclick = () => { const res = S.res; cerrar(); res(r); };
}
function cerrar(){
  if (!S){ window.MINIJUEGO = false; return; }
  cancelAnimationFrame(S.raf); removeEventListener('keydown', S.kd); removeEventListener('keyup', S.ku); removeEventListener('resize', S.rs);
  try { if (S.audio){ S.audio.motor.stop(); S.audio.ac.close(); } } catch (e) {}
  S.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) for (const m of [].concat(o.material)){ if (m.map) m.map.dispose(); m.dispose(); } });
  S.renderer.dispose(); try { S.renderer.forceContextLoss(); } catch (e) {}
  S.capa.remove(); S = null; window.MINIJUEGO = false; window.__grS = null;
}
function esc(t){ return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); }
