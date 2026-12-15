// 집고치는삼촌 견적 계산 모델
// 실제 시공 견적서(옥계현진에버빌)의 14개 공정 구조·자재 규격·단가를 그대로 따릅니다.
// 모든 금액은 '원' 단위 정수입니다.

const MAN = 10000;

/**
 * 기본 단가/설정. Cloudflare Worker(`uncle-design-ai` GET /config)에서 관리자가 바꾼 값이
 * 있으면 페이지를 열 때 그 값으로 덮어씁니다.
 * cloudflare/worker.js 의 DEFAULT_CONFIG 와 같은 값이어야 합니다.
 */
export const DEFAULT_CONFIG = {
  version: 1,
  gradeRates: { 실속형: 160, 표준형: 200, 고급형: 250 },
  extraBase: {
    insulation: 5500000,
    sash: 7000000,
    aircon: 4500000,
    fan: 300000,
    door: 1600000,
  },
  furniture: {
    island: 3200000,
    wardrobe: 1500000,
    fridge: 1250000,
    entry: 1950000,
  },
  overhead: { full: 30000, partial: 20000 },
  travel: 2000000,
  warranty: "시공 완료 후 1년 무상 A/S 보증",
  updatedAt: null,
};

const clone = (value) => JSON.parse(JSON.stringify(value));
const toInt = (value, fallback) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

let CONFIG = clone(DEFAULT_CONFIG);

/** 관리자 페이지에서 저장한 설정을 현재 계산에 반영합니다(빠진 항목은 기본값). */
export function setConfig(partial) {
  const next = clone(DEFAULT_CONFIG);
  if (partial && typeof partial === "object") {
    const g = partial.gradeRates || {};
    Object.keys(next.gradeRates).forEach((k) => {
      next.gradeRates[k] = toInt(g[k], next.gradeRates[k]) || next.gradeRates[k];
    });
    const e = partial.extraBase || {};
    Object.keys(next.extraBase).forEach((k) => {
      next.extraBase[k] = toInt(e[k], next.extraBase[k]);
    });
    const f = partial.furniture || {};
    Object.keys(next.furniture).forEach((k) => {
      next.furniture[k] = toInt(f[k], next.furniture[k]);
    });
    const o = partial.overhead || {};
    next.overhead.full = toInt(o.full, next.overhead.full);
    next.overhead.partial = toInt(o.partial, next.overhead.partial);
    next.travel = toInt(partial.travel, next.travel);
    if (typeof partial.warranty === "string" && partial.warranty.trim())
      next.warranty = partial.warranty.trim().slice(0, 80);
    next.updatedAt = partial.updatedAt || null;
  }
  CONFIG = next;
  return CONFIG;
}

export const getConfig = () => CONFIG;

/** 등급별 평당 단가 배율 (관리자 페이지에서 바꾼 만큼 전체 금액이 조정됩니다). */
const gradeFactor = (gi) => {
  const grade = grades[gi] || grades[1];
  const rate = CONFIG.gradeRates[grade.key] || grade.rate;
  return rate > 0 ? rate / grade.rate : 1;
};

/** 추가 공정 기준 금액 배율 (기준값 대비). */
const extraFactor = (key) => {
  const base = DEFAULT_CONFIG.extraBase[key];
  const value = CONFIG.extraBase[key];
  if (!base || value === undefined || value === null) return 1;
  return value / base;
};

const gv = (list, c) => Math.round(list[c.gi] * (c.gf || 1));

const scaleExtra = (lines, key) => {
  const f = extraFactor(key);
  if (f === 1) return lines;
  return lines.map((l) => {
    const price = Math.round(l.price * f);
    return { ...l, price, amount: Math.round(l.qty * price) };
  });
};

/** 시공 지역: 부산·양산은 출장경비 무료, 그 외 지역은 출장·숙박 경비를 반영합니다. */
export const regions = [
  { key: "busan", label: "부산·양산", note: "출장경비 무료" },
  { key: "other", label: "경남·경북 등 타지역", note: "출장·숙박 경비 반영" },
];

/** 맞춤 가구 옵션 (실제 견적서 12. 가구공사 단가). 가격은 관리자 페이지에서 조정합니다. */
export const furnitureOptions = [
  {
    key: "island",
    label: "독립식 아일랜드",
    spec: "예림 포그그레이",
    unit: "식",
    icon: "box",
    note: "주방 아일랜드 식탁 · 상판 포함",
  },
  {
    key: "wardrobe",
    label: "안방·드레스룸 붙박이장",
    spec: "예림 포그그레이",
    unit: "조",
    max: 3,
    icon: "door-open",
    note: "1조 기준 · 안방·드레스룸 조합",
  },
  {
    key: "fridge",
    label: "냉장고장 맞춤",
    spec: "예림 포그그레이",
    unit: "식",
    icon: "box",
    note: "냉장고 오픈장 · 몰딩 마감 포함",
  },
  {
    key: "entry",
    label: "현관장",
    spec: "예림 포그그레이",
    unit: "식",
    icon: "door-open",
    note: "신발장·수납장 일체형",
  },
];

export const furnitureKeys = furnitureOptions.map((o) => o.key);

/** 맞춤 가구 옵션 1개의 금액(조 수 반영). */
export function furnitureAmount(option, counts = {}) {
  const unit = CONFIG.furniture[option.key] ?? 0;
  const count = option.max
    ? Math.min(option.max, Math.max(1, Math.round(Number(counts?.[option.key]) || 1)))
    : 1;
  return unit * count;
}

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

// 부분 시공에서 고를 수 있는 공정 (14개 공정 중 해당 항목만 계산)
export const processes = [
  { key: "wallpaper", label: "도배", no: 10 },
  { key: "flooring", label: "바닥", no: 11 },
  { key: "furniture", label: "주방·가구", no: 12 },
  { key: "bath", label: "욕실", no: 8 },
  { key: "tile", label: "타일", no: 7 },
  { key: "film", label: "필름·몰딩", no: 6 },
  { key: "electric", label: "조명·전기", no: 2 },
  { key: "door", label: "도어", no: 4 },
];

// 추가 공정: 3단계에서 고르면 해당 공정(14개 분류)의 세부 내역으로 들어갑니다.
export const extras = [
  {
    key: "insulation",
    label: "확장·단열 (아이소핑크)",
    stage: 5,
    note: "확장부 구조 변경 + 아이소핑크 30T + 난방 이설",
    icon: "expand",
  },
  {
    key: "sash",
    label: "창호(샷시) 교체",
    labelShort: "창호",
    stage: 3,
    note: "미선택하면 기존 창호 유지 + 필름 리폼",
    icon: "box",
    // 창호는 교체 범위를 직접 고릅니다. 미선택 = 기존 창호 유지(창호공사 없음).
    defaultVariant: "full",
    variants: [
      {
        key: "partial",
        label: "부분 교체",
        note: "거실·안방 등 노후 창만 교체",
      },
      {
        key: "full",
        label: "전체 PVC 이중창",
        note: "KCC·LX 24mm 로이유리 · 거실·안방·작은방",
      },
      {
        key: "premium",
        label: "프리미엄 시스템창호",
        note: "독일식 시스템창호 · 고기밀·고단열",
      },
    ],
  },
  {
    key: "aircon",
    label: "시스템에어컨 (단내림 포함)",
    stage: 13,
    note: "거실 4way 포함 · 1대 추가 +150만 원",
    icon: "air-vent",
    max: 6, // 대수(1~6대). 기본 2대 = 거실 4way + 안방 1대
    unit: "대",
    defaultCount: 2,
    detail: (count) =>
      count <= 1
        ? "거실 4way 1대 · 단내림 포함"
        : `거실 4way 1대 + 실내기 ${count - 1}대 · 단내림 포함`,
  },
  {
    key: "fan",
    label: "실링팬 (팬토닉)",
    stage: 2,
    note: "대당 30만 원 · 방마다 추가 설치",
    icon: "fan",
    max: 6, // 개수(대수)를 고를 수 있는 항목: 1~6대
    unit: "대",
  },
  {
    key: "door",
    label: "현관 중문",
    labelShort: "현관",
    stage: 4,
    note: "미선택하면 현관 중문 없이 도어만 시공",
    icon: "door-open",
    defaultVariant: "slim",
    variants: [
      {
        key: "slim",
        label: "초슬림 3연동 중문",
        note: "이몸도어 · 제품·설치비 포함",
      },
      {
        key: "swing",
        label: "스윙도어·양개 중문",
        note: "양개 스윙 · 제품·설치비 포함",
      },
      {
        key: "sliding",
        label: "원슬라이딩 프리미엄",
        note: "플랫 원슬라이딩 · 제품·설치비 포함",
      },
    ],
  },
];

