// Escena 3D de la mini hidroeléctrica (Three.js, estilo low-poly).
// Las reglas de qué existe en cada etapa están en core/obra.js; aquí solo se dibuja y se anima.
//
// Uso:
//   const obra = crearObra3D(contenedor, { etapa: 3, modo: 'visor' });   // 'visor' = girable con el mouse
//   obra.ponerEtapa(4, { animar: true });                                // las piezas nuevas emergen
//   obra.destruir();                                                     // libera WebGL al cambiar de pantalla

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { partesVisibles, alturaMuro, nivelEmbalse, ETAPA_FINAL } from '../core/obra.js';

const COLORES = {
  pasto: new THREE.Color('#6f9450'),
  ladera: new THREE.Color('#93a86a'),
  roca: new THREE.Color('#a39b84'),
  cauce: new THREE.Color('#6b6a55'),
  agua: '#2f7fa8',
  concreto: '#b9bcb4',
  concretoOscuro: '#8f938b',
  marca: '#e0a526',
  acero: '#3d4b55',
  techo: '#2f6f8f',
  ventana: '#ffd27a',
};
const CIELO_DIA = new THREE.Color('#cfe3ec');
const CIELO_DIA_OSCURO = new THREE.Color('#16303c');
const CIELO_TARDE = new THREE.Color('#f4d3b4');
const CIELO_TARDE_OSCURO = new THREE.Color('#3a2a3e');

// ---------- Terreno ----------
const suave = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Altura del terreno: valle en V suave a lo largo del río (eje x) con cauce en z ≈ 0. */
export function altura(x, z) {
  const az = Math.abs(z);
  let h = 26 * suave(5, 36, az) + 14 * suave(70, 150, az); // valle + cordillera al fondo
  h += 2.2 * Math.sin(0.09 * x + 0.4) * suave(8, 30, az);
  h += 1.3 * Math.sin(0.21 * z + 0.13 * x) * suave(6, 20, az);
  if (az < 4.5) h -= 2 * (1 - (az / 4.5) ** 2);
  return h;
}

function aleatorio(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9, ...extra });

function malla(geo, material, { sombra = true } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = sombra;
  m.receiveShadow = true;
  return m;
}

function crearTerreno() {
  const geo = new THREE.PlaneGeometry(440, 340, 200, 150);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colores = [];
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = altura(x, z);
    pos.setY(i, h);
    if (h < -0.6) c.copy(COLORES.cauce);
    else if (h < 14) c.copy(COLORES.pasto).lerp(COLORES.ladera, h / 14);
    else c.copy(COLORES.ladera).lerp(COLORES.roca, Math.min(1, (h - 14) / 12));
    colores.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colores, 3));
  geo.computeVertexNormals();
  return malla(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }), { sombra: false });
}

function crearArboles(rand) {
  const posiciones = [];
  for (let k = 0; posiciones.length < 280 && k < 4000; k += 1) {
    const x = -170 + rand() * 340;
    const z = (rand() < 0.5 ? -1 : 1) * (9 + rand() * 105);
    const h = altura(x, z);
    if (Math.abs(x) < 30 && Math.abs(z) < 40) continue; // zona de la represa y casa de máquinas
    if (x > 28 && x < 66 && Math.abs(z) < 30) continue; // pueblo
    if (x < 0 && h < 17) continue; // lo que inunda el embalse
    posiciones.push([x, h, z, 0.7 + rand() * 0.6]);
  }
  const copa = new THREE.InstancedMesh(new THREE.ConeGeometry(1.8, 5, 6), mat('#3f6b3a'), posiciones.length);
  const tronco = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.3, 1.4, 5), mat('#6b4f33'), posiciones.length);
  const m = new THREE.Matrix4();
  posiciones.forEach(([x, y, z, s], i) => {
    m.compose(new THREE.Vector3(x, y + 0.7 * s, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s));
    tronco.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(x, y + 3.6 * s, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s));
    copa.setMatrixAt(i, m);
  });
  copa.castShadow = true;
  const g = new THREE.Group();
  g.add(copa, tronco);
  return g;
}

