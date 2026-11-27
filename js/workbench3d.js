import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";

const { evaluateCircuit, measureMultimeter, formatOhms, nodeKey } = window.VoltSimulator;
const { LABS } = window.VoltPresets;
const Audio = window.VoltAudio;

const PALETTE = {
  ink: 0x1a1d24,
  indigoShadow: 0x4a609c,
  basePlate: 0xf7f4eb,
  orangeDeck: 0xf2934b,
  railGrey: 0xd0d7e2,
  housingGrey: 0xe3e8ef,
  darkCharcoal: 0x2b303a,
  cobaltBlue: 0x4a76d4,
  indigoTimer: 0x6366f1,
  tealSwitch: 0x14b8a6,
  butterYellow: 0xf4cf54,
  coralRed: 0xe85d52,
  mintGreen: 0x73c95d,
  amberThermal: 0xea8c38,
  brass: 0xebb23d
};

const WIRE_COLORS = {
  live: 0xe85d52,
  neutral: 0x4a76d4,
  ctrl: 0xf4c542,
  pe: 0x68b86d
};

const TERM_RING_HEX = {
  live: 0xe85d52,
  neutral: 0x4a76d4,
  ctrl: 0xf4c542,
  pe: 0x68b86d
};

const DECK_TOP_Y = 0.12;
const RAIL_ZS = [-1.7, 1.85];

const COMP_DEFS = {
  PWR: {
    name: "220V 电源",
    zone: "power",
    w: 1.5,
    h: 1.05,
    d: 1.35,
    terminals: [
      { id: "L", label: "L", x: -0.44, y: 0.26, z: 0.72, role: "live" },
      { id: "N", label: "N", x: 0, y: 0.26, z: 0.72, role: "neutral" },
      { id: "PE", label: "PE", x: 0.44, y: 0.26, z: 0.72, role: "pe" }
    ]
  },
  MCB: {
    name: "2P 断路器",
    zone: "power",
    w: 1.5,
    h: 1.25,
    d: 1.25,
    terminals: [
      { id: "L_IN", label: "L进", x: -0.38, y: 1.08, z: -0.42, role: "live" },
      { id: "N_IN", label: "N进", x: 0.38, y: 1.08, z: -0.42, role: "neutral" },
      { id: "L_OUT", label: "L出", x: -0.38, y: 0.28, z: 0.68, role: "live" },
      { id: "N_OUT", label: "N出", x: 0.38, y: 0.28, z: 0.68, role: "neutral" }
    ]
  },
  RCD: {
    name: "漏保 RCD",
    zone: "power",
    w: 1.65,
    h: 1.25,
    d: 1.28,
    terminals: [
      { id: "L_IN", label: "L进", x: -0.42, y: 1.08, z: -0.44, role: "live" },
      { id: "N_IN", label: "N进", x: 0.42, y: 1.08, z: -0.44, role: "neutral" },
      { id: "L_OUT", label: "L出", x: -0.42, y: 0.28, z: 0.68, role: "live" },
      { id: "N_OUT", label: "N出", x: 0.42, y: 0.28, z: 0.68, role: "neutral" }
    ]
  },
  FUSE: {
    name: "熔断器 FU",
    zone: "power",
    w: 1.05,
    h: 0.96,
    d: 1.22,
    terminals: [
      { id: "IN", label: "进", x: 0, y: 0.88, z: -0.42, role: "live" },
      { id: "OUT", label: "出", x: 0, y: 0.26, z: 0.64, role: "ctrl" }
    ]
  },
  FR: {
    name: "热继电器 FR",
    zone: "power",
    w: 1.55,
    h: 1.08,
    d: 1.3,
    terminals: [
      { id: "95", label: "95", x: -0.48, y: 0.26, z: 0.7, role: "ctrl" },
      { id: "96", label: "96", x: -0.16, y: 0.26, z: 0.7, role: "ctrl" },
      { id: "97", label: "97", x: 0.16, y: 0.26, z: 0.7, role: "live" },
      { id: "98", label: "98", x: 0.48, y: 0.26, z: 0.7, role: "ctrl" }
    ]
  },
  KM: {
    name: "接触器 KM",
    zone: "load",
    w: 2.25,
    h: 1.15,
    d: 1.35,
    terminals: [
      { id: "1", label: "1", x: -0.82, y: 0.98, z: -0.48, role: "live" },
      { id: "13", label: "13", x: -0.28, y: 0.98, z: -0.48, role: "ctrl" },
      { id: "21", label: "21", x: 0.26, y: 0.98, z: -0.48, role: "ctrl" },
      { id: "A1", label: "A1", x: 0.76, y: 0.98, z: -0.48, role: "ctrl" },
      { id: "2", label: "2", x: -0.82, y: 0.26, z: 0.72, role: "live" },
      { id: "14", label: "14", x: -0.28, y: 0.26, z: 0.72, role: "ctrl" },
      { id: "22", label: "22", x: 0.26, y: 0.26, z: 0.72, role: "ctrl" },
      { id: "A2", label: "A2", x: 0.76, y: 0.26, z: 0.72, role: "neutral" }
    ]
  },
  KA: {
    name: "中继 KA",
    zone: "load",
    w: 1.45,
    h: 1.1,
    d: 1.28,
    terminals: [
      { id: "A1", label: "A1", x: -0.34, y: 0.94, z: -0.46, role: "ctrl" },
      { id: "A2", label: "A2", x: 0.34, y: 0.94, z: -0.46, role: "neutral" },
      { id: "5", label: "5(NO)", x: -0.42, y: 0.26, z: 0.68, role: "live" },
      { id: "9", label: "9(COM)", x: 0, y: 0.26, z: 0.68, role: "ctrl" },
      { id: "1", label: "1(NC)", x: 0.42, y: 0.26, z: 0.68, role: "ctrl" }
    ]
  },
  KT: {
    name: "延时 KT",
    zone: "load",
    w: 1.48,
    h: 1.15,
    d: 1.3,
    terminals: [
      { id: "A1", label: "A1", x: -0.34, y: 0.96, z: -0.46, role: "ctrl" },
      { id: "A2", label: "A2", x: 0.34, y: 0.96, z: -0.46, role: "neutral" },
      { id: "67", label: "67", x: -0.34, y: 0.26, z: 0.7, role: "live" },
      { id: "68", label: "68", x: 0.34, y: 0.26, z: 0.7, role: "ctrl" }
    ]
  },
  SQ: {
    name: "行程限位 SQ",
    zone: "load",
    w: 1.35,
    h: 1.05,
    d: 1.25,
    terminals: [
      { id: "11", label: "11", x: -0.45, y: 0.26, z: 0.66, role: "ctrl" },
      { id: "12", label: "12", x: -0.15, y: 0.26, z: 0.66, role: "ctrl" },
      { id: "13", label: "13", x: 0.15, y: 0.26, z: 0.66, role: "live" },
      { id: "14", label: "14", x: 0.45, y: 0.26, z: 0.66, role: "ctrl" }
    ]
  },
  FLOAT: {
    name: "液位浮球",
    zone: "load",
    w: 1.35,
    h: 1.1,
    d: 1.25,
    terminals: [
      { id: "COM", label: "COM", x: -0.4, y: 0.26, z: 0.66, role: "ctrl" },
      { id: "LO", label: "缺水", x: 0, y: 0.26, z: 0.66, role: "ctrl" },
      { id: "HI", label: "满水", x: 0.4, y: 0.26, z: 0.66, role: "live" }
    ]
  },
  LAMP: {
    name: "照明黄灯",
    zone: "load",
    w: 1.15,
    h: 1.2,
    d: 1.2,
    terminals: [
      { id: "X1", label: "X1", x: -0.28, y: 0.26, z: 0.64, role: "ctrl" },
      { id: "X2", label: "X2", x: 0.28, y: 0.26, z: 0.64, role: "neutral" }
    ]
  },
  HL_G: {
    name: "绿运行灯",
    zone: "load",
    w: 1.08,
    h: 1.1,
    d: 1.15,
    terminals: [
      { id: "X1", label: "X1", x: -0.26, y: 0.26, z: 0.62, role: "ctrl" },
      { id: "X2", label: "X2", x: 0.26, y: 0.26, z: 0.62, role: "neutral" }
    ]
  },
  HL_R: {
    name: "红报警灯",
    zone: "load",
    w: 1.08,
    h: 1.1,
    d: 1.15,
    terminals: [
      { id: "X1", label: "X1", x: -0.26, y: 0.26, z: 0.62, role: "ctrl" },
      { id: "X2", label: "X2", x: 0.26, y: 0.26, z: 0.62, role: "neutral" }
    ]
  },
  BUZZER: {
    name: "声光蜂鸣器",
    zone: "load",
    w: 1.15,
    h: 1.15,
    d: 1.2,
    terminals: [
      { id: "X1", label: "X1", x: -0.28, y: 0.26, z: 0.64, role: "ctrl" },
      { id: "X2", label: "X2", x: 0.28, y: 0.26, z: 0.64, role: "neutral" }
    ]
  },
  HEATER: {
    name: "电加热管",
    zone: "load",
    w: 1.55,
    h: 1.05,
    d: 1.25,
    terminals: [
      { id: "X1", label: "X1", x: -0.36, y: 0.26, z: 0.66, role: "ctrl" },
      { id: "X2", label: "X2", x: 0.36, y: 0.26, z: 0.66, role: "neutral" }
    ]
  },
  MOTOR: {
    name: "正反转电机",
    zone: "load",
    w: 1.95,
    h: 1.4,
    d: 1.48,
    terminals: [
      { id: "F", label: "F正", x: -0.62, y: 0.28, z: 0.76, role: "live" },
      { id: "R", label: "R反", x: -0.2, y: 0.28, z: 0.76, role: "ctrl" },
      { id: "N", label: "N", x: 0.22, y: 0.28, z: 0.76, role: "neutral" },
      { id: "PE", label: "PE", x: 0.64, y: 0.28, z: 0.76, role: "pe" }
    ]
  },
  SW1: {
    name: "单控 S1",
    zone: "operator",
    w: 1.2,
    h: 0.72,
    d: 1.15,
    terminals: [
      { id: "IN", label: "L", x: -0.28, y: 0.26, z: -0.62, role: "live" },
      { id: "OUT", label: "L1", x: 0.28, y: 0.26, z: -0.62, role: "ctrl" }
    ]
  },
  SW2: {
    name: "双控 S2",
    zone: "operator",
    w: 1.38,
    h: 0.72,
    d: 1.15,
    terminals: [
      { id: "COM", label: "COM", x: -0.44, y: 0.26, z: -0.62, role: "live" },
      { id: "L1", label: "L1", x: 0, y: 0.26, z: -0.62, role: "ctrl" },
      { id: "L2", label: "L2", x: 0.44, y: 0.26, z: -0.62, role: "ctrl" }
    ]
  },
  SB_NC: {
    name: "停止 SB1",
    zone: "operator",
    w: 1.28,
    h: 0.72,
    d: 1.2,
    terminals: [
      { id: "11", label: "11", x: -0.32, y: 0.26, z: -0.64, role: "live" },
      { id: "12", label: "12", x: 0.32, y: 0.26, z: -0.64, role: "ctrl" }
    ]
  },
  SB_NO: {
    name: "启动 SB2",
    zone: "operator",
    w: 1.28,
    h: 0.72,
    d: 1.2,
    terminals: [
      { id: "13", label: "13", x: -0.32, y: 0.26, z: -0.64, role: "ctrl" },
      { id: "14", label: "14", x: 0.32, y: 0.26, z: -0.64, role: "ctrl" }
    ]
  },
  ESTOP: {
    name: "急停按钮",
    zone: "operator",
    w: 1.32,
    h: 0.82,
    d: 1.2,
    terminals: [
      { id: "11", label: "11", x: -0.32, y: 0.26, z: -0.64, role: "live" },
      { id: "12", label: "12", x: 0.32, y: 0.26, z: -0.64, role: "ctrl" }
    ]
  },
  SEL3: {
    name: "三档旋钮",
    zone: "operator",
    w: 1.38,
    h: 0.8,
    d: 1.18,
    terminals: [
      { id: "COM", label: "COM", x: -0.44, y: 0.26, z: -0.62, role: "live" },
      { id: "M", label: "手动", x: 0, y: 0.26, z: -0.62, role: "ctrl" },
      { id: "A", label: "自动", x: 0.44, y: 0.26, z: -0.62, role: "ctrl" }
    ]
  }
};

