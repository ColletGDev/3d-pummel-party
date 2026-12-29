/*
 * Low-poly 3D browser game shell.
 * Include with: <script type="module" src="3d/renderer.js"></script>
 * The renderer is intentionally self-contained and does not modify project files.
 */
const THREE_VERSION = "0.160.0";
const THREE_URL = `https://cdn.jsdelivr.net/npm/three@${THREE_VERSION}/build/three.module.js`;

const three = await import(THREE_URL);
const { THREE } = { THREE: three };

const root = document.createElement("section");
root.id = "lowpoly-game-shell";
root.style.cssText = `position:relative;min-height:100vh;overflow:hidden;background:#101827;color:#eef4ff;font-family:Inter,system-ui,sans-serif;`;
document.body.appendChild(root);

const canvas = document.createElement("canvas");
canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:none;";
root.appendChild(canvas);

const hud = document.createElement("div");
hud.style.cssText = "position:absolute;inset:0;pointer-events:none;display:flex;justify-content:space-between;align-items:flex-start;padding:16px;box-sizing:border-box;";
hud.innerHTML = `<div style="pointer-events:auto"><strong style="font-size:20px">POLY PARTY</strong><div id="poly-status" style="opacity:.72;font-size:12px">3D shell ready</div></div><button id="poly-settings" style="pointer-events:auto;border:0;border-radius:12px;padding:10px 14px;background:#263753;color:#fff;font-weight:700">⚙ Settings</button>`;
root.appendChild(hud);

const settings = document.createElement("div");
settings.hidden = true;
settings.style.cssText = "position:absolute;right:16px;top:60px;width:min(290px,calc(100% - 32px));padding:16px;border:1px solid #526789;border-radius:16px;background:rgba(14,23,40,.94);box-shadow:0 16px 50px #0008;z-index:3";
settings.innerHTML = `<h3 style="margin:0 0 12px">Settings</h3><label style="display:block;margin:10px 0">Quality <select id="poly-quality" style="float:right;background:#263753;color:#fff;border:0;padding:5px;border-radius:7px"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label><label style="display:block;margin:10px 0">Camera zoom <input id="poly-zoom" type="range" min="8" max="24" value="15" style="float:right;width:120px"></label><label style="display:block;margin:10px 0"><input id="poly-motion" type="checkbox" checked> Smooth motion</label><button id="poly-close" style="width:100%;margin-top:8px;padding:9px;border:0;border-radius:9px;background:#6f8cff;color:#fff;font-weight:700">Close</button>`;
root.appendChild(settings);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101827);
scene.fog = new THREE.Fog(0x101827, 22, 42);
const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
camera.position.set(10, 12, 14);
camera.lookAt(0, 0, 0);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.shadowMap.enabled = false;

scene.add(new THREE.HemisphereLight(0xbad8ff, 0x263044, 2.2));
const sun = new THREE.DirectionalLight(0xffe1a8, 2.5);
sun.position.set(-8, 15, 7);
scene.add(sun);

const mat = (color, roughness = 1) => new THREE.MeshStandardMaterial({ color, roughness, flatShading: true });
const boardMat = mat(0x3b936f);
const pathMat = mat(0xe9b957);
const accentMat = mat(0x6f8cff);

const board = new THREE.Mesh(new THREE.CylinderGeometry(7.7, 8.1, 0.8, 10), boardMat);
board.position.y = -0.4;
scene.add(board);
const top = new THREE.Mesh(new THREE.CylinderGeometry(7.3, 7.3, 0.14, 10), mat(0x2c6b55));
top.position.y = 0.05;
scene.add(top);

const platform = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.35, 3), pathMat);
platform.position.set(0, 0.35, 0);
scene.add(platform);

for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2;
  const tile = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 1.2), i % 3 === 0 ? accentMat : pathMat);
  tile.position.set(Math.cos(a) * 5.2, 0.3, Math.sin(a) * 5.2);
  tile.rotation.y = a + Math.PI / 4;
  scene.add(tile);
}

function token(color, x, z) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 1.05, 6), mat(color));
  body.position.y = 1;
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), mat(0xffe0bd));
  head.position.y = 1.82;
  group.add(body, head);
  group.position.set(x, 0, z);
  scene.add(group);
  return group;
}
const players = [token(0xff5f6d, -1.8, -0.6), token(0x5ad6ff, 1.8, -0.6), token(0xffd166, -1.8, 1.0), token(0xc77dff, 1.8, 1.0)];

const trees = new THREE.Group();
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * Math.PI * 2 + 0.2;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.3, 5), mat(0x825b38));
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.7, 5), mat(i % 2 ? 0x4fc27a : 0x38a169));
  const x = Math.cos(a) * 9, z = Math.sin(a) * 9;
  trunk.position.set(x, 0.65, z); crown.position.set(x, 1.9, z);
  trees.add(trunk, crown);
}
scene.add(trees);

let zoom = 15, smooth = true, quality = "low", last = performance.now();
function resize() {
  const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener("resize", resize); resize();

function render(now) {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  if (smooth) players.forEach((p, i) => { p.rotation.y += dt * (0.25 + i * 0.03); p.position.y = Math.sin(now * 0.002 + i) * 0.04; });
  camera.position.lerp(new THREE.Vector3(zoom * 0.67, zoom * 0.8, zoom), 0.05);
  camera.lookAt(0, 0.45, 0);
  renderer.render(scene, camera);
  requestAnimationFrame(render);
}
requestAnimationFrame(render);

document.querySelector("#poly-settings").onclick = () => { settings.hidden = !settings.hidden; };
document.querySelector("#poly-close").onclick = () => { settings.hidden = true; };
document.querySelector("#poly-zoom").oninput = e => { zoom = Number(e.target.value); };
document.querySelector("#poly-motion").onchange = e => { smooth = e.target.checked; };
document.querySelector("#poly-quality").onchange = e => {
  quality = e.target.value;
  renderer.setPixelRatio(quality === "high" ? Math.min(devicePixelRatio, 2) : quality === "medium" ? Math.min(devicePixelRatio, 1.5) : 1);
  document.querySelector("#poly-status").textContent = `${quality} quality • ${Math.round(renderer.info.render.calls)} draw calls`;
};

// Mobile-friendly fallback: preserve the shell and replace WebGL with a helpful message.
if (!renderer.getContext()) document.querySelector("#poly-status").textContent = "WebGL unavailable — 2D fallback required";
