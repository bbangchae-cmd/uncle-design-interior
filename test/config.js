import { test } from "node:test";
import assert from "node:assert/strict";
import {
  quote,
  setConfig,
  getConfig,
  DEFAULT_CONFIG,
  furnitureKeys,
  extraAmount,
  extras,
} from "../src/model.js";

const base = {
  area: 30,
  building: "아파트",
  grade: "표준형",
  rooms: 3,
  baths: 2,
  scope: "full",
  region: "busan",
  processes: [],
  extras: [...furnitureKeys],
  counts: { fan: 1, wardrobe: 1 },
};

test("설정이 없으면 기본 단가 그대로 계산한다", () => {
  setConfig(DEFAULT_CONFIG);
  const q = quote(base);
  assert.equal(q.total, 59_783_500);
  assert.equal(getConfig().travel, 2_000_000);
  assert.equal(getConfig().warranty, "시공 완료 후 1년 무상 A/S 보증");
});

test("관리자 페이지에서 바꾼 단가가 견적에 바로 반영된다", () => {
  setConfig({ ...DEFAULT_CONFIG, travel: 3_500_000 });
  const other = quote({ ...base, region: "other" });
  const travel = other.groups[13].lines.find((l) => l.name === "지방 출장·경비");
  assert.equal(travel.amount, 3_500_000);
  assert.equal(other.total, quote(base).total + 3_500_000);

  const island = quote({ ...base, extras: ["island"] }).furnitureRows.find((r) => r.key === "island");
  setConfig({ ...DEFAULT_CONFIG, furniture: { ...DEFAULT_CONFIG.furniture, island: 4_000_000 } });
  assert.equal(
    quote({ ...base, extras: ["island"] }).furnitureRows.find((r) => r.key === "island").amount,
    4_000_000,
  );
  assert.equal(island.amount, 3_200_000);
});

test("추가 공정 기준비를 바꾸면 그 공정 금액이 비율로 조정된다", () => {
  const fan = extras.find((e) => e.key === "fan");
  setConfig(DEFAULT_CONFIG);
  assert.equal(extraAmount(fan, { ...base, extras: ["fan"], counts: { fan: 1 } }), 300_000);
  setConfig({ ...DEFAULT_CONFIG, extraBase: { ...DEFAULT_CONFIG.extraBase, fan: 400_000 } });
  const price = quote({ ...base, extras: ["fan"], counts: { fan: 2 } });
  const line = price.groups[1].lines.find((l) => l.name === "실링팬");
  assert.equal(line.price, 400_000);
  assert.equal(line.amount, 800_000);
  setConfig(DEFAULT_CONFIG);
});

test("등급별 평당 단가를 올리면 그 등급 견적이 함께 올라간다", () => {
  setConfig(DEFAULT_CONFIG);
  const before = quote(base).total;
  setConfig({ ...DEFAULT_CONFIG, gradeRates: { ...DEFAULT_CONFIG.gradeRates, 표준형: 220 } });
  const after = quote(base);
  assert.ok(after.total > before);
  assert.equal(after.meta.gradeRate, 220);
  assert.ok(after.total / before < 1.1);
  const other = quote({ ...base, grade: "실속형" });
  assert.equal(other.meta.gradeRate, 160);
  setConfig(DEFAULT_CONFIG);
});

test("A/S 보증 문구와 공과잡비 평당 단가를 바꿀 수 있다", () => {
  setConfig({ ...DEFAULT_CONFIG, warranty: "시공 완료 후 2년 무상 A/S 보증", overhead: { full: 40_000, partial: 20_000 } });
  const q = quote(base);
  assert.equal(q.warranty.label, "시공 완료 후 2년 무상 A/S 보증");
  assert.equal(q.groups[13].lines[0].price, 40_000);
  assert.equal(q.groups[13].lines[0].amount, 40_000 * 30);
  setConfig(DEFAULT_CONFIG);
});

test("일부 항목만 저장해도 나머지는 기본값을 쓴다", () => {
  setConfig({ travel: 1_000_000 });
  const c = getConfig();
  assert.equal(c.travel, 1_000_000);
  assert.equal(c.extraBase.insulation, DEFAULT_CONFIG.extraBase.insulation);
  assert.equal(c.furniture.entry, DEFAULT_CONFIG.furniture.entry);
  assert.equal(c.gradeRates.고급형, 250);
  setConfig(DEFAULT_CONFIG);
  assert.equal(quote(base).total, 59_783_500);
});