/**
 * 오늘의집 인테리어 자재 랭킹(o2o.ohou.se/remodeling/goods/ranks)에서 많이 팔리는 인기 자재.
 * price 단위는 '만 원'이며 unit 이 평이면 평당, 개소면 욕실·수전 1세트, 식이면 전체 1식 기준입니다.
 * base: true 가 등급 기본(표준형) 자재입니다.
 */
export const materialGroups = [
  {
    key: "wallpaper",
    label: "벽지",
    stageKey: "wallpaper",
    unit: "평",
    basis: "area",
    options: [
      { name: "신한벽지 스케치", price: 3.7, img: "./mat/wallpaper-0.webp" },
      { name: "개나리벽지 로하스", price: 4.2, img: "./mat/wallpaper-1.webp" },
      { name: "LX지인 베스띠", price: 4.4, img: "./mat/wallpaper-2.webp" },
      { name: "LX지인 디아망 회벽화이트", price: 7.0, base: true, img: "./mat/wallpaper-3.webp" },
    ],
  },
  {
    key: "floor",
    label: "바닥",
    stageKey: "flooring",
    unit: "평",
    basis: "area",
    options: [
      { name: "LX 지아자연애 장판", price: 5.3, img: "./mat/floor-0.webp" },
      { name: "한솔 SB스톤", price: 7.5, img: "./mat/floor-1.webp" },
      { name: "동화자연마루 나투스진 그란데", price: 11.4, base: true, img: "./mat/floor-2.webp" },
      { name: "LX 엑스컴포트", price: 12.1, img: "./mat/floor-3.webp" },
      { name: "구정마루 강마루 텍스처", price: 13.5, img: "./mat/floor-4.webp" },
      { name: "구정마루 프레스티지", price: 17.1, img: "./mat/floor-5.webp" },
    ],
  },
  {
    key: "tile",
    label: "타일(600각)",
    stageKey: "tile",
    unit: "평",
    basis: "bathArea",
    options: [
      { name: "LX 스타일 화이트", price: 6.6, img: "./mat/tile-0.webp" },
      { name: "승원바스 600×600", price: 8.6, img: "./mat/tile-1.webp" },
      { name: "윤현상재 이모션 화이트·라이트그레이", price: 10.3, base: true, img: "./mat/tile-2.webp" },
      { name: "토도 테라조", price: 11.3, img: "./mat/tile-3.webp" },
      { name: "윤현상재 SS45901", price: 13.5, img: "./mat/tile-4.webp" },
    ],
  },
  {
    key: "faucet",
    label: "수전",
    stageKey: "bath",
    unit: "개소",
    basis: "baths",
    options: [
      { name: "고치고 무광 스텐", price: 3.8, img: "./mat/faucet-0.webp" },
      { name: "아메리칸스탠다드 큐브P", price: 6.6, base: true, img: "./mat/faucet-1.webp" },
      { name: "필로토 하프단", price: 15.6, img: "./mat/faucet-2.webp" },
      { name: "필로토 슈티에싱크", price: 22.4, img: "./mat/faucet-3.webp" },
    ],
  },
  {
    key: "switch",
    label: "스위치·콘센트",
    stageKey: "electric",
    unit: "식",
    basis: "fixed",
    options: [
      { name: "제일전기 디아트", price: 0, base: true, img: "./mat/switch-0.webp" },
      { name: "르그랑 아펠라", price: 15, img: "./mat/switch-1.webp" },
      { name: "르그랑 엑셀", price: 45, img: "./mat/switch-2.webp" },
      { name: "유럽형 LS990", price: 85, img: "./mat/switch-3.webp" },
    ],
  },
];

/** 욕실 1개(벽+바닥) 타일 시공 면적으로 보는 기준 평수 */
export const BATH_PYEONG = 2.5;

/** 자재 선택 상태(없으면 기본)를 실제 이름·단가·수량·차액으로 풀어 줍니다. */
export function materialsMeta(input = {}) {
  const area = Math.min(200, Math.max(1, Math.round(Number(input.area) || 1)));
  const baths = Math.min(3, Math.max(1, Math.round(Number(input.baths) || 1)));
  const sel = input.materials && typeof input.materials === "object" ? input.materials : {};
  return materialGroups.map((g) => {
    const baseIndex = g.options.findIndex((o) => o.base);
    let index = Number.isInteger(sel[g.key]) ? sel[g.key] : baseIndex;
    if (!(index >= 0 && index < g.options.length)) index = baseIndex;
    const base = g.options[baseIndex];
    const option = g.options[index];
    const count =
      g.basis === "area"
        ? area
        : g.basis === "bathArea"
          ? Math.round(baths * BATH_PYEONG * 10) / 10
          : g.basis === "baths"
            ? baths
            : 1;
    const delta = Math.round((option.price - base.price) * MAN * count);
    return {
      key: g.key,
      label: g.label,
      stageKey: g.stageKey,
      unit: g.unit,
      basis: g.basis,
      count,
      index,
      baseIndex,
      changed: index !== baseIndex,
      name: option.name,
      price: option.price,
      base: base.name,
      basePrice: base.price,
      delta,
    };
  });
}

export const formatM2 = (area) => Math.round(Number(area || 0) * 3.3058);

export function gradeIndex(name) {
  const i = grades.findIndex((g) => g.key === name);
  return i < 0 ? 1 : i;
}

const line = (name, spec, qty, unit, price, note = "") => ({
  name,
  spec,
  qty,
  unit,
  price,
  amount: Math.round(Number(qty) * Number(price)),
  note,
});

/** 금액 없이 안내만 하는 줄 (행위허가·관리사무소 실비 등). 합계에는 들어가지 않습니다. */
const infoLine = (name, spec, note = "") => ({
  name,
  spec,
  qty: 1,
  unit: "안내",
  price: 0,
  amount: 0,
  note,
  info: true,
});

const ceil = (n) => Math.max(1, Math.ceil(Number(n) || 1));
const r0 = (n) => Math.round(Number(n) || 0);