const CASAS = [
  [36, 9], [42, 12], [48, 9], [54, 13], [40, 17], [50, 18], [58, 9], [45, -10], [52, -13], [60, -10],
];

function crearPueblo(rand) {
  const pueblo = new THREE.Group();
  const ventanas = new THREE.Group();
  const paredes = ['#e8e2d4', '#d9c7a7', '#c8d7d9', '#e3d0c2'];
  for (const [x, z] of CASAS) {
    const y = altura(x, z);
    const casa = new THREE.Group();
    casa.position.set(x, y, z);
    casa.rotation.y = (rand() - 0.5) * 0.6;
    const cuerpo = malla(new THREE.BoxGeometry(4, 3, 5), mat(paredes[Math.floor(rand() * paredes.length)]));
    cuerpo.position.y = 1.5;
    const techo = malla(new THREE.ConeGeometry(3.7, 2.2, 4), mat('#a5533b'));
    techo.position.y = 4.1;
    techo.rotation.y = Math.PI / 4;
    casa.add(cuerpo, techo);
    pueblo.add(casa);
    for (const dz of [-1.2, 1.2]) {
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.9, 0.9), new THREE.MeshStandardMaterial({ color: COLORES.ventana, emissive: COLORES.ventana, emissiveIntensity: 1.4 }));
      const r = casa.rotation.y;
      v.position.set(x + 2.05 * Math.cos(r) + dz * Math.sin(r), y + 1.7, z - 2.05 * Math.sin(r) + dz * Math.cos(r));
      v.rotation.y = casa.rotation.y;
      ventanas.add(v);
    }
  }
  return { pueblo, ventanas };
}

// ---------- Piezas de la obra ----------
function crearEstacas() {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.18, 0.18, 2.4, 6);
  const punta = new THREE.ConeGeometry(0.35, 0.6, 6);
  const amarillo = mat(COLORES.marca);
  const rojo = mat('#c0472f');
  const puntos = [];
  const borde = (x0, z0, x1, z1, n) => {
    for (let i = 0; i < n; i += 1) puntos.push([x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n]);
  };
  borde(-14, -26, 14, -26, 7);
  borde(14, -26, 14, 26, 12);
  borde(14, 26, -14, 26, 7);
  borde(-14, 26, -14, -26, 12);
  for (const [x, z] of puntos) {
    const y = altura(x, z);
    const e = malla(geo, amarillo);
    e.position.set(x, y + 1.2, z);
    const p = malla(punta, rojo);
    p.position.set(x, y + 2.7, z);
    g.add(e, p);
  }
  return g;
}

function crearLindero() {
  const pts = [];
  const tramo = (x0, z0, x1, z1) => {
    for (let i = 0; i <= 40; i += 1) {
      const x = x0 + ((x1 - x0) * i) / 40;
      const z = z0 + ((z1 - z0) * i) / 40;
      pts.push(new THREE.Vector3(x, altura(x, z) + 0.35, z));
    }
  };
  tramo(-14, -26, 14, -26);
  tramo(14, -26, 14, 26);
  tramo(14, 26, -14, 26);
  tramo(-14, 26, -14, -26);
  const g = new THREE.Group();
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: COLORES.marca })));
  // Franjas de Riemann sobre el lote (guiño al capítulo 1).
  for (let i = 1; i < 6; i += 1) {
    const x = -14 + (28 * i) / 6;
    const linea = [];
    for (let k = 0; k <= 30; k += 1) {
      const z = -26 + (52 * k) / 30;
      linea.push(new THREE.Vector3(x, altura(x, z) + 0.3, z));
    }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(linea), new THREE.LineDashedMaterial({ color: COLORES.marca, dashSize: 1.2, gapSize: 0.8 })).computeLineDistances());
  }
  return g;
}