// DOM Refs
const viewport = document.getElementById("viewport");
const headerTag = document.getElementById("headerTag");
const labSub = document.getElementById("labSub");
const toastEl = document.getElementById("toast");
const termTooltip = document.getElementById("termTooltip");
const btnOpenLabs = document.getElementById("btnOpenLabs");
const activeLabCode = document.getElementById("activeLabCode");
const activeLabName = document.getElementById("activeLabName");
const labModal = document.getElementById("labModal");
const labGrid = document.getElementById("labGrid");
const btnCloseLabs = document.getElementById("btnCloseLabs");
const btnDemoShort = document.getElementById("btnDemoShort");
const btnResetCam = document.getElementById("btnResetCam");
const btnMute = document.getElementById("btnMute");
const bayMcbTag = document.getElementById("bayMcbTag");
const bayViText = document.getElementById("bayViText");
const bayWattsSub = document.getElementById("bayWattsSub");
const bayWattsBar = document.getElementById("bayWattsBar");
const bayMotorTag = document.getElementById("bayMotorTag");
const bayRpm = document.getElementById("bayRpm");
const bayOhmsSub = document.getElementById("bayOhmsSub");
const bayRpmBar = document.getElementById("bayRpmBar");
const btnDmmMode = document.getElementById("btnDmmMode");
const btnClearProbes = document.getElementById("btnClearProbes");
const dmmReading = document.getElementById("dmmReading");
const dmmProbeInfo = document.getElementById("dmmProbeInfo");
const dmmBayCard = dmmReading.closest(".dmm-bay");

// Scene & Orthographic Isometric Camera
const scene = new THREE.Scene();
const FRUSTUM_H = 9.5;

function getAspect() {
  return (viewport.clientWidth || window.innerWidth) / (viewport.clientHeight || window.innerHeight);
}

const camera = new THREE.OrthographicCamera(
  (-FRUSTUM_H * getAspect()) / 2,
  (FRUSTUM_H * getAspect()) / 2,
  FRUSTUM_H / 2,
  -FRUSTUM_H / 2,
  0.1,
  80
);
const DEFAULT_CAM_POS = new THREE.Vector3(9.8, 9.6, 11.4);
const DEFAULT_TARGET = new THREE.Vector3(0.0, 0.2, 0.15);
camera.position.copy(DEFAULT_CAM_POS);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
renderer.setSize(viewport.clientWidth || window.innerWidth, viewport.clientHeight || window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
renderer.toneMapping = THREE.NoToneMapping;
viewport.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(viewport.clientWidth || window.innerWidth, viewport.clientHeight || window.innerHeight);
labelRenderer.domElement.style.position = "fixed";
labelRenderer.domElement.style.inset = "0";
labelRenderer.domElement.style.pointerEvents = "none";
labelRenderer.domElement.style.zIndex = "5";
viewport.appendChild(labelRenderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minZoom = 0.65;
controls.maxZoom = 2.4;
controls.maxPolarAngle = Math.PI * 0.48;
controls.minPolarAngle = Math.PI * 0.15;
controls.target.copy(DEFAULT_TARGET);

const toonGradTex = new THREE.DataTexture(
  new Uint8Array([165, 165, 165, 255, 220, 220, 220, 255, 255, 255, 255, 255]),
  3,
  1,
  THREE.RGBAFormat
);
toonGradTex.minFilter = THREE.NearestFilter;
toonGradTex.magFilter = THREE.NearestFilter;
toonGradTex.needsUpdate = true;

scene.add(new THREE.AmbientLight(0xffffff, 1.35));
const sun = new THREE.DirectionalLight(0xfffdf5, 1.45);
sun.position.set(8, 15, 9);
scene.add(sun);

const inkLineMat = new THREE.LineBasicMaterial({ color: PALETTE.ink });

function toonMat(colorHex, extra = {}) {
  return new THREE.MeshToonMaterial({ color: colorHex, gradientMap: toonGradTex, ...extra });
}

function addInkEdges(mesh, threshold = 24) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, threshold);
  mesh.add(new THREE.LineSegments(edges, inkLineMat));
  return mesh;
}

function makeInkedBox(w, h, d, colorHex, extra = {}) {
  return addInkEdges(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toonMat(colorHex, extra)));
}

function makeInkedCyl(rt, rb, h, segs, colorHex, extra = {}) {
  return addInkEdges(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), toonMat(colorHex, extra)), 28);
}

function makeRoundedSlabGeo(w, d, h, r = 0.35) {
  const hw = w / 2;
  const hd = d / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 10 });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function makeCssLabel(text, className, style = {}) {
  const div = document.createElement("div");
  div.className = className;
  div.textContent = text;
  Object.assign(div.style, style);
  return new CSS2DObject(div);
}

// Tabletop Diorama
const boardGroup = new THREE.Group();
scene.add(boardGroup);

function buildTabletopBoard() {
  const shadowMesh = new THREE.Mesh(
    makeRoundedSlabGeo(13.2, 8.8, 0.04, 0.45),
    new THREE.MeshBasicMaterial({ color: PALETTE.indigoShadow })
  );
  shadowMesh.position.set(0.68, -0.34, 0.56);
  boardGroup.add(shadowMesh);

  const basePlate = new THREE.Mesh(makeRoundedSlabGeo(13.0, 8.6, 0.22, 0.42), toonMat(PALETTE.basePlate));
  basePlate.position.set(0, -0.3, 0);
  addInkEdges(basePlate, 25);
  boardGroup.add(basePlate);

  for (const [hx, hz] of [[-5.95, -3.75], [5.95, -3.75], [-5.95, 3.75], [5.95, 3.75]]) {
    const hole = makeInkedCyl(0.14, 0.14, 0.03, 16, 0xd8d2c5);
    hole.position.set(hx, -0.075, hz);
    boardGroup.add(hole);
  }

  const deck = new THREE.Mesh(makeRoundedSlabGeo(11.3, 6.8, 0.2, 0.22), toonMat(PALETTE.orangeDeck));
  deck.position.set(-0.2, -0.08, 0);
  addInkEdges(deck, 25);
  boardGroup.add(deck);

  const divStrip = makeInkedBox(10.6, 0.03, 0.08, 0xfaf7ef);
  divStrip.position.set(-0.2, DECK_TOP_Y + 0.005, 0.12);
  boardGroup.add(divStrip);

  const dinRail = makeInkedBox(10.3, 0.1, 0.62, PALETTE.railGrey);
  dinRail.position.set(-0.2, DECK_TOP_Y + 0.04, RAIL_ZS[0]);
  boardGroup.add(dinRail);

  const opPad = makeInkedBox(9.2, 0.06, 1.55, 0xf7efe0);
  opPad.position.set(-0.2, DECK_TOP_Y + 0.02, RAIL_ZS[1]);
  boardGroup.add(opPad);

  const z1 = makeCssLabel("01 电源保护区", "label-zone");
  z1.position.set(-4.45, DECK_TOP_Y + 0.18, -2.95);
  boardGroup.add(z1);

  const z2 = makeCssLabel("02 控载执行区", "label-zone");
  z2.position.set(0.65, DECK_TOP_Y + 0.18, -2.95);
  boardGroup.add(z2);

  const z3 = makeCssLabel("03 操作控制区", "label-zone");
  z3.position.set(-4.0, DECK_TOP_Y + 0.18, 2.85);
  boardGroup.add(z3);
}
buildTabletopBoard();

const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -DECK_TOP_Y);
const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();

const appState = {
  activePreset: "motor-selflock",
  labFilter: "all",
  mode: "interact",
  wireColor: "live",
  components: [],
  wires: [],
  nextSeq: {},
  wireSeq: 1,
  pendingTerminal: null,
  hoveredTerminal: null,
  draggingComp: null,
  lastSim: null,
  dmm: {
    mode: "VAC",
    activeProbe: "red",
    redProbe: null,
    blackProbe: null
  }
};

const componentsLayer = new THREE.Group();
const wiresLayer = new THREE.Group();
const probesLayer = new THREE.Group();
const sparksLayer = new THREE.Group();
scene.add(componentsLayer);
scene.add(wiresLayer);
scene.add(probesLayer);
scene.add(sparksLayer);

let previewWireGroup = null;
const sparkParticles = [];
const smokeParticles = [];
const blastWaves = [];
let cameraShake = 0;
let statusCallout = null;

let toastTimer = null;
function showToast(msg, tone = "") {
  toastEl.textContent = msg;
  toastEl.className = "toast" + (tone ? ` ${tone}` : "");
  toastEl.style.display = "block";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.style.display = "none";
  }, 3600);
}

function createTerminalMesh(compId, termDef) {
  const tg = new THREE.Group();
  tg.position.set(termDef.x, termDef.y, termDef.z);

  const ringColor = TERM_RING_HEX[termDef.role] || PALETTE.brass;
  const sleeve = makeInkedCyl(0.115, 0.125, 0.12, 16, ringColor);
  sleeve.userData = { role: "terminal", terminalId: nodeKey(compId, termDef.id), compId };
  tg.add(sleeve);

  const screw = makeInkedCyl(0.08, 0.08, 0.15, 16, PALETTE.brass);
  screw.position.y = 0.03;
  screw.userData = { role: "terminal", terminalId: nodeKey(compId, termDef.id), compId };
  tg.add(screw);

  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x1a1d24,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide
  });
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.135, 0.185, 20), haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.11;
  tg.add(halo);

  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.userData = { role: "terminal", terminalId: nodeKey(compId, termDef.id), compId };
  tg.add(hit);

  const hexStr = "#" + ringColor.toString(16).padStart(6, "0");
  const badge = makeCssLabel(termDef.label, "label-term", { border: `1.4px solid ${hexStr}` });
  const zOff = termDef.z > 0 ? 0.23 : -0.23;
  badge.position.set(0, 0.16, zOff);
  tg.add(badge);

  return { group: tg, screw, halo, haloMat };
}

