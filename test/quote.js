import { test } from "node:test";
import assert from "node:assert/strict";
import {
  quote,
  stages,
  grades,
  buildings,
  processes,
  extras,
  furnitureOptions,
  furnitureKeys,
  regions,
  koreanAmount,
  duration,
  extraAmount,
  furnitureAmount,
  variantOf,
  variantLabel,
  WARRANTY,
  summaryBreakdown,
} from "../src/model.js";

// 사이트 첫 화면 기본값: 아파트 30평 · 표준형 · 맞춤 가구 4종 포함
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

const groupOf = (q, key) => q.groups.find((g) => g.key === key);

test("견적서는 실제 견적서와 같은 14개 공정으로 구성된다", () => {
  assert.equal(stages.length, 14);
  const labels = stages.map((s) => s.label);
  assert.deepEqual(labels, [
    "철거·가설공사",
    "전기·조명공사",
    "창호공사",
    "도어공사",
    "목공공사",
    "필름공사",
    "타일공사",
    "욕실공사",
    "도장공사",
    "도배공사",
    "바닥공사",
    "가구공사",
    "설비공사",
    "공과잡비",
  ]);
  const q = quote(base);
  assert.equal(q.groups.length, 14);
  assert.equal(q.activeGroups.length, 14);
  q.groups.forEach((g, i) => assert.equal(g.no, i + 1));
});

test("전체 올수리 표준형 30평은 평당 200만 원 수준이다", () => {
  const q = quote(base);
  assert.equal(q.total, 58_883_500);
  assert.equal(q.subtotal, q.total);
  const perPyeong = q.total / base.area;
  assert.ok(perPyeong > 1_950_000 && perPyeong < 2_050_000, String(perPyeong));
  assert.equal(q.korean, "일금 오천팔백팔십팔만 삼천오백 원");
});

test("등급별 평당 단가가 실제 시공 범위에서 유지된다", () => {
  assert.equal(quote({ ...base, grade: "실속형" }).total, 48_532_000);
  assert.equal(quote({ ...base, grade: "고급형" }).total, 71_109_000);
  const per = (g) => quote({ ...base, grade: g }).total / base.area;
  assert.ok(per("실속형") > 1_600_000 && per("실속형") < 1_650_000);
  // 창호 미선택(기존 창호 유지)이면 창호 철거·장비비가 빠져 등급 단가의 약 95% 수준입니다.
  assert.ok(per("고급형") > 2_300_000 && per("고급형") < 2_600_000, String(per("고급형")));
});

test("39평 표준형에 모든 추가 공정을 넣으면 실제 견적서 규모(8~9천만 원)가 된다", () => {
  const q = quote({
    ...base,
    area: 39,
    rooms: 4,
    extras: [...furnitureKeys, ...extras.map((e) => e.key)],
    counts: { fan: 3, wardrobe: 1 },
  });
  assert.equal(q.total, 88_686_500);
  assert.deepEqual(
    q.groups.map((g) => g.no),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
  );
});

test("실링팬(팬토닉)은 대당 30만 원이고 전기·조명공사에 들어간다", () => {
  const one = quote({ ...base, extras: ["fan"], counts: { fan: 1 } });
  const three = quote({ ...base, extras: ["fan"], counts: { fan: 3 } });
  assert.equal(one.extraRows[0].amount, 300_000);
  assert.equal(three.extraRows[0].amount, 900_000);
  assert.equal(three.total - one.total, 600_000);
  const fan = groupOf(three, "electric").lines.filter((l) => l.name === "실링팬");
  assert.equal(fan.length, 1);
  assert.equal(fan[0].qty, 3);
  assert.equal(fan[0].unit, "대");
  assert.equal(fan[0].price, 300_000);
  assert.equal(fan[0].spec, "팬토닉");
  assert.equal(three.meta.counts.fan, 3);
  assert.equal(extraAmount(extras.find((e) => e.key === "fan"), { ...base, counts: { fan: 2 } }), 600_000);
});

test("실링팬 대수는 1~6대 범위로 보정된다", () => {
  const amount = (fan) =>
    quote({ ...base, extras: ["fan"], counts: { fan } }).extraRows[0].amount;
  assert.equal(amount(0), 300_000);
  assert.equal(amount(2.6), 900_000);
  assert.equal(amount(9), 1_800_000);
  assert.equal(amount(undefined), 300_000);
});

