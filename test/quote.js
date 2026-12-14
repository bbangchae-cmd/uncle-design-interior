import { test } from "node:test";
import assert from "node:assert/strict";
import { quote, grades, fullBase, buildings, processes, extras } from "../src/model.js";

const base = {
  area: 33,
  building: "아파트",
  grade: "표준형",
  rooms: 3,
  baths: 1,
  scope: "full",
  processes: [],
  extras: [],
};

test("등급별 평당 단가는 공정 구성의 합과 같다", () => {
  const sums = grades.map((_, gi) =>
    fullBase.reduce((sum, c) => sum + c.rates[gi], 0),
  );
  assert.deepEqual(sums, grades.map((g) => g.rate));
});

test("표준형 33평 전체 올수리는 6,600만 원", () => {
  const q = quote(base);
  assert.equal(q.subtotal, 66_000_000);
  assert.equal(q.total, 66_000_000);
  assert.equal(q.rows.length, 5);
  assert.equal(q.factor.amount, 0);
});

test("실속형·고급형 24평 전체 올수리", () => {
  assert.equal(quote({ ...base, area: 24, grade: "실속형" }).total, 38_400_000);
  assert.equal(quote({ ...base, area: 24, grade: "고급형" }).total, 60_000_000);
});

test("욕실 1개 초과분은 개당 단가로 더해진다", () => {
  const one = quote(base).total;
  const two = quote({ ...base, baths: 2 }).total;
  const three = quote({ ...base, baths: 3 }).total;
  assert.equal(two - one, 4_000_000);
  assert.equal(three - two, 4_000_000);
  const bathRow = quote({ ...base, baths: 3 }).rows.find((r) => r.key === "bath");
  assert.match(bathRow.detail, /추가 욕실 2개/);
});

test("방 개수는 3개 기준으로 조정된다", () => {
  assert.equal(quote({ ...base, rooms: 4 }).total, 66_400_000);
  assert.equal(quote({ ...base, rooms: 2 }).total, 65_600_000);
  assert.equal(quote({ ...base, rooms: 5 }).total, 66_800_000);
});

test("건물 유형 계수는 소계에 적용된다", () => {
  const villa = quote({ ...base, building: "빌라·주택" });
  assert.equal(villa.subtotal, 66_000_000);
  assert.equal(villa.factor.amount, 3_300_000);
  assert.equal(villa.total, 69_300_000);
  const shop = quote({ ...base, building: "상가·사무실" });
  assert.equal(shop.total, 72_600_000);
  const mixed = quote({ ...base, area: 30, building: "빌라·주택", grade: "실속형", rooms: 2 });
  assert.equal(mixed.subtotal, 47_680_000);
  assert.equal(mixed.total, 50_064_000);
});

test("부분 시공은 선택한 공정만 합산한다", () => {
  const paper = quote({ ...base, scope: "partial", processes: ["paper"] });
  assert.equal(paper.total, 10_890_000);
  const both = quote({ ...base, scope: "partial", processes: ["paper", "floor"] });
  assert.equal(both.total, 18_810_000);
  const bath = quote({ ...base, scope: "partial", processes: ["bath"], baths: 2 });
  assert.equal(bath.total, 13_620_000);
  const none = quote({ ...base, scope: "partial", processes: [] });
  assert.equal(none.rows.length, 1);
  assert.equal(none.total, 4_620_000);
});

test("추가 공정은 30평 초과 평수 가중과 정액 단가를 합산한다", () => {
  const all = quote({ ...base, extras: extras.map((e) => e.key) });
  assert.equal(all.extraRows.length, 5);
  assert.equal(all.total, 86_300_000);
  const small = quote({ ...base, area: 24, grade: "실속형", extras: extras.map((e) => e.key) });
  assert.equal(small.total, 57_800_000);
  const insulation = quote({ ...base, extras: ["insulation"] }).extraRows[0];
  assert.equal(insulation.amount, 5_800_000);
});

test("항목별 합계와 총액이 항상 일치한다", () => {
  const scopeValues = ["full", "partial"];
  const processSets = [[], ["paper"], ["paper", "floor", "kitchen", "bath", "film", "electric"]];
  for (const g of grades) {
    for (const b of buildings) {
      for (const scope of scopeValues) {
        for (const proc of processSets) {
          for (const area of [8, 24, 30, 33, 47, 80]) {
            for (const rooms of [1, 3, 5]) {
              for (const baths of [1, 2, 3]) {
                const q = quote({
                  area,
                  building: b.key,
                  grade: g.key,
                  rooms,
                  baths,
                  scope,
                  processes: proc,
                  extras: extras.map((e) => e.key),
                });
                const sum = q.rows.reduce((s, r) => s + r.amount, 0);
                assert.equal(sum, q.subtotal);
                assert.equal(q.total, q.subtotal + q.factor.amount);
                assert.ok(q.total > 0);
                for (const row of q.rows) {
                  assert.ok(row.label.length > 0);
                  assert.ok(row.detail.length > 0);
                  assert.ok(Number.isInteger(row.amount));
                }
              }
            }
          }
        }
      }
    }
  }
});

test("범위를 벗어난 입력은 안전한 값으로 보정된다", () => {
  const q = quote({ ...base, area: 0, rooms: 9, baths: 7, grade: "없는등급", building: "없는유형" });
  assert.equal(q.meta.area, 1);
  assert.equal(q.meta.rooms, 5);
  assert.equal(q.meta.baths, 3);
  assert.equal(q.meta.grade, "표준형");
  assert.equal(q.meta.building, "아파트");
  assert.ok(processes.length === 6);
});
test("실링팬은 선택한 대수만큼 계산되고, 해제하면 견적에서 빠진다", () => {
  const off = quote({ ...base, extras: [] });
  assert.equal(off.extraRows.length, 0);
  assert.equal(off.total, 66_000_000);

  const one = quote({ ...base, extras: ["fan"] });
  assert.equal(one.extraRows.length, 1);
  assert.equal(one.extraRows[0].count, 1);
  assert.equal(one.extraRows[0].amount, 800_000);
  assert.equal(one.extraRows[0].detail, "1대 × 80만 원");
  assert.equal(one.total, 66_800_000);

  const three = quote({ ...base, extras: ["fan"], counts: { fan: 3 } });
  assert.equal(three.extraRows[0].count, 3);
  assert.equal(three.extraRows[0].amount, 2_400_000);
  assert.equal(three.extraRows[0].detail, "3대 × 80만 원");
  assert.equal(three.total, 68_400_000);
  assert.equal(three.total - one.total, 1_600_000);
  assert.match(
    three.rows.find((r) => r.key === "extras").detail,
    /실링팬 \(팬앤코\) 3대 × 80만 원/,
  );
  assert.equal(three.meta.counts.fan, 3);
});

test("실링팬 대수는 1~6대 범위로 보정된다", () => {
  const row = (fan) =>
    quote({ ...base, extras: ["fan"], counts: { fan } }).extraRows[0];
  assert.equal(row(0).count, 1);
  assert.equal(row(2.6).count, 3);
  assert.equal(row(9).count, 6);
  assert.equal(row(9).amount, 4_800_000);
  assert.equal(row("없음").count, 1);
  assert.equal(row(undefined).count, 1);
});