function crearDron() {
  const g = new THREE.Group();
  const cuerpo = malla(new THREE.BoxGeometry(1.6, 0.5, 1.6), mat('#28333b'));
  g.add(cuerpo);
  for (const [dx, dz] of [[1.2, 1.2], [-1.2, 1.2], [1.2, -1.2], [-1.2, -1.2]]) {
    const brazo = malla(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 12), mat('#9fb3bd', { transparent: true, opacity: 0.8 }));
    brazo.position.set(dx, 0.35, dz);
    g.add(brazo);
  }
  const luz = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshStandardMaterial({ color: '#ff5a3c', emissive: '#ff5a3c' }));
  luz.position.y = -0.35;
  g.add(luz);
  g.userData.animar = (t) => {
    g.position.set(Math.cos(t * 0.5) * 16, 20 + Math.sin(t * 1.3) * 0.8, Math.sin(t * 0.5) * 20);
    g.rotation.y = -t * 0.5;
  };
  return g;
}

function crearCampamento() {
  const g = new THREE.Group();
  const contenedores = [[17, -14, 0.1, '#c4562c'], [17, -19, 0.1, '#2f6f8f'], [24, -16, 1.4, COLORES.marca]];
  for (const [x, z, rot, color] of contenedores) {
    const c = malla(new THREE.BoxGeometry(6, 2.6, 2.4), mat(color));
    c.position.set(x, altura(x, z) + 1.3, z);
    c.rotation.y = rot;
    g.add(c);
  }
  for (const [x, z, color] of [[25, -10, '#8a7a62'], [28, -13, '#a4a49c'], [21, -8, '#8a7a62']]) {
    const pila = malla(new THREE.ConeGeometry(2.2, 2, 7), mat(color));
    pila.position.set(x, altura(x, z) + 1, z);
    g.add(pila);
  }
  return g;
}

function crearGrua() {
  const g = new THREE.Group();
  const x = 9;
  const z = -11;
  const base = altura(x, z);
  const amarillo = mat(COLORES.marca);
  const torre = malla(new THREE.BoxGeometry(1.3, 32, 1.3), amarillo);
  torre.position.set(x, base + 16, z);
  const giro = new THREE.Group();
  giro.position.set(x, base + 32, z);
  const pluma = malla(new THREE.BoxGeometry(28, 0.9, 0.9), amarillo);
  pluma.position.x = 9;
  const contra = malla(new THREE.BoxGeometry(2.2, 1.6, 1.6), mat(COLORES.concretoOscuro));
  contra.position.x = -4.6;
  const cabina = malla(new THREE.BoxGeometry(1.6, 1.4, 1.6), mat('#e8e2d4'));
  cabina.position.set(0.6, -1.2, 0);
  const cable = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(18, 0, 0), new THREE.Vector3(18, -16, 0)]),
    new THREE.LineBasicMaterial({ color: '#28333b' }),
  );
  const carga = malla(new THREE.BoxGeometry(2, 1.2, 2), mat(COLORES.concreto));
  carga.position.set(18, -16.6, 0);
  giro.add(pluma, contra, cabina, cable, carga);
  g.add(torre, giro);
  g.userData.animar = (t) => { giro.rotation.y = Math.sin(t * 0.25) * 1.1 + 0.4; };
  return g;
}

function crearCimientos() {
  const g = new THREE.Group();
  const losa = malla(new THREE.BoxGeometry(16, 1.6, 34), mat(COLORES.concretoOscuro));
  losa.position.set(0, -2.6, 0);
  g.add(losa);
  // Encofrado: varillas de acero asomando.
  const varilla = new THREE.CylinderGeometry(0.08, 0.08, 3, 4);
  const acero = mat('#6d5a4a');
  for (let z = -14; z <= 14; z += 2) {
    for (const x of [-2, 2]) {
      const v = malla(varilla, acero, { sombra: false });
      v.position.set(x, 0, z);
      g.add(v);
    }
  }
  return g;
}

function crearMuro() {
  const g = new THREE.Group();
  const cuerpo = malla(new THREE.BoxGeometry(6, 1, 76), mat(COLORES.concreto));
  g.add(cuerpo);
  g.userData.cuerpo = cuerpo;
  return g;
}

