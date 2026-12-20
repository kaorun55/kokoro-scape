import { questions, plan, icon } from "./guide.js";
import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import moon from "../../scenes/moon.json";
import cocoon from "../../scenes/cocoon.json";
import rings from "../../scenes/rings.json";
import mushrooms from "../../scenes/mushrooms.json";
const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  renderer = new T.WebGLRenderer({ canvas, antialias: true }),
  cam = new T.PerspectiveCamera(65, 1, 0.06, 400);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
onresize = () => {
  renderer.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
};
onresize();
let scene,
  water,
  animated,
  dust,
  yaw,
  pitch,
  keys = new Set();
const reset = () => {
  yaw = 0;
  pitch = -0.045;
  cam.position.set(0, 2, 9);
  keys.clear();
};
const shrine = {
  title: "夕凪の鳥居",
  sky: "#373274",
  horizon: "#ff976e",
  sun: "#fff6c3",
  ground: "#644588",
  mountain: "#523565",
  accent: "#ffbf63",
  trees: "pine",
  terrain: "lake",
  parts: [],
};
const forest = {
  title: "蛍の桜庭園",
  sky: "#0d1742",
  horizon: "#61a3b6",
  sun: "#ddffff",
  ground: "#214756",
  mountain: "#1b3354",
  accent: "#ffdc94",
  trees: "sakura",
  terrain: "land",
  parts: [
    ["ring", "#ffda96", 0, 2.6, -3, 5, 5, 1, 0, "still"],
    ["light", "#fcfada", 0, 2.5, -3, 1, 1, 1, 0, "float"],
  ],
};
const color = (c) => new T.Color(c),
  mix = (a, b, t) => color(a).lerp(color(b), t);
const shapes = {
  box: new T.BoxGeometry(),
  sphere: new T.SphereGeometry(0.5, 24, 16),
  cylinder: new T.CylinderGeometry(0.5, 0.5, 1, 16),
  cone: new T.ConeGeometry(0.5, 1, 8),
  ring: new T.TorusGeometry(0.46, 0.04, 10, 64),
  crystal: new T.OctahedronGeometry(0.5),
  rock: new T.DodecahedronGeometry(0.5),
};
const glowCanvas = document.createElement("canvas");
glowCanvas.width = glowCanvas.height = 128;
const ctx = glowCanvas.getContext("2d"),
  grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
for (const [s, c] of [
  [0, "#fff"],
  [0.12, "#ffffff99"],
  [0.4, "#ffffff30"],
  [1, "#ffffff00"],
])
  grad.addColorStop(s, c);