function buildComponent3D(type, customId = null, x = 0, z = RAIL_ZS[0], initOverride = null) {
  const def = COMP_DEFS[type];
  appState.nextSeq[type] = (appState.nextSeq[type] || 0) + 1;
  const id = customId || `${type}_${appState.nextSeq[type]}`;

  const group = new THREE.Group();
  group.position.set(x, DECK_TOP_Y, z);

  const base = makeInkedBox(def.w, 0.22, def.d, PALETTE.housingGrey);
  base.position.y = 0.11;
  base.userData = { role: "body", compId: id };
  group.add(base);

  const terminals = {};
  for (const t of def.terminals) {
    const tm = createTerminalMesh(id, t);
    group.add(tm.group);
    terminals[t.id] = tm;
  }

  const nameplate = makeCssLabel(def.name, "label-comp");
  nameplate.position.set(0, 0.05, def.d / 2 + 0.34);
  group.add(nameplate);

  const handles = {};
  const initState = {};
  let body = base;

  if (type === "PWR") {
    const block = makeInkedBox(1.34, 0.62, 0.9, PALETTE.darkCharcoal);
    block.position.set(0, 0.53, -0.08);
    block.userData = { role: "body", compId: id };
    group.add(block);
    body = block;

    for (const cx of [-0.28, 0.28]) {
      const cell = makeInkedCyl(0.18, 0.18, 0.72, 18, PALETTE.cobaltBlue);
      cell.rotation.z = Math.PI / 2;
      cell.position.set(cx, 0.94, -0.1);
      cell.userData = { role: "body", compId: id };
      group.add(cell);
    }

    const led = makeInkedCyl(0.08, 0.08, 0.06, 14, PALETTE.mintGreen, { emissive: 0x4ade80, emissiveIntensity: 0.4 });
    led.rotation.x = Math.PI / 2;
    led.position.set(0, 0.54, 0.38);
    group.add(led);
  } else if (type === "MCB" || type === "RCD") {
    initState.status = "OFF";
    const housing = makeInkedBox(def.w - 0.12, 0.92, 0.82, PALETTE.housingGrey);
    housing.position.set(0, 0.68, -0.02);
    housing.userData = { role: "body", compId: id };
    group.add(housing);
    body = housing;

    const seam = makeInkedBox(0.03, 0.93, 0.84, PALETTE.darkCharcoal);
    seam.position.set(type === "RCD" ? 0.16 : 0, 0.68, -0.02);
    group.add(seam);

    const pivot = new THREE.Group();
    pivot.position.set(type === "RCD" ? -0.16 : 0, 0.8, 0.42);
    const barW = type === "RCD" ? 0.86 : 1.04;
    const bar = makeInkedBox(barW, 0.22, 0.44, PALETTE.darkCharcoal);
    bar.position.set(0, 0, 0.22);
    bar.userData = { role: "control", compId: id };
    const tip = makeInkedBox(barW - 0.08, 0.08, 0.14, PALETTE.orangeDeck);
    tip.position.set(0, 0.09, 0.36);
    tip.userData = { role: "control", compId: id };
    pivot.add(bar, tip);
    pivot.rotation.x = 0.52;
    group.add(pivot);

    const statusDotMesh = makeInkedBox(0.46, 0.14, 0.06, PALETTE.mintGreen);
    statusDotMesh.position.set(type === "RCD" ? -0.16 : 0, 1.06, 0.4);
    statusDotMesh.userData = { role: "control", compId: id };
    group.add(statusDotMesh);

    if (type === "RCD") {
      // Yellow leakage TEST button on right side of RCD
      const testBtn = makeInkedCyl(0.14, 0.14, 0.14, 16, PALETTE.butterYellow);
      testBtn.rotation.x = Math.PI / 2;
      testBtn.position.set(0.46, 0.82, 0.42);
      testBtn.userData = { role: "control", compId: id, subRole: "rcdTest" };
      group.add(testBtn);
    }

    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.86, 0.78),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.set(type === "RCD" ? -0.18 : 0, 0.82, 0.34);
    hitBox.userData = { role: "control", compId: id };
    group.add(hitBox);

    handles.pivot = pivot;
    handles.statusBadge = statusDotMesh;
  } else if (type === "FUSE") {
    initState.blown = false;
    const holder = makeInkedBox(0.84, 0.56, 0.86, PALETTE.darkCharcoal);
    holder.position.set(0, 0.5, -0.02);
    holder.userData = { role: "body", compId: id };
    group.add(holder);
    body = holder;

    const tubeMat = toonMat(PALETTE.basePlate);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.62, 16), tubeMat);
    addInkEdges(tube, 26);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.66, 0.06);
    tube.userData = { role: "control", compId: id };
    group.add(tube);

    const ind = makeInkedCyl(0.09, 0.09, 0.08, 14, PALETTE.mintGreen);
    ind.rotation.x = Math.PI / 2;
    ind.position.set(0, 0.66, 0.4);
    ind.userData = { role: "control", compId: id };
    group.add(ind);
    handles.ind = ind;
  } else if (type === "FR") {
    initState.tripped = false;
    const block = makeInkedBox(1.36, 0.76, 0.82, PALETTE.darkCharcoal);
    block.position.set(0, 0.6, -0.05);
    block.userData = { role: "body", compId: id };
    group.add(block);
    body = block;

    const dial = makeInkedCyl(0.16, 0.16, 0.1, 16, PALETTE.amberThermal);
    dial.position.set(-0.32, 1.02, -0.04);
    group.add(dial);

    const btnTrip = makeInkedCyl(0.14, 0.14, 0.16, 16, PALETTE.coralRed);
    btnTrip.position.set(0.18, 1.04, -0.06);
    btnTrip.userData = { role: "control", compId: id, subRole: "trip" };
    group.add(btnTrip);

    const btnReset = makeInkedCyl(0.13, 0.13, 0.16, 16, PALETTE.cobaltBlue);
    btnReset.position.set(0.46, 1.04, -0.06);
    btnReset.userData = { role: "control", compId: id, subRole: "reset" };
    group.add(btnReset);

    const frHit = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.36, 0.62),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    frHit.position.set(0.25, 1.04, -0.04);
    frHit.userData = { role: "control", compId: id, subRole: "toggle" };
    group.add(frHit);

    handles.btnTrip = btnTrip;
    handles.btnReset = btnReset;
  } else if (type === "KM") {
    initState.energized = false;
    initState.manualPressed = false;
    const lower = makeInkedBox(2.1, 0.68, 0.96, PALETTE.housingGrey);
    lower.position.set(0, 0.56, -0.04);
    lower.userData = { role: "body", compId: id };
    group.add(lower);

    const hood = makeInkedBox(1.48, 0.36, 0.72, PALETTE.darkCharcoal);
    hood.position.set(0, 1.08, -0.02);
    hood.userData = { role: "body", compId: id };
    group.add(hood);
    body = hood;

    const plunger = makeInkedBox(0.72, 0.2, 0.36, PALETTE.railGrey);
    plunger.position.set(0, 1.34, 0.04);
    plunger.userData = { role: "control", compId: id };
    group.add(plunger);

    const kmTopHit = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.45, 0.75),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    kmTopHit.position.set(0, 1.3, 0.02);
    kmTopHit.userData = { role: "control", compId: id };
    group.add(kmTopHit);

    handles.armature = plunger;
    handles.baseY = 1.34;
  } else if (type === "KA") {
    initState.energized = false;
    const lower = makeInkedBox(1.24, 0.52, 0.84, PALETTE.darkCharcoal);
    lower.position.set(0, 0.48, -0.04);
    lower.userData = { role: "body", compId: id };
    group.add(lower);

    const capMat = toonMat(PALETTE.cobaltBlue, { transparent: true, opacity: 0.85 });
    const cap = addInkEdges(new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.48, 0.68), capMat));
    cap.position.set(0, 0.96, -0.04);
    cap.userData = { role: "body", compId: id };
    group.add(cap);
    body = cap;

    const coilCore = makeInkedBox(0.56, 0.24, 0.32, PALETTE.railGrey);
    coilCore.position.set(0, 0.96, -0.04);
    group.add(coilCore);
    handles.core = coilCore;
  } else if (type === "KT") {
    initState.coilOn = false;
    initState.timedOut = false;
    initState.elapsed = 0;
    initState.delaySec = 3.0;

    const block = makeInkedBox(1.3, 0.82, 0.82, PALETTE.housingGrey);
    block.position.set(0, 0.63, -0.04);
    block.userData = { role: "body", compId: id };
    group.add(block);
    body = block;

    const face = makeInkedBox(1.12, 0.46, 0.1, PALETTE.indigoTimer);
    face.position.set(0, 0.72, 0.38);
    group.add(face);

    const dial = makeInkedCyl(0.22, 0.22, 0.12, 20, PALETTE.butterYellow);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(0, 0.68, 0.44);
    group.add(dial);

    const led = makeInkedCyl(0.07, 0.07, 0.06, 14, PALETTE.railGrey);
    led.rotation.x = Math.PI / 2;
    led.position.set(0.38, 0.84, 0.44);
    group.add(led);

    const ktBadge = makeCssLabel("3.0s 延时", "label-callout timer");
    ktBadge.position.set(0, 1.35, 0);
    group.add(ktBadge);

    handles.led = led;
    handles.badge = ktBadge;
  } else if (type === "SQ") {
    initState.triggered = false;
    const box = makeInkedBox(1.15, 0.68, 0.8, PALETTE.tealSwitch);
    box.position.set(0, 0.56, -0.04);
    box.userData = { role: "body", compId: id };
    group.add(box);
    body = box;

    const armPivot = new THREE.Group();
    armPivot.position.set(-0.22, 0.94, -0.04);
    const arm = makeInkedBox(0.12, 0.48, 0.1, PALETTE.darkCharcoal);
    arm.position.y = 0.22;
    arm.userData = { role: "control", compId: id };
    const roller = makeInkedCyl(0.14, 0.14, 0.14, 16, PALETTE.butterYellow);
    roller.rotation.x = Math.PI / 2;
    roller.position.y = 0.48;
    roller.userData = { role: "control", compId: id };
    armPivot.add(arm, roller);
    armPivot.rotation.z = 0.24;
    group.add(armPivot);

    const sqHit = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.6), new THREE.MeshBasicMaterial({ visible: false }));
    sqHit.position.set(0, 1.12, -0.04);
    sqHit.userData = { role: "control", compId: id };
    group.add(sqHit);

    const sqBadge = makeCssLabel("未触碰", "label-callout timer");
    sqBadge.position.set(0, 1.56, 0);
    group.add(sqBadge);

    handles.armPivot = armPivot;
    handles.badge = sqBadge;
  } else if (type === "FLOAT") {
    initState.high = false;
    const box = makeInkedBox(1.14, 0.62, 0.8, PALETTE.cobaltBlue);
    box.position.set(0, 0.53, -0.04);
    box.userData = { role: "body", compId: id };
    group.add(box);
    body = box;

    const tank = addInkEdges(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.42, 18),
        toonMat(0xbae6fd, { transparent: true, opacity: 0.72 })
      ),
      26
    );
    tank.position.set(0, 1.05, -0.04);
    tank.userData = { role: "control", compId: id };
    group.add(tank);

    const ball = makeInkedCyl(0.2, 0.2, 0.18, 16, PALETTE.coralRed);
    ball.position.set(0, 0.92, -0.04);
    ball.userData = { role: "control", compId: id };
    group.add(ball);

    const flBadge = makeCssLabel("💧 缺水抽水", "label-callout run");
    flBadge.position.set(0, 1.5, 0);
    group.add(flBadge);

    handles.ball = ball;
    handles.badge = flBadge;
  } else if (type === "LAMP" || type === "HL_G" || type === "HL_R") {
    const col = makeInkedCyl(0.34, 0.39, 0.42, 20, PALETTE.housingGrey);
    col.position.set(0, 0.43, -0.04);
    col.userData = { role: "body", compId: id };
    group.add(col);
    body = col;

    const baseCol =
      type === "HL_G" ? PALETTE.mintGreen : type === "HL_R" ? PALETTE.coralRed : PALETTE.butterYellow;
    const emitCol = type === "HL_G" ? 0x22c55e : type === "HL_R" ? 0xef4444 : 0xfacc15;
    const domeMat = toonMat(baseCol, { emissive: emitCol, emissiveIntensity: 0.06 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 16), domeMat);
    addInkEdges(dome, 32);
    dome.position.set(0, 0.82, -0.04);
    dome.userData = { role: "body", compId: id };
    group.add(dome);
    handles.domeMat = domeMat;
  } else if (type === "BUZZER") {
    const ped = makeInkedBox(0.94, 0.36, 0.84, PALETTE.darkCharcoal);
    ped.position.set(0, 0.4, -0.04);
    ped.userData = { role: "body", compId: id };
    group.add(ped);
    body = ped;

    const hornMat = toonMat(PALETTE.coralRed, { emissive: 0xef4444, emissiveIntensity: 0.05 });
    const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.27, 0.46, 20), hornMat);
    addInkEdges(horn, 28);
    horn.position.set(0, 0.82, -0.04);
    horn.userData = { role: "body", compId: id };
    group.add(horn);

    const grille = makeInkedCyl(0.26, 0.26, 0.05, 16, PALETTE.darkCharcoal);
    grille.position.set(0, 1.06, -0.04);
    group.add(grille);
    handles.hornMat = hornMat;
  } else if (type === "HEATER") {
    const block = makeInkedBox(1.36, 0.44, 0.82, PALETTE.darkCharcoal);
    block.position.set(0, 0.44, -0.06);
    block.userData = { role: "body", compId: id };
    group.add(block);
    body = block;

    const coilMat = toonMat(0x94a3b8, { emissive: 0xea580c, emissiveIntensity: 0.04 });
    const coils = [];
    for (const cx of [-0.36, 0, 0.36]) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.62, 14), coilMat);
      addInkEdges(tube, 28);
      tube.position.set(cx, 0.92, -0.06);
      group.add(tube);
      coils.push(tube);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.24), coilMat);
    addInkEdges(bridge);
    bridge.position.set(0, 1.24, -0.06);
    group.add(bridge);
    handles.coilMat = coilMat;
  } else if (type === "MOTOR") {
    const stator = makeInkedCyl(0.52, 0.52, 1.08, 20, PALETTE.cobaltBlue);
    stator.rotation.x = Math.PI / 2;
    stator.position.set(0, 0.76, -0.06);
    stator.userData = { role: "body", compId: id };
    group.add(stator);
    body = stator;

    for (const fy of [0.58, 0.76, 0.94]) {
      const fin = makeInkedBox(1.18, 0.06, 0.84, PALETTE.cobaltBlue);
      fin.position.set(0, fy, -0.06);
      group.add(fin);
    }

    const rotor = new THREE.Group();
    rotor.position.set(0, 0.76, 0.54);
    for (let i = 0; i < 6; i++) {
      const b = makeInkedBox(0.11, 0.42, 0.05, PALETTE.basePlate);
      b.position.y = 0.21;
      const piv = new THREE.Group();
      piv.rotation.z = (i * Math.PI) / 3;
      piv.add(b);
      rotor.add(piv);
    }
    const hub = makeInkedCyl(0.13, 0.13, 0.12, 16, PALETTE.darkCharcoal);
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);
    group.add(rotor);

    handles.rotor = rotor;
    handles.rpm = 0;
  } else if (type === "SW1" || type === "SW2") {
    if (type === "SW1") initState.on = false;
    else initState.pos = "L1";

    const box = makeInkedBox(def.w - 0.18, 0.28, 0.84, PALETTE.housingGrey);
    box.position.set(0, 0.36, 0.06);
    box.userData = { role: "body", compId: id };
    group.add(box);
    body = box;

    const pivot = new THREE.Group();
    pivot.position.set(0, 0.52, 0.06);
    const rocker = makeInkedBox(0.56, 0.14, 0.52, type === "SW2" ? PALETTE.cobaltBlue : PALETTE.basePlate);
    rocker.userData = { role: "control", compId: id };
    pivot.add(rocker);
    pivot.rotation.x = -0.22;
    group.add(pivot);
    handles.pivot = pivot;
  } else if (type === "SEL3") {
    initState.pos = "OFF"; // "OFF" | "M" | "A"
    const box = makeInkedBox(1.18, 0.34, 0.86, PALETTE.housingGrey);
    box.position.set(0, 0.39, 0.06);
    box.userData = { role: "body", compId: id };
    group.add(box);
    body = box;

    const dialBase = makeInkedCyl(0.32, 0.35, 0.1, 20, PALETTE.darkCharcoal);
    dialBase.position.set(0, 0.6, 0.06);
    dialBase.userData = { role: "control", compId: id };
    group.add(dialBase);

    const knobPivot = new THREE.Group();
    knobPivot.position.set(0, 0.72, 0.06);
    const bar = makeInkedBox(0.14, 0.18, 0.52, PALETTE.butterYellow);
    bar.userData = { role: "control", compId: id };
    knobPivot.add(bar);
    group.add(knobPivot);

    const selBadge = makeCssLabel("停止 OFF", "label-callout timer");
    selBadge.position.set(0, 1.08, 0.06);
    group.add(selBadge);

    handles.knobPivot = knobPivot;
    handles.badge = selBadge;
  } else if (type === "SB_NC" || type === "SB_NO") {
    initState.pressed = false;
    const isNc = type === "SB_NC";
    const box = makeInkedBox(1.08, 0.34, 0.88, PALETTE.housingGrey);
    box.position.set(0, 0.39, 0.06);
    box.userData = { role: "body", compId: id };
    group.add(box);
    body = box;

    const bezel = makeInkedCyl(0.34, 0.36, 0.08, 22, PALETTE.darkCharcoal);
    bezel.position.set(0, 0.59, 0.06);
    group.add(bezel);

    const cap = makeInkedCyl(0.27, 0.29, 0.18, 22, isNc ? PALETTE.coralRed : PALETTE.mintGreen);
    cap.position.set(0, 0.68, 0.06);
    cap.userData = { role: "control", compId: id };
    group.add(cap);
    handles.cap = cap;
    handles.baseY = 0.68;
  } else if (type === "ESTOP") {
    initState.latched = false;
    const box = makeInkedBox(1.14, 0.38, 0.9, PALETTE.butterYellow);
    box.position.set(0, 0.41, 0.06);
    box.userData = { role: "body", compId: id };
    group.add(box);
    body = box;

    const collar = makeInkedCyl(0.24, 0.26, 0.12, 20, PALETTE.darkCharcoal);
    collar.position.set(0, 0.64, 0.06);
    group.add(collar);

    const mushroom = makeInkedCyl(0.38, 0.3, 0.22, 24, PALETTE.coralRed);
    mushroom.position.set(0, 0.78, 0.06);
    mushroom.userData = { role: "control", compId: id };
    group.add(mushroom);
    handles.cap = mushroom;
    handles.baseY = 0.78;
  }

  if (initOverride) Object.assign(initState, initOverride);
  componentsLayer.add(group);
  const compObj = { id, type, x, z, state: initState, group, body, handles, terminals };
  appState.components.push(compObj);
  return compObj;
}