function crearCompuertas() {
  const g = new THREE.Group();
  for (const z of [-7, 0, 7]) {
    const marco = malla(new THREE.BoxGeometry(1.2, 4.6, 5.2), mat(COLORES.acero));
    marco.position.set(-3.3, 14.2, z);
    const hoja = malla(new THREE.BoxGeometry(0.6, 3.6, 4.2), mat('#c0472f'));
    hoja.position.set(-3.8, 14, z);
    g.add(marco, hoja);
  }
  const baranda = malla(new THREE.BoxGeometry(0.3, 1, 76), mat(COLORES.acero));
  baranda.position.set(2.8, 16, 0); // corona del muro: base −2,5 + 18 m
  g.add(baranda);
  return g;
}

function crearVertedero() {
  const g = new THREE.Group();
  const largo = Math.hypot(12, 17);
  const rampa = malla(new THREE.BoxGeometry(largo, 0.5, 9), mat('#dfe9ef', { transparent: true, opacity: 0.85, roughness: 0.3 }), { sombra: false });
  rampa.position.set(3 + 6, 15.5 - 8.5, 0);
  rampa.rotation.z = -Math.atan2(17, 12);
  const espuma = malla(new THREE.CylinderGeometry(5, 6, 1.2, 10), mat('#eef6f9', { transparent: true, opacity: 0.8 }), { sombra: false });
  espuma.position.set(16, -1, 0);
  g.add(rampa, espuma);
  return g;
}

const CASA_MAQUINAS = { x: 21, z: 13 };
const TANQUE = { x: -2, z: 23 };

function crearTanque() {
  const g = new THREE.Group();
  const y = altura(TANQUE.x, TANQUE.z);
  const cuerpo = malla(new THREE.CylinderGeometry(4.2, 4.2, 10, 24), mat('#d4d8d0'));
  cuerpo.position.set(TANQUE.x, y + 5, TANQUE.z);
  const anillo = malla(new THREE.CylinderGeometry(4.4, 4.4, 0.6, 24), mat(COLORES.techo));
  anillo.position.set(TANQUE.x, y + 7.5, TANQUE.z);
  const tapa = malla(new THREE.ConeGeometry(4.5, 1.8, 24), mat(COLORES.techo));
  tapa.position.set(TANQUE.x, y + 10.9, TANQUE.z);
  g.add(cuerpo, anillo, tapa);
  return g;
}

function crearTuberia() {
  const pts = [];
  const desde = { x: TANQUE.x + 3.5, z: TANQUE.z - 2.5 };
  const hasta = { x: CASA_MAQUINAS.x - 4, z: CASA_MAQUINAS.z + 3 };
  for (let i = 0; i <= 24; i += 1) {
    const t = i / 24;
    const x = desde.x + (hasta.x - desde.x) * t;
    const z = desde.z + (hasta.z - desde.z) * t;
    pts.push(new THREE.Vector3(x, altura(x, z) + 2.6, z));
  }
  const acero = mat('#2b3a44', { roughness: 0.45, metalness: 0.4 });
  const tubo = malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 1.1, 12), acero);
  const g = new THREE.Group();
  g.add(tubo);
  // Apoyos de concreto bajo la tubería.
  for (let i = 3; i < 24; i += 5) {
    const p = pts[i];
    const apoyo = malla(new THREE.BoxGeometry(1.6, 2.6, 1.6), mat(COLORES.concretoOscuro));
    apoyo.position.set(p.x, p.y - 1.9, p.z);
    g.add(apoyo);
  }
  return g;
}