/** 14개 공정 정의. base = 전체 올수리(또는 부분 시공에서 고른 공정)의 기본 내역, add = 추가 공정 내역. */
export const stages = [
  {
    no: 1,
    key: "demolition",
    label: "철거·가설공사",
    partial: true,
    partialBase: true,
    base(c) {
      const t = (v) => gv(v, c);
      const out = [];
      if (c.scope === "partial") {
        out.push(
          line(
            "부분 철거·보양",
            "철거 범위 최소",
            r0(c.area * 0.4),
            "평",
            t([24, 28, 34]),
          ),
          line(
            "공사중 폐기물 처리",
            "5톤",
            ceil(c.area / 15),
            "차",
            t([250000, 300000, 350000]),
          ),
          line(
            "엘리베이터 보양작업",
            "-",
            1,
            "식",
            t([150000, 180000, 220000]),
          ),
          line("동선 보양", "-", 1, "식", t([120000, 150000, 180000])),
        );
        return out;
      }
      out.push(
        line(
          "내부 철거 (벽체·천장·마루)",
          "-",
          c.area,
          "평",
          t([40000, 45000, 52000]),
        ),
        line(
          "마루 철거",
          "-",
          r0(c.area * 0.5),
          "평",
          t([30000, 35000, 40000]),
        ),
        line(
          "폴리싱타일 철거",
          "-",
          r0(c.area * 0.45),
          "평",
          t([60000, 75000, 85000]),
        ),
        line(
          "욕실 철거",
          "-",
          c.baths,
          "개소",
          t([550000, 650000, 750000]),
        ),
        line(
          "공사중 폐기물 처리",
          "5톤",
          ceil(c.area / 10),
          "차",
          t([250000, 300000, 350000]),
        ),
        line(
          "엘리베이터 보양작업",
          "-",
          1,
          "식",
          t([150000, 180000, 220000]),
        ),
        line("동선 보양", "-", 1, "식", t([120000, 150000, 180000])),
        line(
          "철거 인건비",
          "철거팀",
          2,
          "품",
          t([300000, 350000, 400000]),
        ),
      );
      return out;
    },
    add(c) {
      if (!c.has("insulation")) return [];
      return [
        infoLine(
          "확장 행위허가·관리사무소 실비",
          "확장구조변경 · 입주민 동의서 · 엘리베이터 사용료",
          "확장 시 관리사무소 별도 실비",
        ),
      ];
    },
  },
  {
    no: 2,
    key: "electric",
    label: "전기·조명공사",
    partial: true,
    base(c) {
      const t = (v) => gv(v, c);
      return [
        line(
          "2인치 다운라이트",
          "삼성 LED 6W (거실·주방·방)",
          r0(c.area * 2.4),
          "개",
          t([5000, 6000, 8000]),
        ),
        line(
          "T5 간접조명",
          "더벤",
          r0(c.area * 0.5),
          "개",
          t([6500, 7500, 9000]),
        ),
        line("잡철물", "-", 1, "식", t([150000, 200000, 260000])),
        line(
          "공용부 유럽형 스위치",
          "르그랑",
          1,
          "식",
          t([350000, 500000, 650000]),
        ),
        line(
          "스위치·콘센트",
          "아테온st",
          1,
          "식",
          t([300000, 400000, 520000]),
        ),
        line(
          "아일랜드 콘센트",
          "배효만",
          1,
          "식",
          t([120000, 159000, 200000]),
        ),
        line(
          "전선자재",
          "주홍관 + HV전선",
          1,
          "식",
          t([450000, 600000, 750000]),
        ),
        line("시공비", "전기", 8, "품", t([250000, 300000, 350000])),
      ];
    },
    add(c) {
      if (!c.has("fan")) return [];
      return scaleExtra(
        [
          line(
            "실링팬",
            "팬토닉",
            extraCount(extras[3], c.counts),
            "대",
            c.gi === 1 ? 300000 : c.gi === 0 ? 260000 : 380000,
            "설치·배선 포함",
          ),
        ],
        "fan",
      );
    },
  },
  {
    no: 3,
    key: "window",
    label: "창호공사",
    // 창호는 고른 교체 범위(부분·전체·프리미엄)에 따라 철거부터 자재까지 내역이 달라집니다.
    // 미선택(기존 창호 유지 + 필름 리폼)이면 창호공사 금액이 0입니다.
    base() {
      return [];
    },
    add(c) {
      if (!c.has("sash")) {
        // 창호 미선택: 기존 창호를 그대로 쓰고 필름 리폼으로 마감합니다(금액 0).
        if (c.scope !== "full") return [];
        return [
          infoLine(
            "기존 창호 유지",
            "필름 리폼으로 마감",
            "창호 종류를 고르면 이 공정에 교체 내역이 들어갑니다.",
          ),
        ];
      }
      const v = variantOf(extras[1], c.variants);
      const t = (value) => gv(value, c);
      const small = Math.max(1, c.rooms - 2);
      const clear = (equip, transport) => [
        line(
          "기존 창호 철거·실링 마감",
          "-",
          1,
          "식",
          t([300000, 400000, 500000]),
        ),
        line("장비대", "-", 1, "식", t(equip)),
        line("운송비", "-", 1, "식", t(transport)),
      ];
      let lines;
      if (v.key === "partial") {
        lines = [
          ...clear([150000, 200000, 250000], [100000, 120000, 150000]),
          line(
            "KCC 발코니 이중창 250 (고급형)",
            "거실 · 26T무 그린로이 · 부분 교체",
            1,
            "식",
            t([1500000, 1740000, 2100000]),
          ),
          line(
            "KCC 발코니 이중창 250 (고급형)",
            "안방 · 26T무 그린로이 · 부분 교체",
            1,
            "식",
            t([900000, 1040000, 1250000]),
          ),
        ];
      } else if (v.key === "premium") {
        lines = [
          ...clear([500000, 500000, 650000], [300000, 300000, 400000]),
          line(
            "시스템창호 (독일식 고기밀)",
            "거실 · 3중 복층유리",
            1,
            "식",
            t([5200000, 6000000, 7200000]),
          ),
          line(
            "시스템창호 (독일식 고기밀)",
            "안방 · 3중 복층유리",
            1,
            "식",
            t([3000000, 3500000, 4200000]),
          ),
          line(
            "시스템창호 (독일식 고기밀)",
            "작은방 · 3중 복층유리",
            small,
            "식",
            t([2200000, 2500000, 3000000]),
          ),
        ];
      } else {
        lines = [
          ...clear([250000, 300000, 350000], [150000, 200000, 250000]),
          line(
            "KCC 발코니 이중창 250 (고급형)",
            "거실 · 26T무 그린로이",
            1,
            "식",
            t([2300000, 3100000, 3600000]),
          ),
          line(
            "KCC 발코니 이중창 250 (고급형)",
            "안방 · 26T무 그린로이",
            1,
            "식",
            t([1800000, 2400000, 2700000]),
          ),
          line(
            "KCC 발코니 이중창 250 (고급형)",
            "작은방 · 26T무 그린로이",
            small,
            "식",
            t([1400000, 1800000, 2000000]),
          ),
        ];
      }
      return scaleExtra(lines, "sash");
    },
  },
  {
    no: 4,
    key: "door",
    label: "도어공사",
    partial: true,
    base(c) {
      const t = (v) => gv(v, c);
      const n = Math.min(9, Math.max(1, c.rooms + c.baths));
      return [
        line("ABS도어", "예림 ps170 무광", n, "개", t([190000, 230000, 280000])),
        line(
          "문틀",
          "9미리 맴브레인",
          n,
          "개",
          t([200000, 250000, 310000]),
        ),
        line(
          "문손잡이",
          "도무스 781 NI",
          n,
          "개",
          t([55000, 78000, 95000]),
        ),
        line("이지경첩", "예아텍", n, "개", t([5500, 6500, 8000])),
        line("도어쿠션", "-", n, "개", t([4500, 5000, 6000])),
        line("시공비", "도어", n, "개", t([50000, 60000, 70000])),
      ];
    },
    add(c) {
      if (!c.has("door")) return [];
      const v = variantOf(extras[4], c.variants);
      const t = (value) => gv(value, c);
      const spec = {
        slim: [
          "현관 초슬림 3연동 중문",
          "이몸도어",
          [850000, 950000, 1150000],
          [200000, 250000, 320000],
        ],
        swing: [
          "현관 스윙도어·양개 중문",
          "이몸도어 · 양개 스윙",
          [1050000, 1180000, 1450000],
          [260000, 320000, 400000],
        ],
        sliding: [
          "현관 원슬라이딩 중문",
          "이몸도어 · 플랫 원슬라이딩",
          [1450000, 1600000, 1950000],
          [330000, 400000, 500000],
        ],
      }[v.key] || [
        "현관 초슬림 3연동 중문",
        "이몸도어",
        [850000, 950000, 1150000],
        [200000, 250000, 320000],
      ];
      return scaleExtra(
        [
          line(spec[0], spec[1], 1, "식", t(spec[2])),
          line("중문 시공비", "-", 1, "식", t(spec[3])),
        ],
        "door",
      );
    },
  },
  {
    no: 5,
    key: "carpentry",
    label: "목공공사",
    base(c) {
      const t = (v) => gv(v, c);
      return [
        line(
          "몰딩",
          "영림 ps170 25*12",
          r0(c.area * 1.5),
          "개",
          t([5500, 6500, 7500]),
        ),
        line(
          "걸레받이",
          "영림 ps170 30*9",
          r0(c.area * 1.2),
          "개",
          t([5500, 6500, 7500]),
        ),
        line(
          "석고보드",
          "3*6",
          r0(c.area * 2.5),
          "장",
          t([4800, 5500, 6300]),
        ),
        line("각재", "8자", r0(c.area * 0.35), "단", t([38000, 42000, 48000])),
        line(
          "고밀도 MDF",
          "9T",
          r0(c.area * 0.8),
          "장",
          t([12000, 14000, 16500]),
        ),
        line("합판", "9T", 2, "장", t([11000, 13000, 15000])),
        line("철물", "본드·타카 등", 1, "식", t([250000, 300000, 350000])),
        line("시공비", "목공", 12, "품", t([280000, 320000, 380000])),
      ];
    },
    add(c) {
      const out = [];
      if (c.has("insulation")) {
        const t = (v) => gv(v, c);
        out.push(
          ...scaleExtra(
            [
              line(
                "아이소핑크 30T",
                "30T",
                r0(c.area * 0.4),
                "장",
                t([11000, 13000, 15000]),
                "단열재",
              ),
              line(
                "확장부 구조 변경",
                "경량철골·목재",
                1,
                "식",
                t([3200000, 3800000, 4400000]),
              ),
              line(
                "확장·단열 시공비",
                "-",
                1,
                "식",
                t([1200000, 1500000, 1900000]),
              ),
            ],
            "insulation",
          ),
        );
      }
      return out;
    },
  },
  {
    no: 6,
    key: "film",
    label: "필름공사",
    partial: true,
    base(c) {
      const t = (v) => gv(v, c);
      return [
        line(
          "인테리어 시트지",
          "영림 · 문틀·몰딩 마감",
          r0(c.area * 2.7),
          "미터",
          t([9500, 12500, 15500]),
        ),
        line("부자재", "-", 1, "식", t([250000, 300000, 360000])),
        line("시공비", "필름", 6, "품", t([250000, 300000, 350000])),
      ];
    },
  },
  {
    no: 7,
    key: "tile",
    label: "타일공사",
    partial: true,
    base(c) {
      const t = (v) => gv(v, c);
      return [
        line(
          "거실·주방 벽타일",
          "600×600",
          r0(c.area * 0.5),
          "박스",
          t([21000, 23000, 26000]),
        ),
        line(
          "욕실 타일",
          "600×600",
          c.baths * 15,
          "박스",
          t([21000, 23000, 26000]),
        ),
        line(
          "주방 벽타일",
          "800×800",
          4,
          "박스",
          t([29000, 33000, 38000]),
        ),
        line(
          "현관 타일",
          "600×600",
          r0(c.area * 0.35),
          "박스",
          t([21000, 23000, 26000]),
        ),
        line(
          "다용도실 타일",
          "300×300",
          r0(c.area * 0.2),
          "박스",
          t([19000, 21000, 24000]),
        ),
        line(
          "에폭시 (줄눈)",
          "석재용",
          r0(c.area * 0.23),
          "조",
          t([42000, 49500, 55000]),
        ),
        line(
          "타일압착시멘트",
          "-",
          r0(c.area * 0.2),
          "포",
          t([6000, 6500, 7000]),
        ),
        line("백시멘트", "-", 2, "포", 6500),
        line(
          "액체방수",
          "아덱스",
          c.baths,
          "말",
          t([150000, 180000, 210000]),
          "가설방수층",
        ),
        line(
          "방수시트",
          "아덱스",
          c.baths,
          "포",
          t([220000, 250000, 280000]),
          "가설방수층",
        ),
        line(
          "폼세라믹",
          "-",
          r0(c.area * 0.15),
          "장",
          t([48000, 55000, 62000]),
        ),
        line(
          "라인유가",
          "라인유가",
          c.baths,
          "개",
          t([34000, 38500, 44000]),
        ),
        line("세탁유가", "-", 1, "개", 8500),
        line("기공비", "타일", 8, "품", t([250000, 300000, 350000])),
        line("조공비", "-", 5, "품", t([220000, 250000, 290000])),
      ];
    },
  },
  {
    no: 8,
    key: "bath",
    label: "욕실공사",
    partial: true,
    base(c) {
      const t = (v) => gv(v, c);
      const n = c.baths;
      return [
        line(
          "양변기",
          "아메리칸스탠다드 c4100",
          n,
          "개",
          t([230000, 330000, 450000]),
        ),
        line(
          "세면대",
          "아메리칸스탠다드 ccasf (노출형)",
          n,
          "개",
          t([210000, 320000, 430000]),
        ),
        line(
          "슬라이드장",
          "1400-800 (콘솔형)",
          n,
          "개",
          t([140000, 190000, 260000]),
        ),
        line(
          "욕실환풍기",
          "휴젠트 2.5",
          n,
          "개",
          t([180000, 300000, 420000]),
        ),
        line(
          "세면수전",
          "BSL-3001 NI",
          n,
          "개",
          t([45000, 75000, 110000]),
        ),
        line(
          "샤워수전",
          "BSL-5005 NI",
          n,
          "개",
          t([70000, 115000, 170000]),
        ),
        line(
          "슬라이드바",
          "베르사츠 BSA2000SS",
          n,
          "개",
          26000,
        ),
        line("휴지걸이", "베르사츠 BSA100SS", n, "개", 29000),
        line("수건걸이", "베르사츠 BSA100SS", n, "개", 29000),
        line("청소건", "-", n, "개", 21000),
        line("세면대부속", "폼업 + 트랩 + 앙카", n, "개", 65000),
        line("양변기부속", "-", n, "개", 7500),
        line(
          "욕실천장",
          "유광천장",
          n,
          "개",
          t([160000, 230000, 320000]),
        ),
        line("아덱스 실리콘", "욕실마감용", n, "개", 6500),
        line("시공비", "욕실", n * 4, "품", t([250000, 300000, 350000])),
      ];
    },
  },
  {
    no: 9,
    key: "paint",
    label: "도장공사",
    base(c) {
      const t = (v) => gv(v, c);
      return [
        line(
          "세라믹코트",
          "테라코타 수성도료",
          1,
          "개소",
          t([250000, 300000, 400000]),
        ),
        line(
          "부분 도장 (문틀·몰딩)",
          "수성 페인트",
          1,
          "식",
          t([150000, 200000, 300000]),
        ),
      ];
    },
  },
  {
    no: 10,
    key: "wallpaper",
    label: "도배공사",
    partial: true,
    base(c) {
      const t = (v) => gv(v, c);
      const qty = r0(c.area * 3.3);
      return [
        line(
          "실크벽지",
          "LX 디아망 실크",
          qty,
          "평",
          t([9000, 12000, 16000]),
        ),
        line(
          "부자재",
          "부직포 및 본드 등",
          qty,
          "평",
          t([3000, 4000, 5000]),
        ),
        line(
          "시공비",
          "도배",
          c.gi === 2 ? 10 : 8,
          "품",
          t([250000, 300000, 350000]),
        ),
      ];
    },
  },
  {
    no: 11,
    key: "flooring",
    label: "바닥공사",
    partial: true,
    base(c) {
      const t = (v) => gv(v, c);
      return [
        line(
          "마루",
          c.gi === 0
            ? "구정마루 강화마루 8T"
            : c.gi === 1
              ? "구정마루 마블러스젠 600×600"
              : "구정마루 원목마루 (천연)",
          r0(c.area * 1.1),
          "평",
          t([95000, 165000, 230000]),
          "로스율 포함",
        ),
      ];
    },
  },
  {
    no: 12,
    key: "furniture",
    label: "가구공사",
    partial: true,
    base(c) {
      const t = (v) => gv(v, c);
      const out = [
        line(
          "주방가구 (상·하부)",
          "예림 포그그레이",
          Math.round(c.area * 1.3) / 10,
          "M",
          t([350000, 450000, 620000]),
        ),
      ];
      if (c.area >= 20 && c.scope !== "partial") {
        out.push(
          line(
            "팬트리 수납장",
            "예림 포그그레이",
            r0(c.area * 0.17),
            "자",
            t([65000, 85000, 110000]),
          ),
        );
      }
      out.push(
        line("상부장 LED조명", "-", 1, "식", t([300000, 400000, 550000])),
        line("가구손잡이", "-", 1, "식", t([180000, 250000, 350000])),
      );
      return out;
    },
    add(c) {
      if (c.scope === "partial" && !(c.picked || []).includes("furniture")) return [];
      return furnitureOptions
        .filter((o) => c.has(o.key))
        .map((o) => {
          const count = o.max ? extraCount(o, c.counts) : 1;
          return line(
            o.label,
            o.spec,
            count,
            o.unit,
            CONFIG.furniture[o.key] ?? 0,
            o.max ? `${count}조 선택` : "맞춤 가구 옵션",
          );
        });
    },
  },
  {
    no: 13,
    key: "facility",
    label: "설비공사",
    base(c) {
      const t = (v) => gv(v, c);
      return [
        line("도시가스 배관 철거·이설", "-", 1, "식", 250000),
        line("급·배수 배관 이설", "-", 1, "식", t([280000, 350000, 430000])),
        line("난방 분배기 정비", "-", 1, "식", t([240000, 300000, 380000])),
        line("시공비", "설비", 2, "품", t([250000, 300000, 350000])),
      ];
    },
    add(c) {
      const out = [];
      if (c.has("insulation")) {
        out.push(
          ...scaleExtra(
            [
              line(
                "안방 확장 난방배관",
                "-",
                1,
                "식",
                1400000,
                "확장부 난방 이설",
              ),
            ],
            "insulation",
          ),
        );
      }
      if (c.has("aircon")) {
        const t = (v) => gv(v, c);
        // 대수(1~6대): 1대는 거실 4way, 2대부터 1대씩 실내기(안방·작은방·주방)가 붙습니다.
        const units = extraCount(extras[2], c.counts);
        const rooms = Math.max(0, units - 1);
        out.push(
          ...scaleExtra(
            [
              line(
                "시스템에어컨",
                "거실 4way 1대",
                1,
                "대",
                t([1900000, 2200000, 2600000]),
                "실외기·배관 포함",
              ),
              ...(rooms
                ? [
                    line(
                      "시스템에어컨",
                      "실내기 (안방·작은방·주방)",
                      rooms,
                      "대",
                      t([1300000, 1500000, 1800000]),
                      "1대 추가",
                    ),
                  ]
                : []),
              line(
                "단내림 마감",
                "목공·도장 포함",
                1,
                "식",
                t([600000, 800000, 1000000]),
              ),
            ],
            "aircon",
          ),
        );
      }
      return out;
    },
  },
  {
    no: 14,
    key: "overhead",
    label: "공과잡비",
    partialBase: true,
    base(c) {
      const unit = CONFIG.overhead[c.scope === "partial" ? "partial" : "full"];
      const out = [
        line(
          "공사중 필요한 공과잡비",
          c.scope === "partial" ? "부분 시공 최소분" : "현장 관리·잡비",
          c.area,
          "평",
          unit,
        ),
      ];
      if (c.region === "other") {
        out.push(
          line(
            "지방 출장·경비",
            "경남·경북 등 타지역",
            1,
            "식",
            CONFIG.travel,
            "지역·현장 여건에 따라 실비 조정",
          ),
        );
      }
      return out;
    },
  },
];

