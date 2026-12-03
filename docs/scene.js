// 3D network scene: a processor at the core, wired to network devices,
// with light pulses flowing out from the core along every cable.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/CSS2DRenderer.js';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const ACCENT = 0x0ea5e9;
const WIRE = 0x0f1d33; // blue-black cables
const BG = 0xf5faff;
// Bloom only picks up colours brighter than 1.0, so lit white surfaces don't glow
// but these "HDR" colours (pulses, LEDs, rings) do.
const hdr = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

// ---------- small helpers ----------
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.05, ...o });
const glow = (color, i = 1) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: i });

const M = {
  white: std(0xf8fafc, { roughness: 0.4 }),
  shell: std(0xe8eef5),
  dark: std(0x1e293b, { roughness: 0.6 }),
  slate: std(0x334155, { roughness: 0.4, metalness: 0.25 }),
  orange: std(0xf97316, { roughness: 0.45 }),
  port: std(0x0f172a, { roughness: 0.8 }),
  led: glow(0x22c55e, 1.5),
  ledBlue: glow(0x38bdf8, 1.8),
  // translucent cloud: solid-ish where it faces you, fading out towards its edges
  cloud: new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying float vFacing;
      varying float vUp;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * normal);
        vFacing = dot(n, normalize(-mv.xyz));
        vUp = n.y;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying float vFacing;
      varying float vUp;
      void main() {
        float f = clamp(vFacing, 0.0, 1.0);
        vec3 color = mix(vec3(0.55, 0.76, 0.95), vec3(0.93, 0.97, 1.0), f); // light-blue rim, near-white centre
        color *= 0.88 + 0.12 * vUp; // a touch darker underneath for volume
        gl_FragColor = vec4(color, smoothstep(0.0, 0.7, f) * 0.85);
        #include <colorspace_fragment>
      }`,
  }),
};

function tex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Rasterise an SVG at 256px so small icons stay sharp in 3D.
function svgTexture(src) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const img = new Image();
  img.onload = () => { c.getContext('2d').drawImage(img, 0, 0, 256, 256); t.needsUpdate = true; };
  img.src = src;
  return t;
}

// A transparent plane with a brand logo (SVG icon + optional name, or name only).
function logoPlane(src, color, text, w, d) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (!src) {
    // text-only wordmark (no open icon available, e.g. Aruba)
    const x = c.getContext('2d');
    x.fillStyle = color;
    x.font = '800 120px Inter, Arial, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(text, 256, 132, 470);
  } else fetch(src).then((r) => r.text()).then((svg) => {
    const img = new Image();
    img.onload = () => {
      const x = c.getContext('2d');
      if (text) {
        x.drawImage(img, 44, 58, 140, 140);
        x.fillStyle = color;
        x.font = '800 70px Inter, Arial, sans-serif';
        x.textBaseline = 'middle';
        x.fillText(text, 204, 132, 280);
      } else {
        x.drawImage(img, 156, 28, 200, 200);
      }
      t.needsUpdate = true;
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', `<svg fill="${color}" `));
  });
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -4 })
  );
}

// Logo floating flat (parallel) just above a device's top, like a sticker.
function sticker(src, color, text, w, d, y) {
  const m = logoPlane(src, color, text, w, d);
  m.rotation.x = -Math.PI / 2;
  m.position.y = y + 0.02; // almost flush with the top, polygonOffset prevents flicker
  m.userData.lift = d / 3; // keeps the device label clear of the sticker
  return m;
}

// Logo printed on the front face of a device.
function badge(src, color, text, w, d, y, z) {
  const m = logoPlane(src, color, text, w, d);
  m.position.set(0, y, z);
  return m;
}

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
const rbox = (w, h, d, mat, x, y, z, r = 0.06) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z);
const box = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);

// A row of identical small boxes (ports, LEDs) in one draw call.
function row(geo, mat, n, x0, dx, y, z) {
  const im = new THREE.InstancedMesh(geo, mat, n);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) im.setMatrixAt(i, m4.makeTranslation(x0 + i * dx, y, z));
  return im;
}

// ---------- device models ----------
// soft glowing ring on the floor under the centre device
function floorRing(g, r) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(r, r + 0.3, 96),
    new THREE.MeshBasicMaterial({ color: hdr(0x38bdf8, 1.5), transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  g.add(ring);
  g.userData.ring = ring;
}

function makeRack() {
  const g = new THREE.Group();
  g.add(rbox(1.9, 3.4, 1.7, M.dark, 0, 1.7, 0, 0.05)); // cabinet
  const led = new THREE.BoxGeometry(0.05, 0.05, 0.02);
  const vent = new THREE.BoxGeometry(0.16, 0.03, 0.02);
  for (let i = 0; i < 7; i++) {
    const y = 0.85 + i * 0.36;
    g.add(box(1.6, 0.28, 0.04, M.shell, 0, y, 0.86)); // one server unit
    g.add(row(led, i % 3 ? M.led : M.ledBlue, 3, 0.5, 0.1, y, 0.89));
    g.add(row(vent, M.port, 4, -0.65, 0.2, y, 0.89));
  }
  // simple 1U patch panel at the bottom of the rack
  g.add(box(1.6, 0.22, 0.04, M.slate, 0, 0.4, 0.86));
  g.add(row(new THREE.BoxGeometry(0.09, 0.07, 0.02), M.shell, 12, -0.66, 0.12, 0.4, 0.89));
  g.add(box(1.92, 0.05, 0.06, M.ledBlue, 0, 3.4, 0.83)); // glowing top front edge
  g.add(sticker('logos/dell.svg', '#7DD3FC', null, 1.6, 0.8, 3.45));
  return g;
}

function makeRouter() {
  const g = new THREE.Group();
  g.add(rbox(3, 0.55, 1.7, M.slate, 0, 0.3, 0));
  g.add(box(2.6, 0.04, 0.02, M.ledBlue, 0, 0.5, 0.86)); // accent stripe
  g.add(row(new THREE.BoxGeometry(0.2, 0.14, 0.04), M.port, 8, -1.05, 0.26, 0.28, 0.85));
  g.add(row(new THREE.SphereGeometry(0.035, 8, 8), M.led, 4, 0.95, 0.12, 0.28, 0.86));
  for (const x of [-1.1, 1.1]) {
    const a = mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.5, 12), M.dark, x, 1.25, -0.7);
    a.rotation.z = x < 0 ? 0.18 : -0.18;
    g.add(a);
  }
  g.add(sticker('logos/cisco.svg', '#7DD3FC', 'CISCO', 2.4, 1.2, 0.575));
  return g;
}

function makeFirewall() {
  const g = new THREE.Group();
  g.add(rbox(2.6, 0.75, 1.6, M.white, 0, 0.38, 0));
  g.add(box(2.62, 0.12, 1.62, M.orange, 0, 0.12, 0));
  g.add(row(new THREE.BoxGeometry(0.18, 0.14, 0.04), M.port, 6, -1.0, 0.25, 0.45, 0.81));
  g.add(row(new THREE.SphereGeometry(0.035, 8, 8), M.led, 3, 0.75, 0.13, 0.45, 0.82));
  g.add(sticker('logos/paloaltonetworks.svg', '#FA582D', 'paloalto', 2.4, 1.2, 0.755));
  return g;
}

function makeSwitch() {
  const g = new THREE.Group();
  const port = new THREE.BoxGeometry(0.17, 0.1, 0.04);
  for (const y of [0, 0.36]) { // two stacked Cisco L3 switches
    g.add(rbox(3.8, 0.34, 1.3, M.white, 0, y + 0.17, 0));
    g.add(row(port, M.port, 12, -1.6, 0.25, y + 0.22, 0.65));
    g.add(row(port, M.port, 12, -1.6, 0.25, y + 0.1, 0.65));
    g.add(row(new THREE.BoxGeometry(0.06, 0.03, 0.02), M.led, 12, -1.6, 0.25, y + 0.3, 0.66));
  }
  g.add(sticker('logos/cisco.svg', '#049FD9', 'CISCO', 2.4, 1.2, 0.7));
  floorRing(g, 2.4);
  return g;
}

function makeAP() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.5, 16), M.shell, 0, 0.25, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.16, 48), M.white, 0, 0.58, 0));
  const ring = mesh(new THREE.TorusGeometry(0.45, 0.03, 8, 48), glow(0x38bdf8, 1.8), 0, 0.665, 0);
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  g.userData.pulse = ring.material;
  g.add(sticker(null, '#FF8300', 'aruba', 1.6, 0.8, 0.66));
  return g;
}

function makeNAS() {
  const g = new THREE.Group();
  g.add(rbox(1.3, 1.5, 1.5, M.slate, 0, 0.75, 0));
  for (let i = 0; i < 4; i++) {
    const x = -0.42 + i * 0.28;
    g.add(box(0.22, 1.1, 0.04, M.shell, x, 0.72, 0.76));
    g.add(box(0.06, 0.06, 0.02, M.led, x, 1.18, 0.79));
  }
  return g;
}

const screenTex = tex(512, 296, (c, w, h) => {
  const gr = c.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, '#e0f2fe'); gr.addColorStop(1, '#bae6fd');
  c.fillStyle = gr; c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffffff';
  c.fillRect(40, 36, 260, 170);
  c.fillStyle = '#0ea5e9';
  c.fillRect(40, 36, 260, 22);
  c.fillStyle = '#cbd5e1';
  for (let i = 0; i < 5; i++) c.fillRect(56, 76 + i * 22, 180 - i * 18, 10);
  c.fillStyle = '#ffffffcc';
  c.fillRect(320, 80, 150, 120);
  c.fillStyle = '#0369a1';
  c.fillRect(0, h - 26, w, 26);
});

function makePC() {
  const g = new THREE.Group();
  g.add(rbox(1.8, 1.1, 0.09, M.dark, 0, 1.25, 0, 0.03));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.96), new THREE.MeshBasicMaterial({ map: screenTex }));
  screen.position.set(0, 1.25, 0.05);
  g.add(screen);
  g.add(box(0.12, 0.55, 0.08, M.shell, 0, 0.45, -0.06));
  g.add(rbox(0.7, 0.06, 0.45, M.shell, 0, 0.03, -0.05, 0.02));
  g.add(rbox(1.3, 0.05, 0.42, M.white, 0, 0.03, 0.6, 0.02));
  return g;
}

const windowsTex = tex(256, 256, (c) => {
  c.fillStyle = '#0078D4';
  for (const [x, y] of [[28, 28], [134, 28], [28, 134], [134, 134]]) c.fillRect(x, y, 94, 94);
});

function makeWinServer() {
  const g = makePC();
  g.add(rbox(0.6, 1.3, 1.2, M.white, 1.35, 0.65, -0.1)); // server tower
  g.add(box(0.04, 0.04, 0.02, M.ledBlue, 1.35, 1.15, 0.51));
  // Windows logo on a transparent plane right on the monitor screen
  const logo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 0.75),
    new THREE.MeshBasicMaterial({ map: windowsTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })
  );
  logo.position.set(0, 1.25, 0.06); // almost flush with the screen (screen is at z 0.05)
  g.add(logo);
  return g;
}

function makeNVR() {
  const g = new THREE.Group();
  g.add(rbox(1.7, 0.32, 1.3, M.dark, 0, 0.16, 0));
  g.add(row(new THREE.BoxGeometry(0.06, 0.03, 0.02), M.led, 4, -0.7, 0.12, 0.2, 0.66));
  g.add(box(0.5, 0.06, 0.02, M.ledBlue, 0.45, 0.2, 0.66));
  return g;
}

function makeCamera() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.8, 12), M.slate, 0, 0.9, 0)); // pole
  g.add(box(0.12, 0.12, 0.4, M.shell, 0, 1.82, 0.15)); // arm
  const head = new THREE.Group();
  head.position.set(0, 1.95, 0.45);
  head.rotation.x = 0.35; // tilted down
  const body = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.75, 24), M.white);
  body.rotation.x = Math.PI / 2;
  head.add(body);
  head.add(box(0.46, 0.04, 0.85, M.white, 0, 0.22, 0.05)); // sun hood
  const lens = mesh(new THREE.CircleGeometry(0.14, 24), M.port, 0, 0, 0.38);
  head.add(lens);
  head.add(mesh(new THREE.TorusGeometry(0.15, 0.015, 6, 24), glow(0xef4444, 1.6), 0, 0, 0.38));
  g.add(head);
  return g;
}

function makePhone() {
  const g = new THREE.Group();
  const body = rbox(1.0, 0.22, 0.8, M.dark, 0, 0.2, 0, 0.05);
  body.rotation.x = -0.25; // desk phones lean back
  g.add(body);
  g.add(rbox(0.22, 0.14, 0.75, M.slate, -0.38, 0.38, -0.02, 0.06)); // handset
  const screen = box(0.4, 0.02, 0.2, M.ledBlue, 0.12, 0.33, -0.18);
  screen.rotation.x = -0.25;
  g.add(screen);
  const keys = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.03, 0.07), M.shell, 12);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 12; i++) keys.setMatrixAt(i, m4.makeTranslation(0.02 + (i % 3) * 0.11, 0.3 - Math.floor(i / 3) * 0.025, -0.02 + Math.floor(i / 3) * 0.1));
  g.add(keys);
  return g;
}

// Translucent puffy cloud built from overlapping spheres.
function puffs(g, list) {
  const s = new THREE.SphereGeometry(1, 32, 24);
  for (const [x, y, z, r] of list) {
    const m = mesh(s, M.cloud, x, y, z);
    m.castShadow = false; // a see-through cloud shouldn't drop a solid shadow
    m.scale.setScalar(r);
    g.add(m);
  }
}

// The public cloud (AWS and Azure badges that always face the camera).
function makeCloud() {
  const g = new THREE.Group();
  puffs(g, [[0, 0, 0, 1], [-1, -0.25, 0.1, 0.72], [1.05, -0.2, 0, 0.78], [0.45, 0.45, -0.2, 0.7], [-0.5, 0.3, -0.3, 0.6]]);
  for (const [src, x] of [['logos/aws.svg', -0.63], ['logos/azure.svg', 0.63]]) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: svgTexture(src) }));
    sprite.position.set(x, -0.15, 1.15);
    sprite.scale.setScalar(0.95);
    g.add(sprite);
  }
  return g;
}

// On-site IP-PBX box that routes office calls.
function makePBX() {
  const g = new THREE.Group();
  g.add(rbox(1.5, 1.0, 1.0, M.white, 0, 0.5, 0));
  const port = new THREE.BoxGeometry(0.13, 0.09, 0.04);
  for (const y of [0.62, 0.48, 0.34]) g.add(row(port, M.port, 8, -0.53, 0.15, y, 0.5));
  g.add(row(new THREE.BoxGeometry(0.05, 0.05, 0.02), M.led, 3, -0.53, 0.12, 0.84, 0.51));
  g.add(sticker(null, '#486AAE', 'TATA', 1.4, 0.7, 1.0));
  return g;
}

// An internet provider: a small translucent cloud with the provider's name.
function makeISP(name, color) {
  const g = new THREE.Group();
  puffs(g, [[0, 0, 0, 0.75], [-0.75, -0.2, 0.1, 0.55], [0.8, -0.15, 0, 0.6], [0.3, 0.35, -0.2, 0.5]]);
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: logoPlane(null, color, name, 1, 1).material.map }));
  tag.position.set(0, -0.1, 0.9);
  tag.scale.set(1.6, 0.8, 1);
  g.add(tag);
  return g;
}
const makeAirtel = () => makeISP('airtel', '#E40000');
const makeJio = () => makeISP('Jio', '#0F3CC9');

// ---------- layout ----------
// Internet comes in from two ISPs, through the router and firewall, into the L3 switches,
// which fan out to everything on the LAN.
const LAYOUT = [
  { key: 'cloud', make: makeCloud, pos: [0, 5.2, -14], label: 'Cloud' },
  { key: 'airtel', id: 'isp', make: makeAirtel, pos: [-4, 3.6, -12], label: 'Airtel ISP' },
  { key: 'jio', id: 'isp', make: makeJio, pos: [4, 3.6, -12], label: 'Jio ISP' },
  { key: 'router', make: makeRouter, pos: [0, 0, -8], label: 'Router' },
  { key: 'firewall', make: makeFirewall, pos: [0, 0, -3.4], label: 'Firewall' },
  { key: 'switch', make: makeSwitch, pos: [0, 0, 1.2], label: 'Cisco L3 Switches' },
  // downstream devices sit in an even arc in front of the switches, left to right
  { key: 'core', make: makeRack, pos: [-8.5, 0, 0], rot: 0.9, label: 'Data Center' },
  { key: 'nas', make: makeNAS, pos: [-7.4, 0, 4.3], rot: 0.7, label: 'NAS Storage' },
  { key: 'nvr', make: makeNVR, pos: [-3.6, 0, 6.2], rot: 0.4, label: 'NVR' },
  { key: 'camera', make: makeCamera, pos: [-5.4, 0, 9.4], rot: 0.4, label: 'CCTV Camera' },
  { key: 'winserver', make: makeWinServer, pos: [-0.4, 0, 8.8], label: 'Windows Server' },
  { key: 'pc1', id: 'pc', make: makePC, pos: [3.2, 0, 8.1], rot: -0.3, label: 'Workstations' },
  { key: 'pc2', id: 'pc', make: makePC, pos: [5.4, 0, 6.9], rot: -0.5 },
  { key: 'phone', make: makePhone, pos: [7.6, 0, 4.4], rot: -0.8, label: 'IP Telephone' },
  { key: 'pbx', make: makePBX, pos: [8.6, 0, 0.4], rot: -1.2, label: 'Tata IP-PBX' },
  { key: 'ap', make: makeAP, pos: [7.2, 0, -3.6], label: 'Wi-Fi AP' },
];
// [from, to]; light flows from `from` to `to`.
const LINKS = [
  ['cloud', 'airtel'], ['cloud', 'jio'],
  ['airtel', 'router'], ['jio', 'router'], ['router', 'firewall'], ['firewall', 'switch'],
  ['switch', 'core'], ['switch', 'winserver'], ['switch', 'nas'], ['switch', 'nvr'], ['nvr', 'camera'],
  ['switch', 'pc1'], ['switch', 'pc2'], ['switch', 'ap'], ['switch', 'pbx'], ['pbx', 'phone'],
];

function groundTexture() {
  return tex(1024, 1024, (c, w) => {
    c.strokeStyle = 'rgba(14,165,233,0.16)';
    c.lineWidth = 2;
    for (let i = 0; i <= w; i += 32) {
      c.beginPath(); c.moveTo(i, 0); c.lineTo(i, w); c.stroke();
      c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke();
    }
    // fade the grid out towards the edge
    c.globalCompositeOperation = 'destination-in';
    const g = c.createRadialGradient(w / 2, w / 2, w * 0.1, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, w);
  });
}

// ---------- scene ----------
export function createScene(container, { onSelect }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const labels = new CSS2DRenderer();
  Object.assign(labels.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
  container.appendChild(labels.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);

  // bloom: only HDR colours (> 1.0) glow
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.3, 1.05);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, {
    enableDamping: true, dampingFactor: 0.06, enablePan: false,
    minPolarAngle: 0.35, maxPolarAngle: 1.2, autoRotateSpeed: 0.5,
  });
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  controls.autoRotate = !reduceMotion;
  controls.target.set(0, 1.4, -0.5);

  // lights
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdbeafe, 1.25));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(6, 14, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 });
  sun.shadow.radius = 6;
  scene.add(sun);

  // floor: faded grid + soft shadows
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), new THREE.MeshBasicMaterial({ map: groundTexture(), transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.08 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.001;
  shadow.receiveShadow = true;
  scene.add(shadow);

  // devices
  const nodes = LAYOUT.map((d) => {
    d.id ??= d.key;
    const g = d.make();
    g.position.set(...d.pos);
    if (d.rot) g.rotation.y = d.rot;
    g.userData.id = d.id;
    g.traverse((o) => { if (o.isMesh) o.userData.id = d.id; });
    scene.add(g);
    if (d.label) {
      const el = document.createElement('div');
      el.className = 'label';
      el.textContent = d.label;
      el.dataset.id = d.id;
      el.style.pointerEvents = 'auto';
      el.addEventListener('click', () => select(d.id, true));
      const lbl = new CSS2DObject(el);
      g.updateMatrixWorld(true);
      const lift = g.children.find((c) => c.userData.lift)?.userData.lift ?? 0;
      lbl.position.set(0, new THREE.Box3().setFromObject(g).max.y - d.pos[1] + 0.35 + lift, 0);
      g.add(lbl);
    }
    return g;
  });
  const pickables = [];
  nodes.forEach((g) => g.traverse((o) => o.isMesh && pickables.push(o)));

  // wires + light pulses: each pulse is a short light-blue streak that fades towards its tail
  const pulseGeo = new THREE.SphereGeometry(1, 12, 12);
  const STREAK = [
    [0.075, hdr(0x38bdf8, 1.9)],
    [0.062, hdr(0x38bdf8, 1.6)],
    [0.05, hdr(0x0ea5e9, 1.5)],
    [0.038, hdr(0x0ea5e9, 1.2)],
  ].map(([r, color]) => [r, new THREE.MeshBasicMaterial({ color, toneMapped: false })]);
  const byKey = Object.fromEntries(LAYOUT.map((d, i) => [d.key, nodes[i]]));
  const links = LINKS.map(([ka, kb]) => {
    const a = byKey[ka], b = byKey[kb];
    const A = a.position.clone().setY(a.position.y > 1 ? a.position.y - 0.9 : 0.12);
    const B = b.position.clone().setY(b.position.y > 1 ? b.position.y - 0.9 : 0.12);
    const mid = A.clone().lerp(B, 0.5);
    mid.y += 0.3 + A.distanceTo(B) * 0.06;
    const curve = new THREE.QuadraticBezierCurve3(A, mid, B);
    const mat = new THREE.MeshStandardMaterial({ color: WIRE, roughness: 0.35, metalness: 0.4 });
    const tube = mesh(new THREE.TubeGeometry(curve, 64, 0.05, 8), mat);
    scene.add(tube);
    const pulses = [0, 1 / 3, 2 / 3].map((t) => {
      const dots = STREAK.map(([r, m]) => {
        const d = new THREE.Mesh(pulseGeo, m);
        d.scale.setScalar(r);
        d.userData.r = r;
        scene.add(d);
        return d;
      });
      return { dots, t };
    });
    return { ids: [a.userData.id, b.userData.id], curve, mat, pulses, len: curve.getLength() };
  });

  // ---------- interaction ----------
  let selected = null;
  let hovered = null;
  const ray = new THREE.Raycaster();
  const ptr = new THREE.Vector2();
  const home = new THREE.Vector3(0, 1.4, -0.5); // where the camera looks when nothing is selected
  const goal = home.clone();
  let idleTimer;

  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    return ray.intersectObjects(pickables, false)[0]?.object.userData.id ?? null;
  }

  function select(id, notify) {
    selected = id;
    clearTimeout(idleTimer);
    controls.autoRotate = !id && !reduceMotion; // hold still while a card is open
    const node = nodes.find((n) => n.userData.id === id && n.children.some((c) => c.isCSS2DObject));
    goal.copy(home);
    if (node) goal.copy(node.position).multiplyScalar(0.45).setY(0.5);
    for (const l of links) l.mat.color.set(id && l.ids.includes(id) ? ACCENT : WIRE);
    labels.domElement.querySelectorAll('.label').forEach((el) => el.classList.toggle('active', el.dataset.id === id));
    if (notify) onSelect(id);
  }

  let down = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const id = pick(e);
    if (id) select(id, true);
  });
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    hovered = pick(e);
    renderer.domElement.style.cursor = hovered ? 'pointer' : 'grab';
  });
  controls.addEventListener('start', () => { controls.autoRotate = false; clearTimeout(idleTimer); });
  controls.addEventListener('end', () => {
    clearTimeout(idleTimer);
    if (!reduceMotion) idleTimer = setTimeout(() => (controls.autoRotate = !selected), 6000);
  });

  // ---------- sizing ----------
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    labels.setSize(w, h);
    camera.aspect = w / h;
    // pull the camera back on narrow screens so the whole network fits
    // fit the network's ~18-unit width; on portrait screens look more top-down
    const portrait = camera.aspect < 1;
    home.z = portrait ? -3 : 0.3; // portrait: nudge the network down, below the headline
    if (!selected) goal.copy(home);
    const dist = Math.max(34, 11.5 / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect));
    const offset = portrait
      ? new THREE.Vector3(0, Math.cos(0.5), Math.sin(0.5)).setLength(dist)
      : camera.position.clone().sub(controls.target).setLength(dist);
    camera.position.copy(controls.target).add(offset);
    controls.minDistance = dist * 0.55;
    controls.maxDistance = dist * 1.4;
    camera.updateProjectionMatrix();
  }
  camera.position.set(0, 14, 21);
  new ResizeObserver(resize).observe(container);
  resize();

  // ---------- loop ----------
  let active = true;
  const clock = new THREE.Clock();
  function tick() {
    requestAnimationFrame(tick);
    if (!active) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    for (const l of links) {
      const hot = selected && l.ids.includes(selected);
      for (const pu of l.pulses) {
        pu.t = (pu.t + (dt * (hot ? 5.5 : 2.6)) / l.len) % 1;
        pu.dots.forEach((d, k) => {
          const tk = pu.t - (k * 0.07) / l.len; // tail dots trail 0.07 units apart
          d.visible = tk >= 0;
          if (d.visible) l.curve.getPointAt(tk, d.position);
          d.scale.setScalar(d.userData.r * (hot ? 1.4 : 1));
        });
      }
    }
    for (const n of nodes) {
      const id = n.userData.id;
      const s = id === hovered || id === selected ? 1.07 : 1;
      n.scale.lerp(new THREE.Vector3(s, s, s), 0.15);
      if (id === 'isp') n.position.y = 3.6 + Math.sin(t * 1.2 + n.position.x) * 0.15;
      if (id === 'cloud') n.position.y = 5.2 + Math.sin(t) * 0.15;
      if (n.userData.ring) n.userData.ring.material.opacity = 0.22 + Math.sin(t * 2.4) * 0.12;
      if (n.userData.pulse) n.userData.pulse.emissiveIntensity = 1.8 + Math.sin(t * 3) * 0.5;
    }
    M.led.emissiveIntensity = 1.4 + Math.sin(t * 6) * 0.4;

    controls.target.lerp(goal, 0.05);
    controls.update();
    composer.render();
    labels.render(scene, camera);
  }
  tick();

  return {
    select: (id) => select(id, false),
    setActive(v) { active = v; if (v) { clock.getDelta(); resize(); } },
  };
}