function crearCasaMaquinas() {
  const { x, z } = CASA_MAQUINAS;
  const y = altura(x, z);
  const g = new THREE.Group();
  const cuerpo = malla(new THREE.BoxGeometry(14, 7, 9), mat('#e4e7e0'));
  cuerpo.position.set(x, y + 3.5, z);
  const techo = malla(new THREE.BoxGeometry(15, 0.9, 10), mat('#5b4a63')); // contrasta con el río
  techo.position.set(x, y + 7.4, z);
  g.add(cuerpo, techo);
  for (const dx of [-3.6, 0, 3.6]) {
    const generador = malla(new THREE.CylinderGeometry(1.4, 1.4, 2.6, 14), mat(COLORES.marca));
    generador.position.set(x + dx, y + 1.3, z - 5.8);
    g.add(generador);
  }
  // Canal de descarga hacia el río.
  const canal = malla(new THREE.BoxGeometry(4, 0.3, 7), mat(COLORES.agua, { transparent: true, opacity: 0.8 }), { sombra: false });
  canal.position.set(x, y - 0.4, z - 9);
  g.add(canal);
  return g;
}

const TORRES = [[31, 22], [43, 27], [55, 27], [65, 18]];

function cimaTorre([x, z]) {
  return new THREE.Vector3(x, altura(x, z) + 13, z);
}

function crearTorres() {
  const g = new THREE.Group();
  const acero = mat('#8a949a');
  for (const p of TORRES) {
    const [x, z] = p;
    const y = altura(x, z);
    const poste = malla(new THREE.CylinderGeometry(0.25, 1.3, 14, 4), acero);
    poste.position.set(x, y + 7, z);
    const brazo = malla(new THREE.BoxGeometry(0.4, 0.4, 6), acero);
    brazo.position.set(x, y + 13, z);
    g.add(poste, brazo);
  }
  return g;
}

/** Cable entre torres: parábola con flecha (aprox. de catenaria; su longitud es una longitud de arco). */
function crearCable() {
  const g = new THREE.Group();
  const material = new THREE.LineBasicMaterial({ color: '#28333b' });
  const inicio = new THREE.Vector3(CASA_MAQUINAS.x + 7, altura(CASA_MAQUINAS.x, CASA_MAQUINAS.z) + 7.5, CASA_MAQUINAS.z + 3);
  const apoyos = [inicio, ...TORRES.map(cimaTorre)];
  for (const dz of [-2.6, 2.6]) {
    const pts = [];
    for (let i = 0; i < apoyos.length - 1; i += 1) {
      const a = apoyos[i].clone();
      const b = apoyos[i + 1].clone();
      if (i > 0) a.z += dz;
      b.z += dz;
      const flecha = 0.06 * a.distanceTo(b);
      for (let k = 0; k <= 20; k += 1) {
        const t = k / 20;
        const p = a.clone().lerp(b, t);
        p.y -= 4 * flecha * t * (1 - t);
        pts.push(p);
      }
    }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), material));
  }
  return g;
}