/** 추가 공정의 설치 개수(대수). 개수를 고를 수 없는 항목은 항상 1입니다. */
export function extraCount(extra, counts) {
  return Math.min(
    extra.max || 1,
    Math.max(1, Math.round(Number(counts?.[extra.key]) || extra.defaultCount || 1)),
  );
}

/**
 * 종류를 고를 수 있는 추가 공정(창호·중문)의 현재 선택지.
 * 고른 값이 없거나 알 수 없는 값이면 그 항목의 기본 선택지(창호=전체, 중문=3연동)를 돌려줍니다.
 */
export function variantOf(extra, variants) {
  if (!extra || !Array.isArray(extra.variants) || !extra.variants.length) return null;
  const key = variants && typeof variants === "object" ? variants[extra.key] : "";
  return (
    extra.variants.find((v) => v.key === key) ||
    extra.variants.find((v) => v.key === extra.defaultVariant) ||
    extra.variants[0]
  );
}

/** 고른 종류의 이름 (예: '전체 PVC 이중창'). 종류가 없는 항목은 빈 문자열. */
export function variantLabel(extra, variants) {
  return variantOf(extra, variants)?.label || "";
}

/**
 * 추가 공정 1개를 골랐을 때 늘어나는 금액(등급·개수 반영).
 * 한 추가 공정이 여러 공정(예: 확장·단열 → 5.목공 + 13.설비)에 내역을 남기므로
 * 14개 공정 전체를 훑어 그 추가 공정으로 생긴 금액을 모두 더합니다.
 * (고객 화면의 '+546만' 같은 표시 금액이 실제 총액 증가분과 항상 같도록.)
 */