function getTerminalWorldPos(terminalIdStr) {
  const [compId, termId] = terminalIdStr.split(":");
  const comp = appState.components.find((c) => c.id === compId);
  if (!comp || !comp.terminals[termId]) return new THREE.Vector3(0, DECK_TOP_Y + 0.5, 0);
  const pos = new THREE.Vector3();
  comp.terminals[termId].screw.getWorldPosition(pos);
  pos.y += 0.04;
  return pos;
}

function buildArchWireCurve(p1, p2) {
  const dist = p1.distanceTo(p2);
  const archH = Math.min(1.85, Math.max(0.52, dist * 0.28));
  const mid1 = new THREE.Vector3().lerpVectors(p1, p2, 0.28);
  mid1.y = Math.max(p1.y, p2.y) + archH * 0.85;
  const mid2 = new THREE.Vector3().lerpVectors(p1, p2, 0.72);
  mid2.y = Math.max(p1.y, p2.y) + archH * 0.85;
  return new THREE.CatmullRomCurve3([p1, mid1, mid2, p2]);
}

function createWire3D(from, to, colorKey = "live", fault = null) {
  if (from === to) return null;
  const dup = appState.wires.some(
    (w) => (w.from === from && w.to === to) || (w.from === to && w.to === from)
  );
  if (dup) {
    showToast("该两点之间已经连接导线");
    return null;
  }

  const p1 = getTerminalWorldPos(from);
  const p2 = getTerminalWorldPos(to);
  const curve = buildArchWireCurve(p1, p2);
  const id = `w${appState.wireSeq++}`;

  const wireGroup = new THREE.Group();
  const coreMesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 32, 0.044, 8, false),
    toonMat(WIRE_COLORS[colorKey] || WIRE_COLORS.live)
  );
  coreMesh.userData = { role: "wire", wireId: id };

  const outlineMesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 32, 0.068, 8, false),
    new THREE.MeshBasicMaterial({ color: PALETTE.ink, side: THREE.BackSide })
  );
  outlineMesh.userData = { role: "wire", wireId: id };

  wireGroup.add(coreMesh, outlineMesh);
  wiresLayer.add(wireGroup);

  const flowBeads = [];
  const beadGeo = new THREE.SphereGeometry(0.072, 10, 10);
  const beadMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (let i = 0; i < 3; i++) {
    const bead = new THREE.Mesh(beadGeo, beadMat);
    bead.visible = false;
    wiresLayer.add(bead);
    flowBeads.push({ mesh: bead, offset: i / 3 });
  }

  const wireObj = { id, from, to, color: colorKey, fault, group: wireGroup, coreMesh, outlineMesh, curve, flowBeads };
  appState.wires.push(wireObj);
  return wireObj;
}

function rebuildWireGeometry(w) {
  const p1 = getTerminalWorldPos(w.from);
  const p2 = getTerminalWorldPos(w.to);
  w.curve = buildArchWireCurve(p1, p2);
  w.coreMesh.geometry.dispose();
  w.coreMesh.geometry = new THREE.TubeGeometry(w.curve, 32, 0.044, 8, false);
  w.outlineMesh.geometry.dispose();
  w.outlineMesh.geometry = new THREE.TubeGeometry(w.curve, 32, 0.068, 8, false);
}

function renderProbes3D() {
  while (probesLayer.children.length > 0) probesLayer.remove(probesLayer.children[0]);
  const addProbe = (termId, colorHex) => {
    if (!termId) return;
    const pos = getTerminalWorldPos(termId);
    const pg = new THREE.Group();
    pg.position.copy(pos);
    const needle = makeInkedCyl(0.025, 0.01, 0.34, 10, 0xcbd5e1);
    needle.position.y = 0.17;
    const handle = makeInkedCyl(0.075, 0.06, 0.52, 12, colorHex);
    handle.position.y = 0.56;
    pg.add(needle, handle);
    pg.rotation.z = colorHex === PALETTE.coralRed ? 0.28 : -0.28;
    probesLayer.add(pg);
  };
  addProbe(appState.dmm.redProbe, PALETTE.coralRed);
  addProbe(appState.dmm.blackProbe, PALETTE.darkCharcoal);
}

function removeWireById(wireId) {
  const idx = appState.wires.findIndex((w) => w.id === wireId);
  if (idx === -1) return;
  const w = appState.wires[idx];
  wiresLayer.remove(w.group);
  w.coreMesh.geometry.dispose();
  w.outlineMesh.geometry.dispose();
  for (const b of w.flowBeads) wiresLayer.remove(b.mesh);
  appState.wires.splice(idx, 1);
  Audio.playBreakerClick();
  if (w.fault === "open") {
    showToast(`🔍 查明内部断芯故障线 (${w.from}↔${w.to})！切至「接线」重连即可修复！`);
  } else {
    showToast(`已拆除导线 ${w.from} ↔ ${w.to}`);
  }
  runSimulation();
}

function removeCompLabels(group) {
  group.traverse((obj) => {
    if (obj.isCSS2DObject && obj.element && obj.element.parentNode) {
      obj.element.parentNode.removeChild(obj.element);
    }
  });
}

function removeComponentById(compId) {
  const idx = appState.components.findIndex((c) => c.id === compId);
  if (idx === -1) return;
  const attached = appState.wires.filter((w) => w.from.startsWith(compId + ":") || w.to.startsWith(compId + ":"));
  attached.forEach((w) => removeWireById(w.id));
  const comp = appState.components[idx];
  removeCompLabels(comp.group);
  componentsLayer.remove(comp.group);
  appState.components.splice(idx, 1);
  Audio.playBreakerClick();
  showToast(`已移除组件 ${compId}`);
  runSimulation();
}

function clearWorkbench() {
  for (const w of appState.wires) {
    wiresLayer.remove(w.group);
    w.coreMesh.geometry.dispose();
    w.outlineMesh.geometry.dispose();
    for (const b of w.flowBeads) wiresLayer.remove(b.mesh);
  }
  for (const c of appState.components) {
    removeCompLabels(c.group);
    componentsLayer.remove(c.group);
  }
  appState.wires = [];
  appState.components = [];
  appState.nextSeq = {};
  appState.wireSeq = 1;
  appState.pendingTerminal = null;
  appState.dmm.redProbe = null;
  appState.dmm.blackProbe = null;
  renderProbes3D();
}

