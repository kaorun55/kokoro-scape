// Only the visual directions are sent to the generator. Mood labels stay local.
export const questions = [
  {
    title: "今の気分に近いのは？",
    choices: [
      ["ちょっと疲れた", "moon", "入口は柔らかな間接光と丸みのある形で包む"],
      ["そわそわする", "wave", "入口には規則的な並びと安定した水平線を作る"],
      ["なんだか退屈", "spark", "手前に思わず近づきたくなる不思議な目印を置く"],
      ["元気いっぱい", "sun", "手前は鮮やかな差し色と奥へ続く大胆な形で迎える"],
    ],
  },
  {
    title: "どんな気分になれたらいい？",
    choices: [
      [
        "ほっとしたい",
        "cup",
        "暖かな灯りと低いコントラスト、守られているような居場所",
      ],
      [
        "すっきりしたい",
        "wind",
        "澄んだ寒色と明るい空、視界が大きく開ける見晴らし",
      ],
      [
        "ワクワクしたい",
        "rocket",
        "大胆な色の対比と、近づくと発見のある非日常の仕掛け",
      ],
      [
        "夢中になりたい",
        "focus",
        "背景の色を抑え、精巧な造形と鮮明な光で視線を導く",
      ],
    ],
  },
  {
    title: "どうやって過ごしたい？",
    choices: [
      [
        "ぼーっと眺める",
        "eye",
        "最初の視点だけで景色を楽しめる構図。動きは緩やかな浮遊だけ",
      ],
      [
        "気ままに散歩",
        "path",
        "左右に小さな発見が続き、奥へ歩きたくなる道を作る",
      ],
      [
        "空を飛び回る",
        "cloud",
        "高さ3〜12mに浮島や輪を配置し、飛んでくぐれる空間を残す",
      ],
      [
        "宝探しで遊ぶ",
        "gem",
        "陸地で宝探し。アプリが光る宝石を置くので、x=-4〜4,z=-2〜6は空け、奥と両脇に探検の舞台を作る。宝石は描かない",
      ],
    ],
  },
];
export function plan(answers) {
  const selected = questions.map((q, i) => q.choices[answers[i]]);
  const activity = selected[2]?.[1];
  const directions = selected.map((c) => c?.[2]).filter(Boolean);
  const wish = [
    "具体的な舞台は自由に発想して、ひとつの独創的な世界にまとめてください",
    ...directions,
  ].join("。");
  return { wish, activity };
}
export const icons = {
  moon: "M25 21A12 12 0 0 1 11 6a11.5 11.5 0 1 0 14 15ZM21 4v8m-4-4h8",
  wave: "M3 10q3-5 7 0t7 0 7 0 6 0M3 17q3-5 7 0t7 0 7 0 6 0M3 24q3-5 7 0t7 0 7 0 6 0",
  spark: "M13 4Q13 16 2 17Q13 18 13 29Q14 18 25 17Q14 16 13 4ZM24 3v9m-4-4h8",
  sun: "M23 16a7 7 0 1 0-14 0 7 7 0 0 0 14 0M16 2v4m0 20v4M2 16h4m20 0h4M6 6l3 3m14 14 3 3M6 26l3-3M23 9l3-3",
  cup: "M4 12h18v8a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7ZM22 14h3a4 4 0 0 1 0 8h-3M9 8q3-2 0-5M16 8q3-2 0-5",
  wind: "M3 12h13a4 4 0 1 0-4-4M5 17h20a4 4 0 1 0-4-4M3 22h13a4 4 0 1 1-4 4",
  rocket:
    "M9 17Q14 4 28 4Q28 18 15 23ZM10 15H4l5-5h4M17 22v6l5-5v-4M9 23l-5 5M22 12a2 2 0 1 0-4 0 2 2 0 1 0 4 0",
  focus:
    "M4 11V5h7m10 0h7v6m0 10v6h-7m-10 0H4v-6M22 16a6 6 0 1 0-12 0 6 6 0 1 0 12 0",
  eye: "M2 16Q16-5 30 16Q16 37 2 16ZM21 16a5 5 0 1 0-10 0 5 5 0 1 0 10 0",
  path: "M4 28q0-7 12-7t0-6q-10-3-1-6M20 4v9m0-9 8 3-8 3M17 28h10",
  cloud:
    "M9 24a6 6 0 0 1 0-12 8 8 0 0 1 16 2 5 5 0 0 1 0 10ZM16 21V10m-4 4 4-4 4 4",
  gem: "M3 12l6-7h14l6 7-13 16ZM3 12h26M10 12l6 16 6-16-6-7Z",
};
export function icon(key) {
  return `<svg aria-hidden="true" viewBox="0 0 32 32"><path d="${icons[key]}"/></svg>`;
}