export function extraAmount(extra, input = {}) {
  const area = Math.min(200, Math.max(1, Math.round(Number(input.area) || 1)));
  const gi = gradeIndex(input.grade);
  const def = extras.find((e) => e.key === extra.key) || extra;
  const ctx = {
    area,
    gi,
    gf: gradeFactor(gi),
    rooms: Math.min(5, Math.max(1, Math.round(Number(input.rooms) || 3))),
    baths: Math.min(3, Math.max(1, Math.round(Number(input.baths) || 1))),
    scope: input.scope === "partial" ? "partial" : "full",
    region: input.region === "other" ? "other" : "busan",
    counts: input.counts || {},
    variants: input.variants && typeof input.variants === "object" ? input.variants : {},
    picked: processes.map((p) => p.key).filter((k) => (input.processes || []).includes(k)),
    has: (k) => k === def.key,
  };
  return stages.reduce((sum, stage) => {
    if (!stage.add) return sum;
    return sum + stage.add(ctx).reduce((s, l) => s + l.amount, 0);
  }, 0);
}

const DIGIT = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
const UNIT4 = ["", "십", "백", "천"];

function group4(n) {
  let out = "";
  const d = [Math.floor(n / 1000), Math.floor(n / 100) % 10, Math.floor(n / 10) % 10, n % 10];
  d.forEach((v, i) => {
    if (!v) return;
    out += DIGIT[v] + UNIT4[3 - i];
  });
  return out;
}

/** 숫자 금액을 견적서용 한글 금액으로 바꿉니다. 예: 64000000 → "일금 육천사백만 원" */
export function koreanAmount(value) {
  const n = Math.max(0, Math.round(Number(value) || 0));
  const eok = Math.floor(n / 100000000);
  const man = Math.floor(n / 10000) % 10000;
  const rest = n % 10000;
  let text = "";
  if (eok) text += group4(eok) + "억 ";
  if (man) text += group4(man) + "만 ";
  if (rest) text += group4(rest);
  text = text.trim();
  return `일금 ${text || "영"} 원`;
}

const DAYS_BY_PROCESS = {
  bath: 4,
  tile: 3,
  flooring: 2,
  wallpaper: 2,
  furniture: 3,
  electric: 2,
  film: 2,
  door: 1,
};

/** 선택 조건에 따른 예상 공사 기간 */
export function duration(meta) {
  if (meta.scope === "partial") {
    const picked = meta.processes || [];
    let days = 1;
    picked.forEach((k) => {
      days += DAYS_BY_PROCESS[k] || 2;
    });
    if (picked.includes("bath")) days += 1;
    const low = Math.max(2, days - 1);
    const high = days + 1;
    const label =
      high <= 7 ? `${low}~${high}일` : `${Math.ceil(low / 7)}~${Math.ceil(high / 7)}주`;
    return {
      key: "partial",
      days: high,
      short: label,
      label: `약 ${label}`,
      detail: `부분 시공 ${picked.length}개 공정 · 철거·보양 포함`,
    };
  }
  const a = meta.area;
  // 전체 올수리(전체 공정)는 자재 수급·검수·마감 재작업까지 고려해 최소 5주로 잡습니다.
  // (20평 이하 5주 / 21~35평 5~6주 / 36평 이상 6~7주)
  const tuple = a <= 20 ? [5, 5] : a <= 35 ? [5, 6] : [6, 7];
  const weekLabel =
    tuple[0] === tuple[1] ? `${tuple[0]}주` : `${tuple[0]}~${tuple[1]}주`;
  return {
    key: "full",
    days: tuple[1] * 7,
    short: weekLabel,
    label: weekLabel,
    detail:
      a <= 20
        ? "전체 올수리 · 20평 이하 최소 5주"
        : a <= 35
          ? "전체 올수리 · 21~35평 최소 5주"
          : "전체 올수리 · 36평 이상 최소 6주",
  };
}

export const WARRANTY = {
  years: 1,
  label: "시공 완료 후 1년 무상 A/S 보증",
  detail: "표준 기준 · 공정·자재별 보증 기간은 계약서에 명시",
};

/**
 * 라이프스타일 추천 프리셋: 처음 온 고객이 막막할 때 한 번에 조건을 채웁니다.
 * 네 곳 모두 실제 견적 계산이 그대로 돌아가는 값만 담습니다(테스트로 검증).
 */