function renderLabBoard() {
  labGrid.innerHTML = "";
  const visibleLabs = LABS.filter(
    (lab) => lab.category === "sandbox" || appState.labFilter === "all" || lab.category === appState.labFilter
  );
  for (const lab of visibleLabs) {
    const btn = document.createElement("button");
    btn.className =
      "lab-card" +
      (lab.category === "sandbox" ? " sandbox" : "") +
      (lab.key === appState.activePreset ? " active" : "");
    btn.dataset.preset = lab.key;
    const tagsHtml = lab.tags.map((t) => `<span>${t}</span>`).join("");
    if (lab.category === "sandbox") {
      btn.innerHTML = `
        <div class="lab-card-top">
          <span class="lab-badge ${lab.badgeClass}">${lab.code}</span>
          <span class="lab-diff">${lab.diff}</span>
        </div>
        <div class="sandbox-row">
          <div><h3>${lab.title}</h3><p>${lab.desc}</p></div>
          <span class="sandbox-go">进入自由台 →</span>
        </div>
      `;
    } else {
      btn.innerHTML = `
        <div class="lab-card-top">
          <span class="lab-badge ${lab.badgeClass}">${lab.code}</span>
          <span class="lab-diff">${lab.diff}</span>
        </div>
        <h3>${lab.title}</h3>
        <p>${lab.desc}</p>
        <div class="lab-tags">${tagsHtml}</div>
      `;
    }
    btn.addEventListener("click", () => {
      loadPreset(lab.key);
      closeLabModal();
    });
    labGrid.appendChild(btn);
  }
}

function loadPreset(presetKey) {
  const lab = LABS.find((l) => l.key === presetKey) || LABS[0];
  appState.activePreset = lab.key;
  clearWorkbench();
  activeLabCode.textContent = lab.code;
  activeLabName.textContent = lab.title;

  for (const c of lab.components) {
    buildComponent3D(c.type, c.id, c.x, c.z, c.init || null);
  }
  for (const w of lab.wires) {
    createWire3D(w[0], w[1], w[2], w[3] || null);
  }

  renderLabBoard();
  showToast(lab.toast);
  runSimulation();
}

function spawnSmokePuff(worldPos, scaleMul = 1.0) {
  const darkCol = Math.random() > 0.4 ? 0x3b3f47 : 0x5d6470;
  const mat = toonMat(darkCol, { transparent: true, opacity: 0.9 });
  const puff = new THREE.Mesh(new THREE.SphereGeometry(0.18 * scaleMul, 12, 10), mat);
  addInkEdges(puff, 32);
  puff.position.copy(worldPos).add(
    new THREE.Vector3((Math.random() - 0.5) * 0.45, Math.random() * 0.25, (Math.random() - 0.5) * 0.45)
  );
  const vel = new THREE.Vector3((Math.random() - 0.5) * 0.9, 1.4 + Math.random() * 1.1, (Math.random() - 0.5) * 0.9);
  sparksLayer.add(puff);
  smokeParticles.push({ mesh: puff, vel, life: 1.25, maxLife: 1.25 });
}

function spawnExplosion3D(worldPos, severity = "blast") {
  const isBlast = severity === "blast";
  cameraShake = Math.max(cameraShake, isBlast ? 0.52 : 0.26);

  // Expanding toon fireball core + coral shockwave ring with crisp black outline
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 });
  const core = new THREE.Mesh(new THREE.SphereGeometry(isBlast ? 0.42 : 0.26, 16, 14), coreMat);
  core.position.copy(worldPos).add(new THREE.Vector3(0, 0.2, 0));
  sparksLayer.add(core);
  blastWaves.push({ mesh: core, grow: isBlast ? 5.8 : 3.6, life: 0.28, maxLife: 0.28, flat: false });

  const fireMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 });
  const fire = new THREE.Mesh(new THREE.SphereGeometry(isBlast ? 0.55 : 0.34, 16, 14), fireMat);
  fire.position.copy(worldPos).add(new THREE.Vector3(0, 0.2, 0));
  sparksLayer.add(fire);
  blastWaves.push({ mesh: fire, grow: isBlast ? 7.2 : 4.2, life: 0.36, maxLife: 0.36, flat: false });

  const ringMat = new THREE.MeshBasicMaterial({
    color: PALETTE.coralRed,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.46, 28), ringMat);
  addInkEdges(ring, 20);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(worldPos.x, DECK_TOP_Y + 0.08, worldPos.z);
  sparksLayer.add(ring);
  blastWaves.push({ mesh: ring, grow: isBlast ? 10.5 : 6.0, life: 0.42, maxLife: 0.42, flat: true });

  // Bouncing luminous sparks
  const sparkCount = isBlast ? 42 : 24;
  for (let i = 0; i < sparkCount; i++) {
    const sCol = i % 2 === 0 ? 0xfef08a : 0xf97316;
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(isBlast ? 0.08 : 0.06, 6, 6),
      new THREE.MeshBasicMaterial({ color: sCol })
    );
    p.position.copy(worldPos).add(new THREE.Vector3(0, 0.2, 0));
    const speed = isBlast ? 9.5 : 6.5;
    const vel = new THREE.Vector3(
      (Math.random() - 0.5) * speed,
      Math.random() * (isBlast ? 8.5 : 6.0) + 2.5,
      (Math.random() - 0.5) * speed
    );
    sparksLayer.add(p);
    sparkParticles.push({ mesh: p, vel, life: isBlast ? 0.85 : 0.55 });
  }

  // Ink-outlined rising smoke clouds
  const smokeCount = isBlast ? 12 : 6;
  for (let s = 0; s < smokeCount; s++) {
    spawnSmokePuff(worldPos, isBlast ? 1.35 : 0.85);
  }
}

function updateCallout(sim) {
  if (statusCallout && statusCallout.parent) {
    removeCompLabels(statusCallout);
    statusCallout.parent.remove(statusCallout);
    statusCallout = null;
  }

  if (sim.unprotectedShort) {
    const pwr = appState.components.find((c) => c.type === "PWR") || appState.components[0];
    if (pwr) {
      statusCallout = makeCssLabel("💥 严重短路爆燃！无保护器", "label-callout trip");
      statusCallout.position.set(0, 1.65, 0);
      pwr.group.add(statusCallout);
    }
    return;
  }

  const trippedBreaker = appState.components.find(
    (c) => (c.type === "MCB" || c.type === "RCD") && c.state.status === "TRIPPED"
  );
  if (trippedBreaker || sim.shortCircuit) {
    const anchor = trippedBreaker || appState.components[0];
    if (anchor) {
      statusCallout = makeCssLabel("💥 短路跳闸保护 · TRIP", "label-callout trip");
      statusCallout.position.set(0, 1.58, 0);
      anchor.group.add(statusCallout);
    }
    return;
  }

  const activeMotor = appState.components.find((c) => c.type === "MOTOR");
  if (activeMotor) {
    const dir = sim.motorDirs[activeMotor.id];
    if (dir === "CONFLICT") {
      statusCallout = makeCssLabel("🔥 绕组冲突烧毁！缺少互锁", "label-callout trip");
      statusCallout.position.set(0, 1.72, 0);
      activeMotor.group.add(statusCallout);
      return;
    }
    if (dir === "FWD" || dir === "REV") {
      statusCallout = makeCssLabel(
        dir === "FWD" ? "⚡ +1450 RPM 正转" : "⚡ -1450 RPM 反转",
        "label-callout run"
      );
      statusCallout.position.set(0, 1.7, 0);
      activeMotor.group.add(statusCallout);
      return;
    }
  }

  const activeBuzzer = appState.components.find((c) => c.type === "BUZZER" && sim.loads[c.id]);
  if (activeBuzzer) {
    statusCallout = makeCssLabel("🔔 报警鸣响中！", "label-callout trip");
    statusCallout.position.set(0, 1.48, 0);
    activeBuzzer.group.add(statusCallout);
    return;
  }

  if (sim.liveWhenOffIds && sim.liveWhenOffIds.length > 0) {
    const lamp = appState.components.find((c) => c.id === sim.liveWhenOffIds[0]);
    if (lamp) {
      statusCallout = makeCssLabel("⚠️ 开关控零！灯座仍带 220V", "label-callout timer");
      statusCallout.position.set(0, 1.55, 0);
      lamp.group.add(statusCallout);
    }
  }
}