ctx.fillStyle = grad;
ctx.fillRect(0, 0, 128, 128);
const glowMap = new T.CanvasTexture(glowCanvas);
let gems = [];
function progress() {
  const count = gems.filter((g) => !g.visible).length;
  $("#mission").hidden = !gems.length;
  $("#mission").textContent =
    count === 5
      ? "✦  5 / 5　宝石を全部見つけました！"
      : `✦  ${count} / 5　光る宝石に近づいて集めよう`;
}
function build(w) {
  if (scene) {
    water?.dispose();
    scene.traverse((o) => {
      o.material?.dispose();
      if (
        o.geometry &&
        !Object.values(shapes).includes(o.geometry) &&
        !o.isSprite
      )
        o.geometry.dispose();
    });
  }
  scene = new T.Scene();
  water = null;
  animated = [];
  reset();
  let seed = 334;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const lake = w.terrain === "lake",
    pi = Math.PI;
  scene.fog = new T.FogExp2(w.horizon, 0.014);
  scene.add(new T.HemisphereLight(0xffefff, 0x9185bd, 1.75));
  let light = new T.DirectionalLight(w.sun, 2.1);
  light.position.set(-8, 10, -6);
  scene.add(light);
  function mesh(g, m, x, y, z) {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    scene.add(o);
    return o;
  }
  function part(
    kind,
    c,
    x,
    y,
    z,
    a,
    b,
    d,
    angle = 0,
    motion = "still",
    lit = false,
  ) {
    const glow = kind === "light";
    if (glow) kind = "sphere";
    let o = mesh(
      shapes[kind] || shapes.box,
      glow || lit
        ? new T.MeshBasicMaterial({ color: c })
        : new T.MeshStandardMaterial({ color: c, flatShading: true }),
      x,
      y,
      z,
    );
    o.scale.set(a, b, d);
    o.rotation.y = (angle * pi) / 180;
    if (glow || lit) {
      let s = new T.Sprite(
        new T.SpriteMaterial({
          map: glowMap,
          color: c,
          depthWrite: false,
          transparent: true,
          blending: T.AdditiveBlending,
        }),
      );
      s.position.set(x, y, z);
      s.scale.setScalar(Math.max(a, b) * 5);
      scene.add(s);
      o.userData.halo = s;
    }
    if (motion !== "still") animated.push({ o, y, motion });
    return o;
  }
  const sky = mesh(
    new T.SphereGeometry(240, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        topC: { value: color(w.sky) },
        bottomC: { value: color(w.horizon) },
        sunC: { value: color(w.sun) },
      },
      vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 ray;uniform vec3 topC,bottomC,sunC;
void main(){vec3 v=normalize(ray);
float h=clamp(v.y*1.65,0.,1.);
float r=distance(v,normalize(vec3(-.46,.184,-1.)));
vec3 c=mix(bottomC,topC,1.-pow(1.-h,2.6));
c+=sunC*(.34*exp(-r*5.)+.4*exp(-r*15.));
c=mix(c,sunC,1.-smoothstep(.084,.086,r));
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
    }),
    0,
    0,
    0,
  );
  sky.renderOrder = -10;
  for (let j = 0; j < 3; j++) {
    const radius = 85 - j * 22,
      vertices = [],
      cols = [];
    let heights = Array.from(
      { length: 128 },
      (_, i) =>
        radius *
        (0.07 +
          0.04 * Math.sin(i * 0.49 + j) +
          0.07 * rand() +
          0.1 * Math.pow(Math.sin(i * 0.147 + j), 2)) *
        (1 - j * 0.23),
    );
    for (let i = 0; i < 128; i++) {
      let point = (k, t) => [
        Math.sin((k * pi) / 64) * radius,
        t,
        -Math.cos((k * pi) / 64) * radius,
      ];
      const a = point(i, heights[i]),
        b = point(i + 1, heights[(i + 1) % 128]),
        c = point(i, -3),
        d = point(i + 1, -3);
      vertices.push(...a, ...b, ...c, ...c, ...d, ...b);
      let col = mix(w.mountain, w.horizon, 0.49 - j * 0.21 + rand() * 0.06);
      for (let k = 0; k < 6; k++) cols.push(...col.toArray());
    }
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    mesh(
      g,
      new T.MeshBasicMaterial({
        side: T.DoubleSide,
        vertexColors: true,
        fog: false,
      }),
      0,
      0,
      0,
    );
  }
  if (lake) {
    water = new Reflector(new T.PlaneGeometry(220, 220), {
      textureWidth: 1024,
      textureHeight: 768,
      multisample: 0,
      clipBias: 0.001,
      color: w.ground,
    });
    water.rotation.x = -pi / 2;
    water.position.y = -0.34;
    scene.add(water);
    let mat = water.material;
    mat.uniforms.time = { value: 0 };
    mat.fragmentShader =
      "uniform float time;\n" +
      mat.fragmentShader
        .replace(
          "vec4 base = texture2DProj( tDiffuse, vUv );",
          `
vec2 p=vUv.xy/vUv.w;
float wave=sin(p.y*972.+time*1.2+sin(p.x*68.))+sin(p.y*323.+time+sin(p.x*39.+time*.3))+sin(p.y*1567.-time*1.5+p.x*35.);
vec4 base=texture2D(tDiffuse,p+vec2(.0015,.005)*wave);`,
        )
        .replace(
          "blendOverlay( base.rgb, color )",
          "mix(base.rgb,color,.23)*.76 + max(0.,wave-2.35)*.17",
        );
    for (let i = 0; i < 51; i++)
      part(
        "box",
        mix("#342036", "#875049", rand() * 0.7),
        0,
        -0.08,
        13 - i * 0.4,
        3 + rand() * 0.07,
        0.16,
        0.385,
      );
    for (let side of [-1, 1])
      for (let z = -6; z <= 12; z += 3) {
        let x = side * 1.43;
        part("box", "#321f35", x, 0.14, z, 0.17, 1.26, 0.17);
        part("box", "#20192a", x, 0.79, z, 0.34, 0.1, 0.34);
        part("box", "#ffbd65", x, 1, z, 0.235, 0.36, 0.235, 0, "still", true);
        part("cone", "#251829", x, 1.27, z, 0.58, 0.21, 0.58);
        if (z >= 0) {
          let l = new T.PointLight(0xff8936, 3, 3);
          l.position.set(x * 0.9, 0.86, z);
          scene.add(l);
        }
      }
  } else {
    part("box", w.ground, 0, -0.1, 0, 200, 0.2, 200);
    for (let i = 0; i < 160; i++)
      part(
        "rock",
        mix(w.ground, w.accent, rand() * 0.17),
        rand() * 48 - 24,
        0,
        rand() * 48 - 24,
        rand() * 2,
        0.1,
        rand() * 2,
      );
  }
  if (w === shrine) {
    for (let x of [-2.45, 2.45]) {
      part("cylinder", "#be3426", x, 2.6, -3, 0.44, 6.3, 0.44);
      part("cylinder", "#20182a", x, 0.32, -3, 0.52, 1.5, 0.52);
      part("box", "#23182a", x, 5.52, -3, 0.77, 0.19, 0.8);
    }
    for (let [y, a, b, c] of [
      [4.42, 6.85, 0.26, "#cd3822"],
      [5.8, 8, 0.42, "#b72f20"],
      [6.12, 8.5, 0.23, "#24182a"],
      [5, 0.44, 1, "#ad2c21"],
    ])
      part("box", c, 0, y, -3, a, b, 0.59);
    for (let x of [-1, 1]) {
      part("box", "#24182a", x * 4.57, 6.2, -3, 0.77, 0.24, 0.6).rotation.z =
        x * 0.23;
      part(
        "box",
        "#ffae55",
        x * 1.93,
        3.72,
        -3,
        0.37,
        0.64,
        0.37,
        0,
        "still",
        true,
      );
      part("box", "#302036", x * 1.93, 4.14, -3, 0.04, 0.35, 0.04);
    }
  }
  for (let i = 0; i < 80; i++) {
    let side = rand() < 0.5 ? -1 : 1,
      x = side * ((lake ? 7 : 4) + rand() * 24),
      z = rand() * 50 - 27,
      h = 2 + rand() * 6;
    if (lake && Math.abs(x) < 11 && z < 4) continue;
    let c = mix(w.mountain, "#101329", rand() * 0.9);
    part("rock", c, x, -0.3, z, 3 + h * 0.5, 1.6, h, rand() * 90);
    if (w.trees === "pine") {
      for (let k = 0; k < 3; k++)
        part(
          "cone",
          c,
          x,
          h * (0.33 + k * 0.24),
          z,
          h * (0.53 - k * 0.12),
          h * 0.62,
          h * (0.53 - k * 0.12),
        );
    } else if (w.trees === "sakura") {
      part("cylinder", "#432841", x, h * 0.4, z, 0.45, h * 0.85, 0.45);
      for (let k = 0; k < 4; k++)
        part(
          "rock",
          mix("#ee91c2", "#fff0f3", rand() * 0.65),
          x + rand() * 3 - 1.5,
          h * 0.8 + rand() * 2,
          z + rand(),
          4,
          2.6,
          3,
        );
    }
  }
  for (let p of w.parts) {
    if (!Array.isArray(p) || p.length < 10) continue;
    let [kind, c, x, y, z, a, b, d, r, m] = p;
    if (
      (!Object.hasOwn(shapes, kind) && kind !== "light") ||
      !validColor(c) ||
      ![x, y, z, a, b, d, r].every(
        (n) => Number.isFinite(n) && Math.abs(n) <= 720,
      )
    )
      continue;
    part(kind, c, x, y, z, a, b, d, r, m);
  }
  let positions = [];
  for (let i = 0; i < 1300; i++)
    positions.push(rand() * 65 - 32, rand() ** 2 * 23, rand() * 65 - 32);
  let geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  dust = new T.Points(
    geo,
    new T.PointsMaterial({
      color: w.accent,
      size: 0.065,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  scene.add(dust);
  gems = [];
  if (w.activity === "gem") {
    for (const [x, z] of [
      [0, 5],
      [-3, 3],
      [3, 3],
      [-2, -1],
      [2, -1],
    ]) {
      gems.push(
        part(
          "crystal",
          "#66fff1",
          x,
          1.65,
          z,
          0.62,
          0.95,
          0.62,
          0,
          "float",
          true,
        ),
      );
    }
  }
  progress();
  if (w.activity === "cloud") {
    $("#mission").hidden = false;
    $("#mission").textContent = "E で上昇、Q で下降。空から眺めてみよう";
  }
  $("#name").textContent = w.title;
}
const validColor = (c) => typeof c === "string" && /^#[a-f0-9]{6}$/i.test(c);
const samples = [shrine, cocoon, rings, mushrooms, moon, forest];
const worlds = [...samples];
let busy = false;
function validate(w) {
  if (
    typeof w.title !== "string" ||
    !["sky", "horizon", "ground", "accent", "sun", "mountain"].every((k) =>
      validColor(w[k]),
    ) ||
    !Array.isArray(w.parts) ||
    w.parts.length > 150
  )
    throw Error("空間データを読み取れませんでした");
  return w;
}
try {
  worlds.push(...JSON.parse(localStorage.worlds || "[]").map(validate));
} catch {}
const native = (body) => window.webkit.messageHandlers.native.postMessage(body);
const menu = $("aside"),
  input = $("input"),
  note = $("#notice");
function catalog() {
  menu.replaceChildren();
  for (let world of worlds) {
    let btn = document.createElement("button"),
      dot = document.createElement("i");
    dot.style.background =
      "linear-gradient(" + world.sky + "," + world.horizon + ")";
    btn.append(dot, document.createTextNode(world.title));
    btn.onclick = () => {
      menu.hidden = true;
      build(world);
      if (!busy) show("dock");
    };
    menu.append(btn);
  }
}
catalog();
$("#list").onclick = () => (menu.hidden = !menu.hidden);
$("#home").onclick = reset;
$("#full").onclick = () => native({ action: "full" });
function toggle() {
  menu.hidden = true;
  $("header").hidden = $("footer").hidden = !$("header").hidden;
}
$("#hide").onclick = toggle;
let answers = [],
  step = 0,
  mode = "guide",
  pending;
function show(next) {
  mode = next;
  $("#guide").hidden = next !== "guide";
  $("#dock").hidden = next !== "dock";
  $("form").hidden = next !== "write" && !busy;
  $("#switch").hidden = busy;
  $("form svg").hidden = busy;
  input.hidden = busy;
  $("form").style.width = busy ? "auto" : "";
  $("form").style.paddingLeft = busy ? "10px" : "";
  if (next === "write") input.focus();
  if (next === "guide") renderQuestion();
}
function renderQuestion() {
  const review = step === questions.length;
  const q = questions[step];
  $("#step").textContent = review ? "✓" : `0${step + 1} / 03`;
  $("h2").textContent = review ? "この組み合わせでつくりますか？" : q.title;
  $("#back").hidden = step === 0;
  $("#skip").hidden = $("#spacer").hidden = review;
  $("#make").hidden = $("#hint").hidden = !review;
  $("#close").hidden = $("#write").hidden = review;
  $("#hint").textContent =
    plan(answers).activity === "gem"
      ? "光る宝石を5つ集めるゲーム付き"
      : "選び直すには項目をクリック";
  const choices = $("#choices");
  choices.replaceChildren();
  const items = review
    ? questions.map(
        (question, i) => question.choices[answers[i]] || ["おまかせ", "spark"],
      )
    : q.choices;
  items.forEach(([label, key], i) => {
    const btn = document.createElement("button");
    btn.innerHTML = icon(key);
    btn.append(label);
    if (review) btn.title = questions[i].title;
    else if (answers[step] === i) btn.className = "selected";
    btn.onclick = () => {
      if (review) {
        step = i;
        renderQuestion();
      } else choose(i);
    };
    choices.append(btn);
  });
}
function choose(index) {
  answers[step] = index;
  step = answers.length === questions.length ? questions.length : step + 1;
  renderQuestion();
}
$("#skip").onclick = () => choose(null);
$("#back").onclick = () => {
  step--;
  renderQuestion();
};
$("#close").onclick = () => show("dock");
$("#start").onclick = $("#switch").onclick = () => show("guide");
$("#direct").onclick = $("#write").onclick = () => show("write");
$("#make").onclick = () => generate(plan(answers));
function generate(request) {
  pending = { ...request, origin: mode };
  native({ wish: request.wish });
  status(true, "GPT-6.3 Astra が空間を設計しています…");
}
function status(active, msg = "") {
  busy = active;
  input.disabled = active;
  note.hidden = !msg;
  note.textContent = msg;
  $("#go span").textContent = active ? "中止" : "空間を生成";
  show(active ? "busy" : pending?.origin || "dock");
}
show("guide");
$("form").onsubmit = (e) => {
  e.preventDefault();
  if (busy) {
    native({ action: "cancel" });
    status(false);
    return;
  }
  if (!input.value.trim()) {
    input.focus();
    return;
  }
  generate({ wish: input.value.trim() });
};
window.receive = (data, error) => {
  if (error) return status(false, error.slice(0, 220));
  try {
    let world = validate(JSON.parse(data));
    world.activity = pending?.activity;
    build(world);
    if (pending?.origin === "write") input.value = "";
    pending = null;
    answers = [];
    step = 0;
    menu.hidden = true;
    worlds.splice(samples.length, 0, world);
    worlds.length = Math.min(worlds.length, samples.length + 20);
    catalog();
    status(false);

    try {
      localStorage.worlds = JSON.stringify(worlds.slice(samples.length));
    } catch {
      status(false, "この空間はアプリ終了まで利用できます");
    }
  } catch (e) {
    status(false, e.message);
  }
};
onkeydown = (e) => {
  if (e.key === "Escape") {
    input.blur();
    menu.hidden = true;
    if ($("header").hidden) toggle();
    else if (!busy) show("dock");
    return;
  }
  if (e.target === input || e.metaKey || e.repeat) return;
  if (e.code === "KeyH") toggle();
  if (e.code === "KeyR") reset();
  keys.add(e.code);
};
onkeyup = (e) => keys.delete(e.code);
onblur = input.onfocus = () => keys.clear();
canvas.onpointerdown = (e) => {
  menu.hidden = true;
  input.blur();
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) {
    yaw -= e.movementX * 0.004;
    pitch = T.MathUtils.clamp(pitch - e.movementY * 0.004, -1.52, 1.52);
  }
};
let last = 0;
build(shrine);
export { renderer, cam, canvas, build, shrine, gems };
export function drawFrame(ms, scripted = false) {
  let t = ms * 0.001,
    dt = Math.min(0.05, t - last);
  last = t;
  if (!scripted) {
    const key = (c) => +keys.has(c);
    yaw += (key("ArrowLeft") - key("ArrowRight")) * dt * 1.6;
    cam.rotation.set(pitch, yaw, 0, "YXZ");
    let move = new T.Vector3(
      key("KeyD") - key("KeyA"),
      key("KeyE") - key("KeyQ"),
      key("KeyS") - key("KeyW") + key("ArrowDown") - key("ArrowUp"),
    )
      .normalize()
      .applyAxisAngle(new T.Vector3(0, 1, 0), yaw);
    cam.position.addScaledVector(move, dt * 4);
    cam.position.clamp(
      new T.Vector3(-23, 0.55, -23),
      new T.Vector3(23, 18, 23),
    );
  }
  if (water) water.material.uniforms.time.value = t;
  dust.position.y = Math.sin(t * 0.35) * 0.35;
  dust.rotation.y = 0.007 * t;
  for (let { o, motion, y } of animated) {
    if (motion === "float") o.position.y = y + Math.sin(t * 1.4) * 0.18;
    if (motion === "spin") o.rotation.y += dt * 0.6;
    o.userData.halo?.position.copy(o.position);
  }
  for (const gem of gems) {
    if (!gem.visible) continue;
    gem.rotation.y = t * 1.5;
    if (cam.position.distanceTo(gem.position) < 1.25) {
      gem.visible = gem.userData.halo.visible = false;
      progress();
    }
  }
  renderer.render(scene, cam);
}