export const presets = [
  {
    key: "honeymoon",
    label: "신혼부부 가성비",
    tagline: "24평 · 실속형 · 붙박이장+냉장고장",
    note: "꼭 필요한 공정과 수납만 담은 24평 신혼집",
    icon: "wallet",
    input: {
      area: 24,
      rooms: 2,
      baths: 1,
      grade: "실속형",
      style: 1,
      scope: "full",
      building: "아파트",
      extras: ["wardrobe", "fridge"],
      counts: { wardrobe: 1 },
      processes: [],
      materials: {},
    },
  },
  {
    key: "family",
    label: "아이 있는 집 수납형",
    tagline: "34평 · 표준형 · 붙박이장 3조",
    note: "수납을 넉넉히, 방 4개·욕실 2개 가족형",
    icon: "box",
    input: {
      area: 34,
      rooms: 4,
      baths: 2,
      grade: "표준형",
      style: 0,
      scope: "full",
      building: "아파트",
      extras: ["wardrobe", "entry", "fridge"],
      counts: { wardrobe: 3 },
      processes: [],
      materials: {},
    },
  },
  {
    key: "hotel",
    label: "호텔식 프리미엄",
    tagline: "39평 · 고급형 · 아일랜드+에어컨",
    note: "고급 자재와 시스템에어컨까지 갖춘 39평",
    icon: "air-vent",
    input: {
      area: 39,
      rooms: 3,
      baths: 2,
      grade: "고급형",
      style: 2,
      scope: "full",
      building: "아파트",
      extras: ["island", "aircon", "sash", "door"],
      counts: { fan: 0 },
      processes: [],
      materials: {},
    },
  },
  {
    key: "refresh",
    label: "도배·바닥만 빠르게",
    tagline: "24평 · 부분 시공 · 1주 전후",
    note: "이사 전 도배·바닥·필름만 새로 하는 부분 시공",
    icon: "paint-roller",
    input: {
      area: 24,
      rooms: 2,
      baths: 1,
      grade: "실속형",
      style: 4,
      scope: "partial",
      building: "아파트",
      extras: [],
      counts: {},
      processes: ["wallpaper", "flooring", "film"],
      materials: {},
    },
  },
];

/**
 * 예상 공정 타임라인: 고른 시공 범위(활성 공정)에 맞는 순서와 주차를 계산합니다.
 * 금액에는 영향을 주지 않고, 견적서의 예상 공사 기간을 공정 순서로 풀어 보여 줍니다.
 */
const TIMELINE_PHASES = [
  {
    key: "demolish",
    label: "철거·가설",
    note: "내부 철거, 폐기물 반출, 엘리베이터·동선 보양",
    needs: ["demolition"],
    weight: 2,
  },
  {
    key: "rough",
    label: "설비·전기",
    note: "급·배수 배관 이설, 전선·다운라이트 배선",
    needs: ["facility", "electric"],
    weight: 3,
  },
  {
    key: "window",
    label: "창호·도어",
    note: "샷시 교체, 문틀·도어 설치",
    needs: ["window", "door"],
    weight: 3,
  },
  {
    key: "wet",
    label: "타일·욕실",
    note: "욕실 방수·타일, 도기·수전 설치, 타일 줄눈",
    needs: ["tile", "bath"],
    weight: 4,
  },
  {
    key: "carpentry",
    label: "목공·필름",
    note: "몰딩·걸레받이, 확장부 마감, 필름 시공",
    needs: ["carpentry", "film"],
    weight: 3,
  },
  {
    key: "finish",
    label: "도배·바닥",
    note: "도장, 도배, 마루 시공",
    needs: ["paint", "wallpaper", "flooring"],
    weight: 3,
  },
  {
    key: "furniture",
    label: "가구·마감",
    note: "주방·붙박이장 설치, 조명·수전 최종 조정",
    needs: ["furniture"],
    weight: 3,
  },
  {
    key: "check",
    label: "최종 점검·입주청소",
    note: "누수·하자 점검, 입주청소, A/S 안내",
    needs: [],
    weight: 1,
  },
];

/** quote() 결과에서 고른 시공 범위에 맞는 공정 타임라인을 만듭니다. */
export function timeline(q) {
  const active = new Set((q?.groups || []).filter((g) => g.active).map((g) => g.key));
  const phases = TIMELINE_PHASES.filter(
    (p) => p.needs.length === 0 || p.needs.some((k) => active.has(k)),
  );
  const days = Math.max(2, Math.round(q?.duration?.days || 14));
  const totalWeight = phases.reduce((s, p) => s + p.weight, 0) || 1;
  // 공정별 일수를 합이 전체 일수와 정확히 맞도록 배분합니다(마지막 주차만 혼자 늘어나지 않게).
  const raw = phases.map((p) => (p.weight / totalWeight) * days);
  const shares = raw.map((v) => Math.max(1, Math.floor(v)));
  let left = days - shares.reduce((s, v) => s + v, 0);
  const order = raw
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac);
  let k = 0;
  while (left > 0 && order.length) {
    shares[order[k % order.length].i] += 1;
    left -= 1;
    k += 1;
  }
  while (left < 0) {
    const big = shares.indexOf(Math.max(...shares));
    if (shares[big] <= 1) break;
    shares[big] -= 1;
    left += 1;
  }
  let acc = 0;
  const rows = phases.map((p, i) => {
    const startDay = acc + 1;
    acc += shares[i];
    return { ...p, startDay, endDay: acc };
  });
  const byDay = days <= 10;
  return {
    days,
    unit: byDay ? "일" : "주",
    label: q?.duration?.label || `약 ${days}일`,
    phases: rows.map((p) => ({
      key: p.key,
      label: p.label,
      note: p.note,
      when: byDay
        ? p.startDay === p.endDay
          ? `${p.startDay}일차`
          : `${p.startDay}~${p.endDay}일차`
        : (() => {
            const a = Math.ceil(p.startDay / 7);
            const b = Math.ceil(p.endDay / 7);
            return a === b ? `${a}주차` : `${a}~${b}주차`;
          })(),
    })),
  };
}

function normalize(input = {}) {
  const area = Math.min(200, Math.max(1, Math.round(Number(input.area) || 1)));
  const gi = gradeIndex(input.grade);
  const building = buildings.find((b) => b.key === input.building) || buildings[0];
  const rooms = Math.min(5, Math.max(1, Math.round(Number(input.rooms) || 3)));
  const baths = Math.min(3, Math.max(1, Math.round(Number(input.baths) || 1)));
  const scope = input.scope === "partial" ? "partial" : "full";
  const picked = processes
    .map((p) => p.key)
    .filter((k) => (input.processes || []).includes(k));
  const chosen = [...extras.map((e) => e.key), ...furnitureKeys].filter((k) =>
    (input.extras || []).includes(k),
  );
  return {
    area,
    m2: formatM2(area),
    gi,
    gf: gradeFactor(gi),
    building,
    rooms,
    baths,
    scope,
    region: input.region === "other" ? "other" : "busan",
    picked,
    chosen,
    counts: input.counts || {},
    variants: input.variants && typeof input.variants === "object" ? input.variants : {},
    style: Number.isInteger(input.style) ? input.style : 0,
  };
}

/* ── 세부 품목(줄) 단위 조정 ─────────────────────────────────────────────
 * 관리자 화면은 품목 줄 하나의 단가·수량을 고치고(lineOverrides),
 * 그 품목만 '현장 확인 후'로 뺕니다(lineSiteChecks).
 * 서버(worker)도 같은 범위로 검증합니다.
 */
export const LINE_PRICE_MAX = 1_000_000_000; // 품목 단가 상한(원)
export const LINE_QTY_MAX = 100_000; // 품목 수량 상한

/** 품목 줄 키: "공정::품목" (한 공정에 이름이 같은 줄이 여럿이면 #2, #3) */
export const lineKeyOf = (groupKey, name, n = 1) => `${groupKey}::${name}${n > 1 ? `#${n}` : ""}`;

/** 공정의 품목 줄마다 아직 키가 없는 줄에 키를 붙입니다(두 번 부러도 같은 결과). */
function assignLineKeys(group) {
  const seen = new Map();
  group.lines.forEach((l) => {
    const n = (seen.get(l.name) || 0) + 1;
    seen.set(l.name, n);
    if (!l.key) l.key = lineKeyOf(group.key, l.name, n);
  });
}