function runSimulation() {
  const prevRelays = {};
  for (const c of appState.components) {
    if (c.type === "KM" || c.type === "KA") prevRelays[c.id] = !!c.state.energized;
  }

  const sim = evaluateCircuit(appState.components, appState.wires);
  appState.lastSim = sim;

  if (sim.shortCircuit && sim.blownFuseIds && sim.blownFuseIds.length > 0) {
    let newlyBlown = false;
    for (const fid of sim.blownFuseIds) {
      const fu = appState.components.find((c) => c.id === fid);
      if (fu && !fu.state.blown) {
        fu.state.blown = true;
        newlyBlown = true;
        const pos = new THREE.Vector3();
        fu.body.getWorldPosition(pos);
        spawnExplosion3D(pos, "arc");
      }
    }
    if (newlyBlown) {
      Audio.playFusePop();
      showToast("🔥 短路过流！熔断器 FU 熔芯炸断保护，请拆线后点击更换熔芯", "err");
    }
  } else if (sim.shortCircuit && sim.trippedMcbIds.length > 0) {
    let newlyTripped = false;
    for (const id of sim.trippedMcbIds) {
      const brk = appState.components.find((c) => c.id === id);
      if (brk && brk.state.status === "ON") {
        brk.state.status = "TRIPPED";
        newlyTripped = true;
        const pos = new THREE.Vector3();
        brk.body.getWorldPosition(pos);
        spawnExplosion3D(pos, "blast");
      }
    }
    if (newlyTripped) {
      Audio.playExplosionBoom();
      showToast("💥 发生 L-N 短路电弧爆闪！保护器瞬间跳闸脱扣！", "err");
    }
  } else if (sim.unprotectedShort) {
    const pwr = appState.components.find((c) => c.type === "PWR") || appState.components[0];
    if (pwr) {
      const pos = new THREE.Vector3();
      pwr.body.getWorldPosition(pos);
      spawnExplosion3D(pos, "blast");
    }
    Audio.playExplosionBoom();
    showToast("💥 严重事故！无保护电源正负直连短路爆炸冒烟，请切「剪线」拆除！", "err");
  }

  let relayChanged = false;
  for (const c of appState.components) {
    if (c.type === "KM") {
      const next = !!sim.kmStates[c.id];
      if (next !== !!prevRelays[c.id]) relayChanged = true;
      c.state.energized = next;
    } else if (c.type === "KA") {
      const next = !!sim.kaStates[c.id];
      if (next !== !!prevRelays[c.id]) relayChanged = true;
      c.state.energized = next;
    } else if (c.type === "KT") {
      const coilOn = !!sim.ktCoilStates[c.id];
      c.state.coilOn = coilOn;
      if (!coilOn) {
        c.state.elapsed = 0;
        c.state.timedOut = false;
      }
    }
  }
  if (relayChanged) Audio.playRelayClack();

  // Visual updates across all 22 component types
  for (const c of appState.components) {
    if (c.type === "MCB" || c.type === "RCD") {
      const st = c.state.status;
      c.handles.pivot.rotation.x = st === "ON" ? -0.52 : st === "TRIPPED" ? 0.0 : 0.52;
      c.handles.statusBadge.material.color.setHex(
        st === "ON" ? PALETTE.coralRed : st === "TRIPPED" ? PALETTE.butterYellow : PALETTE.mintGreen
      );
    } else if (c.type === "FUSE") {
      c.handles.ind.material.color.setHex(c.state.blown ? PALETTE.coralRed : PALETTE.mintGreen);
    } else if (c.type === "SW1") {
      c.handles.pivot.rotation.x = c.state.on ? 0.22 : -0.22;
    } else if (c.type === "SW2") {
      c.handles.pivot.rotation.x = c.state.pos === "L2" ? 0.22 : -0.22;
    } else if (c.type === "SEL3") {
      const p = c.state.pos;
      c.handles.knobPivot.rotation.y = p === "M" ? 0.65 : p === "A" ? -0.65 : 0;
      c.handles.badge.element.textContent = p === "M" ? "手动 M" : p === "A" ? "自动 A" : "停止 OFF";
      c.handles.badge.element.className = "label-callout " + (p === "OFF" ? "timer" : "run");
    } else if (c.type === "SB_NC" || c.type === "SB_NO") {
      c.handles.cap.position.y = c.handles.baseY - (c.state.pressed ? 0.08 : 0);
    } else if (c.type === "ESTOP") {
      c.handles.cap.position.y = c.handles.baseY - (c.state.latched ? 0.1 : 0);
    } else if (c.type === "KM") {
      const engaged = !!c.state.energized || !!c.state.manualPressed;
      c.handles.armature.position.y = c.handles.baseY - (engaged ? 0.07 : 0);
      c.handles.armature.material.color.setHex(engaged ? 0x8fd158 : PALETTE.railGrey);
    } else if (c.type === "KA") {
      c.handles.core.material.color.setHex(c.state.energized ? 0x8fd158 : PALETTE.railGrey);
    } else if (c.type === "FR") {
      c.handles.btnTrip.position.y = c.state.tripped ? 0.99 : 1.04;
      c.handles.btnReset.position.y = c.state.tripped ? 1.06 : 1.01;
    } else if (c.type === "KT") {
      c.handles.led.material.color.setHex(
        c.state.timedOut ? PALETTE.mintGreen : c.state.coilOn ? PALETTE.butterYellow : PALETTE.railGrey
      );
      if (c.state.timedOut) c.handles.badge.element.textContent = "✓ 延时接通";
      else if (c.state.coilOn) {
        const rem = Math.max(0, c.state.delaySec - c.state.elapsed).toFixed(1);
        c.handles.badge.element.textContent = `⏱ ${rem}s`;
      } else {
        c.handles.badge.element.textContent = "3.0s 延时";
      }
    } else if (c.type === "SQ") {
      c.handles.armPivot.rotation.z = c.state.triggered ? -0.42 : 0.24;
      c.handles.badge.element.textContent = c.state.triggered ? "✓ 已触发到位" : "未触碰";
      c.handles.badge.element.className = "label-callout " + (c.state.triggered ? "trip" : "timer");
    } else if (c.type === "FLOAT") {
      c.handles.ball.position.y = c.state.high ? 1.15 : 0.92;
      c.handles.badge.element.textContent = c.state.high ? "💧 满水断开" : "💧 缺水抽水";
      c.handles.badge.element.className = "label-callout " + (c.state.high ? "timer" : "run");
    } else if (c.type === "LAMP" || c.type === "HL_G" || c.type === "HL_R") {
      c.handles.domeMat.emissiveIntensity = sim.loads[c.id] ? 0.95 : 0.06;
    } else if (c.type === "BUZZER") {
      c.handles.hornMat.emissiveIntensity = sim.loads[c.id] ? 0.75 : 0.05;
    } else if (c.type === "HEATER") {
      const hot = !!sim.loads[c.id];
      c.handles.coilMat.color.setHex(hot ? 0xf97316 : 0x94a3b8);
      c.handles.coilMat.emissiveIntensity = hot ? 0.9 : 0.04;
    }
  }

  for (const w of appState.wires) {
    const isShort = sim.shortFaultWires.includes(w.id);
    const isLive = sim.energizedWireIds.has(w.id);
    w.coreMesh.material.color.setHex(
      isShort ? (sim.unprotectedShort ? 0x24262b : 0xff1e1e) : WIRE_COLORS[w.color] || WIRE_COLORS.live
    );
    for (const b of w.flowBeads) b.mesh.visible = isLive && sim.totalWatts > 0;
  }

  updateCallout(sim);

  // Sync Telemetry Data Bays
  const anyTripped = appState.components.some(
    (c) => (c.type === "MCB" || c.type === "RCD") && c.state.status === "TRIPPED"
  );
  const anyBlownFuse = appState.components.some((c) => c.type === "FUSE" && c.state.blown);
  const anyKmOn = Object.values(sim.kmStates).some(Boolean) || Object.values(sim.kaStates).some(Boolean);
  const motorComp = appState.components.find((c) => c.type === "MOTOR");
  const motorDir = motorComp ? sim.motorDirs[motorComp.id] : "STOP";

  bayViText.textContent = `${Math.round(sim.voltage)}V / ${sim.totalAmps.toFixed(2)}A`;
  bayWattsBar.style.width = `${Math.min(100, (sim.totalWatts / 1000) * 100)}%`;

  bayMotorTag.textContent = motorDir === "FWD" ? "FWD 正" : motorDir === "REV" ? "REV 反" : motorDir === "CONFLICT" ? "ERR" : "STOP";
  bayMotorTag.className =
    "mini-badge " + (motorDir === "CONFLICT" ? "badge-err" : motorDir === "FWD" || motorDir === "REV" ? "badge-ok" : "badge-idle");
  bayOhmsSub.textContent = `回路阻值: ${formatOhms(sim.eqOhms)} · ${appState.wires.length} 线`;

  if (sim.unprotectedShort) {
    headerTag.textContent = "● 短路爆燃";
    headerTag.className = "pill-tag tag-trip";
    bayMcbTag.textContent = "BOOM";
    bayMcbTag.className = "mini-badge badge-err";
    bayWattsSub.textContent = `无保护直连短路 · 冒烟烧毁`;
    labSub.textContent = "💥 危险！火零线未经空开直接短接已烧毁冒烟，请切至「剪线」拆除故障线！";
  } else if (anyTripped || sim.shortCircuit) {
    headerTag.textContent = anyBlownFuse ? "● 熔断保护" : "● 跳闸保护";
    headerTag.className = "pill-tag tag-trip";
    bayMcbTag.textContent = anyBlownFuse ? "BLOWN" : "TRIP";
    bayMcbTag.className = "mini-badge badge-err";
    bayWattsSub.textContent = `功率: 0 W · ${anyBlownFuse ? "熔芯烧断" : "保护脱扣"}`;
    labSub.textContent = "保护器已动作切断电源！请先拆除错接导线再复位/更换熔芯";
  } else if (motorDir === "CONFLICT") {
    headerTag.textContent = "● 绕组烧毁";
    headerTag.className = "pill-tag tag-trip";
    bayMcbTag.textContent = "FAULT";
    bayMcbTag.className = "mini-badge badge-err";
    bayWattsSub.textContent = `正反转电源同时接通！`;
    labSub.textContent = "🔥 危险！电机正反转相间冲突剧烈抖动冒烟，请检查 21-22 互锁接线！";
  } else if (sim.liveWhenOffIds && sim.liveWhenOffIds.length > 0) {
    headerTag.textContent = "● 接线违规";
    headerTag.className = "pill-tag tag-trip";
    bayMcbTag.textContent = "WARN";
    bayMcbTag.className = "mini-badge badge-amber";
    bayWattsSub.textContent = `开关控零 · 灯座带电`;
    labSub.textContent = "⚠️ 违规接法！开关接在了零线上，灯虽灭但灯头仍带 220V 危险电压！";
  } else if (sim.anyMcbOn) {
    headerTag.textContent = sim.totalWatts > 0 ? "● 运行中" : "● 已合闸";
    headerTag.className = "pill-tag tag-on";
    bayMcbTag.textContent = anyKmOn ? "LOCK" : "ON";
    bayMcbTag.className = "mini-badge badge-ok";
    bayWattsSub.textContent = `功率: ${sim.totalWatts} W · ${anyKmOn ? "继电吸合" : "已合闸"}`;
    labSub.textContent =
      sim.totalWatts > 0
        ? "电路运行中：可实测万用表或触发保护器件观察动作"
        : "总开关已合闸：点击前方按钮/开关或接触器顶部测试";
  } else {
    headerTag.textContent = "● 待机";
    headerTag.className = "pill-tag tag-idle";
    bayMcbTag.textContent = "OFF";
    bayMcbTag.className = "mini-badge badge-idle";
    bayWattsSub.textContent = `功率: 0 W · 电源断开`;
    labSub.textContent = "10 大实训关卡 + 22 种器件 · 切「接线」拉线 · 切「测表」测 V/Ω";
  }

  const dmmRes = measureMultimeter(appState.components, sim, appState.dmm);
  dmmReading.textContent = dmmRes.reading;
  dmmBayCard.classList.toggle("warn-lcd", !!dmmRes.warn);
  const probeLabel =
    appState.dmm.redProbe && appState.dmm.blackProbe
      ? `R:${appState.dmm.redProbe} | B:${appState.dmm.blackProbe}`
      : dmmRes.hint;
  dmmProbeInfo.textContent = dmmRes.warn ? dmmRes.hint : probeLabel;
  if (dmmRes.beep) Audio.playBeep(2400, 0.08);
}

function toggleBreakerComponent(comp) {
  comp.state.status = comp.state.status === "OFF" ? "ON" : "OFF";
  Audio.playBreakerClick();
  runSimulation();
}

function updatePointerNdc(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
}

function getDeckIntersection(clientX, clientY) {
  updatePointerNdc(clientX, clientY);
  raycaster.setFromCamera(pointerNdc, camera);
  const pt = new THREE.Vector3();
  raycaster.ray.intersectPlane(dragPlane, pt);
  return pt;
}

function handleTerminalClick(termId) {
  if (appState.mode === "probe") {
    if (appState.dmm.activeProbe === "red") {
      appState.dmm.redProbe = termId;
      appState.dmm.activeProbe = "black";
      showToast(`红表笔已接 ${termId}，请点选黑表笔端子`);
    } else {
      appState.dmm.blackProbe = termId;
      appState.dmm.activeProbe = "red";
    }
    Audio.playBeep(1600, 0.04);
    renderProbes3D();
    runSimulation();
    return;
  }

  if (!appState.pendingTerminal) {
    appState.pendingTerminal = termId;
    Audio.playBeep(1400, 0.04);
    showToast(`接线起点：${termId} → 请点击目标铜端子`);
  } else if (appState.pendingTerminal === termId) {
    appState.pendingTerminal = null;
    if (previewWireGroup) previewWireGroup.visible = false;
  } else {
    const from = appState.pendingTerminal;
    appState.pendingTerminal = null;
    if (previewWireGroup) previewWireGroup.visible = false;
    if (createWire3D(from, termId, appState.wireColor)) {
      Audio.playBeep(1800, 0.05);
      runSimulation();
    }
  }
}