test("추가 공정은 각각 정해진 공정(14개 분류)의 내역으로 들어간다", () => {
  const q = quote({
    ...base,
    extras: ["sash", "insulation", "aircon", "door"],
  });
  const names = (key) => groupOf(q, key).lines.map((l) => l.name).join("|");
  assert.match(names("window"), /KCC 발코니 이중창 250/);
  assert.match(names("carpentry"), /아이소핑크 30T/);
  assert.match(names("facility"), /시스템에어컨/);
  assert.match(names("facility"), /안방 확장 난방배관/);
  assert.match(names("door"), /현관 초슬림 3연동 중문/);
  assert.equal(q.extraRows.length, 4);
});

test("실제 견적서의 자재 규격이 내역에 그대로 쓰인다", () => {
  const q = quote(base);
  const all = q.groups.flatMap((g) => g.lines);
  const spec = (name) => all.find((l) => l.name === name)?.spec;
  assert.equal(spec("실크벽지"), "LX 디아망 실크");
  assert.equal(spec("마루"), "구정마루 마블러스젠 600×600");
  assert.equal(spec("주방가구 (상·하부)"), "예림 포그그레이");
  assert.equal(spec("양변기"), "아메리칸스탠다드 c4100");
  assert.equal(spec("액체방수"), "아덱스");
  assert.equal(spec("몰딩"), "영림 ps170 25*12");
  assert.equal(spec("걸레받이"), "영림 ps170 30*9");
  assert.equal(spec("2인치 다운라이트"), "삼성 LED 6W (거실·주방·방)");
  assert.equal(spec("T5 간접조명"), "더벤");
  assert.equal(spec("공용부 유럽형 스위치"), "르그랑");
  assert.equal(spec("스위치·콘센트"), "아테온st");
});

test("부분 시공은 고른 공정 + 기본 철거·보양 + 공과잡비만 출력한다", () => {
  const q = quote({ ...base, scope: "partial", processes: ["wallpaper", "flooring"] });
  assert.deepEqual(
    q.activeGroups.map((g) => g.key),
    ["demolition", "wallpaper", "flooring", "overhead"],
  );
  assert.equal(q.total, 10_959_336);
  const none = quote({ ...base, scope: "partial", processes: [] });
  assert.deepEqual(none.activeGroups.map((g) => g.key), ["demolition", "overhead"]);
  assert.ok(none.total > 0);
  assert.equal(processes.length, 8);
});

test("부분 시공에서도 추가 공정은 해당 공정 내역으로 들어간다", () => {
  const q = quote({ ...base, scope: "partial", processes: ["wallpaper"], extras: ["fan", "sash"] });
  assert.ok(q.activeGroups.some((g) => g.key === "electric"));
  assert.match(groupOf(q, "window").lines.map((l) => l.name).join("|"), /KCC/);
  assert.ok(groupOf(q, "electric").lines.every((l) => l.name === "실링팬"));
});

test("건물 유형 계수는 공과잡비 안의 현장 조건 가중으로 들어간다", () => {
  const villa = quote({ ...base, building: "빌라·주택" });
  const shop = quote({ ...base, building: "상가·사무실" });
  const apartment = quote(base);
  const processSum = (q) =>
    q.groups.filter((g) => g.key !== "overhead").reduce((s, g) => s + g.amount, 0);
  assert.equal(villa.factor.amount, Math.round(processSum(villa) * 0.05));
  assert.equal(shop.factor.amount, Math.round(processSum(shop) * 0.1));
  assert.equal(apartment.factor.amount, 0);
  assert.equal(groupOf(apartment, "overhead").lines.length, 1);
  assert.equal(groupOf(villa, "overhead").lines.length, 2);
  assert.match(groupOf(villa, "overhead").lines[1].name, /현장 조건 가중/);
});