/** "현장 확인 3개 항목 별도 (공정 1개 · 품목 2개)" — 공정·품목 확인 개수를 합쳐 안내합니다. */
export function siteCheckNote(groupCount = 0, lineCount = 0) {
  const groups = Math.max(0, Math.round(Number(groupCount) || 0));
  const lines = Math.max(0, Math.round(Number(lineCount) || 0));
  if (!groups && !lines) return "";
  if (!lines) return `현장 확인 ${groups}개 공정 별도`;
  if (!groups) return `현장 확인 ${lines}개 품목 별도`;
  return `현장 확인 ${groups + lines}개 항목 별도 (공정 ${groups}개 · 품목 ${lines}개)`;
}

/**
 * 견적 계산
 * @param {object} input area, building, grade, rooms, baths, scope, processes, extras, counts, style
 * @returns 14개 공정별 세부 내역(lines)·집계(amount)와 합계
 */
export function quote(input = {}) {
  const meta = normalize(input);
  const has = (k) => meta.chosen.includes(k);
  const ctx = {
    area: meta.area,
    gi: meta.gi,
    gf: meta.gf,
    rooms: meta.rooms,
    baths: meta.baths,
    scope: meta.scope,
    region: meta.region,
    picked: meta.picked,
    counts: meta.counts,
    variants: meta.variants,
    has,
  };

  const groups = stages.map((stage) => {
    const picked = meta.picked.includes(stage.key);
    const baseOn =
      meta.scope === "full" ? true : picked || !!stage.partialBase;
    const lines = [
      ...(baseOn && stage.base ? stage.base(ctx) : []),
      ...(stage.add ? stage.add(ctx) : []),
    ].filter((l) => l.info || (l.amount !== 0 && l.qty > 0));
    return {
      no: stage.no,
      key: stage.key,
      label: stage.label,
      active: lines.length > 0,
      lines,
      amount: lines.reduce((sum, l) => sum + l.amount, 0),
    };
  });

  // 고객이 고른 인기 자재(오늘의집 랭킹)와 기본 자재의 차액을 해당 공정에 넣습니다.
  // 평수·욕실 개소에 비례해 가감되므로 총액에도 그대로 반영됩니다.
  const materialRows = materialsMeta(input);
  let appliedDelta = 0;
  materialRows.forEach((row) => {
    const group = groups.find((g) => g.key === row.stageKey);
    // 해당 공정을 시공할 때만 자재 차액이 견적에 들어갑니다.
    row.applied = !!group && group.active;
    if (!row.changed || !row.applied || row.delta === 0) return;
    const up = row.delta > 0;
    const ln = line(
      `자재 선택 — ${row.label}`,
      `${row.name} (오늘의집 ${row.price}만/${row.unit} · 기본 ${row.base} ${row.basePrice}만)`,
      row.count,
      row.unit,
      row.delta / row.count,
      `${up ? "업그레이드" : "다운그레이드"} ${up ? "+" : "-"}${Math.abs(Math.round(row.delta / MAN)).toLocaleString("ko-KR")}만`,
    );
    ln.amount = row.delta;
    group.lines.push(ln);
    group.amount += row.delta;
    appliedDelta += row.delta;
  });

  const processAmount = groups
    .filter((g) => g.key !== "overhead")
    .reduce((sum, g) => sum + g.amount, 0);
  const factorAmount = Math.round(processAmount * (meta.building.factor - 1));
  if (factorAmount) {
    const overhead = groups.find((g) => g.key === "overhead");
    overhead.lines.push(
      line(
        `현장 조건 가중 (${meta.building.key} ${Math.round((meta.building.factor - 1) * 100)}%)`,
        meta.building.note,
        1,
        "식",
        factorAmount,
      ),
    );
    overhead.amount += factorAmount;
    overhead.active = true;
  }

  /* ── 세부 품목(줄) 단위 관리자 조정 ──────────────────────────────────────
   * 대표님은 상세 견적서에서 품목 하나의 단가·수량을 직접 고치고,
   * 그 품목만 '현장 확인 후'(별도)로 뺄 수 있습니다.
   *   lineOverrides  = { "공정::품목": { price, qty } }
   *   lineSiteChecks = ["공정::품목", ...]
   * 품목 키는 같은 조건이면 늘 같습니다(한 공정에 이름이 같은 줄이 여럿이면 #2, #3).
   * 현장 확인한 품목은 그 공정 소계·집계표·합계에서 빠지고, 같은 공정의 다른 품목은 그대로 남습니다.
   */
  groups.forEach(assignLineKeys);
  const lineOverrides =
    input.lineOverrides && typeof input.lineOverrides === "object" && !Array.isArray(input.lineOverrides)
      ? input.lineOverrides
      : {};
  const lineCheckKeys = new Set(Array.isArray(input.lineSiteChecks) ? input.lineSiteChecks : []);
  const checkedLines = [];
  groups.forEach((group) => {
    group.lines.forEach((l) => {
      if (l.info) return;
      const edit = lineOverrides[l.key];
      if (edit && typeof edit === "object") {
        const price = Number(edit.price);
        const qty = Number(edit.qty);
        const priceOk = Number.isInteger(price) && price >= 0 && price <= LINE_PRICE_MAX;
        const qtyOk = Number.isFinite(qty) && qty >= 0 && qty <= LINE_QTY_MAX;
        if (priceOk || qtyOk) {
          if (priceOk) l.price = price;
          if (qtyOk) l.qty = qty;
          l.amount = Math.round(Number(l.qty) * Number(l.price));
          l.edited = true;
        }
      }
      if (lineCheckKeys.has(l.key)) {
        l.siteCheck = true;
        checkedLines.push({ line: l, group });
      }
    });
    // 품목 조정·현장 확인을 반영해 공정 소계를 다시 계산합니다.
    group.amount = group.lines.reduce((sum, l) => sum + (l.siteCheck ? 0 : l.amount), 0);
  });

  // 관리자(대표님)가 화면에서 직접 고친 공정별 금액이 있으면 그 금액으로 대체합니다.
  // overrides = { 공정 key: 원 단위 금액 } — 품목 조정분 위에 덮어쓰는 마지막 값입니다.
  const overrides = input.overrides && typeof input.overrides === "object" ? input.overrides : {};
  Object.entries(overrides).forEach(([key, value]) => {
    const group = groups.find((g) => g.key === key);
    if (!group) return;
    const amount = Math.round(Number(value));
    if (!Number.isFinite(amount) || amount < 0) return;
    if (!group.active && amount === 0) return;
    const diff = amount - group.amount;
    if (diff === 0) return;
    group.lines.push(line("관리자 금액 조정", "대표님 조정 반영", 1, "식", diff));
    group.amount = amount;
    group.active = true;
  });
  // 공정 금액 조정으로 덧붙은 줄에도 키를 붙여 둡니다(화면에서 줄을 구분할 때 씁니다).
  groups.forEach(assignLineKeys);

  const checks = new Set(Array.isArray(input.siteChecks) ? input.siteChecks : []);
  const siteCheckGroups = groups.filter((g) => checks.has(g.key));
  for (const group of siteCheckGroups) {
    group.siteCheck = true;
    group.active = true;
    group.amount = 0;
  }
  const subtotal = groups.reduce((sum, g) => sum + g.amount, 0);
  const extraRows = extras
    .filter((e) => has(e.key))
    .map((e) => {
      const count = e.max ? extraCount(e, meta.counts) : 1;
      const variant = variantOf(e, meta.variants);
      const amount = extraAmount(e, {
        area: meta.area,
        grade: grades[meta.gi].key,
        rooms: meta.rooms,
        baths: meta.baths,
        scope: meta.scope,
        counts: meta.counts,
        variants: meta.variants,
      });
      return {
        key: e.key,
        label: variant ? `${e.labelShort || e.label} ${variant.label}` : e.label,
        stage: e.stage,
        count,
        unit: e.unit || "",
        variant: variant ? variant.key : "",
        variantLabel: variant ? variant.label : "",
        amount,
        detail: variant
          ? variant.note
          : e.detail
            ? e.detail(count)
            : e.max
              ? `${count}${e.unit} × ${(amount / count / MAN).toLocaleString("ko-KR")}만 원`
              : e.note,
      };
    });

  const furnitureRows = furnitureOptions
    .filter((o) => has(o.key))
    .map((o) => {
      const count = o.max ? extraCount(o, meta.counts) : 1;
      const amount = furnitureAmount(o, meta.counts);
      return {
        key: o.key,
        label: o.label,
        stage: 12,
        count,
        unit: o.unit,
        amount,
        detail: o.max
          ? `${count}조 × ${(amount / count / MAN).toLocaleString("ko-KR")}만 원`
          : o.note,
      };
    });

  const summary = {
    area: meta.area,
    m2: meta.m2,
    building: meta.building.key,
    buildingFactor: meta.building.factor,
    grade: grades[meta.gi].key,
    gradeIndex: meta.gi,
    gradeRate: CONFIG.gradeRates[grades[meta.gi].key],
    rooms: meta.rooms,
    baths: meta.baths,
    scope: meta.scope,
    region: meta.region,
    processes: meta.picked,
    extras: meta.chosen.filter((k) => !furnitureKeys.includes(k)),
    furniture: furnitureKeys.filter((k) => meta.chosen.includes(k)),
    counts: Object.fromEntries(
      [...extraRows, ...furnitureRows].filter((r) => r.unit).map((r) => [r.key, r.count]),
    ),
    variants: Object.fromEntries(
      extraRows.filter((r) => r.variant).map((r) => [r.key, r.variant]),
    ),
    style: meta.style,
    materials: materialRows.map(
      ({ key, label, name, base, delta, count, unit, changed, applied, index, baseIndex, price, basePrice }) => ({
        key,
        label,
        name,
        base,
        delta,
        count,
        unit,
        changed,
        applied,
        index,
        baseIndex,
        price,
        basePrice,
      }),
    ),
    materialsDelta: appliedDelta,
  };
  const period = duration(summary);

  return {
    groups,
    siteCheckGroups,
    siteCheckCount: siteCheckGroups.length,
    // 품목 단위 현장 확인: 체크된 줄·개수·공정+품목을 합친 안내 문구
    lineSiteCheckCount: checkedLines.length,
    lineSiteCheckItems: checkedLines.map(({ line: l, group }) => ({
      key: l.key,
      name: l.name,
      spec: l.spec,
      no: group.no,
      label: group.label,
    })),
    siteCheckItemCount: siteCheckGroups.length + checkedLines.length,
    siteCheckNote: siteCheckNote(siteCheckGroups.length, checkedLines.length),
    materials: materialRows,
    materialsDelta: appliedDelta,
    activeGroups: groups.filter((g) => g.active),
    summaryRows: groups.filter((g) => g.active).map((g) => ({ no: g.no, label: g.label, amount: g.amount })),
    extraRows,
    furnitureRows,
    subtotal,
    factor: {
      key: "buildingFactor",
      label: `건물 유형 계수 (${meta.building.key})`,
      detail: meta.building.note,
      rate: meta.building.factor,
      amount: factorAmount,
    },
    total: subtotal,
    korean: koreanAmount(subtotal),
    duration: period,
    warranty: { ...WARRANTY, label: CONFIG.warranty },
    meta: summary,
  };
}