function triggerControl(comp, subRole = null) {
  if (comp.type === "MCB" || comp.type === "RCD") {
    if (comp.type === "RCD" && subRole === "rcdTest") {
      if (comp.state.status === "ON") {
        comp.state.status = "TRIPPED";
        Audio.playShortSpark();
        showToast("🛡 RCD 漏电测试按钮触发跳闸保护！", "err");
        runSimulation();
      } else {
        showToast("请先合上 RCD 漏保再按 TEST 测试钮");
      }
      return;
    }
    toggleBreakerComponent(comp);
  } else if (comp.type === "FUSE") {
    comp.state.blown = !comp.state.blown;
    Audio.playBreakerClick();
    showToast(comp.state.blown ? "🔥 熔断器 FU 已熔断断开！" : "已更换新熔芯 FU");
    runSimulation();
  } else if (comp.type === "SW1") {
    comp.state.on = !comp.state.on;
    Audio.playBreakerClick();
    runSimulation();
  } else if (comp.type === "SW2") {
    comp.state.pos = comp.state.pos === "L1" ? "L2" : "L1";
    Audio.playBreakerClick();
    runSimulation();
  } else if (comp.type === "SEL3") {
    comp.state.pos = comp.state.pos === "OFF" ? "M" : comp.state.pos === "M" ? "A" : "OFF";
    Audio.playBreakerClick();
    runSimulation();
  } else if (comp.type === "ESTOP") {
    comp.state.latched = !comp.state.latched;
    Audio.playBreakerClick();
    showToast(comp.state.latched ? "🛑 急停按钮已拍下锁死！" : "急停按钮已旋钮复位");
    runSimulation();
  } else if (comp.type === "FR") {
    if (subRole === "trip") comp.state.tripped = true;
    else if (subRole === "reset") comp.state.tripped = false;
    else comp.state.tripped = !comp.state.tripped;
    Audio.playBreakerClick();
    showToast(comp.state.tripped ? "🌡 热继电器 FR 已过载脱扣！" : "热继电器 FR 已复位");
    runSimulation();
  } else if (comp.type === "SQ") {
    comp.state.triggered = !comp.state.triggered;
    Audio.playBreakerClick();
    showToast(comp.state.triggered ? "⇥ 限位开关 SQ 已触发动作！" : "限位开关 SQ 已复位");
    runSimulation();
  } else if (comp.type === "FLOAT") {
    comp.state.high = !comp.state.high;
    Audio.playBreakerClick();
    showToast(comp.state.high ? "💧 水塔满水：浮球断开抽水" : "💧 水塔缺水：浮球闭合抽水");
    runSimulation();
  } else if (comp.type === "KM") {
    comp.state.manualPressed = true;
    Audio.playRelayClack();
    runSimulation();
  } else if (comp.type === "SB_NC" || comp.type === "SB_NO") {
    comp.state.pressed = true;
    Audio.playBreakerClick();
    runSimulation();
  }
}

renderer.domElement.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  updatePointerNdc(e.clientX, e.clientY);
  raycaster.setFromCamera(pointerNdc, camera);
  const hits = raycaster.intersectObjects([...componentsLayer.children, ...wiresLayer.children], true);
  if (hits.length === 0) {
    if (appState.pendingTerminal) {
      appState.pendingTerminal = null;
      if (previewWireGroup) previewWireGroup.visible = false;
    }
    return;
  }

  let prioritized = null;
  if (appState.mode === "wire" || appState.mode === "probe") {
    prioritized =
      hits.find((h) => h.object.userData.role === "terminal") ||
      hits.find((h) => h.object.userData.role === "control");
  } else if (appState.mode === "cut") {
    prioritized =
      hits.find((h) => h.object.userData.role === "wire") ||
      hits.find((h) => h.object.userData.role === "control") ||
      hits.find((h) => h.object.userData.role === "body");
  } else {
    prioritized =
      hits.find((h) => h.object.userData.role === "control") ||
      hits.find((h) => h.object.userData.role === "body");
  }

  if (!prioritized) return;
  const ud = prioritized.object.userData;

  if (appState.mode === "cut") {
    if (ud.role === "wire") removeWireById(ud.wireId);
    else if (ud.compId) removeComponentById(ud.compId);
    return;
  }

  if (ud.role === "terminal" && (appState.mode === "wire" || appState.mode === "probe")) {
    controls.enabled = false;
    handleTerminalClick(ud.terminalId);
    return;
  }

  if (ud.role === "control") {
    controls.enabled = false;
    const comp = appState.components.find((c) => c.id === ud.compId);
    if (comp) triggerControl(comp, ud.subRole || null);
    return;
  }

  if (ud.role === "body" && appState.mode === "interact") {
    const comp = appState.components.find((c) => c.id === ud.compId);
    if (!comp) return;
    controls.enabled = false;
    const pt = getDeckIntersection(e.clientX, e.clientY);
    appState.draggingComp = {
      comp,
      offsetX: comp.x - pt.x,
      offsetZ: comp.z - pt.z,
      startClientX: e.clientX,
      startClientY: e.clientY,
      moved: false
    };
  }
});

renderer.domElement.addEventListener("pointermove", (e) => {
  if (appState.draggingComp) {
    termTooltip.style.display = "none";
    const { comp, offsetX, offsetZ, startClientX, startClientY } = appState.draggingComp;
    if (Math.hypot(e.clientX - startClientX, e.clientY - startClientY) >= 6) {
      appState.draggingComp.moved = true;
    } else {
      return;
    }
    const pt = getDeckIntersection(e.clientX, e.clientY);
    const nx = THREE.MathUtils.clamp(pt.x + offsetX, -5.0, 4.6);
    let nz = THREE.MathUtils.clamp(pt.z + offsetZ, -2.5, 2.5);
    for (const rz of RAIL_ZS) {
      if (Math.abs(nz - rz) < 0.45) nz = rz;
    }
    comp.x = nx;
    comp.z = nz;
    comp.group.position.x = nx;
    comp.group.position.z = nz;

    for (const w of appState.wires) {
      if (w.from.startsWith(comp.id + ":") || w.to.startsWith(comp.id + ":")) {
        rebuildWireGeometry(w);
      }
    }
    renderProbes3D();
    return;
  }

  updatePointerNdc(e.clientX, e.clientY);
  raycaster.setFromCamera(pointerNdc, camera);
  const hits = raycaster.intersectObjects(componentsLayer.children, true);
  const canPickTerminal = appState.mode === "wire" || appState.mode === "probe";
  const termHit = canPickTerminal ? hits.find((h) => h.object.userData.role === "terminal") : null;
  const ctrlHit = !termHit ? hits.find((h) => h.object.userData.role === "control") : null;

  if (termHit) {
    const tid = termHit.object.userData.terminalId;
    appState.hoveredTerminal = tid;
    renderer.domElement.style.cursor = "pointer";
    const sim = appState.lastSim;
    let pot = "悬空";
    if (sim && sim.anyMcbOn) {
      if (sim.liveSet.has(tid)) pot = "⚡ 220V (L)";
      else if (sim.neutralSet.has(tid)) pot = "0V (N)";
    } else if (tid.endsWith(":L")) pot = "⚡ 进线 220V";
    else if (tid.endsWith(":N")) pot = "0V (N)";

    termTooltip.textContent =
      appState.mode === "probe"
        ? `测表点 ${tid} · ${pot}`
        : appState.pendingTerminal
        ? `连线至 ${tid} · ${pot}`
        : `${tid} · ${pot}`;
    termTooltip.style.left = `${e.clientX}px`;
    termTooltip.style.top = `${e.clientY}px`;
    termTooltip.style.display = "block";
  } else if (ctrlHit) {
    appState.hoveredTerminal = null;
    renderer.domElement.style.cursor = "pointer";
    const c = appState.components.find((comp) => comp.id === ctrlHit.object.userData.compId);
    let hintText = "";
    if (c && c.type === "MCB") hintText = c.state.status === "ON" ? "2P 断路器（点击断开）" : "2P 断路器（点击合闸）";
    else if (c && c.type === "RCD") hintText = ctrlHit.object.userData.subRole === "rcdTest" ? "漏保 TEST（点击模拟漏电跳闸）" : "漏电保护器 RCD（点击合/分闸）";
    else if (c && c.type === "FUSE") hintText = c.state.blown ? "熔断器（点击更换熔芯）" : "熔断器（点击模拟烧断）";
    else if (c && c.type === "KM") hintText = "交流接触器（按住手动吸合测试）";
    else if (c && c.type === "FR") hintText = "热继电器 FR（点击红脱扣 / 蓝复位）";
    else if (c && c.type === "SQ") hintText = "行程限位 SQ（点击切换触碰状态）";
    else if (c && c.type === "FLOAT") hintText = "浮球液位开关（点击切换缺水/满水）";
    else if (c && c.type === "SEL3") hintText = "三档旋钮（点击切换 手动/停止/自动）";
    else if (c && c.type === "ESTOP") hintText = c.state.latched ? "急停按钮（点击复位）" : "急停按钮（点击拍下锁死）";

    if (hintText) {
      termTooltip.textContent = hintText;
      termTooltip.style.left = `${e.clientX}px`;
      termTooltip.style.top = `${e.clientY}px`;
      termTooltip.style.display = "block";
    } else {
      termTooltip.style.display = "none";
    }
  } else {
    appState.hoveredTerminal = null;
    termTooltip.style.display = "none";
    renderer.domElement.style.cursor = "default";
  }

  if (appState.pendingTerminal) {
    const p1 = getTerminalWorldPos(appState.pendingTerminal);
    const p2 = termHit
      ? getTerminalWorldPos(termHit.object.userData.terminalId)
      : getDeckIntersection(e.clientX, e.clientY);
    const curve = buildArchWireCurve(p1, p2);
    if (!previewWireGroup) {
      previewWireGroup = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 20, 0.04, 8, false),
        new THREE.MeshBasicMaterial({ color: 0xf4c542 })
      );
      scene.add(previewWireGroup);
    } else {
      previewWireGroup.geometry.dispose();
      previewWireGroup.geometry = new THREE.TubeGeometry(curve, 20, 0.04, 8, false);
      previewWireGroup.visible = true;
    }
  }
});

window.addEventListener("pointerup", () => {
  controls.enabled = true;
  if (appState.draggingComp) {
    const { comp, moved } = appState.draggingComp;
    appState.draggingComp = null;
    if (!moved) {
      if (["MCB", "RCD", "FUSE", "SW1", "SW2", "SEL3", "ESTOP", "SQ", "FLOAT"].includes(comp.type)) {
        triggerControl(comp);
      }
    }
  }
  let released = false;
  for (const c of appState.components) {
    if ((c.type === "SB_NC" || c.type === "SB_NO") && c.state.pressed) {
      c.state.pressed = false;
      released = true;
    }
    if (c.type === "KM" && c.state.manualPressed) {
      c.state.manualPressed = false;
      released = true;
    }
  }
  if (released) runSimulation();
});

bayMcbTag.addEventListener("click", () => {
  const brk = appState.components.find((c) => c.type === "MCB" || c.type === "RCD");
  if (brk) toggleBreakerComponent(brk);
});

btnDmmMode.addEventListener("click", () => {
  appState.dmm.mode = appState.dmm.mode === "VAC" ? "OHM" : "VAC";
  btnDmmMode.textContent = appState.dmm.mode === "VAC" ? "V~" : "Ω";
  if (appState.mode !== "probe") setMode("probe");
  runSimulation();
});

btnClearProbes.addEventListener("click", () => {
  appState.dmm.redProbe = null;
  appState.dmm.blackProbe = null;
  renderProbes3D();
  runSimulation();
});

renderer.domElement.addEventListener("contextmenu", (e) => {
  updatePointerNdc(e.clientX, e.clientY);
  raycaster.setFromCamera(pointerNdc, camera);
  const hits = raycaster.intersectObjects(wiresLayer.children, false);
  if (hits.length > 0 && hits[0].object.userData.role === "wire") {
    e.preventDefault();
    removeWireById(hits[0].object.userData.wireId);
  }
});

