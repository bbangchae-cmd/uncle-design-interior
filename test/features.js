import { test } from "node:test";
import assert from "node:assert/strict";
import {
  quote,
  extras,
  furnitureKeys,
  regions,
  grades,
  buildings,
  extraAmount,
  presets,
  timeline,
  prepChecklist,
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
  extras: [],
  counts: {},
};

test("추가 공정 카드에 보이는 금액이 실제 총액 증가분과 같다", () => {
  for (const grade of grades) {
    for (const area of [8, 18, 24, 30, 39, 45, 80]) {
      for (const rooms of [1, 3, 5]) {
        for (const scope of ["full", "partial"]) {
          const input = {
            ...base,
            area,
            rooms,
            grade: grade.key,
            scope,
            processes: scope === "partial" ? ["wallpaper"] : [],
            counts: { fan: 3, wardrobe: 2 },
          };
          const none = quote(input);
          for (const e of extras) {
            const on = quote({ ...input, extras: [e.key] });
            assert.equal(
              on.total - none.total,
              extraAmount(e, input),
              `${e.key} ${grade.key} ${area}평 ${rooms}방 ${scope}`,
            );
          }
        }
      }
    }
  }
});

test("확장·단열 금액에는 설비공사의 확장 난방배관까지 포함된다", () => {
  const ins = extras.find((e) => e.key === "insulation");
  const none = quote(base);
  const on = quote({ ...base, extras: ["insulation"] });
  const pipe = on.groups
    .find((g) => g.key === "facility")
    .lines.find((l) => l.name === "안방 확장 난방배관");
  assert.ok(pipe, "설비공사에 확장 난방배관 내역이 있어야 한다");
  assert.equal(on.total - none.total, extraAmount(ins, base));
  assert.equal(on.total - none.total, on.extraRows[0].amount);
  // 공정별 내역을 모두 더한 값과도 같아야 한다
  const added = on.groups
    .flatMap((g) => g.lines)
    .filter((l) => /아이소핑크|확장부 구조|확장·단열 시공비|확장 난방배관/.test(l.name));
  assert.equal(
    added.reduce((s, l) => s + l.amount, 0),
    on.total - none.total,
  );
});

test("추천 프리셋은 모두 유효한 조건이고 바로 견적이 계산된다", () => {
  assert.ok(presets.length >= 3);
  assert.equal(new Set(presets.map((p) => p.key)).size, presets.length);
  assert.equal(new Set(presets.map((p) => p.label)).size, presets.length);
  const styleCount = 6;
  for (const p of presets) {
    const input = { ...base, ...p.input, counts: { ...p.input.counts } };
    assert.ok(input.area >= 8 && input.area <= 80, `${p.key} 평수`);
    assert.ok(input.rooms >= 1 && input.rooms <= 5, `${p.key} 방`);
    assert.ok(input.baths >= 1 && input.baths <= 3, `${p.key} 욕실`);
    assert.ok(grades.some((g) => g.key === input.grade), `${p.key} 등급`);
    assert.ok(buildings.some((b) => b.key === input.building), `${p.key} 건물`);
    assert.ok(Number.isInteger(input.style) && input.style >= 0 && input.style < styleCount);
    const valid = [...extras.map((e) => e.key), ...furnitureKeys];
    input.extras.forEach((k) => assert.ok(valid.includes(k), `${p.key} 옵션 ${k}`));
    if (input.scope === "partial") assert.ok(input.processes.length > 0, `${p.key} 부분 공정`);
    const q = quote(input);
    assert.ok(q.total > 0, `${p.key} 총액`);
    assert.equal(
      q.groups.reduce((s, g) => s + g.amount, 0),
      q.total,
      `${p.key} 합계 일치`,
    );
    assert.ok(q.duration.label.length > 0);
  }
  // 프리셋마다 총액이 서로 달라야 비교 화면이 의미가 있다
  const totals = presets.map((p) => quote({ ...base, ...p.input }).total);
  assert.equal(new Set(totals).size, totals.length);
  // 가성비 프리셋이 프리미엄 프리셋보다 싸다
  const byKey = Object.fromEntries(presets.map((p) => [p.key, quote({ ...base, ...p.input }).total]));
  assert.ok(byKey.honeymoon < byKey.hotel);
});

test("예상 공정 일정은 고른 시공 범위의 공정만 순서대로 보여 준다", () => {
  const full = quote(base);
  const t = timeline(full);
  assert.equal(t.phases[0].key, "demolish");
  assert.equal(t.phases.at(-1).key, "check");
  const labels = t.phases.map((p) => p.label);
  assert.ok(labels.includes("도배·바닥"));
  assert.ok(labels.includes("타일·욕실"));
  assert.ok(labels.includes("가구·마감"));
  t.phases.forEach((p) => assert.match(p.when, /주차/));
  assert.equal(t.label, full.duration.label);

  const partial = quote({ ...base, scope: "partial", processes: ["wallpaper"] });
  const pt = timeline(partial);
  assert.deepEqual(
    pt.phases.map((p) => p.key),
    ["demolish", "finish", "check"],
  );
  pt.phases.forEach((p) => assert.match(p.when, /일차/));
  // 일정은 금액을 바꾸지 않는다
  assert.equal(partial.total, quote({ ...base, scope: "partial", processes: ["wallpaper"] }).total);
  // 순서 번호가 뒤로 가지 않는다
  const days = pt.phases.map((p) => Number(p.when.match(/\d+/)[0]));
  assert.deepEqual(days, [...days].sort((a, b) => a - b));
});

test("입주 전 준비 체크리스트는 고른 옵션에 맞춰 항목이 달라진다", () => {
  const plain = prepChecklist(quote(base));
  const ids = plain.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.includes("mgmt"));
  assert.ok(ids.includes("clean"));
  assert.ok(!ids.includes("permit"));
  assert.ok(!ids.includes("sash"));
  assert.ok(!ids.includes("aircon"));

  const rich = prepChecklist(
    quote({ ...base, extras: ["insulation", "sash", "aircon"], processes: ["furniture"], scope: "partial" }),
  );
  const richIds = rich.map((i) => i.id);
  assert.ok(richIds.includes("permit"));
  assert.ok(richIds.includes("sash"));
  assert.ok(richIds.includes("aircon"));
  assert.ok(richIds.includes("measure"));
  rich.forEach((i) => assert.ok(i.label && i.note && i.when));
});

test("시공 지역 2곳 모두 체크리스트·일정이 정상 동작한다", () => {
  for (const r of regions) {
    const q = quote({ ...base, region: r.key });
    assert.ok(timeline(q).phases.length >= 3);
    assert.ok(prepChecklist(q).length >= 4);
  }
});
