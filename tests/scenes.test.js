import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

for (const [name, activity] of [
  ["cocoon", "eye"],
  ["rings", "cloud"],
  ["mushrooms", "gem"],
  ["moon", undefined],
]) {
  test(name + " の同梱シーンを読み込める", () => {
    const scene = JSON.parse(
      readFileSync(
        new URL("../scenes/" + name + ".json", import.meta.url),
        "utf8",
      ),
    );
    assert.ok(scene.title);
    assert.equal(scene.activity, activity);
    assert.ok(["land", "lake"].includes(scene.terrain));
    for (const key of ["sky", "sun", "horizon", "mountain", "ground", "accent"])
      assert.match(scene[key], /^#[a-f0-9]{6}$/i);
    assert.ok(scene.parts.length > 0 && scene.parts.length <= 150);
    for (const part of scene.parts) {
      assert.equal(part.length, 10);
      assert.ok(
        [
          "box",
          "sphere",
          "cone",
          "cylinder",
          "ring",
          "crystal",
          "light",
          "rock",
        ].includes(part[0]),
      );
      assert.match(part[1], /^#[a-f0-9]{6}$/i);
      assert.ok(part.slice(2, 9).every(Number.isFinite));
      assert.ok(["still", "float", "spin"].includes(part[9]));
    }
  });
}