test("공과잡비는 평당 3만 원(부분 시공은 2만 원)이다", () => {
  const full = groupOf(quote(base), "overhead");
  assert.equal(full.lines[0].price, 30_000);
  assert.equal(full.lines[0].qty, 30);
  assert.equal(full.amount, 900_000);
  const partial = groupOf(quote({ ...base, scope: "partial", processes: ["paper"] }), "overhead");
  assert.equal(partial.lines[0].price, 20_000);
});

test("한글 금액 변환", () => {
  assert.equal(koreanAmount(64_000_000), "일금 육천사백만 원");
  assert.equal(koreanAmount(87_800_000), "일금 팔천칠백팔십만 원");
  assert.equal(koreanAmount(123_456_789), "일금 일억 이천삼백사십오만 육천칠백팔십구 원");
  assert.equal(koreanAmount(100_000_000), "일금 일억 원");
  assert.equal(koreanAmount(5_500), "일금 오천오백 원");
  assert.equal(koreanAmount(0), "일금 영 원");
});

test("예상 공사 기간은 평수와 공정 수에 따라 달라진다", () => {
  // 전체 올수리는 자재 수급·검수까지 고려해 최소 5주로 잡는다.
  assert.equal(duration({ scope: "full", area: 18 }).short, "5주");
  assert.equal(duration({ scope: "full", area: 30 }).short, "5~6주");
  assert.equal(duration({ scope: "full", area: 40 }).short, "6~7주");
  [18, 24, 30, 34, 39, 45, 60].forEach((area) => {
    const d = duration({ scope: "full", area });
    assert.ok(d.days >= 35, `${area}평 전체 올수리는 최소 5주(35일) 이상`);
    assert.match(d.label, /^(5|6|7)주$|^(5|6)~(6|7)주$/);
  });
  const paper = duration({ scope: "partial", processes: ["wallpaper"] });
  assert.match(paper.label, /약 \d~\d일/);
  const bath = duration({ scope: "partial", processes: ["bath", "tile", "flooring"] });
  assert.ok(bath.days > paper.days);
  assert.equal(WARRANTY.years, 1);
  assert.match(WARRANTY.label, /1년 무상 A\/S/);
});

