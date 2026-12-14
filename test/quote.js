import { test } from "node:test";
import assert from "node:assert/strict";
import { quote } from "../src/model.js";
test("기본 패키지", () =>
  assert.equal(quote({ area: 39, style: 0, selected: [] }).total, 78000000));
test("스타일과 선택 옵션", () =>
  assert.equal(
    quote({ area: 25, style: 1, selected: [0, 4] }).total,
    60000000,
  ));
test("모든 스타일과 옵션 조합에서 선택한 차액만 합산", () => {
  const prices = [550, 350, 280, 150, 450, 80, 160];
  for (let style = 0; style < 6; style++) {
    for (let mask = 0; mask < 128; mask++) {
      const selected = prices.map((_, i) => i).filter(i => mask & (1 << i));
      const extra = selected.reduce((sum, i) => sum + prices[i], 0);
      assert.equal(quote({area: 33, style, selected}).total, (6600 + extra) * 10000);
    }
  }
});
