import test from "node:test";
import assert from "node:assert/strict";
import { questions, plan, icon } from "../src/web/guide.js";
test("おまかせを含む全組み合わせで生成指示と遊び方が一致する", () => {
  const options = questions.map((q) => [null, ...q.choices.keys()]);
  const wishes = new Set();
  for (const mood of options[0])
    for (const goal of options[1])
      for (const activity of options[2]) {
        const answers = [mood, goal, activity];
        const result = plan(answers);
        assert.equal(result.activity, questions[2].choices[activity]?.[1]);
        assert.ok(result.wish.length > 0 && result.wish.length <= 600);
        questions.forEach((q, i) =>
          q.choices.forEach(([label, key, direction], index) => {
            assert.equal(result.wish.includes(direction), answers[i] === index);
            assert.ok(!result.wish.includes(label));
            assert.ok(!icon(key).includes("undefined"));
          }),
        );
        wishes.add(result.wish);
      }
  assert.equal(wishes.size, 125);
});