test("항목별 합계와 총액이 항상 일치한다", () => {
  const processSets = [
    [],
    ["wallpaper"],
    ["wallpaper", "flooring", "furniture", "bath", "tile", "film", "electric", "door"],
  ];
  for (const g of grades) {
    for (const b of buildings) {
      for (const scope of ["full", "partial"]) {
        for (const proc of processSets) {
          for (const area of [1, 8, 20, 30, 45, 80, 200]) {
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
                  extras: [...furnitureKeys, ...extras.map((e) => e.key)],
                  counts: { fan: 3, wardrobe: 2 },
                });
                const sum = q.groups.reduce((s, gr) => s + gr.amount, 0);
                assert.equal(sum, q.total);
                assert.equal(q.korean, koreanAmount(q.total));
                assert.ok(q.total > 0);
                for (const gr of q.groups) {
                  const lineSum = gr.lines.reduce((s, l) => s + l.amount, 0);
                  assert.equal(lineSum, gr.amount);
                  for (const l of gr.lines) {
                    assert.ok(l.name.length > 0);
                    assert.ok(Number.isInteger(l.amount));
                    assert.equal(l.amount, Math.round(l.qty * l.price));
                    if (l.info) {
                      assert.equal(l.amount, 0);
                      continue;
                    }
                    assert.ok(l.amount > 0);
                  }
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
  const q = quote({
    ...base,
    area: 0,
    rooms: 9,
    baths: 7,
    grade: "없는등급",
    building: "없는유형",
  });
  assert.equal(q.meta.area, 1);
  assert.equal(q.meta.rooms, 5);
  assert.equal(q.meta.baths, 3);
  assert.equal(q.meta.grade, "표준형");
  assert.equal(q.meta.building, "아파트");
  assert.ok(q.total > 0);
});

test("방·욕실 개수가 늘면 도어·욕실 내역이 늘어난다", () => {
  const small = quote({ ...base, rooms: 2, baths: 1 });
  const big = quote({ ...base, rooms: 5, baths: 3 });
  assert.ok(groupOf(big, "door").amount > groupOf(small, "door").amount);
  assert.ok(groupOf(big, "bath").amount > groupOf(small, "bath").amount);
  assert.equal(groupOf(small, "bath").lines[0].qty, 1);
  assert.equal(groupOf(big, "bath").lines[0].qty, 3);
});

test("시공 지역: 타지역은 공과잡비에 지방 출장·경비가 반영된다", () => {
  assert.equal(regions.length, 2);
  assert.deepEqual(
    regions.map((r) => r.key),
    ["busan", "other"],
  );
  const busan = quote(base);
  const other = quote({ ...base, region: "other" });
  assert.equal(groupOf(busan, "overhead").lines.length, 1);
  const travel = groupOf(other, "overhead").lines.find((l) => l.name === "지방 출장·경비");
  assert.ok(travel);
  assert.equal(travel.amount, 2_000_000);
  assert.equal(travel.note, "지역·현장 여건에 따라 실비 조정");
  assert.equal(other.total - busan.total, 2_000_000);
  assert.equal(other.meta.region, "other");
  assert.equal(busan.meta.region, "busan");
});

test("맞춤 가구 옵션은 12. 가구공사 내역과 집계에 바로 반영된다", () => {
  const none = quote({ ...base, extras: [] });
  const island = quote({ ...base, extras: ["island"] });
  assert.equal(island.total - none.total, 3_200_000);
  assert.ok(groupOf(island, "furniture").lines.some((l) => l.name === "독립식 아일랜드"));
  assert.ok(!groupOf(island, "furniture").lines.some((l) => l.name === "현관장"));

  const all = quote({ ...base, extras: furnitureKeys, counts: { wardrobe: 2 } });
  const rows = Object.fromEntries(all.furnitureRows.map((r) => [r.key, r.amount]));
  assert.equal(rows.island, 3_200_000);
  assert.equal(rows.wardrobe, 3_000_000);
  assert.equal(rows.fridge, 1_250_000);
  assert.equal(rows.entry, 1_950_000);
  assert.equal(all.furnitureRows.find((r) => r.key === "wardrobe").count, 2);
  assert.deepEqual(all.meta.furniture, furnitureKeys);
  assert.equal(furnitureOptions.length, 4);
  assert.equal(furnitureAmount(furnitureOptions[1], { wardrobe: 3 }), 4_500_000);
  assert.equal(furnitureAmount(furnitureOptions[0], {}), 3_200_000);

  // 부분 시공에서 가구 공정을 고르지 않으면 들어가지 않는다
  const partial = quote({ ...base, scope: "partial", processes: ["wallpaper"], extras: furnitureKeys });
  assert.equal(groupOf(partial, "furniture").active, false);
  const kitchen = quote({ ...base, scope: "partial", processes: ["furniture"], extras: ["island"] });
  assert.ok(groupOf(kitchen, "furniture").lines.some((l) => l.name === "독립식 아일랜드"));
});

test("확장·단열을 고르면 철거·가설공사에 행위허가·관리사무소 실비 안내가 붙는다", () => {
  const q = quote({ ...base, extras: [...furnitureKeys, "insulation"] });
  const info = groupOf(q, "demolition").lines.find((l) => l.info);
  assert.ok(info);
  assert.match(info.name, /행위허가/);
  assert.match(info.spec, /엘리베이터 사용료/);
  assert.equal(info.unit, "안내");
  assert.equal(info.amount, 0);
  assert.ok(!quote(base).groups[0].lines.some((l) => l.info));
  assert.ok(q.total > quote(base).total);
  // 안내 줄은 합계에 영향이 없다
  const sum = groupOf(q, "demolition").lines.reduce((s, l) => s + l.amount, 0);
  assert.equal(sum, groupOf(q, "demolition").amount);
});

test("손님용 6개 대표 공정 요약은 14개 공정 합계와 일치한다", () => {
  const full = quote(base);
  const rows = summaryBreakdown(full);
  assert.equal(rows.length, 6);
  assert.equal(
    rows.reduce((sum, r) => sum + r.amount, 0),
    full.total,
  );
  assert.deepEqual(
    rows.filter((r) => r.amount > 0).map((r) => r.label),
    ["기초·철거", "도배·바닥", "주방·가구", "욕실·타일", "창호·도어·목공", "전기·조명·기타"],
  );
  const partial = quote({ ...base, scope: "partial", processes: ["wallpaper", "flooring"] });
  assert.equal(
    summaryBreakdown(partial).reduce((sum, r) => sum + r.amount, 0),
    partial.total,
  );
});

test("관리자가 화면에서 고친 공정별 금액(overrides)이 합계·요약·세부 내역에 반영된다", () => {
  const plain = quote(base);
  const base1 = groupOf(plain, "demolition").amount;
  const edited = quote({ ...base, overrides: { demolition: base1 + 1_000_000 } });
  assert.equal(groupOf(edited, "demolition").amount, base1 + 1_000_000);
  assert.equal(edited.total, plain.total + 1_000_000);
  assert.equal(
    summaryBreakdown(edited).reduce((sum, r) => sum + r.amount, 0),
    edited.total,
  );
  const adjust = groupOf(edited, "demolition").lines.at(-1);
  assert.equal(adjust.name, "관리자 금액 조정");
  assert.equal(adjust.amount, 1_000_000);
  // 조정을 지우거나 원래 금액으로 되돌리면 원래 견적과 같아진다
  assert.equal(quote({ ...base, overrides: {} }).total, plain.total);
  assert.equal(quote({ ...base, overrides: { demolition: base1 } }).total, plain.total);
  // 0원으로 내리면 그 공정이 비고, 총액에서 빠진다
  const zero = quote({ ...base, overrides: { demolition: 0 } });
  assert.equal(groupOf(zero, "demolition").amount, 0);
  assert.equal(zero.total, plain.total - base1);
  // 부분 시공에서도 동일하게 동작한다
  const partial = quote({ ...base, scope: "partial", processes: ["wallpaper", "flooring"] });
  const wall = groupOf(partial, "wallpaper").amount;
  const partialEdited = quote({
    ...base,
    scope: "partial",
    processes: ["wallpaper", "flooring"],
    overrides: { wallpaper: wall - 500_000 },
  });
  assert.equal(partialEdited.total, partial.total - 500_000);
});

test("오늘의집 인기 자재 선택은 평수·개소 비례로 총액에 가감된다", () => {
  const base = { building: "아파트", area: 30, rooms: 3, baths: 2, grade: "표준형", scope: "full" };
  const plain = quote(base);
  assert.equal(plain.materialsDelta, 0);
  assert.deepEqual(quote({ ...base, materials: {} }).total, plain.total);

  // 평당 차액 × 평수 (벽지 3.7만 - 기본 7.0만 = -3.3만 × 30평 = -99만)
  const wall = quote({ ...base, materials: { wallpaper: 0 } });
  assert.equal(wall.materialsDelta, -990_000);
  assert.equal(wall.total, plain.total - 990_000);
  assert.equal(groupOf(wall, "wallpaper").lines.at(-1).name, "자재 선택 — 벽지");

  // 수전은 욕실 개소 비례 (필로토 슈티에싱크 22.4만 - 6.6만 = +15.8만 × 욕실 2개소)
  const faucet = quote({ ...base, materials: { faucet: 3 } });
  assert.equal(faucet.materialsDelta, 316_000);

  // 여러 자재를 함께 고르면 차액이 합산되고 그룹 합계는 총액과 일치한다
  const many = quote({ ...base, materials: { wallpaper: 0, floor: 5, tile: 4, faucet: 3, switch: 3 } });
  assert.equal(many.materialsDelta, 2_046_000);
  assert.equal(
    many.groups.reduce((sum, g) => sum + g.amount, 0),
    many.total,
  );
  assert.equal(
    summaryBreakdown(many).reduce((sum, r) => sum + r.amount, 0),
    many.total,
  );

  // 부분 시공에서 고르지 않은 공정의 자재 차액은 반영되지 않는다
  const partial = quote({ ...base, scope: "partial", processes: ["wallpaper"], materials: { floor: 5, tile: 4 } });
  assert.equal(partial.materialsDelta, 0);

  // 범위를 벗어난 선택은 기본 자재로 돌아간다
  assert.equal(quote({ ...base, materials: { floor: 99 } }).materialsDelta, 0);
});

/* ── 창호(샷시)·중문 종류 선택 ─────────────────────────────────────────── */

test("창호는 부분·전체·프리미엄 중에서 교체 범위를 고른다", () => {
  const none = quote(base);
  const of = (variant) =>
    quote({ ...base, extras: [...base.extras, "sash"], variants: variant ? { sash: variant } : {} });
  const win = (q) => groupOf(q, "window");

  // 미선택(기존 창호 유지): 창호공사 금액 0
  assert.equal(win(none).amount, 0);
  assert.ok(win(none).lines.every((l) => l.info));

  // 부분 교체 350만 · 전체 PVC 이중창 820만 · 프리미엄 시스템창호 1,320만 (30평 표준형)
  assert.equal(win(of("partial")).amount, 3_500_000);
  assert.equal(win(of("full")).amount, 8_200_000);
  assert.equal(win(of("premium")).amount, 13_200_000);
  assert.match(win(of("premium")).lines.map((l) => `${l.name} ${l.spec}`).join("|"), /시스템창호/);
  assert.match(win(of("partial")).lines.map((l) => l.spec).join("|"), /부분 교체/);

  // 카드에 보이는 금액(+350만 등) = 실제 총액 증가분
  ["partial", "full", "premium"].forEach((key) => {
    const q = of(key);
    assert.equal(q.total - none.total, q.extraRows.find((r) => r.key === "sash").amount);
  });

  // 종류를 고르지 않고 켜면 전체 교체가 기본
  assert.equal(of(null).total, of("full").total);
  // 알 수 없는 값은 기본값으로 돌아간다
  assert.equal(of("hack").total, of("full").total);
  assert.equal(variantLabel(extras.find((e) => e.key === "sash"), { sash: "partial" }), "부분 교체");
  assert.equal(variantOf(extras.find((e) => e.key === "sash"), {})?.key, "full");
});

test("중문은 초슬림 3연동·스윙·원슬라이딩 중에서 고른다", () => {
  const none = quote(base);
  const of = (variant) => quote({ ...base, extras: [...base.extras, "door"], variants: { door: variant } });
  const amount = (key) => of(key).extraRows.find((r) => r.key === "door").amount;

  assert.equal(amount("slim"), 1_200_000);
  assert.equal(amount("swing"), 1_500_000);
  assert.equal(amount("sliding"), 2_000_000);
  assert.equal(of("slim").total - none.total, 1_200_000);
  assert.match(groupOf(of("sliding"), "door").lines.map((l) => l.name).join("|"), /원슬라이딩/);
  // 중문을 고르지 않으면 중문 금액 없이 도어공사만 남는다
  assert.equal(none.extraRows.some((r) => r.key === "door"), false);
});

test("30평 표준 올수리 + 중문·부분창호는 오늘의집 평균(5~6천만 원대)에 들어온다", () => {
  const typical = quote({
    ...base,
    extras: [...base.extras, "door", "sash"],
    variants: { door: "slim", sash: "partial" },
  });
  assert.equal(typical.total, 63_583_500);
  assert.ok(typical.total >= 50_000_000 && typical.total < 70_000_000, String(typical.total));
  assert.deepEqual(typical.meta.variants, { sash: "partial", door: "slim" });
  assert.equal(typical.extraRows.find((r) => r.key === "sash").label, "창호 부분 교체");
});

test("종류 선택은 등급·면적에 따라 함께 조정된다", () => {
  const value = (variant) => quote({ ...base, grade: "고급형", extras: [...base.extras, "sash"], variants: { sash: variant } });
  assert.ok(groupOf(value("partial"), "window").amount > 3_500_000);
  assert.ok(groupOf(value("full"), "window").amount > 8_200_000);
  const small = quote({ area: 18, rooms: 2, extras: ["sash"], variants: { sash: "full" } });
  const big = quote({ area: 40, rooms: 4, extras: ["sash"], variants: { sash: "full" } });
  assert.ok(groupOf(big, "window").amount > groupOf(small, "window").amount);
});

/* ── 세부 품목(줄) 단위 조정: 단가·수량 직접 수정, 품목 현장 확인 ────────── */

const lineOf = (q, key) => q.groups.flatMap((g) => g.lines).find((l) => l.key === key);
const groupSum = (q) =>
  q.groups.reduce((sum, g) => sum + g.lines.filter((l) => !l.siteCheck).reduce((s, l) => s + l.amount, 0), 0);

test("세부 품목 키는 공정::품목 모양이고 이름이 같은 줄은 #2로 구분된다", () => {
  const q = quote({ ...base, extras: [...base.extras, "sash"], variants: { sash: "partial" } });
  const electric = groupOf(q, "electric");
  assert.equal(electric.lines[0].key, `electric::${electric.lines[0].name}`);
  assert.ok(electric.lines.every((l) => l.key.startsWith("electric::")));
  const window = groupOf(q, "window").lines.map((l) => l.key);
  const dupes = window.filter((k) => k.includes("#"));
  assert.deepEqual(dupes, ["window::KCC 발코니 이중창 250 (고급형)#2"]);
  // 같은 조건이면 키가 늘 같다
  assert.deepEqual(quote({ ...base, extras: [...base.extras, "sash"], variants: { sash: "partial" } }).groups.map((g) => g.lines.map((l) => l.key)), q.groups.map((g) => g.lines.map((l) => l.key)));
});

test("품목 단가·수량을 바꾸면 그 줄 금액·공정 소계·집계표·합계가 다시 계산된다", () => {
  const plain = quote(base);
  const target = groupOf(plain, "electric").lines.find((l) => l.name === "2인치 다운라이트");
  const group = groupOf(plain, "electric").amount;
  const edited = quote({ ...base, lineOverrides: { [target.key]: { price: 6000, qty: 20 } } });
  const line = lineOf(edited, target.key);
  assert.equal(line.price, 6000);
  assert.equal(line.qty, 20);
  assert.equal(line.amount, 120_000);
  assert.equal(line.edited, true);
  assert.equal(groupOf(edited, "electric").amount, group - target.amount + 120_000);
  assert.equal(edited.total, plain.total - target.amount + 120_000);
  // 집계표(6묶음 요약)와 한글 합계도 같은 금액을 본다
  assert.equal(summaryBreakdown(edited).reduce((s, b) => s + b.amount, 0), edited.total);
  assert.equal(edited.korean, quote({ ...base, overrides: { electric: groupOf(edited, "electric").amount } }).korean);
  // 원래 값으로 되돌리면 원래 견적과 같다
  assert.equal(quote({ ...base, lineOverrides: { [target.key]: { price: target.price, qty: target.qty } } }).total, plain.total);
});

test("품목 수량만 바꿔도 금액이 수량×단가로 즉시 다시 계산된다", () => {
  const plain = quote(base);
  const target = groupOf(plain, "electric").lines.find((l) => l.name === "시공비");
  const edited = quote({ ...base, lineOverrides: { [target.key]: { price: target.price, qty: target.qty + 2 } } });
  assert.equal(lineOf(edited, target.key).amount, (target.qty + 2) * target.price);
  assert.equal(edited.total, plain.total + 2 * target.price);
});

test("품목 단가는 소수 수량(3.9식)을 그대로 두고 고칠 수 있다", () => {
  const plain = quote(base);
  const cabinet = groupOf(plain, "furniture").lines.find((l) => l.qty === 3.9 || l.name.includes("주방가구"));
  const edited = quote({ ...base, lineOverrides: { [cabinet.key]: { price: 3_000_000, qty: cabinet.qty } } });
  assert.equal(lineOf(edited, cabinet.key).qty, cabinet.qty);
  assert.equal(lineOf(edited, cabinet.key).amount, Math.round(cabinet.qty * 3_000_000));
  assert.equal(edited.total, plain.total - cabinet.amount + Math.round(cabinet.qty * 3_000_000));
});

test("공정 총액 조정이 있으면 품목 수정분 위에 그 금액이 최종값이 된다", () => {
  const plain = quote(base);
  const target = groupOf(plain, "electric").lines.find((l) => l.name === "2인치 다운라이트");
  const both = quote({
    ...base,
    overrides: { electric: 5_000_000 },
    lineOverrides: { [target.key]: { price: 6000, qty: 20 } },
  });
  assert.equal(groupOf(both, "electric").amount, 5_000_000);
  // 공정 조정을 풀면 품목 수정분이 그대로 남는다
  const lineOnly = quote({ ...base, lineOverrides: { [target.key]: { price: 6000, qty: 20 } } });
  const noOverride = quote({ ...base, overrides: {}, lineOverrides: { [target.key]: { price: 6000, qty: 20 } } });
  assert.equal(groupOf(lineOnly, "electric").amount, groupOf(noOverride, "electric").amount);
});

test("품목 현장 확인은 그 줄만 합계에서 빼고 같은 공정의 다른 품목은 남긴다", () => {
  const plain = quote(base);
  const target = groupOf(plain, "electric").lines.find((l) => l.name === "2인치 다운라이트");
  const group = groupOf(plain, "electric").amount;
  const checked = quote({ ...base, lineSiteChecks: [target.key, target.key] });
  assert.equal(checked.lineSiteCheckCount, 1);
  assert.deepEqual(checked.lineSiteCheckItems, [
    { key: target.key, name: "2인치 다운라이트", spec: target.spec, no: 2, label: "전기·조명공사" },
  ]);
  assert.equal(lineOf(checked, target.key).siteCheck, true);
  assert.equal(groupOf(checked, "electric").amount, group - target.amount);
  assert.equal(checked.total, plain.total - target.amount);
  assert.equal(checked.siteCheckNote, "현장 확인 1개 품목 별도");
  assert.equal(checked.siteCheckCount, 0);
  // 합계는 품목 금액을 뺀 값과 같고, 남은 품목 금액 합과도 같다
  assert.equal(groupSum(checked), checked.subtotal);
  assert.equal(summaryBreakdown(checked).reduce((s, b) => s + b.amount, 0), checked.total);
});

test("공정 현장 확인과 품목 현장 확인은 개수를 합쳐 안내하고 모두 합계에서 뺀다", () => {
  const plain = quote(base);
  const a = groupOf(plain, "electric").lines.find((l) => l.name === "T5 간접조명");
  const b = groupOf(plain, "electric").lines.find((l) => l.name === "시공비");
  const both = quote({ ...base, siteChecks: ["bath"], lineSiteChecks: [a.key, b.key] });
  assert.equal(both.siteCheckCount, 1);
  assert.equal(both.lineSiteCheckCount, 2);
  assert.equal(both.siteCheckItemCount, 3);
  assert.equal(both.siteCheckNote, "현장 확인 3개 항목 별도 (공정 1개 · 품목 2개)");
  assert.equal(both.total, plain.total - groupOf(plain, "bath").amount - a.amount - b.amount);
  // 공정 단위 확인만 있으면 예전과 같은 문구
  // 공정 단위 확인만 있으면 예전과 같은 문구
  assert.equal(quote({ ...base, siteChecks: ["bath"] }).siteCheckNote, "현장 확인 1개 공정 별도");
  assert.equal(quote(base).siteCheckNote, "");
});

test("품목 조정은 안내줄(l.info)을 건드리지 않고 잘못된 값은 무시한다", () => {
  const info = quote({ ...base, extras: [...base.extras, "insulation"] });
  const row = groupOf(info, "demolition").lines.find((l) => l.info);
  assert.ok(row);
  const after = quote({
    ...base,
    extras: [...base.extras, "insulation"],
    lineOverrides: { [row.key]: { price: 999_999, qty: 9 } },
    lineSiteChecks: [row.key],
  });
  const same = groupOf(after, "demolition").lines.find((l) => l.key === row.key);
  assert.equal(same.info, true);
  assert.equal(same.amount, 0);
  assert.equal(after.lineSiteCheckCount, 0);
  assert.equal(after.total, info.total);
  // 모양이 틀린 품목 조정은 아무 효과가 없다
  const junk = quote({ ...base, lineOverrides: { "electric::없는 품목": { price: 1, qty: 1 } }, lineSiteChecks: ["electric::없는 품목"] });
  assert.equal(junk.total, quote(base).total);
  assert.equal(junk.lineSiteCheckCount, 0);
  const badPrice = quote({ ...base, lineOverrides: { "electric::시공비": { price: -5, qty: 1 } } });
  assert.equal(lineOf(badPrice, "electric::시공비").price, quote(base).groups.find((g) => g.key === "electric").lines.find((l) => l.name === "시공비").price);
});
