// 집고치는삼촌 견적 계산 모델
// 금액 단가는 모두 '만 원' 단위로 관리하고, 계산 결과는 '원' 단위 정수로 돌려줍니다.

const MAN = 10000;

export const buildings = [
  { key: "아파트", factor: 1, note: "표준 현장 조건" },
  { key: "빌라·주택", factor: 1.05, note: "자재 반입·철거 동선 가중 5%" },
  { key: "상가·사무실", factor: 1.1, note: "소방·전기 설비 조건 가중 10%" },
];

export const grades = [
  { key: "실속형", rate: 160, tag: "필요한 공정만 군더더기 없이" },
  {
    key: "표준형",
    rate: 200,
    tag: "가장 많이 선택하는 기본 추천",
    featured: true,
  },
  { key: "고급형", rate: 250, tag: "프리미엄 자재와 마감" },
];

// 전체 올수리: 평당 단가를 5개 공정으로 나눈 구성 (합계 = 등급별 평당 단가)
export const fullBase = [
  { key: "foundation", label: "기초·철거·보양", rates: [27, 34, 42] },
  { key: "finish", label: "도배·바닥", rates: [38, 48, 60] },
  { key: "kitchen", label: "주방 가구", rates: [35, 44, 55] },
  { key: "bath", label: "욕실", rates: [24, 30, 38] },
  { key: "electric", label: "조명·전기·필름", rates: [36, 44, 55] },
];

export const bathUnit = [300, 400, 560]; // 기본 1개 초과 욕실 1개당 (만 원)
export const roomUnit = [32, 40, 50]; // 방 3개 기준, 1개 차이당 조정 (만 원)
export const partialBaseRate = [11, 14, 17]; // 부분 시공 철거·보양 (만 원/평)

// 부분 시공: 공정별 단가 (평 단위 공정은 평당, 욕실은 개당)
export const processes = [
  { key: "paper", label: "도배", unit: "평", rates: [16, 19, 24] },
  { key: "floor", label: "바닥", unit: "평", rates: [20, 24, 30] },
  { key: "kitchen", label: "주방", unit: "평", rates: [36, 42, 52] },
  { key: "bath", label: "욕실", unit: "개", rates: [380, 450, 560] },
  { key: "film", label: "필름·몰딩", unit: "평", rates: [8, 10, 13] },
  { key: "electric", label: "조명·전기", unit: "평", rates: [26, 32, 40] },
];

// 추가 공정: base 만 원 + (30평 초과 평수 × perPyeong 만 원)
export const extras = [
  {
    key: "insulation",
    label: "확장·단열 (아이소핑크)",
    base: 550,
    perPyeong: 10,
    note: "기본 550만 원 · 30평 초과 평당 10만 원",
    icon: "expand",
  },
  {
    key: "sash",
    label: "KCC 24mm 로이유리 샷시",
    base: 700,
    perPyeong: 20,
    note: "기본 700만 원 · 30평 초과 평당 20만 원",
    icon: "box",
  },
  {
    key: "aircon",
    label: "시스템에어컨 (단내림 포함)",
    base: 450,
    perPyeong: 0,
    note: "거실·안방 2대 · 단내림 마감 포함",
    icon: "air-vent",
  },
  {
    key: "fan",
    label: "실링팬 (팬앤코)",
    base: 80,
    perPyeong: 0,
    note: "대당 80만 원 · 방마다 추가 설치",
    icon: "fan",
    max: 6, // 개수(대수)를 고를 수 있는 항목: 1~6대
    unit: "대",
  },
  {
    key: "door",
    label: "현관 초슬림 3연동 중문",
    base: 160,
    perPyeong: 0,
    note: "제품·설치비 포함",
    icon: "door-open",
  },
];

export const formatM2 = (area) => Math.round(Number(area || 0) * 3.3058);

export function gradeIndex(name) {
  const i = grades.findIndex((g) => g.key === name);
  return i < 0 ? 1 : i;
}

export function extraAmount(extra, area, count = 1) {
  const over = Math.max(0, Math.round(Number(area) || 0) - 30);
  const n = Math.min(extra.max || 1, Math.max(1, Math.round(Number(count) || 1)));
  return (extra.base + over * extra.perPyeong) * MAN * n;
}

/** 추가 공정의 설치 개수(대수). 개수를 고를 수 없는 항목은 항상 1입니다. */
export function extraCount(extra, counts) {
  return Math.min(
    extra.max || 1,
    Math.max(1, Math.round(Number(counts?.[extra.key]) || 1)),
  );
}

/**
 * @param {object} input
 * @param {number} input.area    평수
 * @param {string} input.building 건물 유형
 * @param {string} input.grade    자재 등급
 * @param {number} input.rooms    방 개수 (1~5)
 * @param {number} input.baths    욕실 개수 (1~3)
 * @param {string} input.scope    "full" | "partial"
 * @param {string[]} input.processes 부분 시공 공정 키
 * @param {string[]} input.extras  추가 공정 키
 * @param {object} input.counts  추가 공정별 설치 개수 (예: { fan: 3 })
 */
