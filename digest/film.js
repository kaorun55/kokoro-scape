import * as T from "three";
import { questions, icons } from "../src/web/guide.js";
import {
  renderer,
  cam,
  canvas,
  build,
  shrine,
  gems,
  drawFrame,
} from "../src/web/world.js";
import a from "../scenes/cocoon.json";
import b from "../scenes/rings.json";
import c from "../scenes/mushrooms.json";
const worldsFilm = [a, b, c],
  answersFilm = [
    [0, 0, 0],
    [1, 1, 2],
    [2, 2, 3],
  ];
const output = document.createElement("canvas");
output.width = 1600;
output.height = 900;
renderer.setPixelRatio(1);
renderer.setSize(1600, 900);
cam.aspect = 16 / 9;
cam.updateProjectionMatrix();
const pen = output.getContext("2d");
const clamp = (x) => Math.min(1, Math.max(0, x)),
  smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const colors = ["#ffddb5", "#97f6ff", "#b7ffd8"];
function label(
  text,
  x,
  y,
  size,
  color = "#fff",
  weight = 600,
  align = "center",
) {
  pen.fillStyle = color;
  pen.font = weight + " " + size + "px 'Hiragino Sans',sans-serif";
  pen.textAlign = align;
  pen.textBaseline = "middle";
  pen.fillText(text, x, y);
}
function rect(x, y, w, h, r, color) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.roundRect(x, y, w, h, r);
  pen.fill();
}
function logo(x, y, scale = 1) {
  pen.save();
  pen.translate(x, y);
  pen.scale(scale, scale);
  pen.strokeStyle = "#fff";
  pen.lineWidth = 2.5;
  for (const rot of [-0.65, 0.65]) {
    pen.beginPath();
    pen.ellipse(0, 0, 29, 12, rot, 0, Math.PI * 2);
    pen.stroke();
  }
  pen.beginPath();
  pen.arc(0, 0, 4, 0, Math.PI * 2);
  pen.fillStyle = "white";
  pen.fill();
  label("KokoroScape", 42, 1, 42, "white", 700, "left");
  pen.restore();
}
const path = new T.CatmullRomCurve3(
  [
    [0, 2.5, 10],
    [0, 1.9, 5],
    [-3, 1.8, 3],
    [-2, 1.8, -1],
    [2, 1.9, -1],
    [3, 2, 3],
    [1, 3.25, 7],
  ].map((v) => new T.Vector3(...v)),
);
let current = -1;
window.frame = (i) => {
  const t = i / 30,
    k = t < 14 ? 0 : t < 24 ? 1 : 2,
    start = [3, 14, 24][k],
    cut = [7.5, 17, 27][k],
    col = colors[k],
    w = worldsFilm[k];
  const idx = t < cut ? k : k + 1;
  if (idx !== current) {
    build([shrine, a, b, c][idx]);
    current = idx;
  }
  function view(x, y, z, tx, ty, tz) {
    cam.position.set(x, y, z);
    cam.lookAt(tx, ty, tz);
    cam.rotation.reorder("YXZ");
  }
  if (idx === 0) view(1.8 - t * 0.28, 2.2, 11 - t * 0.45, 0, 2.7, -3);
  if (idx === 1) {
    let f = (t - 7.5) / 9.5;
    view(-2.6 + 5 * f, 2.05 + 0.45 * f, 9 - 4 * f, 0, 2.5, -3.5);
  }
  if (idx === 2) {
    let f = Math.min(1.12, (t - 17) / 7),
      z = 12 - 31 * f;
    view(
      -2.1 * smooth((-z - 3) / 12) + 1.7 * smooth((-z - 15) / 9),
      2.3 + 6.1 * f,
      z,
      -2.1 * smooth((13 - z) / 15) + 3.3 * smooth((-z - 6) / 11),
      4.9 + 5.2 * f,
      z - 11,
    );
  }
  if (idx === 3) {
    let p = path.getPoint(clamp((t - 27) / 8));
    view(p.x, p.y, p.z + (t > 35 ? (t - 35) * 0.5 : 0), p.x * 0.45, 2.1, -5.5);
  }
  drawFrame(t * 1000, true);
  pen.drawImage(canvas, 0, 0);
  const shade = pen.createLinearGradient(0, 0, 0, 900);
  shade.addColorStop(0, "#0b092567");
  shade.addColorStop(0.4, "#00000000");
  shade.addColorStop(1, "#090924b0");
  rect(0, 0, 1600, 900, 0, shade);
  if (t < 3 || t >= 35) {
    const intro = t < 3,
      f = intro ? t : t - 35;
    rect(0, 0, 1600, 900, 0, "#0f0c2866");
    pen.globalAlpha = smooth(f / 0.45);
    logo(565, 334, 1.65);
    label(
      intro ? "気分から、世界をつくる。" : "今日は、どう過ごしたい？",
      800,
      488,
      66,
    );
    label(
      intro
        ? "3つの質問から生まれる、3つの体験"
        : "GPT-6.3 Astra   ×   Codex App Server",
      800,
      594,
      30,
      "#ece5ff",
      500,
    );
    pen.globalAlpha = 1;
  } else {
    logo(72, 65, 0.82);
    rect(1360, 39, 186, 55, 28, "#0f10299c");
    label("0" + (k + 1) + "    /    03", 1453, 68, 24, col);
    if (t < cut) {
      let f = t - start;
      rect(0, 0, 1600, 900, 0, "#08081f59");
      if (k === 0) {
        const j = Math.floor(f / 1.5),
          q = questions[j];
        rect(185, 461, 1230, 328, 38, "#111128ef");
        label("0" + (j + 1) + " / 03", 272, 531, 23, "#c8afff");
        label(q.title, 800, 532, 39);
        q.choices.forEach(([name, key], n) => {
          let x = 232 + n * 287,
            active = n === 0 && f % 1.5 > 0.48;
          rect(x, 602, 274, 132, 22, active ? "#deceff" : "#292a43");
          pen.save();
          pen.translate(x + 115, 619);
          pen.scale(1.36, 1.36);
          pen.strokeStyle = active ? "#302044" : "#d7c1ff";
          pen.lineWidth = 1.7;
          pen.lineCap = "round";
          pen.lineJoin = "round";
          pen.stroke(new Path2D(icons[key]));
          pen.restore();
          label(name, x + 137, 699, 25, active ? "#302044" : "#ffffff");
        });
      } else {
        rect(238, 240, 1124, 428, 40, "#111128ee");
        questions.forEach((q, j) => {
          let h = 324 + j * 128;
          pen.globalAlpha = smooth((f - j * 0.44) / 0.32);
          label(q.title, 310, h, 30, "#dad7ed", 500, "left");
          rect(869, h - 44, 420, 88, 24, col);
          label(q.choices[answersFilm[k][j]][0], 1079, h, 34, "#18162c");
          pen.globalAlpha = 1;
        });
      }
      if (k > 0 || f > 3.5) label("空間を生成  →", 800, 846, 28);
    } else {
      let f = t - cut;
      if (k === 2) {
        let count = gems.filter((g) => !g.visible).length;
        rect(610, 40, 380, 62, 31, "#16132cea");
        label(
          count === 5
            ? "✦  5 / 5　全部見つけた！"
            : "✦  " + count + " / 5　宝石を集めよう",
          800,
          73,
          24,
          col,
        );
      }
      pen.globalAlpha = smooth(f / 0.45) * (1 - smooth((f - 4.3) / 0.7));
      label(
        [
          "ほっとしたい　×　ぼーっと眺める",
          "すっきりしたい　×　空を飛び回る",
          "ワクワクしたい　×　宝探しで遊ぶ",
        ][k],
        74,
        711,
        27,
        col,
        600,
        "left",
      );
      label(w.title, 70, 794, 65, "white", 700, "left");
      pen.globalAlpha = 1;
    }
  }
  for (const point of [3, 7.5, 14, 17, 24, 27, 35]) {
    const v = 1 - smooth(Math.abs(t - point) / 0.28);
    if (v) {
      pen.globalAlpha = v;
      rect(
        0,
        0,
        1600,
        900,
        0,
        [7.5, 17, 27].includes(point) ? "#f7f3ff" : "#141229",
      );
      pen.globalAlpha = 1;
    }
  }
  pen.globalAlpha = Math.max(1 - smooth(t / 0.45), smooth((t - 37.35) / 0.62));
  rect(0, 0, 1600, 900, 0, "#0e0c21");
  pen.globalAlpha = 1;
  return output.toDataURL("image/jpeg", 0.95).split(",")[1];
};