// ---------- Escena ----------
export function crearObra3D(contenedor, { etapa = 0, modo = 'visor', acercar = false } = {}) {
  const reducirMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const temaOscuro = () => {
    const forzado = document.documentElement.dataset.theme;
    if (forzado) return forzado === 'dark';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  };

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.classList.add('lienzo-3d');
  contenedor.append(renderer.domElement);

  const escena = new THREE.Scene();
  escena.fog = new THREE.Fog(CIELO_DIA, 170, 420);
  escena.background = CIELO_DIA.clone();

  const camara = new THREE.PerspectiveCamera(modo === 'fondo' ? 34 : 38, 1, 1, 600);
  const objetivo = new THREE.Vector3(6, 4, 2);

  const hemi = new THREE.HemisphereLight('#dbeef7', '#4f6b3a', 1.1);
  const sol = new THREE.DirectionalLight('#fff3df', 2.2);
  sol.position.set(60, 80, 40);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 10, far: 260 });
  escena.add(hemi, sol);

  const rand = aleatorio(20261215);
  escena.add(crearTerreno(), crearArboles(rand));
  const { pueblo, ventanas } = crearPueblo(rand);
  escena.add(pueblo, ventanas);

  const rio = new THREE.Mesh(new THREE.PlaneGeometry(440, 10),mat(COLORES.agua, { roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.92 }));
  rio.rotation.x = -Math.PI / 2;
  rio.position.y = -0.9;
  rio.receiveShadow = true;
  escena.add(rio);

  const embalse = new THREE.Mesh(new THREE.PlaneGeometry(214, 320), mat(COLORES.agua, { roughness: 0.2, metalness: 0.15, transparent: true, opacity: 0.9 }));
  embalse.rotation.x = -Math.PI / 2;
  embalse.position.set(-3 - 107, 0, 0);
  embalse.receiveShadow = true;
  escena.add(embalse);

  const piezas = {
    estacas: crearEstacas(),
    lindero: crearLindero(),
    dron: crearDron(),
    campamento: crearCampamento(),
    grua: crearGrua(),
    cimientos: crearCimientos(),
    muro: crearMuro(),
    torres: crearTorres(),
    cable: crearCable(),
    tanque: crearTanque(),
    tuberia: crearTuberia(),
    casaMaquinas: crearCasaMaquinas(),
    compuertas: crearCompuertas(),
    vertedero: crearVertedero(),
    lucesPueblo: ventanas,
  };
  for (const [nombre, obj] of Object.entries(piezas)) {
    if (nombre !== 'lucesPueblo') escena.add(obj);
    obj.visible = false;
    obj.userData.base = obj.position.y;
  }

  // Estado animable.
  const actual = { muro: 0, agua: -1, tarde: 0 };
  const meta = { muro: 0, agua: -1, tarde: 0 };
  const emergiendo = []; // { obj, inicio }
  let etapaActual = -1;
  let reloj = 0;

  function aplicarAmbiente() {
    const oscuro = temaOscuro();
    const cielo = (oscuro ? CIELO_DIA_OSCURO : CIELO_DIA).clone().lerp(oscuro ? CIELO_TARDE_OSCURO : CIELO_TARDE, actual.tarde);
    escena.background.copy(cielo);
    escena.fog.color.copy(cielo);
    hemi.intensity = (oscuro ? 0.7 : 1.1) - 0.35 * actual.tarde;
    sol.intensity = (oscuro ? 1.3 : 2.2) - 0.5 * actual.tarde;
    sol.color.set('#fff3df').lerp(new THREE.Color('#ffc08a'), actual.tarde);
    sol.position.set(60, 80 - 30 * actual.tarde, 40);
  }

  function aplicarMuro() {
    const h = actual.muro;
    const muro = piezas.muro;
    muro.userData.cuerpo.scale.y = Math.max(0.001, h);
    muro.userData.cuerpo.position.y = -2.5 + h / 2;
    embalse.visible = actual.agua > -0.5;
    embalse.position.y = actual.agua;
  }

  function ponerEtapa(n, { animar = false } = {}) {
    const destino = Math.max(0, Math.min(ETAPA_FINAL, n));
    const visibles = new Set(partesVisibles(destino));
    const animarDeVerdad = animar && !reducirMovimiento;
    let retardo = 0;
    for (const [nombre, obj] of Object.entries(piezas)) {
      const debe = visibles.has(nombre);
      if (debe && !obj.visible && animarDeVerdad && nombre !== 'muro') {
        obj.visible = true;
        obj.position.y = obj.userData.base - 30;
        emergiendo.push({ obj, inicio: reloj + retardo });
        retardo += 0.35;
      } else {
        obj.visible = debe;
        if (!emergiendo.some((e) => e.obj === obj)) obj.position.y = obj.userData.base;
      }
    }
    meta.muro = alturaMuro(destino);
    meta.agua = nivelEmbalse(destino);
    meta.tarde = destino === ETAPA_FINAL ? 1 : 0;
    if (!animarDeVerdad) {
      Object.assign(actual, meta);
      emergiendo.length = 0;
      for (const obj of Object.values(piezas)) obj.position.y = obj.userData.base;
    }
    aplicarMuro();
    aplicarAmbiente();
    etapaActual = destino;
  }

  // Cámara y controles.
  let controles = null;
  if (modo === 'visor') {
    // Vista aérea desde aguas abajo: se ven a la vez el pueblo, la casa de máquinas, el muro y el embalse.
    camara.position.set(98, 92, 70).sub(objetivo).multiplyScalar(acercar ? 0.6 : 0.82).add(objetivo);
    controles = new OrbitControls(camara, renderer.domElement);
    controles.target.copy(objetivo);
    controles.enableDamping = true;
    controles.enablePan = false;
    controles.minDistance = 55;
    controles.maxDistance = 240;
    controles.maxPolarAngle = 1.12;
    controles.autoRotate = !reducirMovimiento;
    controles.autoRotateSpeed = 0.45;
    controles.update();
  }

  // Fondo: la cámara oscila alrededor de la vista aérea desde aguas abajo.
  const ANG_FONDO = 0.62;
  function camaraFondo(t) {
    const ang = ANG_FONDO + 0.5 * Math.sin(t * 0.05);
    camara.position.set(objetivo.x + Math.cos(ang) * 150, 96, objetivo.z + Math.sin(ang) * 150);
    camara.lookAt(objetivo);
  }

  function ajustarTamano() {
    const ancho = contenedor.clientWidth || 1;
    const alto = contenedor.clientHeight || 1;
    renderer.setSize(ancho, alto, false);
    camara.aspect = ancho / alto;
    // En pantallas anchas, el fondo corre la represa hacia la derecha para no quedar detrás del texto.
    if (modo === 'fondo' && ancho > 760) camara.setViewOffset(ancho, alto, -ancho * 0.2, 0, ancho, alto);
    else camara.clearViewOffset();
    camara.updateProjectionMatrix();
  }
  const observadorTamano = new ResizeObserver(ajustarTamano);
  observadorTamano.observe(contenedor);
  ajustarTamano();

  let visible = true;
  const observadorVista = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
  observadorVista.observe(contenedor);
  const temaMedia = window.matchMedia?.('(prefers-color-scheme: dark)');
  const alCambiarTema = () => aplicarAmbiente();
  temaMedia?.addEventListener?.('change', alCambiarTema);

  const facilitar = (t) => 1 - (1 - t) ** 3;
  let ultimo = performance.now();
  let rafId = 0;

  function cuadro(ahora) {
    rafId = requestAnimationFrame(cuadro);
    const dt = Math.min(0.05, (ahora - ultimo) / 1000);
    ultimo = ahora;
    if (!visible || document.hidden) return;
    reloj += dt;

    // Emergen las piezas nuevas.
    for (let i = emergiendo.length - 1; i >= 0; i -= 1) {
      const { obj, inicio } = emergiendo[i];
      const t = Math.min(1, Math.max(0, (reloj - inicio) / 1.6));
      obj.position.y = obj.userData.base - 30 * (1 - facilitar(t));
      if (t >= 1) emergiendo.splice(i, 1);
    }
    // Muro, agua y luz se acercan a su meta.
    const k = 1 - Math.exp(-dt * 1.6);
    let cambio = false;
    for (const clave of ['muro', 'agua', 'tarde']) {
      if (Math.abs(actual[clave] - meta[clave]) > 0.001) {
        actual[clave] += (meta[clave] - actual[clave]) * k;
        cambio = true;
      }
    }
    if (cambio) {
      aplicarMuro();
      aplicarAmbiente();
    }
    for (const obj of Object.values(piezas)) {
      if (obj.visible && obj.userData.animar && !reducirMovimiento) obj.userData.animar(reloj);
    }
    if (controles) {
      controles.update();
    } else if (!reducirMovimiento) {
      camaraFondo(reloj);
    }
    renderer.render(escena, camara);
  }

  ponerEtapa(etapa);
  if (modo === 'fondo') camaraFondo(0);
  rafId = requestAnimationFrame(cuadro);

  return {
    ponerEtapa,
    get etapa() { return etapaActual; },
    destruir() {
      cancelAnimationFrame(rafId);
      observadorTamano.disconnect();
      observadorVista.disconnect();
      temaMedia?.removeEventListener?.('change', alCambiarTema);
      controles?.dispose();
      escena.traverse((o) => {
        o.geometry?.dispose();
        const m = o.material;
        if (Array.isArray(m)) m.forEach((x) => x.dispose());
        else m?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
