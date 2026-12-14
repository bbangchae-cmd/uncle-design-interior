// 집고치는삼촌 견적 계산 모델
// 실제 시공 견적서(옥계현진에버빌)의 14개 공정 구조·자재 규격·단가를 그대로 따릅니다.
// 모든 금액은 '원' 단위 정수입니다.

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
    note: "확장부 구조 변경 + 아이소핑크 30T · 기본 550만 원",
    icon: "expand",
  },
  {
    key: "sash",
    label: "KCC 24mm 로이유리 샷시",
    stage: 3,
    note: "발코니 이중창 250(고급형) · 거실·안방·작은방",
    icon: "box",
  },
  {
    key: "aircon",
    label: "시스템에어컨 (단내림 포함)",
    stage: 13,
    note: "거실·안방 2대 · 단내림 마감 포함",
    icon: "air-vent",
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
    label: "현관 초슬림 3연동 중문",
    stage: 4,
    note: "이몸도어 · 제품·설치비 포함",
    icon: "door-open",
  },
];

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
      const t = (v) => v[c.gi];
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
  },
  {
    no: 2,
    key: "electric",
    label: "전기·조명공사",
    partial: true,
    base(c) {
      const t = (v) => v[c.gi];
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
      return [
        line(
          "실링팬",
          "팬토닉",
          extraCount(extras[3], c.counts),
          "대",
          c.gi === 1 ? 300000 : c.gi === 0 ? 260000 : 380000,
          "설치·배선 포함",
        ),
      ];
    },
  },
  {
    no: 3,
    key: "window",
    label: "창호공사",
    base(c) {
      const t = (v) => v[c.gi];
      return [
        line(
          "기존 창호 철거·실링 마감",
          "-",
          1,
          "식",
          t([300000, 400000, 500000]),
        ),
        line("장비대", "-", 1, "식", t([250000, 300000, 350000])),
        line("운송비", "-", 1, "식", t([150000, 200000, 250000])),
      ];
    },
    add(c) {
      if (!c.has("sash")) return [];
      const t = (v) => v[c.gi];
      const small = Math.max(1, c.rooms - 2);
      return [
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
    },
  },
  {
    no: 4,
    key: "door",
    label: "도어공사",
    partial: true,
    base(c) {
      const t = (v) => v[c.gi];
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
      const t = (v) => v[c.gi];
      return [
        line(
          "현관 초슬림 3연동 중문",
          "이몸도어",
          1,
          "식",
          t([1100000, 1300000, 1600000]),
        ),
        line("중문 시공비", "-", 1, "식", t([260000, 300000, 350000])),
      ];
    },
  },
  {
    no: 5,
    key: "carpentry",
    label: "목공공사",
    base(c) {
      const t = (v) => v[c.gi];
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
        const t = (v) => v[c.gi];
        out.push(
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
      const t = (v) => v[c.gi];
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
      const t = (v) => v[c.gi];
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
      const t = (v) => v[c.gi];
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
      const t = (v) => v[c.gi];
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
      const t = (v) => v[c.gi];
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
      const t = (v) => v[c.gi];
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
      const t = (v) => v[c.gi];
      const kitchenOnly = c.scope === "partial";
      const out = [
        line(
          "주방가구 (상·하부)",
          "예림 포그그레이",
          Math.round(c.area * 1.3) / 10,
          "M",
          t([350000, 450000, 620000]),
        ),
      ];
      if (c.area >= 24) {
        out.push(
          line(
            "독립식 아일랜드",
            "예림 포그그레이",
            1,
            "식",
            t([2300000, 3200000, 4200000]),
          ),
        );
      }
      out.push(
        line(
          "냉장고장",
          "예림 포그그레이",
          1,
          "식",
          t([900000, 1250000, 1700000]),
        ),
      );
      if (!kitchenOnly) {
        if (c.area >= 24) {
          out.push(
            line(
              "드레스룸 붙박이장",
              "예림 포그그레이",
              r0(c.area * 0.3),
              "자",
              t([110000, 150000, 190000]),
            ),
          );
        }
        if (c.area >= 16) {
          out.push(
            line(
              "안방 붙박이장",
              "좌측 EP마감",
              r0(c.area * 0.2),
              "자",
              t([110000, 150000, 190000]),
            ),
          );
        }
        if (c.area >= 14) {
          out.push(
            line(
              "현관장",
              "예림 포그그레이",
              r0(c.area * 0.33),
              "자",
              t([110000, 150000, 190000]),
            ),
          );
        }
        if (c.area >= 20) {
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
      }
      out.push(
        line("상부장 LED조명", "-", 1, "식", t([300000, 400000, 550000])),
        line("가구손잡이", "-", 1, "식", t([180000, 250000, 350000])),
      );
      return out;
    },
  },
  {
    no: 13,
    key: "facility",
    label: "설비공사",
    base(c) {
      const t = (v) => v[c.gi];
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
          line(
            "안방 확장 난방배관",
            "-",
            1,
            "식",
            1400000,
            "확장부 난방 이설",
          ),
        );
      }
      if (c.has("aircon")) {
        const t = (v) => v[c.gi];
        out.push(
          line(
            "시스템에어컨",
            "거실 4way 1대",
            1,
            "식",
            t([1900000, 2200000, 2600000]),
          ),
          line(
            "시스템에어컨",
            "안방 1대",
            1,
            "식",
            t([1300000, 1500000, 1800000]),
          ),
          line("단내림 마감", "목공·도장 포함", 1, "식", t([600000, 800000, 1000000])),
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
      const unit = c.scope === "partial" ? 20000 : 30000;
      return [
        line(
          "공사중 필요한 공과잡비",
          c.scope === "partial" ? "부분 시공 최소분" : "현장 관리·잡비",
          c.area,
          "평",
          unit,
        ),
      ];
    },
  },
];

/** 추가 공정의 설치 개수(대수). 개수를 고를 수 없는 항목은 항상 1입니다. */
export function extraCount(extra, counts) {
  return Math.min(
    extra.max || 1,
    Math.max(1, Math.round(Number(counts?.[extra.key]) || 1)),
  );
}

/** 추가 공정 1개를 골랐을 때 늘어나는 금액(등급·개수 반영). */
export function extraAmount(extra, input = {}) {
  const area = Math.min(200, Math.max(1, Math.round(Number(input.area) || 1)));
  const gi = gradeIndex(input.grade);
  const def = extras.find((e) => e.key === extra.key) || extra;
  const stage = stages.find((s) => s.no === def.stage);
  if (!stage?.add) return 0;
  const ctx = {
    area,
    gi,
    rooms: Math.min(5, Math.max(1, Math.round(Number(input.rooms) || 3))),
    baths: Math.min(3, Math.max(1, Math.round(Number(input.baths) || 1))),
    scope: input.scope === "partial" ? "partial" : "full",
    counts: input.counts || {},
    has: (k) => k === def.key,
  };
  return stage.add(ctx).reduce((sum, l) => sum + l.amount, 0);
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
  const tuple = a <= 20 ? [2, 3] : a <= 35 ? [3, 4] : [4, 5];
  return {
    key: "full",
    days: tuple[1] * 7,
    short: `${tuple[0]}~${tuple[1]}주`,
    label: `${tuple[0]}~${tuple[1]}주`,
    detail:
      a <= 20
        ? "전체 올수리 · 20평 이하"
        : a <= 35
          ? "전체 올수리 · 21~35평"
          : "전체 올수리 · 36평 이상",
  };
}

export const WARRANTY = {
  years: 1,
  label: "시공 완료 후 1년 무상 A/S 보증",
  detail: "표준 기준 · 공정·자재별 보증 기간은 계약서에 명시",
};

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
  const chosen = extras.map((e) => e.key).filter((k) => (input.extras || []).includes(k));
  return {
    area,
    m2: formatM2(area),
    gi,
    building,
    rooms,
    baths,
    scope,
    picked,
    chosen,
    counts: input.counts || {},
    style: Number.isInteger(input.style) ? input.style : 0,
  };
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
    rooms: meta.rooms,
    baths: meta.baths,
    scope: meta.scope,
    counts: meta.counts,
    has,
  };

  const groups = stages.map((stage) => {
    const picked = meta.picked.includes(stage.key);
    const baseOn =
      meta.scope === "full" ? true : picked || !!stage.partialBase;
    const lines = [
      ...(baseOn && stage.base ? stage.base(ctx) : []),
      ...(stage.add ? stage.add(ctx) : []),
    ].filter((l) => l.amount !== 0 && l.qty > 0);
    return {
      no: stage.no,
      key: stage.key,
      label: stage.label,
      active: lines.length > 0,
      lines,
      amount: lines.reduce((sum, l) => sum + l.amount, 0),
    };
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

  const subtotal = groups.reduce((sum, g) => sum + g.amount, 0);
  const extraRows = extras
    .filter((e) => has(e.key))
    .map((e) => {
      const count = e.max ? extraCount(e, meta.counts) : 1;
      const amount = extraAmount(e, {
        area: meta.area,
        grade: grades[meta.gi].key,
        rooms: meta.rooms,
        baths: meta.baths,
        scope: meta.scope,
        counts: meta.counts,
      });
      return {
        key: e.key,
        label: e.label,
        stage: e.stage,
        count,
        unit: e.unit || "",
        amount,
        detail: e.max ? `${count}${e.unit} × ${(amount / count / MAN).toLocaleString("ko-KR")}만 원` : e.note,
      };
    });

  const summary = {
    area: meta.area,
    m2: meta.m2,
    building: meta.building.key,
    buildingFactor: meta.building.factor,
    grade: grades[meta.gi].key,
    gradeIndex: meta.gi,
    rooms: meta.rooms,
    baths: meta.baths,
    scope: meta.scope,
    processes: meta.picked,
    extras: meta.chosen,
    counts: Object.fromEntries(extraRows.filter((r) => r.unit).map((r) => [r.key, r.count])),
    style: meta.style,
  };
  const period = duration(summary);

  return {
    groups,
    activeGroups: groups.filter((g) => g.active),
    summaryRows: groups.filter((g) => g.active).map((g) => ({ no: g.no, label: g.label, amount: g.amount })),
    extraRows,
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
    warranty: WARRANTY,
    meta: summary,
  };
}