function setMode(mode) {
  appState.mode = mode;
  document.querySelectorAll("#modeGroup .dock-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
  if (mode !== "wire") {
    appState.pendingTerminal = null;
    if (previewWireGroup) previewWireGroup.visible = false;
  }
}

document.querySelectorAll("#modeGroup .dock-btn").forEach((btn) => {
  btn.addEventListener("click", () => setMode(btn.dataset.mode));
});

document.querySelectorAll("#colorDots .c-dot").forEach((dot) => {
  dot.addEventListener("click", () => {
    appState.wireColor = dot.dataset.color;
    document.querySelectorAll("#colorDots .c-dot").forEach((d) => d.classList.toggle("active", d === dot));
  });
});

// 4-tab Component Palette Switching
document.querySelectorAll("#paletteTabs .ptab").forEach((tab) => {
  tab.addEventListener("click", () => {
    const cat = tab.dataset.cat;
    document.querySelectorAll("#paletteTabs .ptab").forEach((t) => t.classList.toggle("active", t === tab));
    document.querySelectorAll("[data-cat-panel]").forEach((p) => {
      p.style.display = p.dataset.catPanel === cat ? "flex" : "none";
    });
  });
});

function spawnComponentSmart(type, targetX = null, targetZ = null) {
  const def = COMP_DEFS[type];
  let x = targetX;
  let z = targetZ;

  if (x === null || z === null) {
    let candidates = [];
    if (def.zone === "power") {
      z = RAIL_ZS[0];
      candidates = [-4.55, -2.8, -1.0, -3.65];
    } else if (def.zone === "load") {
      z = RAIL_ZS[0];
      candidates = [-0.75, 1.05, 2.55, 4.15, 0.1];
    } else {
      z = RAIL_ZS[1];
      candidates = [-3.4, -1.45, 1.15, 3.1, 0];
    }
    const freeX = candidates.find(
      (cx) => !appState.components.some((c) => Math.abs(c.x - cx) < 1.15 && Math.abs(c.z - z) < 0.8)
    );
    x = freeX !== undefined ? freeX : candidates[appState.components.length % candidates.length];
  } else {
    for (const rz of RAIL_ZS) {
      if (Math.abs(z - rz) < 0.65) z = rz;
    }
  }

  const comp = buildComponent3D(type, null, x, z);
  Audio.playBeep(1100, 0.05);
  showToast(`已添加「${def.name}」至实验台，可左键自由拖动`);
  runSimulation();
  return comp;
}

document.querySelectorAll(".palette-item").forEach((item) => {
  item.addEventListener("click", () => spawnComponentSmart(item.dataset.type));
  item.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/plain", item.dataset.type));
});

renderer.domElement.addEventListener("dragover", (e) => e.preventDefault());
renderer.domElement.addEventListener("drop", (e) => {
  e.preventDefault();
  const type = e.dataTransfer.getData("text/plain");
  if (!COMP_DEFS[type]) return;
  const pt = getDeckIntersection(e.clientX, e.clientY);
  spawnComponentSmart(
    type,
    THREE.MathUtils.clamp(pt.x, -4.8, 4.4),
    THREE.MathUtils.clamp(pt.z, -2.3, 2.3)
  );
});

// Lab Board Modal Controls & Category Filtering
function openLabModal() {
  renderLabBoard();
  labModal.style.display = "grid";
}

function closeLabModal() {
  labModal.style.display = "none";
}

btnOpenLabs.addEventListener("click", openLabModal);
btnCloseLabs.addEventListener("click", closeLabModal);
labModal.addEventListener("click", (e) => {
  if (e.target === labModal) closeLabModal();
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (labModal.style.display !== "none") closeLabModal();
    if (appState.pendingTerminal) {
      appState.pendingTerminal = null;
      if (previewWireGroup) previewWireGroup.visible = false;
    }
  }
});

document.querySelectorAll("#labFilterBar .lfilter").forEach((btn) => {
  btn.addEventListener("click", () => {
    appState.labFilter = btn.dataset.filter;
    document.querySelectorAll("#labFilterBar .lfilter").forEach((b) => b.classList.toggle("active", b === btn));
    renderLabBoard();
  });
});

btnResetCam.addEventListener("click", () => {
  camera.position.copy(DEFAULT_CAM_POS);
  camera.zoom = 1;
  camera.updateProjectionMatrix();
  controls.target.copy(DEFAULT_TARGET);
  controls.update();
});

btnMute.addEventListener("click", () => {
  const m = Audio.setMuted(!Audio.isMuted());
  btnMute.textContent = m ? "🔇" : "🔊";
});

btnDemoShort.addEventListener("click", () => {
  let brk = appState.components.find((c) => c.type === "MCB" || c.type === "RCD");
  let pwr = appState.components.find((c) => c.type === "PWR");
  if (!pwr) pwr = spawnComponentSmart("PWR", -4.15, RAIL_ZS[0]);
  if (!brk) brk = spawnComponentSmart("MCB", -2.2, RAIL_ZS[0]);
  createWire3D(`${pwr.id}:L`, `${brk.id}:L_IN`, "live");
  createWire3D(`${pwr.id}:N`, `${brk.id}:N_IN`, "neutral");
  createWire3D(`${brk.id}:L_OUT`, `${brk.id}:N_OUT`, "live");
  brk.state.status = "ON";
  runSimulation();
});

function handleViewportResize() {
  const w = viewport.clientWidth || window.innerWidth;
  const h = viewport.clientHeight || window.innerHeight;
  const asp = w / h;
  camera.left = (-FRUSTUM_H * asp) / 2;
  camera.right = (FRUSTUM_H * asp) / 2;
  camera.top = FRUSTUM_H / 2;
  camera.bottom = -FRUSTUM_H / 2;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  labelRenderer.setSize(w, h);
}

window.addEventListener("resize", handleViewportResize);
if (typeof ResizeObserver !== "undefined") {
  new ResizeObserver(handleViewportResize).observe(viewport);
}
handleViewportResize();

const clock = new THREE.Clock();
let lastBuzzerAt = 0;
let lastSmokeAt = 0;
let lastStallBuzzAt = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;

  const wireMode = appState.mode === "wire";
  const probeMode = appState.mode === "probe";
  const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5.2);
  for (const c of appState.components) {
    for (const [tid, tm] of Object.entries(c.terminals)) {
      const fullId = nodeKey(c.id, tid);
      const isPending = appState.pendingTerminal === fullId;
      const isHover = appState.hoveredTerminal === fullId;
      if (isPending) {
        tm.haloMat.color.setHex(0xf4c542);
        tm.haloMat.opacity = 0.95;
        tm.halo.scale.setScalar(1.3);
      } else if (isHover) {
        tm.haloMat.color.setHex(0x4a76d4);
        tm.haloMat.opacity = 0.95;
        tm.halo.scale.setScalar(1.32);
      } else if (wireMode || probeMode) {
        tm.haloMat.color.setHex(probeMode ? 0xe85d52 : 0x4a76d4);
        tm.haloMat.opacity = 0.4 + pulse * 0.45;
        tm.halo.scale.setScalar(1.06 + pulse * 0.14);
      } else {
        tm.haloMat.color.setHex(0x1a1d24);
        tm.haloMat.opacity = 0.22;
        tm.halo.scale.setScalar(1.0);
      }
    }
  }

  let ktTriggered = false;
  for (const c of appState.components) {
    if (c.type === "KT" && c.state.coilOn && !c.state.timedOut) {
      c.state.elapsed += dt;
      if (c.state.elapsed >= c.state.delaySec) {
        c.state.timedOut = true;
        ktTriggered = true;
        Audio.playRelayClack();
        showToast("⏱ 延时继电器 KT 计时到达，67-68 触点闭合！");
      } else {
        const rem = Math.max(0, c.state.delaySec - c.state.elapsed).toFixed(1);
        c.handles.badge.element.textContent = `⏱ ${rem}s`;
      }
    }
  }
  if (ktTriggered) runSimulation();

  // Bidirectional motor inertia, spin & phase-conflict burnout vibration
  const sim = appState.lastSim;
  let displayRpm = 0;
  let buzzerActive = false;
  let conflictMotor = null;
  for (const c of appState.components) {
    if (c.type === "MOTOR") {
      const dir = sim && sim.motorDirs ? sim.motorDirs[c.id] : "STOP";
      if (dir === "CONFLICT") {
        conflictMotor = c;
        c.group.position.x = c.x + Math.sin(elapsed * 65) * 0.055;
        c.group.position.z = c.z + Math.cos(elapsed * 55) * 0.035;
      } else {
        c.group.position.x = c.x;
        c.group.position.z = c.z;
      }
      const targetRpm = dir === "FWD" ? 1450 : dir === "REV" ? -1450 : 0;
      const accel = targetRpm !== 0 ? 1900 : 800;
      if (Math.abs(targetRpm - c.handles.rpm) < accel * dt) c.handles.rpm = targetRpm;
      else c.handles.rpm += Math.sign(targetRpm - c.handles.rpm) * accel * dt;

      if (Math.abs(c.handles.rpm) > 1) {
        c.handles.rotor.rotation.z -= c.handles.rpm * 0.015 * dt;
      }
      displayRpm = c.handles.rpm;
    } else if (c.type === "BUZZER" && sim && sim.loads && sim.loads[c.id]) {
      buzzerActive = true;
    }
  }
  if (buzzerActive && elapsed - lastBuzzerAt > 0.65) {
    lastBuzzerAt = elapsed;
    Audio.playBeep(920, 0.12);
  }
  if (conflictMotor && elapsed - lastStallBuzzAt > 0.28) {
    lastStallBuzzAt = elapsed;
    Audio.playMotorStallBuzz();
    const mPos = new THREE.Vector3();
    conflictMotor.body.getWorldPosition(mPos);
    spawnSmokePuff(mPos, 0.95);
  }
  if (sim && sim.unprotectedShort && elapsed - lastSmokeAt > 0.22) {
    lastSmokeAt = elapsed;
    const pwr = appState.components.find((c) => c.type === "PWR") || appState.components[0];
    if (pwr) {
      const pPos = new THREE.Vector3();
      pwr.body.getWorldPosition(pPos);
      spawnSmokePuff(pPos, 1.15);
    }
  }

  bayRpm.textContent = `${Math.round(displayRpm)} RPM`;
  bayRpmBar.style.width = `${Math.min(100, (Math.abs(displayRpm) / 1450) * 100)}%`;

  for (const w of appState.wires) {
    if (w.curve && w.flowBeads[0] && w.flowBeads[0].mesh.visible) {
      for (const b of w.flowBeads) {
        const t = (elapsed * 0.75 + b.offset) % 1;
        b.mesh.position.copy(w.curve.getPointAt(t));
      }
    }
  }

  // Bouncing sparks
  for (let i = sparkParticles.length - 1; i >= 0; i--) {
    const sp = sparkParticles[i];
    sp.life -= dt;
    sp.vel.y -= 18 * dt;
    sp.mesh.position.addScaledVector(sp.vel, dt);
    if (sp.mesh.position.y < DECK_TOP_Y + 0.06) {
      sp.mesh.position.y = DECK_TOP_Y + 0.06;
      sp.vel.y = Math.abs(sp.vel.y) * 0.45;
      sp.vel.x *= 0.8;
      sp.vel.z *= 0.8;
    }
    sp.mesh.scale.setScalar(Math.max(0.01, sp.life * 1.6));
    if (sp.life <= 0) {
      sparksLayer.remove(sp.mesh);
      sparkParticles.splice(i, 1);
    }
  }

  // Rising ink-outlined cartoon smoke puffs
  for (let i = smokeParticles.length - 1; i >= 0; i--) {
    const sm = smokeParticles[i];
    sm.life -= dt;
    sm.mesh.position.addScaledVector(sm.vel, dt);
    const prog = 1 - sm.life / sm.maxLife;
    sm.mesh.scale.setScalar(1 + prog * 1.9);
    sm.mesh.material.opacity = Math.max(0, (sm.life / sm.maxLife) * 0.88);
    if (sm.life <= 0) {
      sparksLayer.remove(sm.mesh);
      smokeParticles.splice(i, 1);
    }
  }

  // Expanding toon blast fireballs & shockwaves
  for (let i = blastWaves.length - 1; i >= 0; i--) {
    const bw = blastWaves[i];
    bw.life -= dt;
    const prog = 1 - bw.life / bw.maxLife;
    const s = 1 + prog * bw.grow;
    bw.mesh.scale.set(s, bw.flat ? s : s, s);
    bw.mesh.material.opacity = Math.max(0, (bw.life / bw.maxLife) * 0.92);
    if (bw.life <= 0) {
      sparksLayer.remove(bw.mesh);
      blastWaves.splice(i, 1);
    }
  }

  controls.update();
  if (cameraShake > 0.004) {
    const sx = (Math.random() - 0.5) * cameraShake;
    const sy = (Math.random() - 0.5) * cameraShake;
    camera.position.x += sx;
    camera.position.y += sy;
    renderer.render(scene, camera);
    camera.position.x -= sx;
    camera.position.y -= sy;
    cameraShake *= 0.84;
  } else {
    cameraShake = 0;
    renderer.render(scene, camera);
  }
  labelRenderer.render(scene, camera);
}

loadPreset("motor-selflock");
animate();