export function quote(input = {}) {
  const area = Math.min(200, Math.max(1, Math.round(Number(input.area) || 1)));
  const gi = gradeIndex(input.grade);
  const building = buildings.find((b) => b.key === input.building) || buildings[0];
  const rooms = Math.min(5, Math.max(1, Math.round(Number(input.rooms) || 3)));
  const baths = Math.min(3, Math.max(1, Math.round(Number(input.baths) || 1)));
  const scope = input.scope === "partial" ? "partial" : "full";
  const picked = processes
    .map((p) => p.key)
    .filter((k) => (input.processes || []).includes(k));
  const chosen = extras
    .map((e) => e.key)
    .filter((k) => (input.extras || []).includes(k));

  const rows = [];
  const rateOf = (key) => processes.find((p) => p.key === key).rates[gi];

  if (scope === "full") {
    fullBase.forEach((c) => {
      const rate = c.rates[gi];
      let amount = area * rate * MAN;
      let detail = `${area}평 × ${rate}만 원`;
      if (c.key === "finish" && rooms !== 3) {
        const diff = (rooms - 3) * roomUnit[gi];
        amount += diff * MAN;
        detail += ` · 방 ${rooms}개 (${diff > 0 ? "+" : "−"}${Math.abs(diff)}만 원)`;
      }
      if (c.key === "bath" && baths > 1) {
        amount += (baths - 1) * bathUnit[gi] * MAN;
        detail += ` · 추가 욕실 ${baths - 1}개 × ${bathUnit[gi]}만 원`;
      }
      rows.push({
        key: c.key,
        label: c.key === "bath" ? "욕실 (기본 1개 포함)" : c.label,
        detail,
        amount,
      });
    });
  } else {
    rows.push({
      key: "foundation",
      label: "기초·철거·보양",
      detail: `${area}평 × ${partialBaseRate[gi]}만 원 (부분 시공 범위)`,
      amount: area * partialBaseRate[gi] * MAN,
    });
    if (picked.includes("paper") || picked.includes("floor")) {
      let amount = 0;
      const parts = [];
      if (picked.includes("paper")) {
        amount += area * rateOf("paper") * MAN;
        parts.push(`도배 ${area}평 × ${rateOf("paper")}만 원`);
      }
      if (picked.includes("floor")) {
        amount += area * rateOf("floor") * MAN;
        parts.push(`바닥 ${area}평 × ${rateOf("floor")}만 원`);
      }
      if (rooms !== 3) {
        const diff = (rooms - 3) * roomUnit[gi];
        amount += diff * MAN;
        parts.push(
          `방 ${rooms}개 조정 ${diff > 0 ? "+" : "−"}${Math.abs(diff)}만 원`,
        );
      }
      rows.push({
        key: "finish",
        label: "도배·바닥",
        detail: parts.join(" · "),
        amount,
      });
    }
    if (picked.includes("kitchen")) {
      rows.push({
        key: "kitchen",
        label: "주방 가구",
        detail: `${area}평 × ${rateOf("kitchen")}만 원`,
        amount: area * rateOf("kitchen") * MAN,
      });
    }
    if (picked.includes("bath")) {
      rows.push({
        key: "bath",
        label: "욕실",
        detail: `${baths}개 × ${rateOf("bath")}만 원`,
        amount: baths * rateOf("bath") * MAN,
      });
    }
    if (picked.includes("film") || picked.includes("electric")) {
      let amount = 0;
      const parts = [];
      if (picked.includes("film")) {
        amount += area * rateOf("film") * MAN;
        parts.push(`필름·몰딩 ${area}평 × ${rateOf("film")}만 원`);
      }
      if (picked.includes("electric")) {
        amount += area * rateOf("electric") * MAN;
        parts.push(`조명·전기 ${area}평 × ${rateOf("electric")}만 원`);
      }
      rows.push({
        key: "electric",
        label: "조명·전기·필름",
        detail: parts.join(" · "),
        amount,
      });
    }
  }

  const extraRows = extras
    .filter((e) => chosen.includes(e.key))
    .map((e) => {
      const over = Math.max(0, area - 30);
      const count = e.max ? extraCount(e, input.counts) : 1;
      const amount = extraAmount(e, area, count);
      const detail = e.max
        ? `${count}${e.unit} × ${e.base}만 원`
        : over > 0 && e.perPyeong > 0
          ? `기본 ${e.base}만 원 + 30평 초과 ${over}평 × ${e.perPyeong}만 원`
          : e.note;
      return { key: e.key, label: e.label, detail, amount, count, unit: e.unit || "" };
    });

  if (extraRows.length) {
    rows.push({
      key: "extras",
      label: "추가 공정",
      detail: extraRows
        .map((r) => (r.unit ? `${r.label} ${r.detail}` : r.label))
        .join(" · "),
      amount: extraRows.reduce((sum, r) => sum + r.amount, 0),
    });
  }

  const subtotal = rows.reduce((sum, r) => sum + r.amount, 0);
  const factorAmount = Math.round(subtotal * (building.factor - 1));
  const total = subtotal + factorAmount;

  return {
    rows,
    extraRows,
    subtotal,
    factor: {
      key: "buildingFactor",
      label: `건물 유형 계수 (${building.key})`,
      detail: building.note,
      rate: building.factor,
      amount: factorAmount,
    },
    total,
    meta: {
      area,
      m2: formatM2(area),
      building: building.key,
      buildingFactor: building.factor,
      grade: grades[gi].key,
      gradeIndex: gi,
      rooms,
      baths,
      scope,
      processes: picked,
      extras: chosen,
      counts: Object.fromEntries(
        extraRows.filter((r) => r.unit).map((r) => [r.key, r.count]),
      ),
    },
  };
}