/**
 * 일반 손님 화면용 요약 견적: 14개 공정을 6개 큰 분류로 묶습니다.
 * 품목·규격·수량·단가가 담긴 14개 공정 상세 내역서는 관리자 전용이며,
 * 손님 화면에는 이 큰 분류별 금액과 총액만 보여 줍니다.
 */
export const summaryBuckets = [
  { key: "base", label: "기초·철거", nos: [1], note: "철거·가설, 폐기물 처리, 보양" },
  { key: "finish", label: "도배·바닥", nos: [9, 10, 11], note: "도장·도배·바닥 마감" },
  { key: "kitchen", label: "주방·가구", nos: [12], note: "주방가구·맞춤 가구·상판" },
  { key: "bath", label: "욕실·타일", nos: [7, 8], note: "타일·욕실 도기·방수" },
  { key: "wood", label: "창호·도어·목공", nos: [3, 4, 5, 6], note: "샷시·도어·목공·필름" },
  { key: "etc", label: "전기·조명·기타", nos: [2, 13, 14], note: "전기·조명·설비·공과잡비" },
];

/** 견적 결과를 손님용 6개 대표 공정 요약으로 바꿉니다. 합계는 q.total과 같습니다. */
export function summaryBreakdown(q) {
  const groups = q?.groups || [];
  return summaryBuckets.map((bucket) => ({
    key: bucket.key,
    label: bucket.label,
    note: bucket.note,
    amount: groups
      .filter((g) => bucket.nos.includes(g.no))
      .reduce((sum, g) => sum + g.amount, 0),
  }));
}

/* ── 희망 시공 일정: 달력에서 고른 '대략 시작일' ─────────────────────────────
 * 손님은 정확한 날짜를 모르는 경우가 많아, 달력에서 하루를 고르면
 * "2027년 1월 중순 (1/15 시작)"처럼 대략 표기로 바꿔 보여 주고,
 * 공사 기간과 연동해 완공 예상 시기를 함께 안내합니다.
 */
export const DAY_MS = 86400000;
const pad2 = (n) => String(n).padStart(2, "0");
export const monthIndex = (y, m) => y * 12 + (m - 1);
/** 2026-12-15 형태의 날짜 키 */
export const dateKey = (y, m, d) => `${y}-${pad2(m)}-${pad2(d)}`;
/** 날짜 키를 실제 달력 날짜로 읽습니다(없거나 2026-02-31 같은 값이면 null) */
export function parseDateKey(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const at = new Date(Date.UTC(y, m - 1, d));
  if (at.getUTCFullYear() !== y || at.getUTCMonth() !== m - 1 || at.getUTCDate() !== d) return null;
  return { y, m, d, ms: at.getTime() };
}
/** 한국 시간 기준 오늘 날짜 키 */
export const todayKey = (now = new Date()) => {
  const kst = new Date(now.getTime() + 9 * 3600000);
  return dateKey(kst.getUTCFullYear(), kst.getUTCMonth() + 1, kst.getUTCDate());
};
/** 1~10 초순 / 11~20 중순 / 21~말일 하순 */
export const dayPart = (d) => (d <= 10 ? "초순" : d <= 20 ? "중순" : "하순");
/** "2027년 1월 중순 (1/15 시작)" */
export function scheduleLabel(value) {
  const p = parseDateKey(value);
  return p ? `${p.y}년 ${p.m}월 ${dayPart(p.d)} (${p.m}/${p.d} 시작)` : "";
}
/** "2월 26일경 완공 예상" — 공사 기간(일)을 더해 계산합니다. */
export function completionLabel(value, durationDays) {
  const p = parseDateKey(value);
  const days = Math.round(Number(durationDays));
  if (!p || !Number.isFinite(days) || days <= 0) return "";
  const at = new Date(p.ms + days * DAY_MS);
  const y = at.getUTCFullYear();
  const m = at.getUTCMonth() + 1;
  const d = at.getUTCDate();
  return `${y !== p.y ? `${y}년 ` : ""}${m}월 ${d}일경 완공 예상`;
}
/** 달력 한 달치: 빈칸 + 날짜칸(오늘·지난 날짜 표시) */
export function calendarMonth(y, m, today = todayKey()) {
  const first = new Date(Date.UTC(y, m - 1, 1));
  const startDow = first.getUTCDay(); // 0 = 일요일
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = [];
  for (let i = 0; i < startDow; i += 1) cells.push({ empty: true });
  for (let d = 1; d <= lastDay; d += 1) {
    const key = dateKey(y, m, d);
    cells.push({
      empty: false,
      d,
      key,
      dow: (startDow + d - 1) % 7,
      past: key < today,
      today: key === today,
    });
  }
  return { y, m, label: `${y}년 ${m}월`, cells, firstKey: dateKey(y, m, 1), lastKey: dateKey(y, m, lastDay) };
}
/** 달 이동 (m은 1~12) */
export function shiftMonth(y, m, delta) {
  const t = monthIndex(y, m) + delta;
  return { y: Math.floor(t / 12), m: (t % 12) + 1 };
}
export function monthOf(value) {
  const p = parseDateKey(value);
  return p ? { y: p.y, m: p.m } : null;
}
