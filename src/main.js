import { adminAction, adminRoute, styleGuides, stylePhotos } from "./views.js";
import "pretendard/dist/web/variable/pretendardvariable.css";
import "./style.css";
import {
  createIcons,
  House,
  Check,
  LayoutGrid,
  Columns2,
  Image,
  Maximize,
  Expand,
  Box,
  AirVent,
  Fan,
  DoorOpen,
  FileText,
  Headset,
  ChevronRight,
  X,
  Menu,
  FolderHeart,
  UserRound,
  Building2,
  Lock,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  CalendarOff,
  SlidersHorizontal,
  ClipboardList,
  Wallet,
  PaintRoller,
  Ruler,
  ListChecks,
  CalendarDays,
  Sparkles,
  Trash2,
  Inbox,
  Send,
  Phone,
  Plus,
} from "lucide";
import {
  stages,
  buildings,
  grades,
  processes,
  extras,
  furnitureOptions,
  furnitureKeys,
  regions,
  quote,
  extraAmount,
  extraCount,
  variantOf,
  furnitureAmount,
  getConfig,
  setConfig,
  formatM2,
  summaryBreakdown,
  materialGroups,
  materialsMeta,
  presets,
  timeline,
  scheduleLabel,
  completionLabel,
  calendarMonth,
  shiftMonth,
  monthOf,
  monthIndex,
  todayKey,
  parseDateKey,
} from "./model";

const icons = {
  House,
  Check,
  LayoutGrid,
  Columns2,
  Image,
  Maximize,
  Expand,
  Box,
  AirVent,
  Fan,
  DoorOpen,
  FileText,
  Headset,
  ChevronRight,
  X,
  Menu,
  FolderHeart,
  UserRound,
  Building2,
  Lock,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  CalendarOff,
  SlidersHorizontal,
  ClipboardList,
  Wallet,
  PaintRoller,
  Ruler,
  ListChecks,
  CalendarDays,
  Sparkles,
  Trash2,
  Inbox,
  Send,
  Phone,
  Plus,
};
const draw = () => createIcons({ icons });
const $ = (s) => document.querySelector(s);
const modal = $("dialog");
const I = (n) => (n ? '<i data-lucide="' + n + '"></i>' : "");
const B = (action, label, icon = "", cls = "") =>
  `<button type="button" class="${cls}" data-do="${action}">${I(icon)}${label}</button>`;
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const won = (n) => n.toLocaleString("ko-KR") + " 원";
const num = (n) => Math.round(n).toLocaleString("ko-KR");
const num1 = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n));

const styles = [
  "모던 화이트",
  "내추럴 우드",
  "호텔식 베이지",
  "모던 그레이",
  "북유럽 감성",
  "프리미엄 럭셔리",
];
// 희망 시공 일정 (설문 4단계 맨 아래 달력에서 고름 · 견적 금액에는 영향 없음)
// 예전에 저장된 값(1개월 이내 / 1~2개월 / …)과 예전 의뢰도 그대로 읽히도록 남겨 둡니다.
const schedules = [
  { key: "fast", label: "1개월 이내" },
  { key: "m1-2", label: "1~2개월 이내" },
  { key: "m2-3", label: "2~3개월 이내" },
  { key: "later", label: "3개월 이후" },
];
/** 달력에서 고른 날짜를 사람이 읽는 말로: "2027년 1월 중순 (1/15 시작)" */
const scheduleTextFrom = (s) => {
  if (!s) return "";
  const label = scheduleLabel(s.startDate);
  if (label) return label;
  // 예전 저장값 호환
  const legacy = schedules.find((x) => x.key === s.schedule);
  const memo = (s.scheduleNote || "").trim();
  if (legacy) return memo ? `${legacy.label} (${memo})` : legacy.label;
  return memo ? `미정 (${memo})` : "";
};
const scheduleText = () => scheduleTextFrom(state) || "미정 · 상담에서 조율";
/** 저장된 의뢰·비교함 조건(다른 state)의 희망 일정 표기 */
const scheduleTextFor = (s) => scheduleTextFrom(s) || "미정 · 상담에서 조율";
const notice = `<p class="notice">※ 본 견적은 실제 시공 견적서의 14개 공정·단가를 기준으로 산출한 예상치이며, 현장 상태(철거 범위·단열·배관·샷시 등)에 따라 달라질 수 있습니다. 정확한 금액은 방문 실측 후 확정됩니다.</p>`;

const NABER_FORM = "https://form.naver.com/edit/y4AHhUPgDaGoO4SMDxHS3g";
const contact = `<address class="contact"><strong>엉클디자인 by 집고치는삼촌</strong>
<span>부산시 동래구 명안로 71번길 3 1F</span>
<a href="tel:050713571254">0507-1357-1254</a>
<a target="_blank" rel="noopener noreferrer" href="https://blog.naver.com/ffffixus">블로그</a>
<a target="_blank" rel="noopener noreferrer" href="https://www.instagram.com/design_by_uncle/">인스타그램</a>
<a target="_blank" rel="noopener noreferrer" href="${NABER_FORM}">네이버 예약/문의</a></address>`;

/* ---------------------------------------------- 맨 아래 고정 SNS 바로가기
 * 손님이 어느 화면에 있든 화면 맨 아래에 상호·전화·블로그·홈·유튜브·인스타그램을 항상 보여 줍니다.
 * (수정할 곳: 아래 SNS_LINKS 의 주소만 바꾸면 됩니다.)
 */
const SNS_LINKS = [
  {
    label: "네이버블로그",
    short: "블로그",
    href: "https://blog.naver.com/ffffixus",
    icon: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#03C75A" d="M5.4 21V3h4L14.5 11V3h4.1v18h-4L9.5 13v8z"/></svg>`,
  },
  {
    label: "유튜브",
    href: "https://www.youtube.com/channel/UCTQDYakDlTt7gSH-zsIpyeA",
    icon: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ff5252" d="M23 12s0-3.6-.46-5.3a2.7 2.7 0 0 0-1.9-1.9C18.9 4.4 12 4.4 12 4.4s-6.9 0-8.64.4a2.7 2.7 0 0 0-1.9 1.9C1 8.4 1 12 1 12s0 3.6.46 5.3a2.7 2.7 0 0 0 1.9 1.9c1.74.4 8.64.4 8.64.4s6.9 0 8.64-.4a2.7 2.7 0 0 0 1.9-1.9C23 15.6 23 12 23 12z"/><path fill="#fff" d="M9.9 8.2v7.6l6.4-3.8z"/></svg>`,
  },
  {
    label: "인스타그램",
    short: "인스타",
    href: "https://instagram.com/design_by_uncle",
    icon: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.6" y="2.6" width="18.8" height="18.8" rx="5.4" fill="none" stroke="#ff80aa" stroke-width="2"/><circle cx="12" cy="12" r="4.1" fill="none" stroke="#ff80aa" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.25" fill="#ff80aa"/></svg>`,
  },
];
const PHONE = "0507-1357-1254";

function snsBarHTML() {
  const [blog, youtube, instagram] = SNS_LINKS;
  const brand = "엉클디자인 by 집고치는삼촌";
  const labels = (full, short) => short
    ? `<span class="snsFull">${full}</span><span class="snsShort">${short}</span>`
    : `<span>${full}</span>`;
  const link = ({ href, label, short, icon }) =>
    `<a class="snsLink" href="${href}" target="_blank" rel="noopener noreferrer" title="${label}" aria-label="${label}">${icon}${labels(label, short)}</a>`;
  return `<div class="snsBar" id="snsBar">
<nav class="snsBarIn" aria-label="전화·홈·소식 바로가기">
<a class="snsBrand" href="tel:050713571254" title="${brand} ${PHONE}" aria-label="${brand} ${PHONE}">${I("phone")}${labels(brand, "집고삼")}<small class="snsFull">${PHONE}</small></a>
${link(blog)}
${B("home", "홈", "house", "snsLink snsHome")}
${link(youtube)}
${link(instagram)}
</nav></div>`;
}

/** 고정 바의 실제 높이를 재어 다른 하단 바(단계 버튼·결과 CTA)가 겹치지 않게 비켜 세웁니다. */
function fitSnsBar() {
  const el = $("#snsBar");
  if (!el) return;
  const h = Math.ceil(el.getBoundingClientRect().height);
  document.documentElement.style.setProperty("--snsh", h + "px");
}

// 실제 시공 사례 (집고치는삼촌 네이버 블로그 후기 원문)
const cases = [
  {
    name: "반여동 센텀롯데캐슬 2차",
    type: "아파트",
    area: 0,
    areaLabel: "확장·단열 현장",
    tags: ["확장부 단열", "욕실 방수", "에어컨 단내림"],
    url: "https://m.blog.naver.com/PostView.naver?blogId=ffffixus&logNo=224353211963",
  },
  {
    name: "문현동 BIFC2 사무실",
    type: "상가·사무실",
    area: 0,
    areaLabel: "사무실",
    tags: ["소방설비", "전기", "방염 필름"],
    url: "https://m.blog.naver.com/PostView.naver?blogId=ffffixus&logNo=224220945539",
  },
  {
    name: "물금 양산 대방노블랜드 7차",
    type: "아파트",
    area: 20,
    areaLabel: "20평대",
    tags: ["모던 톤", "수납 효율", "동선 개선"],
    url: "https://m.blog.naver.com/PostView.naver?blogId=ffffixus&logNo=224210789049",
  },
  {
    name: "하단 SK뷰",
    type: "아파트",
    area: 30,
    areaLabel: "30평대",
    tags: ["아이소핑크 단열", "600×600 포쉐린", "KCC 샷시"],
    url: "https://m.blog.naver.com/PostView.naver?blogId=ffffixus&logNo=224093025017",
  },
  {
    name: "부산더샵파크시티",
    type: "아파트",
    area: 30,
    areaLabel: "30평대",
    tags: ["디아망 회벽화이트", "예림 포그그레이", "오로라블랑"],
    url: "https://m.blog.naver.com/PostView.naver?blogId=ffffixus&logNo=224082309560",
  },
  {
    name: "안락뜨란채",
    type: "아파트",
    area: 24,
    areaLabel: "24평",
    tags: ["동화 자연마루", "초슬림 3연동 중문"],
    url: "https://m.blog.naver.com/PostView.naver?blogId=ffffixus&logNo=223985664889",
  },
  {
    name: "온천동 삼정그린코아",
    type: "아파트",
    area: 31,
    areaLabel: "31평",
    tags: ["가족형 따뜻한 톤", "전체 올수리"],
    url: "https://m.blog.naver.com/PostView.naver?blogId=ffffixus&logNo=223566018858",
  },
  {
    name: "반여동 센텀SK뷰",
    type: "아파트",
    area: 30,
    areaLabel: "30평대",
    tags: ["화이트 무드", "수납 확장", "간접조명"],
    url: "https://m.blog.naver.com/PostView.naver?blogId=ffffixus&logNo=223702963620",
  },
];

// 시공 완료 현장 갤러리 (대표님 네이버 블로그 실제 시공 완료 사진 + 그 현장 실제 자재)
// 사진: m.blog.naver.com/ffffixus 각 포스팅 본문의 시공 완료 사진을 내려받아 public/ 에 저장
const showcases = [
  {
    id: "kitchen",
    name: "하단 SK뷰",
    room: "주방",
    areaLabel: "30평대 · 전체 리모델링",
    photo: "./real-case-1.webp",
    headline: "예림 밀크화이트 상부장 · 동화보드 아카시아 하부장",
    points: [
      "예림 밀크화이트 상부장 + 동화보드 아카시아 우드톤 하부장 투톤 구성",
      "밝고 단단한 인조대리석 상판 · 가스 쿡탑·수전 라인 재배치 후 누수 테스트",
      "2인치 매립등 풀설치 · KCC 24mm 로이유리 샷시로 창가 마감",
    ],
    materials: [
      ["상부장", "예림 밀크화이트"],
      ["하부장", "동화보드 아카시아 우드톤"],
      ["상판", "인조대리석 (밝은 톤)"],
      ["조명", "2인치 매립등"],
      ["샷시", "KCC 24mm 로이유리"],
    ],
    url: "https://m.blog.naver.com/PostView.naver?blogId=ffffixus&logNo=224093025017",
  },
  {
    id: "bath",
    name: "물금 양산 대방노블랜드 7차",
    room: "욕실",
    areaLabel: "거실 욕실 · 600×600 졸리컷",
    photo: "./real-case-2.webp",
    headline: "600×600 포쉐린 졸리컷 · 무광 SMC 천장",
    points: [
      "거실 욕실 600×600 대형 타일 + 졸리컷 모서리 마감",
      "샤워 공간 조적 파티션 · 무광 SMC 천장 · 휴젠트(환기+난방)",
      "안방 욕실은 300×600 타일로 차분하게 구성",
    ],
    materials: [
      ["타일", "600×600 포쉐린 (졸리컷)"],
      ["샤워부스", "조적 파티션"],
      ["천장", "무광 SMC"],
      ["환기", "휴젠트 (환기+난방)"],
      ["안방 욕실", "300×600 타일"],
    ],
    url: "https://m.blog.naver.com/PostView.naver?blogId=ffffixus&logNo=224210789049",
  },
  {
    id: "living",
    name: "반여동 센텀롯데캐슬 2차",
    room: "거실",
    areaLabel: "30평대 · 확장·단열",
    photo: "./real-case-3.webp",
    headline: "영림 발렌블랑 필름 · 사하라 라이트 마루",
    points: [
      "벽체 전체 영림 발렌블랑 필름 + 무몰딩·무걸레받이 마감",
      "사하라 라이트 마루로 화이트톤과 자연스럽게 연결",
      "거실·작은방 확장부 아이소핑크 30T 단열 · 화이트골드+패브릭 유리 중문",
    ],
    materials: [
      ["벽 마감", "영림 발렌블랑 필름"],
      ["바닥", "사하라 라이트 마루"],
      ["몰딩", "무몰딩 · 무걸레받이"],
      ["중문", "화이트골드 프레임 + 패브릭 유리"],
      ["단열", "아이소핑크 30T (확장부)"],
    ],
    url: "https://m.blog.naver.com/PostView.naver?blogId=ffffixus&logNo=224353211963",
  },
];

// 갤러리 하단 대표 적용 자재 요약 (위 3개 현장에서 실제 사용한 자재)
const keyMaterials = [
  ["벽지", "LX하우시스 라이트그레이"],
  ["주방 상부장", "예림 밀크화이트"],
  ["주방 하부장", "동화보드 아카시아"],
  ["바닥", "사하라 라이트 마루"],
  ["타일", "600×600 포쉐린"],
  ["천장", "무광 SMC"],
  ["환기", "휴젠트"],
  ["샷시", "KCC 24mm 로이유리"],
];

const faq = [
  [
    "견적서의 14개 공정은 무엇인가요?",
    "실제 시공 견적서와 같은 1.철거·가설 2.전기·조명 3.창호 4.도어 5.목공 6.필름 7.타일 8.욕실 9.도장 10.도배 11.바닥 12.가구 13.설비 14.공과잡비 구성입니다. 웹에서는 포함된 공정과 주요 자재, 예상 총액만 보여 드리고, 공정별 금액과 자재 규격·수량·단가까지 담은 상세 견적서는 방문 실측·상담 후 제공됩니다.",
  ],
  [
    "평당 금액에는 무엇이 포함되나요?",
    "전체 올수리는 위 14개 공정 전체가 포함됩니다. 자재 등급에 따라 평당 160만 원(실속형) / 200만 원(표준형) / 250만 원(고급형) 수준이며, 공과잡비는 실제 견적서와 같이 평당 3만 원으로 계산합니다.",
  ],
  [
    "부분 시공은 어떻게 계산되나요?",
    "도배·바닥·주방·욕실·타일·필름·조명·도어 중 원하는 공정만 고르면, 해당 공정의 세부 내역과 기본 철거·보양, 공과잡비 최소분만 계산합니다.",
  ],
  [
    "방 개수와 욕실 개수는 견적에 어떻게 반영되나요?",
    "도어공사(문·문틀·손잡이), 욕실공사(양변기·세면대·수전·타일·방수), 창호공사(샷시 선택 시) 수량이 방·욕실 개수에 맞춰 늘어납니다.",
  ],
  [
    "실링팬은 여러 대 설치할 수 있나요?",
    "네, 방마다 설치할 수 있어 3단계에서 실링팬을 선택한 뒤 1대부터 6대까지 개수를 고를 수 있습니다. 실제 견적서와 같이 팬토닉 기준 대당 30만 원(설치·배선 포함)으로 전기·조명공사에 반영됩니다.",
  ],
  [
    "공사 기간과 A/S는 어떻게 되나요?",
    "전체 올수리는 최소 5주로, 20평 이하 5주·21~35평 5~6주·36평 이상 6~7주가 예상되며, 부분 시공은 공정 수에 따라 2일~2주입니다. 시공 완료 후 1년 무상 A/S 보증(표준 기준)이 적용되고, 공정·자재별 기간은 계약서에 명시합니다.",
  ],
];

const materialsFor = (gi, si) => {
  const tone = styleGuides[si];
  const rows = materialRows();
  const pick = (key) => rows.find((r) => r.key === key)?.name || "";
  const sw = pick("switch");
  return [
    ["벽지", pick("wallpaper") || `LX 디아망 ${tone.wall}`],
    ["바닥", pick("floor")],
    [
      "주방",
      gi === 0
        ? "예림 포그그레이 무광 + 인조대리석"
        : gi === 1
          ? "예림 포그그레이 + 오로라블랑 상판"
          : "예림 포그그레이 유광 + 세라믹 상판",
    ],
    ["욕실", `${pick("faucet")} · ${pick("tile")}`],
    [
      "조명",
      gi === 0
        ? `2인치 다운라이트 (삼성 LED) · ${sw}`
        : gi === 1
          ? `2인치 다운라이트 + T5 간접조명 · ${sw}`
          : `다운라이트 + T5 + 디밍 · ${sw}`,
    ],
    [
      "몰딩·필름",
      gi === 0
        ? "영림 PS170 몰딩 · 기본 필름"
        : gi === 1
          ? "영림 PS170 몰딩·걸레받이 + 필름"
          : "영림 PS170 + 실크 필름 마감",
    ],
  ];
};

/** 고객이 고른 인기 자재(오늘의집 랭킹) 현재 선택 상태와 차액 */
const materialRows = () =>
  materialsMeta({ area: state.area, baths: state.baths, materials: state.materials });
const matDeltaText = (delta) =>
  delta === 0
    ? "기본 포함"
    : `${delta > 0 ? "+" : "-"}${Math.abs(Math.round(delta / 10000)).toLocaleString("ko-KR")}만`;

/** 다른 자재 골라보기: 오늘의집 인기 자재로 바꾸면 사양·견적이 즉시 바뀝니다. */
function materialPickerHTML() {
  const rows = quoteData().meta.materials;
  return `<div class="matPick" id="matPick"><h4>다른 자재 골라보기 <small>오늘의집 인기 자재</small></h4>
${rows
    .map((row) => {
      const g = materialGroups.find((x) => x.key === row.key);
      const off = !row.applied;
      return `<div class="mpRow${off ? " off" : ""}"><div class="mpHead"><strong>${row.label}</strong><span>${row.changed ? esc(row.name) : "기본 자재 사용"} · ${row.count}${row.unit} 기준${off ? " · 이번 견적 미포함 공정" : ""}</span></div>
<div class="mpOpts">${g.options
        .map((o, i) => {
          const d = Math.round((o.price - row.basePrice) * 10000 * row.count);
          return `<button type="button" class="mpOpt${i === row.index ? " on" : ""}${o.base ? " base" : ""}${off ? " off" : ""}" data-do="mat-${row.key}-${i}" aria-pressed="${i === row.index}"${off ? ' aria-disabled="true" disabled title="부분 시공에서 해당 공정을 고르면 반영됩니다"' : ` title="${esc(o.name)}"`}><span class="mpThumb">${o.img ? `<img src="${o.img}" alt="${esc(o.name)} 자재 사진" width="48" height="48" loading="lazy" decoding="async">` : ""}</span><span class="mpTxt"><span class="mpName">${esc(o.name)}</span><em>${matDeltaText(d)}</em></span></button>`;
        })
        .join("")}</div></div>`;
    })
    .join("")}
<div class="mpSum"><span>자재 선택 차액 합계</span><strong data-mat-delta>${matDeltaText(quoteData().materialsDelta)}</strong></div>
<p class="mpNote">※ 자재 평균 단가는 오늘의집 인테리어 자재 랭킹 기준이며, 최종 자재·금액은 실측 상담에서 확정됩니다.</p></div>`;
}

/** 적용 자재 사양 카드 (자재 선택과 연동) */
function matCardHTML(q) {
  const m = q.meta;
  return `<section class="matCard" id="matCard"><h3>적용 자재 사양 <small>${m.grade} · ${styles[state.style]}</small></h3>
${materialsFor(m.gradeIndex, state.style)
    .map(
      ([key, value], i) =>
        `<div class="material"><span class="sample s${i}"></span><strong>${key}</strong><span class="matVal">${value}</span></div>`,
    )
    .join("")}
<p class="matNote">고른 인기 자재는 위 사양과 견적에 바로 반영됩니다. 색상·모델은 현장 상담에서 확정합니다.</p></section>`;
}

// ── 손님 화면: 금액 대신 보여 줄 "포함 공정 & 주요 적용 자재" ─────────────
const bucketMaterialKeys = {
  base: [],
  finish: ["벽지", "바닥"],
  kitchen: ["주방"],
  bath: ["욕실"],
  wood: ["몰딩·필름"],
  etc: ["조명"],
};

function includedList(q) {
  const m = q.meta;
  const mats = Object.fromEntries(materialsFor(m.gradeIndex, state.style));
  const has = (k) => m.extras.includes(k);
  const fan = extras.find((e) => e.key === "fan");
  return summaryBreakdown(q)
    .filter((b) => b.amount > 0)
    .map((b) => {
      const items = (bucketMaterialKeys[b.key] || []).map((k) => mats[k]).filter(Boolean);
      if (b.key === "base") {
        items.unshift("철거·가설 · 폐기물 처리 · 보양");
        if (has("insulation")) items.push("아이소핑크 30T 확장 단열");
      }
      if (b.key === "wood") {
        if (has("sash")) {
          const sash = extras.find((e) => e.key === "sash");
          items.push(`창호 ${variantOf(sash, m.variants)?.label || "교체"}`);
        }
        if (has("door")) {
          const door = extras.find((e) => e.key === "door");
          items.push(`현관 ${variantOf(door, m.variants)?.label || "중문"}`);
        }
        if (!has("sash")) items.push("기존 창호 유지 · 필름 리폼");
      }
      if (b.key === "etc") {
        if (has("aircon")) items.push("시스템에어컨");
        if (has("fan") && fan) items.push(`팬토닉 실링팬 ${countOf(fan)}${fan.unit}`);
      }
      return { key: b.key, label: b.label, note: b.note, amount: b.amount, items };
    });
}

/** 손님용 포함 공정·자재 목록. */
function includedHTML(q) {
  return `<div class="inclList">${includedList(q)
    .map(
      (b) => `<div class="inclRow"><em class="inclTick">${I("check")}</em>
<div class="inclBody"><strong>${esc(b.label)}</strong><span>${esc(b.items.join(" · ") || b.note)}</span></div></div>`,
    )
    .join("")}</div>`;
}

/** 자재를 바꾸면 사양·체크리스트·합계를 그 자리에서 다시 그립니다. */
function refreshMaterials() {
  if (mode !== "survey") {
    render();
    return;
  }
  const q = quoteData();
  const pick = $("#matPick");
  if (pick) pick.outerHTML = materialPickerHTML();
  const mc = $("#matCard");
  if (mc) mc.outerHTML = matCardHTML(q);
  const panel = $("#inclPanel");
  if (panel) panel.innerHTML = includedHTML(q);
  document.querySelectorAll("[data-total]").forEach((el) => (el.textContent = won(q.total)));
  document.querySelectorAll("[data-korean]").forEach((el) => (el.textContent = q.korean));
  draw();
}

// ── 관리자 전용: 공정별 금액 확인·직접 수정 ──────────────────────────────
const groupAmount = (key) => quoteData().groups.find((g) => g.key === key)?.amount ?? 0;
// 공정 금액 입력이 '조정 전'인지 견줄 기준값: 세부 품목 수정분은 반영하고 공정 단위 조정·확인은 비웁니다.
const baseGroupAmount = (key) =>
  quote({ ...state, overrides: {}, siteChecks: [], lineSiteChecks: [] }).groups.find((g) => g.key === key)
    ?.amount ?? 0;
function adjustmentLabel(q) {
  const amounts = Object.keys(state.overrides || {}).length;
  const lines = Object.keys(state.lineOverrides || {}).length;
  const g = q.siteCheckCount;
  const l = q.lineSiteCheckCount || 0;
  const checked = g + l;
  if (!amounts && !lines)
    return checked ? `현장 확인 ${checked}개${g && l ? "" : g ? " 공정" : " 품목"}` : "조정 없음";
  const head = [];
  if (amounts) head.push(`${amounts}개 공정 조정`);
  if (lines) head.push(`${lines}개 품목 단가 수정`);
  // 현장 확인이 없으면 기존과 같이 '적용 중'을 붙입니다.
  return checked ? [...head, `현장 확인 ${checked}개`].join(" · ") : `${head.join(" · ")} 적용 중`;
}

const siteNote = (q) => q.siteCheckNote || "";
const siteToggle = (g) => adminOn() && !sheetContext
  ? `<label class="siteToggle"><input type="checkbox" data-site-check="${g.key}" ${g.siteCheck ? "checked" : ""} aria-label="${esc(g.label)} 현장 확인">현장 확인</label>`
  : "";
const stagePrice = (g) => g.siteCheck ? "현장 확인 후" : num(g.amount);

function amountInput(g) {
  if (g.siteCheck) return '<strong class="sitePending">현장 확인 후</strong>';
  return `<label class="admAmtIn"><input type="number" min="0" step="1" inputmode="numeric" data-amt="${g.key}" value="${Math.round(g.amount)}" aria-label="${esc(g.label)} 금액(원)"><em>원</em></label>`;
}

function amountEditorHTML(q) {
  return `<div class="admAmtEdit">
<div class="adminHeading"><h3>14개 공정 금액 조정</h3><span data-adj-count>${adjustmentLabel(q)}</span></div>
<div class="admAmtGrid">${q.groups
    .map(
      (g) => `<div class="admAmtRow${g.siteCheck ? " siteChecked" : ""}"><div class="siteHeading"><span class="admAmtName">${g.no}. ${esc(g.label)}</span>${siteToggle(g)}</div>${amountInput(g)}</div>`,
    )
    .join("")}</div>
<div class="admAmtBtns">${B("amt-reset", "조정 전체 초기화")}</div>
</div>`;
}

const DEFAULT_STATE = {
  building: "아파트",
  area: 30,
  rooms: 3,
  baths: 2,
  scope: "full",
  region: "busan",
  processes: ["wallpaper", "flooring"],
  grade: "표준형",
  style: 0,
  extras: [...furnitureKeys],
  counts: { fan: 1, wardrobe: 1 },
  // 종류를 고르는 추가 공정(창호·중문)의 선택: { sash: "partial"|"full"|"premium", door: "slim"|"swing"|"sliding" }
  variants: {},
  // 희망 시공 일정: 달력에서 고른 시작일(YYYY-MM-DD) + 예전 저장값(schedule/scheduleNote)
  startDate: "",
  schedule: "",
  scheduleNote: "",
  // 관리자(대표님)가 화면에서 직접 고친 공정별 금액: { 공정 key: 원 단위 금액 }
  overrides: {},
  // 관리자가 상세 견적서에서 직접 고친 세부 품목 단가·수량: { "공정::품목": { price, qty } }
  lineOverrides: {},
  // 관리자가 '현장 확인 후'로 뺀 세부 품목: ["공정::품목", ...]
  lineSiteChecks: [],
  // 고객이 고른 인기 자재(오늘의집 랭킹): { 자재 key: 옵션 번호 }
  materials: {},
  // 라이프스타일 추천 프리셋으로 채운 조건이면 그 key (직접 바꾸면 비워집니다)
  preset: "",
};
const freshState = () => ({
  ...DEFAULT_STATE,
  extras: [...DEFAULT_STATE.extras],
  counts: { ...DEFAULT_STATE.counts },
  variants: { ...DEFAULT_STATE.variants },
  processes: [...DEFAULT_STATE.processes],
  overrides: {},
  lineOverrides: {},
  lineSiteChecks: [],
  materials: {},
});
let state = freshState();
const SITE_KEY = "uncle-quote-site-checks";
const LINE_OVERRIDE_KEY = "uncle-quote-line-overrides";
const LINE_SITE_KEY = "uncle-quote-line-site-checks";
const overridePath = "/api/overrides";
let overrideRevision = 0;
let overrideTimer;
let overrideWrites = Promise.resolve();

function readChecks() {
  try {
    const keys = JSON.parse(localStorage.getItem(SITE_KEY) || "[]");
    return stages.filter((g) => Array.isArray(keys) && keys.includes(g.key)).map((g) => g.key);
  } catch {
    return [];
  }
}

function cancelOverrideTimer() {
  clearTimeout(overrideTimer);
  overrideRevision++;
}

// Take a snapshot before an inquiry preview can temporarily replace state.
// Serialize writes so a pending PUT cannot finish after a reset on this device.
function saveAdjustments(method = "PUT", delay = 600) {
  if (!adminOn() || sheetContext) return;
  cancelOverrideTimer();
  writeOverrides();
  const revision = overrideRevision;
  const body =
    method === "PUT"
      ? {
          overrides: state.overrides,
          siteChecks: state.siteChecks,
          lineOverrides: state.lineOverrides,
          lineSiteChecks: state.lineSiteChecks,
        }
      : undefined;
  const enqueue = () => {
    overrideWrites = overrideWrites.then(async () => {
      if (!adminOn() || revision !== overrideRevision) return;
      const result = await apiSend(method, overridePath, body);
      if (!result?.ok) console.warn("공정 조정 저장 실패");
    });
  };
  if (delay) overrideTimer = setTimeout(enqueue, delay);
  else enqueue();
}

async function loadAdjustments() {
  if (!adminOn()) return;
  const revision = ++overrideRevision;
  await overrideWrites;
  if (!adminOn() || revision !== overrideRevision) return;
  const result = await apiGet(overridePath);
  if (!adminOn() || revision !== overrideRevision) return;
  if (!result?.ok || !result.overrides) {
    console.warn("공정 조정 조회 실패");
    return;
  }
  const checks = result.siteChecks ?? [];
  const lineOverrides = result.lineOverrides ?? {};
  const lineChecks = result.lineSiteChecks ?? [];
  if (result.updatedAt === null) {
    if (
      Object.keys(state.overrides).length ||
      state.siteChecks.length ||
      Object.keys(state.lineOverrides || {}).length ||
      (state.lineSiteChecks || []).length
    )
      saveAdjustments("PUT", 0);
    return;
  }
  state.overrides = result.overrides;
  state.siteChecks = checks;
  state.lineOverrides = lineOverrides;
  state.lineSiteChecks = Array.isArray(lineChecks) ? lineChecks : [];
  writeOverrides();
}

const OVERRIDE_KEY = "uncle-quote-amount-overrides";
function readOverrides() {
  try {
    const saved = JSON.parse(localStorage.getItem(OVERRIDE_KEY) || "{}");
    return Object.fromEntries(stages.flatMap(({ key }) => {
      const value = saved?.[key];
      return Number.isInteger(value) && value >= 0 && value <= 10_000_000_000 ? [[key, value]] : [];
    }));
  } catch {
    return {};
  }
}
function writeOverrides() {
  try {
    localStorage.setItem(SITE_KEY, JSON.stringify(state.siteChecks));
    localStorage.setItem(OVERRIDE_KEY, JSON.stringify(state.overrides || {}));
    localStorage.setItem(LINE_OVERRIDE_KEY, JSON.stringify(state.lineOverrides || {}));
    localStorage.setItem(LINE_SITE_KEY, JSON.stringify(state.lineSiteChecks || []));
  } catch {
    /* 저장 공간이 없으면 화면에만 반영합니다. */
  }
}
state.overrides = readOverrides();
state.siteChecks = readChecks();

/* 세부 품목 단가·수량 수정과 품목 단위 현장 확인도 이 기기에 기억해 둡니다.
 * 품목 키는 "공정::품목" 모양이고, 값은 { price(원 정수), qty(0.01 단위까지) } 입니다.
 */
const lineKeyShape = (key) => typeof key === "string" && /^[a-z]+::\S/.test(key) && key.length <= 120;
function readLineOverrides() {
  try {
    const saved = JSON.parse(localStorage.getItem(LINE_OVERRIDE_KEY) || "{}");
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
    return Object.fromEntries(
      Object.entries(saved).flatMap(([key, v]) => {
        if (!lineKeyShape(key) || !v || typeof v !== "object") return [];
        const price = Math.round(Number(v.price));
        const qty = Math.round(Number(v.qty) * 100) / 100;
        const ok =
          Number.isInteger(price) && price >= 0 && price <= 1_000_000_000 &&
          Number.isFinite(qty) && qty >= 0 && qty <= 100_000;
        return ok ? [[key, { price, qty }]] : [];
      }),
    );
  } catch {
    return {};
  }
}
function readLineChecks() {
  try {
    const saved = JSON.parse(localStorage.getItem(LINE_SITE_KEY) || "[]");
    return Array.isArray(saved) ? [...new Set(saved.filter(lineKeyShape))] : [];
  } catch {
    return [];
  }
}
state.lineOverrides = readLineOverrides();
state.lineSiteChecks = readLineChecks();
// 고른 인기 자재도 이 기기에 기억해 둡니다.
const MATERIAL_KEY = "uncle-quote-materials";
function readMaterials() {
  try {
    const saved = JSON.parse(localStorage.getItem(MATERIAL_KEY) || "{}");
    return saved && typeof saved === "object" ? saved : {};
  } catch {
    return {};
  }
}
function writeMaterials() {
  try {
    localStorage.setItem(MATERIAL_KEY, JSON.stringify(state.materials || {}));
  } catch {
    /* 저장 공간이 없으면 화면에만 반영합니다. */
  }
}
state.materials = readMaterials();
// 화면 모드: "survey" = 간편 설문 위저드(첫 진입 기본), "detail" = 기존 상세 견적 계산기
let mode = "survey";
// 설문 단계: 1~4 = 질문, 5 = 결과 화면
let step = 1;
// 추천 프리셋 카드 강조: 누른 직후에만 표시하고, 1단계로 돌아오면 미선택으로 보입니다.
let presetFlash = "";
// 브라우저 뒤로가기로 되돌리는 중인지 (히스토리 중복 push 방지)
let restoring = false;

/* ------------------------------------------------------- 이 기기에 조건 저장
 * v1 형식에는 단계·모드도 기록하지만 새 문서에서는 답변만 복원합니다.
 * 설문 진행 중 뒤로가기·앞으로가기는 별도의 history 상태를 사용합니다.
 */
const VIEW_KEY = "uncle-quote-view";
const sanitizeState = (raw) => {
  const s = freshState();
  if (!raw || typeof raw !== "object") return s;
  s.building = buildings.some((b) => b.key === raw.building)
    ? raw.building
    : DEFAULT_STATE.building;
  s.area = Math.min(80, Math.max(8, Math.round(Number(raw.area) || DEFAULT_STATE.area)));
  s.rooms = Math.min(5, Math.max(1, Math.round(Number(raw.rooms) || DEFAULT_STATE.rooms)));
  s.baths = Math.min(3, Math.max(1, Math.round(Number(raw.baths) || DEFAULT_STATE.baths)));
  s.scope = raw.scope === "partial" ? "partial" : "full";
  s.region = raw.region === "other" ? "other" : "busan";
  s.grade = grades.some((g) => g.key === raw.grade) ? raw.grade : DEFAULT_STATE.grade;
  s.style =
    Number.isInteger(raw.style) && raw.style >= 0 && raw.style < styles.length ? raw.style : 0;
  const validExtras = [...extras.map((e) => e.key), ...furnitureKeys];
  s.extras = Array.isArray(raw.extras)
    ? raw.extras.filter((k) => validExtras.includes(k))
    : [...DEFAULT_STATE.extras];
  s.counts = {};
  if (raw.counts && typeof raw.counts === "object") {
    Object.entries(raw.counts).forEach(([k, v]) => {
      const n = Math.round(Number(v));
      if (Number.isFinite(n) && n > 0) s.counts[k] = n;
    });
  }
  // 종류 선택(창호·중문)은 그 항목이 실제로 고른 선택지일 때만 살립니다.
  s.variants = {};
  if (raw.variants && typeof raw.variants === "object") {
    extras.forEach((e) => {
      if (!Array.isArray(e.variants)) return;
      const key = raw.variants[e.key];
      if (e.variants.some((v) => v.key === key)) s.variants[e.key] = key;
    });
  }
  s.processes = Array.isArray(raw.processes)
    ? raw.processes.filter((k) => processes.some((p) => p.key === k))
    : [...DEFAULT_STATE.processes];
  if (s.scope === "partial" && !s.processes.length) s.processes = ["wallpaper", "flooring"];
  s.startDate = parseDateKey(raw.startDate) ? raw.startDate : "";
  s.schedule = schedules.some((x) => x.key === raw.schedule) ? raw.schedule : "";
  s.scheduleNote = typeof raw.scheduleNote === "string" ? raw.scheduleNote.slice(0, 30) : "";
  s.preset = presets.some((p) => p.key === raw.preset) ? raw.preset : "";
  s.materials = {};
  if (raw.materials && typeof raw.materials === "object") {
    Object.entries(raw.materials).forEach(([k, v]) => {
      const g = materialGroups.find((x) => x.key === k);
      if (g && Number.isInteger(v) && v >= 0 && v < g.options.length) s.materials[k] = v;
    });
  }
  return s;
};
function readSavedView() {
  try {
    const saved = JSON.parse(localStorage.getItem(VIEW_KEY) || "null");
    return saved && saved.state && typeof saved.state === "object" ? saved : null;
  } catch {
    return null;
  }
}
function saveView() {
  try {
    localStorage.setItem(
      VIEW_KEY,
      JSON.stringify({
        v: 1,
        mode,
        step,
        state: { ...state, siteChecks: undefined, overrides: undefined, lineOverrides: undefined, lineSiteChecks: undefined },
      }),
    );
  } catch {
    /* 저장 공간이 없으면 화면에만 반영합니다. */
  }
}
let restoredHint = "";
// 대표가 의뢰 내역에서 고른 건(견적서·세밀조정이 이 건 조건으로 열린 상태)
let loadedInquiry = null;
const savedView = readSavedView();
if (savedView) {
  const defaults = freshState();
  const answers = sanitizeState({ ...defaults, ...savedView.state });
  // 첫 렌더와 '처음부터'도 기본값을 저장합니다. 별도 보관하는 관리자 조정액은 비교에서 제외합니다.
  if (JSON.stringify(answers) !== JSON.stringify(defaults)) {
    restoredHint = "지난번에 고른 조건을 불러왔어요";
  }
  answers.overrides = state.overrides;
  answers.siteChecks = state.siteChecks;
  state = answers;
}

/* ------------------------------------------------ 플랜 비교함 (최대 3개)
 * 조건만 저장하고 금액은 열 때마다 지금 단가로 다시 계산합니다.
 */
// 2026-12-15: 비교함을 결과 화면 우측 상단으로 옮기면서 저장 키를 v2로 올렸습니다.
// 예전 화면에서 시험 삼아 담아 둔 항목이 손님 첫 화면에 그대로 뜨지 않도록 옛 키는 지웁니다.
const COMPARE_KEY = "uncle-quote-compare-v2";
const COMPARE_LEGACY_KEY = "uncle-quote-compare";
const COMPARE_MAX = 3;
const planSignature = (s = state) =>
  JSON.stringify({
    b: s.building,
    a: s.area,
    r: s.rooms,
    ba: s.baths,
    sc: s.scope,
    rg: s.region,
    g: s.grade,
    st: s.style,
    ex: [...(s.extras || [])].sort(),
    cn: Object.fromEntries(Object.entries(s.counts || {}).sort()),
    vr: Object.fromEntries(Object.entries(s.variants || {}).sort()),
    pr: [...(s.processes || [])].sort(),
    mt: Object.fromEntries(Object.entries(s.materials || {}).sort()),
    sd: s.startDate || "",
  });
const planState = (s = state) => ({
  building: s.building,
  area: s.area,
  rooms: s.rooms,
  baths: s.baths,
  scope: s.scope,
  region: s.region,
  grade: s.grade,
  style: s.style,
  extras: [...(s.extras || [])],
  counts: { ...(s.counts || {}) },
  variants: { ...(s.variants || {}) },
  processes: [...(s.processes || [])],
  materials: { ...(s.materials || {}) },
  startDate: s.startDate || "",
  schedule: s.schedule,
  scheduleNote: s.scheduleNote,
  preset: s.preset || "",
});
function readCompare() {
  try {
    localStorage.removeItem(COMPARE_LEGACY_KEY);
  } catch {
    /* 저장소를 못 쓰면 넘어갑니다. */
  }
  try {
    const list = JSON.parse(localStorage.getItem(COMPARE_KEY) || "[]");
    return Array.isArray(list) ? list.filter((p) => p && p.state).slice(0, COMPARE_MAX) : [];
  } catch {
    return [];
  }
}
function writeCompare() {
  try {
    localStorage.setItem(COMPARE_KEY, JSON.stringify(compare));
  } catch {
    /* 저장 공간이 없으면 화면에만 반영합니다. */
  }
}
let compare = readCompare();
const planLabel = (s) =>
  `${s.building} ${s.area}평 · ${s.grade}${s.scope === "partial" ? " · 부분" : ""}`;
/** 비교함에 담긴 조건의 지금 단가 총액 (열 때마다 다시 계산) */
const planTotal = (p) => quote(sanitizeState(p.state)).total;

/* ---------------------------------------------------------------- 히스토리
 * SPA 라서 단계·모드·모달을 옮겨도 URL 히스토리가 쌓이지 않으면
 * 휴대폰 뒤로가기에서 사이트가 바로 닫힌다. 화면이 바뀔 때마다
 * pushState 로 한 칸씩 쌓고, popstate 에서 그 상태로 되돌린다.
 */
function viewSnapshot(extra = {}) {
  return { mode, step, d: 0, ...extra };
}
function pushView() {
  if (restoring) return;
  try {
    history.pushState(viewSnapshot(), "", location.pathname + location.search);
  } catch {
    /* 히스토리를 못 쓰는 환경이면 그냥 넘어간다 */
  }
}
function syncView() {
  if (restoring) return;
  try {
    history.replaceState(viewSnapshot(), "", location.pathname + location.search);
  } catch {
    /* noop */
  }
}
/** 맨 처음 화면(간편 설문 1단계 · 맨 위)으로.
 *  로고·`홈` 버튼·메뉴에서 부르며, 열려 있는 창(관리자 설정·메뉴·비교함 등)은 닫고 이동합니다.
 *  다시 그리는 사이 부드러운 스크롤이 끊겨 엉뚱한 곳에 남던 문제가 있어, 그린 뒤 바로 맨 위로 올립니다.
 */
function goHome() {
  const moving = mode !== "survey" || step !== 1;
  if (modal.open) closeModal();
  mode = "survey";
  step = 1;
  presetFlash = "";
  restoredHint = "";
  if (moving) pushView();
  else syncView();
  render();
  window.scrollTo({ top: 0, behavior: "auto" });
  document.documentElement.scrollTop = 0;
  if (document.body) document.body.scrollTop = 0;
}

function applyView(s) {
  restoring = true;
  // 1단계로 돌아오면 추천 프리셋 카드는 미선택 상태로 보입니다(고른 조건 값은 그대로).
  presetFlash = "";
  if (modal.open) modal.close();
  if (s?.mode === "detail" && !adminOn()) {
    restoring = false;
    goHome();
    return adminLogin();
  }
  const prevMode = mode;
  const prevStep = step;
  mode = s && s.mode === "detail" ? "detail" : "survey";
  step = Math.min(5, Math.max(1, Number(s && s.step) || 1));
  if (prevMode === mode && prevStep === step) {
    restoring = false;
    return;
  }
  render();
  restoring = false;
  // 화면(단계·모드)이 실제로 바뀌었을 때만 맨 위로 올린다.
  // 모달만 닫힌 경우(뒤로가기)에는 보던 위치를 그대로 둔다.
  if (mode === "survey") $("#survey")?.scrollIntoView({ behavior: "auto", block: "start" });
  else window.scrollTo(0, 0);
}

const quoteData = (adminSheet = false) =>
  quote(
    adminOn() && (mode === "detail" || adminSheet)
      ? state
      : { ...state, overrides: {}, siteChecks: [], lineOverrides: {}, lineSiteChecks: [] },
  );
const scopeLabel = (scope = state.scope) =>
  scope === "partial" ? "부분 시공" : "전체 올수리";
const countOf = (e) =>
  Math.min(e.max || 1, Math.max(1, Math.round(Number(state.counts?.[e.key]) || e.defaultCount || 1)));
const isFurniture = (key) => furnitureOptions.some((o) => o.key === key);
const optionOf = (key) => extras.find((e) => e.key === key) || furnitureOptions.find((o) => o.key === key);
const amountOf = (o) =>
  isFurniture(o.key)
    ? furnitureAmount(o, state.counts)
    : extraAmount(o, { ...state, counts: state.counts });
/** 옵션 카드 가격: 개수를 고를 수 있는 항목은 '대당·조당' 단가로 보여 줍니다. */
const priceOf = (o) => {
  const n = o.max ? countOf(o) : 1;
  // 대수별 구성이 다른 항목(시스템에어컨)은 대당 단가 대신 현재 총액을 보여 줍니다.
  if (o.max && o.detail) return `+${Math.round(amountOf(o) / 10000).toLocaleString("ko-KR")}만`;
  const unit = Math.round(amountOf(o) / n / 10000);
  return `+${unit.toLocaleString("ko-KR")}만${o.max ? " /" + o.unit : ""}`;
};
const metaLine = (m) => {
  const region = regions.find((r) => r.key === m.region) || regions[0];
  return `${m.building} ${m.area}평 (${m.m2}㎡) · ${m.grade} · ${scopeLabel(m.scope)} · 방 ${m.rooms}개 / 욕실 ${m.baths}개 · ${region.label}`;
};

function modeTabsHTML() {
  // 손님 화면에는 방식 선택 탭을 두지 않는다(간편 설문 하나로 안내). 대표(관리자)만 전환한다.
  if (!adminOn()) return "";
  const tab = (key, label, sub) =>
    `<button type="button" class="modeBtn${mode === key ? " on" : ""}" data-do="mode-${key}" role="tab" aria-selected="${mode === key}">
<strong>${label}</strong><small>${sub}</small></button>`;
  return `<div class="modeTabs" role="tablist" aria-label="견적 방식 선택">${tab(
    "survey",
    "간편 설문",
    "4단계 · 1분 예상 견적",
  )}${tab("detail", "세밀조정 · 견적서", "관리자")}</div>`;
}

function headerHTML() {
  const homeLabel = "엉클디자인 by 집고치는삼촌 · 맨 처음 화면으로";
  return `<header><button type="button" class="brand" data-do="home" title="${homeLabel}" aria-label="${homeLabel}">
<img class="brandSym" src="./brand-symbol.png" alt="" width="36" height="36" decoding="async">
<span class="brandName">UNCLE DESIGN</span></button><span class="slogan">부산 중심 · 전국 시공</span>
${modeTabsHTML()}
<nav>${B("start-survey", "간편 설문")}${B("scroll-cases", "시공 사례")}${B("consult", "상담 신청")}</nav>
${B("admin", "관리자", "lock", "adminTop" + (adminOn() ? " on" : ""))}${B("save", "내 프로젝트", "folder-heart", "project")}${B("profile", esc(localStorage.nickname || "로그인"), "user-round", "profile")}${B("menu", "메뉴", "menu", "mobile")}</header>`;
}

function asideHTML() {
  const segs = (prefix, values, current, suffix = "개") =>
    values
      .map((v) => B(prefix + v, v + suffix, "", current === v ? "chosen" : ""))
      .join("");
  return `<aside id="calc">
<h2 class="asideTitle">우리 집 견적 계산기</h2>
<p class="asideSub">조건을 고르면 14개 공정별 예상 견적이 바로 계산됩니다.</p>
<section class="step"><h3><b>1</b> 우리 집 조건 입력</h3>
<div class="field"><label>건물 유형</label><div class="seg">${buildings
    .map((b, i) => B("building-" + i, b.key, "", state.building === b.key ? "chosen" : ""))
    .join("")}</div></div>
<div class="field"><label>시공 지역 <small>출장·숙박 경비</small></label><div class="seg region">${regions
    .map((r) => B("region-" + r.key, r.label, "", state.region === r.key ? "chosen" : ""))
    .join("")}</div>
<small>${
    state.region === "other"
      ? `타지역은 공과잡비에 지방 출장·경비 ${(getConfig().travel / 10000).toLocaleString("ko-KR")}만 원이 반영됩니다.`
      : "부산·양산은 출장경비가 무료입니다."
  }</small></div>
<div class="field"><label for="areaRange">평수 <output id="areaOut">${state.area}평 / ${formatM2(state.area)}㎡</output></label>
<div class="areaRow"><input type="range" id="areaRange" min="8" max="80" step="1" value="${state.area}"><span class="areaNum"><input type="number" id="areaNum" min="8" max="80" step="1" value="${state.area}" inputmode="numeric" aria-label="평수 직접 입력">평</span></div>
<div class="quick">${[18, 24, 30, 34, 40].map((n) => B("area-" + n, n + "평", "", state.area === n ? "chosen" : "")).join("")}</div>
<small>㎡ 환산 <b class="plain" id="m2Out">${formatM2(state.area)}</b>㎡ · 세대 전용면적 기준</small></div>
<div class="field"><label>방 개수</label><div class="seg">${segs("rooms-", [1, 2, 3, 4, 5], state.rooms)}</div></div>
<div class="field"><label>욕실 개수 <small>욕실·도어 견적 연동</small></label><div class="seg">${segs("baths-", [1, 2, 3], state.baths)}</div></div>
<div class="field"><label>시공 범위</label><div class="seg scope">${B("scope-full", "전체 올수리", "", state.scope === "full" ? "chosen" : "")}${B("scope-partial", "부분 시공", "", state.scope === "partial" ? "chosen" : "")}</div>
${
  state.scope === "partial"
    ? `<div class="procs">${processes
        .map((p) => B("proc-" + p.key, p.label, "", state.processes.includes(p.key) ? "chosen" : ""))
        .join("")}</div><small>선택한 공정만 계산하며, 기본 철거·보양과 공과잡비 최소분이 함께 포함됩니다.</small>`
    : `<small>14개 공정 전체(철거·가설 ~ 공과잡비)를 포함한 전체 공사입니다.</small>`
}
</div>
</section>
<section class="step"><h3><b>2</b> 자재 등급 &amp; 스타일</h3>
<div class="grades">${grades
    .map(
      (g, i) => `<button type="button" class="grade${state.grade === g.key ? " chosen" : ""}" data-do="grade-${i}">
${g.featured ? '<em class="badge">기본 추천</em>' : ""}
<strong>${g.key}</strong><span class="gRate">평당 ${getConfig().gradeRates[g.key] ?? g.rate}만 원</span><small>${g.tag}</small></button>`,
    )
    .join("")}</div>
<small>${
    state.scope === "full"
      ? "전체 올수리 기준 평당 단가입니다. (공과잡비 포함)"
      : "부분 시공은 선택한 공정별 자재·수량·단가로 합산합니다."
  }</small>
<div class="styles">${styles
    .map((name, i) =>
      B(
        "style-" + i,
        `<img alt="${name} 스타일 예시" src="./${i}.webp" loading="lazy">${name}${state.style === i ? "<em>" + I("check") + "</em>" : ""}`,
        "",
        state.style === i ? "chosen" : "",
      ),
    )
    .join("")}</div>
</section>
<section class="step"><h3><b>3</b> 추가 공정 <small>선택하면 바로 반영</small></h3>
<div class="optHead">맞춤 가구 옵션 <small>실제 견적서 12. 가구공사 단가</small></div>
${furnitureHintHTML()}
<div class="extras">${furnitureOptions.map(extraRow).join("")}</div>
<div class="optHead">추가 공정 <small>확장·샷시·에어컨·중문·실링팬</small></div>
<div class="extras">${extras.map(extraRow).join("")}</div>
</section>
<section class="step" id="detailSchedule"><h3><b>4</b> 희망 시공 일정 <small>일정은 상담에서 조율</small></h3>
${calendarHTML()}
</section>
</aside>`;
}

function extraRow(e) {
  const on = state.extras.includes(e.key);
  const n = countOf(e);
  const price = priceOf(e);
  const total = Math.round(amountOf(e) / 10000).toLocaleString("ko-KR");
  const variant = Array.isArray(e.variants) ? variantOf(e, state.variants) : null;
  const card = `<button type="button" class="extra${on ? " chosen" : ""}" data-do="extra-${e.key}">
${I(e.icon)}<span class="exText"><strong>${e.label}</strong><small>${on && variant ? `${variant.label} · ${variant.note}` : e.note}</small></span>
<span class="exPrice">${price}</span></button>`;
  if (!e.max && !Array.isArray(e.variants)) return card;
  const counter =
    e.max && on
      ? `<div class="counter" role="group" aria-label="${e.label} 설치 ${e.unit}수">
<button type="button" class="countBtn" data-do="count-${e.key}-down" aria-label="${e.unit}수 줄이기"${n <= 1 ? " disabled" : ""}>−</button>
<output class="countOut"><b>${n}</b>${e.unit}</output>
<button type="button" class="countBtn" data-do="count-${e.key}-up" aria-label="${e.unit}수 늘리기"${n >= e.max ? " disabled" : ""}>+</button>
<small>${n > 1 ? `합계 +${total}만 · ` : ""}최대 ${e.max}${e.unit}</small></div>`
      : "";
  return `<div class="extraRow">${card}${counter}${Array.isArray(e.variants) ? variantChips(e, on, variant) : ""}</div>`;
}

/** 창호·중문처럼 종류를 고르는 항목의 선택지 버튼 (미선택 포함). */
function variantChips(e, on, current) {
  const chosenKey = on ? current?.key : "none";
  const chip = (key, label, note) =>
    `<button type="button" class="variantBtn${chosenKey === key ? " on" : ""}" data-do="variant-${e.key}-${key}" aria-pressed="${chosenKey === key}">${label}${
      note ? `<small>${note}</small>` : ""
    }${key === "none" ? "" : `<span class="vPrice">+${Math.round(extraAmount(e, { ...state, counts: state.counts, variants: { ...state.variants, [e.key]: key } }) / 10000).toLocaleString("ko-KR")}만</span>`}</button>`;
  return `<div class="variantRow" role="group" aria-label="${e.label} 종류">
${chip("none", "미선택", on ? "" : e.note.replace("미선택하면 ", ""))}
${e.variants.map((v) => chip(v.key, v.label, v.note)).join("")}</div>`;
}

function galleryHTML() {
  return `<div class="workBlock" id="work">
<div class="caseHead"><h3>시공 완료 현장 갤러리</h3>
<a href="https://m.blog.naver.com/ffffixus" target="_blank" rel="noopener noreferrer">블로그 전체 보기 ${I("chevron-right")}</a></div>
<p class="caseSub">대표님이 직접 시공한 실제 현장 사진과, 그 현장에 실제로 사용한 자재를 그대로 정리했습니다. 사진을 누르면 마감 포인트와 자재 스펙을 함께 볼 수 있습니다.</p>
<div class="workGrid">${showcases
    .map(
      (w, i) => `<article class="workCard">
<button type="button" class="workFig" data-do="work-${i}" aria-label="${w.name} ${w.room} 자세히 보기">
<img alt="${w.name} ${w.room} 시공 사례" src="${w.photo}" loading="lazy"><span class="workRoom">${w.room}</span></button>
<div class="workBody"><strong>${w.name}</strong><span class="caseMeta">${w.areaLabel}</span>
<div class="workChips">${w.materials
        .slice(0, 3)
        .map(([, v]) => `<span>${v}</span>`)
        .join("")}</div>
<div class="workLinks">${B("work-" + i, "자세히 보기" + I("chevron-right"), "", "workMore")}<a href="${w.url}" target="_blank" rel="noopener noreferrer">후기 보기</a></div>
</div></article>`,
    )
    .join("")}</div>
<div class="workSpec"><h4>대표 적용 자재</h4>
<div class="workSpecGrid">${keyMaterials
    .map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`)
    .join("")}</div>
<p class="workNote">※ 대표님이 직접 시공한 실제 현장 사진이며, 표기한 자재는 그 현장에 실제로 사용한 제품입니다. 새 현장은 등급·현장 조건에 따라 상담에서 색상·모델을 확정합니다.</p></div>
</div>`;
}

function photoSet(index) {
  return stylePhotos(index).map(({ room, src }) =>
    `<figure><img src="${src}" alt="${styles[index]} ${room}" loading="lazy" decoding="async"><figcaption>${room}</figcaption></figure>`
  ).join("");
}

function stylePanel() {
  return `<section class="svPanel stylePanel">
<h3>내 스타일 사진 4컷 <small>${styles[state.style]}</small></h3>
<div class="styleThumbs">${photoSet(state.style)}</div>
${B("photo-" + state.style, "자세히 보기", "chevron-right", "photoMore")}
</section>`;
}

function styleDetail(index) {
  const guide = styleGuides[index];
  if (!guide) return;
  show(styles[index], `<p class="photoConcept">벽 ${guide.wall} · 바닥 ${guide.floor} — ${guide.concept}</p>
<h4>마감 포인트</h4><ul class="workList">${guide.points.map((point) => `<li>${point}</li>`).join("")}</ul>
<div class="photoGrid">${photoSet(index)}</div>`, true, "workDialog photoDialog");
}

function matchedCases() {
  const bonus = [
    ["insulation", "단열"],
    ["sash", "샷시"],
    ["aircon", "단내림"],
    ["fan", "실링팬"],
    ["door", "중문"],
  ];
  return cases
    .map((c) => {
      let score = c.type === state.building ? 40 : -20;
      score -= c.area ? Math.abs(c.area - state.area) * 1.5 : 10;
      bonus.forEach(([key, word]) => {
        if (state.extras.includes(key) && c.tags.some((t) => t.includes(word))) score += 12;
      });
      if (state.building === "상가·사무실" && c.type === "상가·사무실") score += 60;
      return { c, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.c);
}

function casesInner() {
  const list = matchedCases();
  return `<div class="caseHead"><h3>${state.building} ${state.area}평, 실제 시공 사례</h3>
<a href="https://m.blog.naver.com/ffffixus" target="_blank" rel="noopener noreferrer">블로그 전체 보기 ${I("chevron-right")}</a></div>
<p class="caseSub">고른 조건(건물 유형·평형·추가 공정)과 가까운 순서로 보여 드립니다. 카드를 누르면 네이버 블로그 후기 원문이 새 창으로 열립니다.</p>
<div class="caseGrid">${list
    .map((c) => {
      const i = cases.indexOf(c);
      const pos = `${((i % 4) * 100) / 3}% ${Math.floor(i / 4) * 100}%`;
      return `<a class="case" href="${c.url}" target="_blank" rel="noopener noreferrer">
<span class="caseImg" role="img" aria-label="${c.name} 시공 사례" style="background-image:url(./cases.webp);background-position:${pos}"></span>
<div class="caseBody"><strong>${c.name}</strong><span class="caseMeta">${c.areaLabel} · ${c.type}</span>
<div class="tags">${c.tags.map((t) => `<span>${t}</span>`).join("")}</div></div></a>`;
    })
    .join("")}</div>`;
}

function badgeHTML(q) {
  return `<div class="badges">
<div class="badgeCard"><span class="badgeK">예상 공사 기간</span><strong>${q.duration.label}</strong><small>${q.duration.detail}</small></div>
<div class="badgeCard"><span class="badgeK">무상 A/S 보증</span><strong>${q.warranty.years}년 무상 A/S</strong><small>${q.warranty.detail}</small></div>
</div>`;
}

const adminOn = () => !!adminPass && !adminRestored;

/** 세밀조정 본문: 대시보드 페이지와 상세 견적서 창이 이 함수 하나로 같은 상태를 그립니다. */
function adjustmentInnerHTML(q) {
  return `<div class="adminHeading"><h1>세밀조정</h1><span>VAT 별도</span></div>
<p class="adminMeta">${metaLine(q.meta)} · ${styles[state.style]}</p>
<div class="adminTotal" aria-live="polite"><strong data-total>${won(q.total)}</strong><span data-korean>${q.korean}</span></div>
${q.siteCheckItemCount ? `<div class="siteNote" data-site-note>${siteNote(q)}</div>` : ""}
<div class="admBuckets">${summaryBreakdown(q).map((b) =>
    `<div class="admBucket"><span>${esc(b.label)}</span><strong data-bucket="${b.key}">${won(b.amount)}</strong></div>`
  ).join("")}</div>
${amountEditorHTML(q)}`;
}

function adjustmentHTML(q) {
  return `<div id="adjustments">${adjustmentInnerHTML(q)}</div>`;
}

/**
 * 상세 견적서 창 안의 세밀조정 블록.
 * 손님에게는 절대 그리지 않고(관리자 로그인 필요), 의뢰건 미리보기(sheetContext)에서는
 * 그 의뢰의 기준 금액을 보는 자리라 조정 대신 '세밀조정으로 돌아가기'를 씁니다.
 * 안쪽 div 에 data-sheet-adj 를 두어 다시 그려도 펼침 상태가 유지됩니다.
 */
function sheetAdjustHTML(q) {
  if (!adminOn() || sheetContext) return "";
  return `<details class="dashOptions sheetAdj" open><summary>세밀조정 · 14개 공정 금액 · 현장 확인</summary>
<div class="sheetAdjBody" data-sheet-adj>${adjustmentInnerHTML(q)}</div>
</details>`;
}

function dashboardHTML(q, expanded) {
  return `<section class="dashSection" id="inboxSection">
<h2>들어온 의뢰 내역</h2>
<p class="adminMeta">의뢰 건을 먼저 고르면, 그 건의 견적서와 세밀조정이 이어서 열립니다.</p>
<div id="inbox">${inboxHTML()}</div>
</section>
<section class="dashSection" id="documents">
<h2>견적서</h2>
<p class="adminMeta">PDF 인쇄 · PNG 저장 · 카톡 복사</p>
${loadedInquiryHTML()}
${B("admin-sheet", loadedInquiry ? `${esc(loadedInquiry.name)} 의뢰건 상세 견적서 열기` : "현재 조건 14공정 상세 견적서 열기", "file-text", "dark action")}
</section>
<section class="dashSection">
${adjustmentHTML(q)}
<details class="dashOptions" id="procOptions"${expanded ? " open" : ""}>
<summary>상세 공정·옵션 세밀조정</summary>
${asideHTML()}
${materialPickerHTML()}
${matCardHTML(q)}
</details>
</section>
<section class="dashSection" id="settings"><details class="dashOptions"><summary>관리자 설정 · 단가표 · 비밀번호 · 로그아웃</summary>${settingsHTML()}</details></section>`;
}

/** 지금 화면이 어떤 의뢰 건의 조건인지 알려 주는 줄 */
function loadedInquiryHTML() {
  if (!loadedInquiry) return `<p class="pickHint">${I("inbox")}<span>위 <span class="hl">들어온 의뢰 내역</span>에서 건을 고르면 그 건의 조건으로 바로 견적서를 열 수 있습니다. 새 견적은 위쪽 <span class="hl">간편 설문</span>으로 만드세요.</span></p>`;
  return `<div class="inqSheetBar">${I("inbox")}<div><strong>${esc(loadedInquiry.name)} 의뢰 조건으로 작업 중${loadedInquiry.sample ? " [샘플]" : ""}</strong><span>${esc(loadedInquiry.at)} 접수 · 접수번호 ${esc(loadedInquiry.id)} · 아래 세밀조정까지 이 건 기준입니다</span></div><button type="button" class="inqSheetBack" data-do="clear-loaded">선택 해제</button></div>`;
}

function footerHTML() {
  return `<section class="faq"><h2>자주 묻는 질문</h2>${faq
    .map(([q, a]) => `<details name="faq"><summary>${q}</summary><p>${a}</p></details>`)
    .join("")}</section>
<footer class="company">${contact}<button type="button" class="adminLink${adminOn() ? " on" : ""}" data-do="admin">${I("lock")}${adminOn() ? "관리자 (로그인됨)" : "관리자"}</button></footer>`;
}

// ── 간편 설문 모드 (4단계 위저드 → 결과) ─────────────────────────────
const svTitles = [
  ["어디에 있는 어떤 집인가요?", "시공 지역과 주거 형태부터 알려 주세요."],
  ["평수와 방·욕실 개수는요?", "대략적인 평수면 충분합니다. ㎡도 함께 보여 드려요."],
  ["시공 범위와 스타일은요?", "전체 올수리인지 부분 시공인지, 자재 등급과 분위기를 골라 주세요."],
  ["추가로 챙길 옵션이 있나요?", "확장·샷시·에어컨과 맞춤 가구까지 지금 반영됩니다."],
];
// 설문 3단계 부분 시공에서 고를 수 있는 공정 (나머지는 상세 견적에서)
const svProcKeys = ["wallpaper", "flooring", "furniture", "bath", "film", "electric"];

function svCard(action, title, sub, on) {
  return `<button type="button" class="svCard${on ? " on" : ""}" data-do="${action}" aria-pressed="${on}">
<strong>${title}</strong><small>${sub}</small>${on ? `<em class="svTick">${I("check")}</em>` : ""}</button>`;
}

/* ── 희망 시공 일정: 인라인 월간 달력 ─────────────────────────────────────
 * 설문 1~2단계는 견적 핵심 조건(지역·형태·평수·방/욕실)에만 집중하고,
 * 시공 시기는 설문 맨 마지막(4단계 아래)에서 달력으로 대략 고릅니다.
 * 날짜를 아직 못 정한 손님이 막히지 않도록 '아직 미정 · 상담에서 조율'을 둡니다.
 */
let calMonth = null; // 달력이 보여 주는 달 { y, m }
const CAL_MONTHS_AHEAD = 17; // 오늘 달부터 18개월까지 볼 수 있습니다.
function ensureCalMonth() {
  if (!calMonth) calMonth = monthOf(state.startDate) || monthOf(todayKey());
  return calMonth;
}
function scheduleHintHTML() {
  const q = quoteData();
  const picked = parseDateKey(state.startDate) ? state.startDate : "";
  if (!picked)
    return `대략적인 시작 시기만 골라 주세요. 아직 못 정했으면 <b class="plain">아직 미정</b>으로 두시면 상담에서 맞춰 드립니다.`;
  const end = completionLabel(picked, q.duration.days);
  return `<b class="plain">${esc(scheduleLabel(picked))}</b>${end ? ` · ${esc(end)}` : ""} <span class="calHintSub">(약 ${esc(q.duration.label)} 공사)</span>`;
}
function calendarHTML() {
  const today = todayKey();
  const cur = ensureCalMonth();
  const todayMonth = monthOf(today);
  const view = calendarMonth(cur.y, cur.m, today);
  const minIdx = monthIndex(todayMonth.y, todayMonth.m);
  const idx = monthIndex(cur.y, cur.m);
  const maxIdx = minIdx + CAL_MONTHS_AHEAD;
  const picked = parseDateKey(state.startDate) ? state.startDate : "";
  const cells = view.cells
    .map((c) => {
      if (c.empty) return `<span class="calBlank" aria-hidden="true"></span>`;
      const cls = `calDay${c.past ? " off" : ""}${c.today ? " today" : ""}${picked === c.key ? " on" : ""}${c.dow === 0 ? " sun" : ""}`;
      return `<button type="button" class="${cls}" data-do="sched-day-${c.key}"${c.past ? " disabled" : ""} aria-pressed="${picked === c.key}" aria-label="${c.key} 시작 희망${c.today ? " (오늘)" : ""}">${c.d}</button>`;
    })
    .join("");
  return `<div class="schedField">
<div class="calCard" id="calCard">
<div class="calHead"><button type="button" class="calNav" data-do="cal-prev" aria-label="이전 달"${idx <= minIdx ? " disabled" : ""}>${I("chevron-left")}</button>
<strong class="calTitle" aria-live="polite">${view.label}</strong>
<button type="button" class="calNav" data-do="cal-next" aria-label="다음 달"${idx >= maxIdx ? " disabled" : ""}>${I("chevron-right")}</button></div>
<div class="calWeek">${["일", "월", "화", "수", "목", "금", "토"]
    .map((w, i) => `<span${i === 0 ? ' class="sun"' : ""}>${w}</span>`)
    .join("")}</div>
<div class="calGrid">${cells}</div>
</div>
<button type="button" class="calUndecided${picked ? "" : " on"}" data-do="sched-clear" aria-pressed="${!picked}">${I("calendar-off")}아직 미정 · 상담에서 조율</button>
<p class="calHint" id="calHint">${scheduleHintHTML()}</p>
</div>`;
}
function scheduleFieldHTML() {
  return `<div class="svQ schedQ" id="svSchedule"><div class="svLabel">희망 시공 일정 <small>대략적인 시작 날짜면 충분합니다</small></div>${calendarHTML()}</div>`;
}

function presetHTML() {
  return `<div class="svQ presetQ"><div class="svLabel">추천 프리셋 <small>고민되면 한 번에 시작해 보세요</small></div>
<div class="presetGrid">${presets
    .map(
      (p) => `<button type="button" class="presetCard${presetFlash === p.key ? " on" : ""}" data-do="preset-${p.key}" aria-pressed="${presetFlash === p.key}">
${I(p.icon)}<strong>${p.label}</strong><small>${p.tagline}</small></button>`,
    )
    .join("")}</div>
<small class="svHelp">누르면 평수·방·욕실·등급·스타일·옵션이 한 번에 채워지고 예상 견적이 바로 보입니다. 그 뒤에 얼마든지 바꿀 수 있어요.</small></div>`;
}

function svStep1() {
  return `<div class="svQ"><div class="svLabel">시공 지역</div>
<div class="svChoices two">${regions
    .map((r) =>
      svCard(
        "region-" + r.key,
        r.label,
        r.key === "busan" ? "부산·양산 · 출장 실측비 무료" : "경남·경북 등 · 출장·숙박 경비 반영",
        state.region === r.key,
      ),
    )
    .join("")}</div></div>
<div class="svQ"><div class="svLabel">주거 형태</div>
<div class="svChoices three">${buildings
    .map((b, i) => svCard("building-" + i, b.key, b.note, state.building === b.key))
    .join("")}</div></div>`;
}

function svStep2() {
  const rooms = [1, 2, 3, 4, 5]
    .map(
      (n) =>
        `<button type="button" class="svPill${state.rooms === n ? " on" : ""}" data-do="rooms-${n}" aria-pressed="${state.rooms === n}">${n}개</button>`,
    )
    .join("");
  const baths = [1, 2, 3]
    .map(
      (n) =>
        `<button type="button" class="svPill${state.baths === n ? " on" : ""}" data-do="baths-${n}" aria-pressed="${state.baths === n}">${n}개</button>`,
    )
    .join("");
  return `<div class="svQ"><div class="svLabel">평수 <output id="svAreaOut">${state.area}평 / ${formatM2(state.area)}㎡</output></div>
<div class="quick svQuick">${[24, 30, 34, 39, 45]
    .map((n) => B("area-" + n, n + "평", "", state.area === n ? "chosen" : ""))
    .join("")}</div>
<div class="areaRow"><input type="range" id="areaRange" min="8" max="80" step="1" value="${state.area}" aria-label="평수"><span class="areaNum"><input type="number" id="areaNum" min="8" max="80" step="1" value="${state.area}" inputmode="numeric" aria-label="평수 직접 입력">평</span></div>
<small class="svHelp">㎡ 환산 <b class="plain" id="m2Out">${formatM2(state.area)}</b>㎡ · 세대 전용면적 기준이며, 정확한 면적은 실측에서 확인합니다.</small></div>
<div class="svQ"><div class="svLabel">방 개수</div><div class="svPills">${rooms}</div></div>
<div class="svQ"><div class="svLabel">욕실 개수 <small>욕실·도어 견적이 함께 늘어납니다</small></div><div class="svPills">${baths}</div></div>`;
}

function svStep3() {
  const partial =
    state.scope === "partial"
      ? `<div class="svProcs">${processes
          .filter((p) => svProcKeys.includes(p.key))
          .map(
            (p) =>
              `<button type="button" class="svProc${state.processes.includes(p.key) ? " on" : ""}" data-do="proc-${p.key}" aria-pressed="${state.processes.includes(p.key)}">${I("check")}${p.label}</button>`,
          )
          .join("")}</div>
<small class="svHelp">선택한 공정만 계산하며, 기본 철거·보양과 공과잡비 최소분이 함께 포함됩니다.</small>`
      : `<small class="svHelp">철거·가설부터 공과잡비까지 14개 공정 전체를 포함합니다.</small>`;
  return `<div class="svQ"><div class="svLabel">시공 범위</div>
<div class="svChoices two">${svCard("scope-full", "전체 올수리", "14개 공정 전체 · 평당 단가 기준", state.scope === "full")}${svCard(
    "scope-partial",
    "부분 시공",
    "필요한 공정만 골라서 계산",
    state.scope === "partial",
  )}</div>${partial}</div>
<div class="svQ"><div class="svLabel">자재 등급</div>
<div class="svGrades">${grades
    .map(
      (g, i) => `<button type="button" class="svGrade${state.grade === g.key ? " on" : ""}" data-do="grade-${i}" aria-pressed="${state.grade === g.key}">
${g.featured ? '<em class="svBadge">추천</em>' : ""}<strong>${g.key}</strong><span class="svRate">평당 ${getConfig().gradeRates[g.key] ?? g.rate}만 원</span><small>${g.tag}</small></button>`,
    )
    .join("")}</div></div>
<div class="svQ"><div class="svLabel">스타일 <small>사진을 눌러 선택</small></div>
<div class="svStyles">${styles
    .map(
      (name, i) => `<div class="styleChoice"><button type="button" class="svStyle${state.style === i ? " on" : ""}" data-do="style-${i}" aria-pressed="${state.style === i}">
<img alt="${name} 스타일 예시" src="./${i}.webp" loading="lazy"><span>${name}</span>${state.style === i ? `<em class="svTick">${I("check")}</em>` : ""}</button>
<button type="button" class="photoMore" data-do="photo-${i}" aria-label="${name} 자세히 보기">자세히 보기 ${I("chevron-right")}</button></div>`,
    )
    .join("")}</div></div>`;
}

function svStep4() {
  return `<div class="svQ"><div class="svLabel">추가 공정 <small>선택하면 바로 반영</small></div>
<div class="extras">${extras.map(extraRow).join("")}</div></div>
<div class="svQ"><div class="svLabel">맞춤 가구 <small>실제 견적서 12. 가구공사 단가</small></div>
${furnitureHintHTML()}
<div class="extras">${furnitureOptions.map(extraRow).join("")}</div></div>
${scheduleFieldHTML()}`;
}

/** 부분 시공에서 '주방·가구' 공정을 고르지 않으면 맞춤 가구가 견적에 들어가지 않습니다. */
function furnitureHintHTML() {
  if (state.scope !== "partial" || state.processes.includes("furniture")) return "";
  return `<p class="optHint">부분 시공에서는 <strong class="plain">주방·가구</strong> 공정을 함께 골랐을 때만 맞춤 가구가 견적에 들어갑니다. <button type="button" class="linkBtn" data-do="proc-furniture">주방·가구 공정 추가</button></p>`;
}

function svProgress(stepNo) {
  return `<div class="svSteps">${[1, 2, 3, 4]
    .map(
      (n) =>
        `<span class="${n === stepNo ? "on" : n < stepNo ? "done" : ""}">${n < stepNo ? I("check") : n}</span>`,
    )
    .join("")}</div>`;
}

function surveyHTML() {
  if (step >= 5) return svResultHTML();
  const [title, sub] = svTitles[step - 1];
  const body = [svStep1, svStep2, svStep3, svStep4][step - 1]();
  // 1단계는 시공 지역 → 주거 형태 → 다음 단계 → 추천 프리셋 순서입니다.
  // '다음 단계'가 프리셋보다 먼저 오므로 1단계 하단 바는 화면에 붙이지 않고(sticky 해제)
  // 버튼 자리에 그대로 두어, 아래 프리셋 카드가 가려지지 않게 합니다.
  const foot =
    step === 1
      ? `<div class="svFoot svFootFirst">
<small class="svHelp">고른 조건은 마지막 예상 견적에 바로 반영됩니다.</small>
${B("sv-next", "다음 단계", "arrow-right", "dark svNext")}</div>
${presetHTML()}`
      : `<div class="svFoot">${B("sv-prev", "이전", "arrow-left", "svPrev")}
<small class="svHelp">${step < 4 ? "고른 조건은 마지막 예상 견적에 바로 반영됩니다." : "다음 화면에서 예상 견적을 확인할 수 있습니다."}</small>
${step < 4 ? B("sv-next", "다음 단계", "arrow-right", "dark svNext") : B("sv-result", "예상 견적 보기", "arrow-right", "dark svNext")}</div>`;
  return `<section class="survey${step === 1 ? " svFirst" : ""}" id="survey">
<div class="svHead"><div class="svProgress"><div class="svProgBar"><i style="width:${Math.round((step / 4) * 100)}%"></i></div><span>${step}단계 / 4단계</span></div>${svProgress(step)}</div>
<h2 class="svTitle">${title}</h2>
<p class="svSub">${sub}</p>
<div class="svBody">${body}</div>
${foot}
</section>`;
}

function svChipsHTML(m) {
  const q0 = quoteData();
  const picked = m.scope === "partial" ? m.processes
    .map((k) => processes.find((p) => p.key === k)?.label)
    .filter(Boolean) : [];
  const chips = [
    (regions.find((r) => r.key === m.region) || regions[0]).label,
    m.building,
    `${m.area}평 (${m.m2}㎡)`,
    `방 ${m.rooms}개 · 욕실 ${m.baths}개`,
    m.grade,
    styles[state.style],
    scopeLabel(m.scope) + (picked.length ? ` · ${picked.join("·")}` : ""),
    `시공 희망 ${scheduleText()}`,
    ...(state.startDate ? [completionLabel(state.startDate, q0.duration.days)] : []),
  ];
  return `<div class="svChips">${chips.map((c) => `<span>${esc(c)}</span>`).join("")}</div>`;
}

function svResultHTML() {
  const q = quoteData();
  const m = q.meta;
  const furnitureOn = q.groups.some((g) => g.key === "furniture" && g.active);
  const picked = [
    ...q.extraRows.map((e) => `${e.label}${e.unit ? ` ${e.count}${e.unit}` : ""}`),
    ...(furnitureOn
      ? q.furnitureRows.map((f) => `${f.label}${f.unit === "조" ? ` ${f.count}조` : ""}`)
      : []),
  ];
  return `<section class="survey svResult" id="survey">
<div class="svHead"><div class="svHeadTop"><div class="svKicker">간편 설문 결과</div>
${planToolsHTML()}</div><h2 class="svTitle">${m.building} ${m.area}평, 예상 견적이 나왔습니다</h2></div>
${svChipsHTML(m)}
${picked.length ? `<p class="svExtras">추가 선택 · ${picked.map(esc).join(" / ")}</p>` : ""}
${presetResultHTML()}
<div class="svHero">
<div class="svHeroMain"><span class="svKicker">대표 인테리어 예상 총액</span><strong data-total>${won(q.total)}</strong><small>VAT 별도 · <span data-korean>${q.korean}</span></small></div>
${badgeHTML(q)}
</div>
<div class="svCtas">${B("consult", "무료 방문 실측 상담 신청", "headset", "dark action")}${adminOn() ? B("mode-detail", "세밀조정 · 견적서", "sliders-horizontal", "action") : ""}</div>
<div class="svStack">
<div class="svPanel svPanelWide"><h3>${I("list-checks")}포함 공정 &amp; 주요 적용 자재</h3>
<div id="inclPanel">${includedHTML(q)}</div>
<p class="svNote">${esc(m.grade)} · ${esc(styles[state.style])} 기준 예시이며, 자재 색상·모델은 상담에서 확정합니다.</p></div>
${timelineHTML(q)}
</div>
${materialPickerHTML()}
<p class="notice svNotice">※ 상세 공정별 세부 견적서는 현장 방문 실측 및 전문 상담 후 제공됩니다.</p>
<p class="svRestart">${B("sv-restart", "처음부터 다시 고르기")}</p>
${stylePanel()}
${galleryHTML()}
<div class="svSticky"><span class="svStickyTotal"><small>예상 견적 · VAT 별도</small><strong data-total>${won(q.total)}</strong></span><button type="button" class="dark" data-do="consult">무료 상담 신청</button></div>
</section>`;
}

/** 프리셋으로 채운 결과임을 밝히고, 직접 고르는 길을 남깁니다. */
function presetResultHTML() {
  const p = presets.find((x) => x.key === state.preset);
  if (!p) return "";
  return `<div class="svBanner preset">${I("sparkles")}<div class="svBannerText"><strong>${p.label} 프리셋 적용</strong><span>${p.note} · 1~4단계에서 바꿀 수 있어요</span></div><button type="button" class="svBannerBtn" data-do="sv-edit">조건 바꾸기</button></div>`;
}

/** 비교함 담기 / 비교함 열기 — 결과 제목 오른쪽 끝에 작게 두고, 담긴 플랜은 버튼을 눌러 연 비교함에서 봅니다. */
function planToolsHTML() {
  const sig = planSignature();
  const saved = compare.some((p) => p.sig === sig);
  return `<div class="svCmpTools">
<button type="button" class="cmpSave${saved ? " on" : ""}" data-do="plan-save" aria-label="${saved ? "이 조건을 비교함에 담았습니다" : "이 조건을 비교함에 담기"}">${I(saved ? "check" : "plus")}${saved ? "담았어요" : "비교 담기"}</button>
<button type="button" class="cmpOpen" data-do="plan-open" aria-label="플랜 비교함 ${compare.length}/${COMPARE_MAX} 열기">${I("columns-2")}비교함 <b>${compare.length}/${COMPARE_MAX}</b></button>
</div>`;
}

/** 예상 공정 일정 (주차별 순서) */
function timelineHTML(q) {
  const t = timeline(q);
  return `<div class="svPanel svPanelWide" id="tlPanel"><h3>${I("calendar-days")}예상 공정 일정 <small>${esc(t.label)} · ${t.phases.length}단계</small></h3>
<ol class="tlList">${t.phases
    .map(
      (p) => `<li class="tlItem"><span class="tlWhen">${esc(p.when)}</span><div class="tlBody"><strong>${esc(p.label)}</strong><span>${esc(p.note)}</span></div></li>`,
    )
    .join("")}</ol>
<p class="svNote">※ 순서와 기간은 현장 여건·자재 수급에 따라 조정될 수 있습니다. 상담에서 날짜를 확정합니다.</p></div>`;
}

function render() {
  const q = quoteData();
  if (!adminOn() && mode === "detail") {
    mode = "survey";
    step = 1;
  }
  const survey = mode === "survey";
  const expanded = $("#procOptions")?.open;
  // 옵션 변경으로 다시 그릴 때 저장 전 단가 입력을 보존합니다.
  const settings = $("#adminCfg");
  $("#app").innerHTML =
    headerHTML() +
    `<main class="${survey ? "surveyMain" : "dashboard"}">${
      survey
        ? restoredBannerHTML() +
          surveyHTML() +
          (step < 5
            ? `<section class="survey svCases" id="cases">${casesInner()}</section>`
            : "")
        : dashboardHTML(q, expanded)
    }</main>` +
    (survey ? footerHTML() : "") +
    snsBarHTML();
  if (!survey) {
    if (settings) $("#adminCfg").replaceWith(settings);
    bindSettings();
    if (!inquiries && !inboxLoading) adminInquiries();
  }
  draw();
  fitSnsBar();
  requestAnimationFrame(fitSnsBar);
  bindArea();
  saveView();
}

/** 저장된 조건을 불러왔을 때만 보이는 안내 (새로고침·재방문 대비) */
function restoredBannerHTML() {
  if (!restoredHint) return "";
  return `<div class="svBanner" role="status">${I("sparkles")}<div class="svBannerText"><strong>${esc(restoredHint)}</strong><span>이 기기에 저장된 조건으로 이어서 계산했습니다.</span></div><button type="button" class="svBannerBtn" data-do="sv-restart">처음부터</button><button type="button" class="svBannerX" data-do="banner-close" aria-label="안내 닫기">${I("x")}</button></div>`;
}

/** 고객이 조건을 직접 바꾸면 프리셋 표시·복원 안내는 더 이상 맞지 않으므로 지웁니다. */
function edited() {
  state.preset = "";
  restoredHint = "";
}

function paint() {
  const q = quoteData();
  const out = $("#areaOut");
  if (out) out.textContent = `${state.area}평 / ${q.meta.m2}㎡`;
  const m2 = $("#m2Out");
  if (m2) m2.textContent = q.meta.m2;
  const svOut = $("#svAreaOut");
  if (svOut) svOut.textContent = `${state.area}평 / ${q.meta.m2}㎡`;
  if ($("#adjustments")) {
    $("#adjustments").outerHTML = adjustmentHTML(q);
    $("#matPick").outerHTML = materialPickerHTML();
    $("#matCard").outerHTML = matCardHTML(q);
  }
  document.querySelectorAll(".extra").forEach((el) => {
    const key = (el.dataset.do || "").replace("extra-", "");
    const o = optionOf(key);
    const price = el.querySelector(".exPrice");
    if (o && price) price.textContent = priceOf(o);
  });
  document.querySelectorAll("[data-do^='area-']").forEach((el) => {
    el.classList.toggle("chosen", el.dataset.do === "area-" + state.area);
  });
  const cs = $("#cases");
  if (cs) cs.innerHTML = casesInner();
  draw();
}

function bindArea() {
  const range = $("#areaRange");
  const inp = $("#areaNum");
  const updateArea = (value) => {
    state.area = Math.min(80, Math.max(8, Math.round(Number(value) || 8)));
    saveView();
    paint();
  };
  if (range)
    range.oninput = (e) => {
      updateArea(e.target.value);
      if (inp) inp.value = state.area;
    };
  if (inp) {
    inp.oninput = (e) => {
      if (e.target.value === "") return;
      updateArea(e.target.value);
      if (range) range.value = state.area;
    };
    inp.onchange = (e) => {
      updateArea(e.target.value);
      e.target.value = state.area;
      if (range) range.value = state.area;
    };
  }
}

function show(title, body, large = false, extraClass = "") {
  modal.className = (large ? "large" : "") + (extraClass ? " " + extraClass : "");
  modal.innerHTML = B("close", "", "x", "close") + '<h2 id="dialogTitle">' + title + "</h2>" + body;
  modal.setAttribute("aria-labelledby", "dialogTitle");
  if (modal.classList.contains("workDialog")) modal.setAttribute("aria-label", title);
  else modal.removeAttribute("aria-label");
  modal.querySelector(".close").setAttribute("aria-label", "닫기");
  draw();
  modal.scrollTop = 0;
  if (modal.open) return;
  modal.showModal();
  // 뒤로가기로 닫을 수 있게 히스토리에 한 칸 남긴다
  if (!restoring) {
    try {
      history.pushState(viewSnapshot({ d: 1 }), "", location.pathname + location.search);
    } catch {
      /* noop */
    }
  }
}

function summaryText(q) {
  const m = q.meta;
  const list = includedList(q);
  const lines = [
    `[엉클디자인 by 집고치는삼촌 견적서]`,
    `현장: ${m.building} ${m.area}평 (${m.m2}㎡) · ${m.grade} · ${scopeLabel(m.scope)}`,
    `지역: ${(regions.find((r) => r.key === m.region) || regions[0]).label}${
      m.region === "other" ? " (지방 출장·경비 포함)" : " (출장경비 무료)"
    }`,
    `조건: 방 ${m.rooms}개 / 욕실 ${m.baths}개 · ${styles[state.style]} 스타일`,
    `희망 시공 일정: ${scheduleText()}${
      state.startDate ? ` · ${completionLabel(state.startDate, q.duration.days)}` : ""
    }`,
    `합계금액(VAT별도): ${q.korean} / ₩${num(q.total)}`,
    ...(adminOn() && q.siteCheckItemCount
      ? [
          siteNote(q),
          ...q.siteCheckGroups.map((g) => `🟦 ${g.label}: 현장 확인 후`),
          ...q.lineSiteCheckItems.map((l) => `🟦 ${l.no}. ${l.label} › ${l.name}: 현장 확인 후`),
        ]
      : []),
    `예상 공사 기간: ${q.duration.label} · ${q.warranty.label}`,
    ``,
    `[포함 공정 & 주요 자재]`,
    ...list.map((b) => `- ${b.label}: ${b.items.join(" · ") || b.note}`),
  ];
  if (q.meta.materials?.some((r) => r.changed && r.applied)) {
    lines.push("", "[선택 자재 · 오늘의집 인기 자재]");
    q.meta.materials
      .filter((r) => r.changed && r.applied)
      .forEach((r) =>
        lines.push(
          `- ${r.label}: ${r.name} (기본 ${r.base}) ${r.delta >= 0 ? "+" : "-"}${num(Math.abs(r.delta))}원`,
        ),
      );
    lines.push(`- 자재 차액 합계: ${q.materialsDelta >= 0 ? "+" : "-"}${num(Math.abs(q.materialsDelta))}원`);
  }
  if (q.extraRows.length) {
    lines.push("", "[추가 공정]");
    q.extraRows.forEach((e) =>
      lines.push(
        `- ${e.label}${e.unit ? ` ${e.count}${e.unit}` : ""}${adminOn() ? `: ${won(e.amount)}` : ""}`,
      ),
    );
  }
  if (q.furnitureRows.length) {
    lines.push("", "[맞춤 가구]");
    q.furnitureRows.forEach((f) =>
      lines.push(
        `- ${f.label}${f.unit === "조" ? ` ${f.count}조` : ""}${adminOn() ? `: ${won(f.amount)}` : ""}`,
      ),
    );
  }
  if (adminOn()) {
    lines.push(
      "",
      "[대표 공정별 금액 · 관리자]",
      ...summaryBreakdown(q)
        .filter((b) => b.amount > 0)
        .map((b) => `- ${b.label}: ${won(b.amount)}`),
    );
  }
  sheetNotes(q).forEach((n) => lines.push(n));
  lines.push(
    "",
    "※ 실제 시공 견적서의 14개 공정·단가 기준 예상 견적이며, 정확한 금액은 방문 실측 후 확정됩니다.",
    "문의: 0507-1357-1254 | blog.naver.com/ffffixus",
  );
  return lines.join("\n");
}

const tableHead = () => `<thead><tr>
<th class="c-desc">내 용<em>DESCRIPTION</em></th>
<th class="c-spec">규 격<em>SPEC.</em></th>
<th class="c-qty">수량<em>Q'TY</em></th>
<th class="c-unit">단위<em>UNIT</em></th>
<th class="c-price">단 가<em>UNIT PRICE</em></th>
<th class="c-amt">금 액<em>PRICE</em></th>
<th class="c-rem">비고<em>REM.</em></th></tr></thead>`;

function sheetNotes(q) {
  const m = q.meta;
  const out = [];
  if (m.extras.includes("insulation"))
    out.push(
      "※ 발코니 확장 시 확장구조변경 행위허가·입주민 동의서·관리사무소 엘리베이터 사용료는 별도 실비입니다.",
    );
  if (m.region === "other")
    out.push("※ 지방 출장·숙박 경비는 지역·현장 여건에 따라 실비로 조정됩니다.");
  return out;
}

const lineAdminOn = () => adminOn() && !sheetContext;

/**
 * 상세 내역표의 품목 줄.
 * 관리자에게는 수량·단가 칸이 입력칸이 되고 비고 칸에 품목 단위 '현장 확인' 체크가 붙습니다.
 * 인쇄에는 입력칸 대신 숫자 텍스트(.qsPrint)가 찍히고 체크박스는 숨겨집니다.
 */
function lineRowHTML(l) {
  if (l.info)
    return `<tr class="qs-info"><td class="l">${esc(l.name)}</td><td class="l spec">${esc(l.spec)}</td><td class="c"></td><td class="c">${esc(l.unit)}</td><td class="r"></td><td class="r">별도 실비</td><td class="rem">${esc(l.note)}</td></tr>`;
  const admin = lineAdminOn();
  const on = !!l.siteCheck;
  const key = esc(l.key);
  const name = esc(l.name);
  const qty = num1(l.qty);
  const price = num(l.price);
  const qtyCell = admin
    ? `<span class="qsPrint" data-line-qty-text="${key}">${qty}</span><input class="qsNum" type="number" min="0" step="0.1" inputmode="decimal" data-line-qty="${key}" value="${l.qty}" aria-label="${name} 수량">`
    : qty;
  const priceCell = admin
    ? `<span class="qsPrint" data-line-price-text="${key}">${price}</span><input class="qsNum" type="number" min="0" step="100" inputmode="numeric" data-line-price="${key}" value="${Math.round(l.price)}" aria-label="${name} 단가(원)">`
    : price;
  const amountCell = on
    ? `<strong class="sitePending linePending">현장 확인 후</strong>`
    : `<span data-line-amount="${key}">${num(l.amount)}</span>`;
  const remCell = `${admin ? `<label class="siteToggle lineToggle"><input type="checkbox" data-line-site-check="${key}"${on ? " checked" : ""} aria-label="${name} 현장 확인"><span class="toggleText">현장 확인</span></label>` : ""}${esc(l.note)}`;
  return `<tr${on ? ' class="siteChecked"' : ""}><td class="l">${esc(l.name)}</td><td class="l spec">${esc(l.spec)}</td><td class="c">${qtyCell}</td><td class="c">${esc(l.unit)}</td><td class="r">${priceCell}</td><td class="r">${amountCell}</td><td class="rem">${remCell}</td></tr>`;
}

function sheetHTML(q) {
  const m = q.meta;
  const dateStr = new Date().toLocaleDateString("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });
  return `<div class="quote-sheet" id="quote-sheet">
<h1 class="qs-title">견 적 서<img class="qs-logo" src="./brand-logo-full.png" alt="엉클디자인 by 집고치는삼촌"></h1>
<div class="qs-head">
<div class="qs-info">
<div class="qs-date">${dateStr}</div>
<div class="qs-site">${m.building} ${m.area}평 (${m.m2}㎡)</div>
${sheetContext ? `<div class="qs-line qs-inq">의뢰건 : ${esc(sheetContext.name)}${sheetContext.sample ? " [샘플]" : ""} · ${esc(sheetContext.at)} 접수 · 접수번호 ${esc(sheetContext.id)}</div>` : ""}
<div class="qs-line">현장명 : ${m.building} ${m.area}평 · ${m.grade} · ${scopeLabel(m.scope)} · ${(regions.find((r) => r.key === m.region) || regions[0]).label}</div>
<div class="qs-line">조건 : 방 ${m.rooms}개 · 욕실 ${m.baths}개 · ${styles[state.style]} 스타일</div>
<div class="qs-line">희망 시공 일정 : ${scheduleText()}${
      state.startDate ? ` (${completionLabel(state.startDate, q.duration.days)})` : ""
    }</div>
<p class="qs-say">하기와 같이 견적 제출 드립니다.</p>
</div>
<table class="qs-sup"><tbody>
<tr><th rowspan="4" class="qs-sup-mark">공<br>급<br>자</th><th>상　호</th><td colspan="3">엉클디자인 by 집고치는삼촌</td></tr>
<tr><th>주　소</th><td colspan="3">부산시 동래구 명안로 71번길 3 1F</td></tr>
<tr><th>업　태</th><td>건설</td><th class="qs-th">종　목</th><td>인테리어</td></tr>
<tr><th>전화번호</th><td colspan="3">0507-1357-1254</td></tr>
</tbody></table>
</div>
<div class="qs-sum"><span>합계금액 (VAT별도)</span><strong data-sheet-korean>${q.korean}</strong><b data-sheet-money>₩${num(q.total)}</b></div>
${q.siteCheckItemCount ? `<div class="siteNote" data-site-note>${siteNote(q)}</div>` : ""}
<div class="qs-mat"><h3>선택 자재 (오늘의집 인기 자재)</h3>
<table class="qs-mat-table"><thead><tr><th>구분</th><th>선택 자재</th><th>기본 자재</th><th>차액</th></tr></thead><tbody>${q.meta.materials
    .map(
      (r) =>
        `<tr${r.changed && r.applied ? ' class="on"' : ""}><td>${r.label}</td><td>${esc(r.name)}</td><td>${esc(r.base)}</td><td class="r">${!r.applied ? "미적용" : r.delta === 0 ? "기본" : `${r.delta > 0 ? "+" : "-"}${num(Math.abs(r.delta))}`}</td></tr>`,
    )
    .join("")}</tbody></table>
<p class="qs-mat-note">※ 자재 평균 단가는 오늘의집 인테리어 자재 랭킹 기준이며, 최종 자재·금액은 실측 상담에서 확정됩니다.</p></div>
<table class="qs-table">
${tableHead()}
<tbody>
<tr class="qs-band"><td colspan="7">집 계 표</td></tr>
<tr class="qs-band2"><td colspan="7">■ 인 테 리 어 공 사</td></tr>
${q.activeGroups
    .map(
      (g) =>
        `<tr class="${g.siteCheck ? "siteChecked" : ""}"><td class="l">${g.no}. ${g.label}</td><td>${siteToggle(g)}</td><td class="c">1.0</td><td class="c">식</td><td></td><td class="r" data-grp-amt="${g.key}">${stagePrice(g)}</td><td class="rem"></td></tr>`,
    )
    .join("")}
<tr class="qs-grand"><td colspan="5" class="c">합　계</td><td class="r" data-sheet-grand>${num(q.total)}</td><td class="rem"></td></tr>
</tbody></table>
${q.activeGroups
    .map(
      (g) => g.siteCheck
        ? `<table class="qs-table qs-detail"><tbody><tr class="siteChecked"><td>${g.no}. ${g.label}</td><td class="r">현장 확인 후</td></tr></tbody></table>`
        : `<table class="qs-table qs-detail">
${tableHead()}
<tbody>
<tr class="qs-proc"><td colspan="7">${g.no}. ${g.label}</td></tr>
${g.lines.map(lineRowHTML).join("")}
<tr class="qs-sub"><td colspan="5" class="c">계</td><td class="r" data-grp-amt="${g.key}">${stagePrice(g)}</td><td class="rem"></td></tr>
</tbody></table>`,
    )
    .join("")}
<div class="qs-period">
<div><span>예상 공사 기간</span><strong>${q.duration.label}</strong><small>${q.duration.detail}</small></div>
<div><span>무상 A/S 보증</span><strong>${q.warranty.label}</strong><small>${q.warranty.detail}</small></div>
</div>
<p class="qs-foot">※ 본 견적은 VAT 별도 금액이며, 실제 시공 견적서의 14개 공정·단가를 기준으로 산출한 예상치입니다.<br>
${sheetNotes(q).map((n) => n + "<br>").join("")}
철거 범위·단열·배관·샷시 상태에 따른 추가 공정은 현장 실측 후 확정됩니다.<br>
엉클디자인 by 집고치는삼촌 · 부산시 동래구 명안로 71번길 3 1F · 0507-1357-1254</p>
</div>`;
}

function download() {
  const q = quoteData(true);
  const banner = sheetContext
    ? `<div class="inqSheetBar">${I("inbox")}<div><strong>의뢰건 견적서 · ${esc(sheetContext.name)}${sheetContext.sample ? " [샘플]" : ""}</strong><span>${esc(sheetContext.at)} 접수 · 접수번호 ${esc(sheetContext.id)} · 지금 단가로 다시 계산한 금액입니다</span></div><button type="button" class="inqSheetBack" data-do="sheet-back">세밀조정으로 돌아가기</button></div>`
    : "";
  const body = `${banner}${sheetAdjustHTML(q)}<div class="qs-actions">${B("print-quote", "PDF 저장 / 인쇄", "file-text", "dark action")}${B("save-png", "견적서 이미지(PNG) 저장", "image", "action")}${B("copy-quote", "카톡 공유용 텍스트 복사", "", "wide")}</div>
${sheetHTML(q)}`;
  show(sheetContext ? `상세 견적서 · 의뢰건 ${esc(sheetContext.name)}` : "상세 견적서", body, true, "sheetDialog");
}

function saveQuotePng() {
  const q = quoteData(true);
  const m = q.meta;
  const dateStr = new Date().toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
  const W = 1240;
  const PAD = 44;
  const TW = W - PAD * 2;
  const COL = [0.30, 0.19, 0.08, 0.07, 0.13, 0.15, 0.08];
  let accCol = 0;
  const X = COL.map((v) => {
    const x = PAD + accCol * TW;
    accCol += v;
    return x;
  });
  const CW = COL.map((v) => TW * v);
  const HEAD = 58;
  const PROC = 42;
  const ROW = 40;
  const totalLines = q.activeGroups.reduce((s, g) => s + (g.siteCheck ? 0 : g.lines.length), 0);
  const H =
    PAD +
    78 + // title
    152 + // head block
    64 + // total bar
    20 +
    HEAD + 38 + 38 + q.activeGroups.length * ROW + ROW + 24 +
    q.activeGroups.length * (ROW + 16) +
    (q.activeGroups.length - q.siteCheckCount) * (HEAD + PROC) + totalLines * ROW +
    160;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = Math.min(12000, H);
  const ctx = c.getContext("2d");
  const font = (size, weight = "400") =>
    (ctx.font = `${weight} ${size}px "Pretendard Variable", "Malgun Gothic", sans-serif`);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.textBaseline = "middle";
  let y = PAD;

  font(38, "800");
  ctx.fillStyle = "#15151b";
  ctx.textAlign = "center";
  ctx.fillText("견 적 서", W / 2, y + 34);
  ctx.textAlign = "left";
  y += 78;

  font(17, "600");
  ctx.fillStyle = "#3c3c46";
  ctx.fillText(dateStr, PAD, y + 10);
  font(15, "500");
  ctx.fillStyle = "#5a5a66";
  ctx.fillText(
    `${m.building} ${m.area}평 (${m.m2}㎡) · ${m.grade} · ${scopeLabel(m.scope)} · ${(regions.find((r) => r.key === m.region) || regions[0]).label}`,
    PAD,
    y + 44,
  );
  ctx.fillText(`방 ${m.rooms}개 · 욕실 ${m.baths}개 · ${styles[state.style]} 스타일`, PAD, y + 72);

  const boxX = PAD + TW * 0.56;
  const boxW = TW * 0.44;
  ctx.strokeStyle = "#c9c9d4";
  ctx.lineWidth = 1;
  const sup = [
    ["상호", "엉클디자인 by 집고치는삼촌"],
    ["주소", "부산시 동래구 명안로 71번길 3 1F"],
    ["업태", "건설 / 인테리어"],
    ["전화", "0507-1357-1254"],
  ];
  sup.forEach((row, i) => {
    const ry = y + i * 30;
    ctx.strokeRect(boxX, ry, boxW, 30);
    ctx.fillStyle = "#f2f2f6";
    ctx.fillRect(boxX, ry, 62, 30);
    ctx.strokeRect(boxX, ry, 62, 30);
    font(13, "700");
    ctx.fillStyle = "#33333d";
    ctx.fillText(row[0], boxX + 14, ry + 15);
    font(13, "500");
    ctx.fillStyle = "#22222a";
    ctx.fillText(row[1], boxX + 74, ry + 15);
  });
  y += 152;

  ctx.fillStyle = "#eef1f7";
  ctx.fillRect(PAD, y, TW, 54);
  ctx.strokeStyle = "#9aa2b5";
  ctx.strokeRect(PAD, y, TW, 54);
  font(16, "700");
  ctx.fillStyle = "#1d2540";
  ctx.fillText("합계금액 (VAT별도)", PAD + 16, y + 27);
  font(18, "800");
  ctx.textAlign = "center";
  ctx.fillText(q.korean, PAD + TW * 0.55, y + 27);
  ctx.textAlign = "right";
  font(19, "800");
  ctx.fillText(`₩${num(q.total)}`, PAD + TW - 16, y + 27);
  ctx.textAlign = "left";
  if (q.siteCheckItemCount) {
    font(14, "700");
    ctx.fillStyle = "#1d4ed8";
    ctx.fillText(siteNote(q), PAD + 16, y + 68);
  }
  y += 64 + 20;

  const cell = (text, i, bold, align, checked) => {
    const x = X[i];
    const w = CW[i];
    font(13, bold ? "700" : "500");
    ctx.fillStyle = checked ? "#1d4ed8" : "#22222a";
    ctx.textAlign = align || "left";
    const tx = align === "right" ? x + w - 8 : align === "center" ? x + w / 2 : x + 6;
    ctx.fillText(String(text).slice(0, 34), tx, y + ROW / 2);
    ctx.textAlign = "left";
  };
  const headRow = (h) => {
    ctx.fillStyle = "#dcdce4";
    ctx.fillRect(PAD, y, TW, h);
    ctx.strokeStyle = "#2a2a33";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(PAD, y, TW, h);
    const t = ["내 용", "규 격", "수량", "단위", "단 가", "금 액", "비고"];
    t.forEach((v, i) => {
      font(13, "700");
      ctx.fillStyle = "#22222a";
      ctx.textAlign = i > 1 && i < 6 ? "center" : "left";
      ctx.fillText(v, i > 1 && i < 6 ? X[i] + CW[i] / 2 : X[i] + 6, y + h / 2);
    });
    ctx.textAlign = "left";
    for (let i = 1; i < 7; i += 1) {
      ctx.beginPath();
      ctx.moveTo(X[i], y);
      ctx.lineTo(X[i], y + h);
      ctx.stroke();
    }
    y += h;
  };
  const gridRow = (cells, bg, checked = false) => {
    if (bg) {
      ctx.fillStyle = bg;
      ctx.fillRect(PAD, y, TW, ROW);
    }
    ctx.strokeStyle = checked ? "#bfdbfe" : "#d8d8e0";
    if (checked) ctx.strokeRect(PAD, y, TW, ROW);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD, y + ROW);
    ctx.lineTo(PAD + TW, y + ROW);
    ctx.stroke();
    cells.forEach((v, i) => {
      if (v !== null && v !== undefined && v !== "")
        cell(v, i, i === 0, i >= 2 && i <= 5 ? (i === 2 || i === 3 ? "center" : "right") : "left", checked);
    });
    for (let i = 1; i < 7; i += 1) {
      ctx.strokeStyle = "#e6e6ee";
      ctx.beginPath();
      ctx.moveTo(X[i], y);
      ctx.lineTo(X[i], y + ROW);
      ctx.stroke();
    }
    y += ROW;
  };

  headRow(HEAD);
  ctx.fillStyle = "#f6f6f9";
  ctx.fillRect(PAD, y, TW, 38);
  font(14, "700");
  ctx.fillStyle = "#22222a";
  ctx.textAlign = "center";
  ctx.fillText("집 계 표", PAD + TW / 2, y + 19);
  ctx.textAlign = "left";
  y += 38;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(PAD, y, TW, 38);
  font(14, "700");
  ctx.fillStyle = "#22222a";
  ctx.fillText("■ 인 테 리 어 공 사", PAD + 10, y + 19);
  y += 38;
  q.activeGroups.forEach((g) => {
    gridRow([`${g.no}. ${g.label}`, "", "1.0", "식", "", stagePrice(g), ""], g.siteCheck ? "#eff6ff" : null, g.siteCheck);
  });
  gridRow(["합　계", "", "", "", "", num(q.total), ""], "#eef2e8");
  y += 24;

  q.activeGroups.forEach((g) => {
    if (g.siteCheck) {
      gridRow([`${g.no}. ${g.label}`, "", "", "", "", stagePrice(g), ""], "#eff6ff", true);
      y += 16;
      return;
    }
    headRow(HEAD);
    ctx.fillStyle = "#ffff00";
    ctx.fillRect(PAD, y, TW, PROC);
    ctx.strokeStyle = "#c9c900";
    ctx.strokeRect(PAD, y, TW, PROC);
    font(14, "800");
    ctx.fillStyle = "#22220f";
    ctx.fillText(`${g.no}. ${g.label}`, PAD + 10, y + PROC / 2);
    y += PROC;
    g.lines.forEach((l) => {
      gridRow(
        l.info
          ? [l.name, l.spec, "", l.unit, "", "별도 실비", l.note]
          : [
              l.name,
              l.spec,
              num1(l.qty),
              l.unit,
              num(l.price),
              l.siteCheck ? "현장 확인 후" : num(l.amount),
              l.note,
            ],
        l.siteCheck ? "#eff6ff" : null,
        !!l.siteCheck,
      );
    });
    gridRow(["계", "", "", "", "", num(g.amount), ""], "#e2efd3");
    y += 16;
  });

  y += 6;
  font(14, "700");
  ctx.fillStyle = "#1d2540";
  ctx.fillText(`예상 공사 기간  ${q.duration.label}`, PAD, y + 10);
  ctx.fillText(`무상 A/S  ${q.warranty.label}`, PAD + TW * 0.5, y + 10);
  y += 38;
  font(12, "500");
  ctx.fillStyle = "#666672";
  ctx.fillText("※ 본 견적은 VAT 별도 예상 견적이며, 현장 실측 후 확정됩니다.", PAD, y + 10);
  if (q.meta.materials?.some((r) => r.changed && r.applied)) {
    ctx.fillText(
      `※ 선택 자재: ${q.meta.materials
        .filter((r) => r.changed && r.applied)
        .map((r) => `${r.label} ${r.name}`)
        .join(" · ")}`.slice(0, 96),
      PAD,
      y + 34,
    );
    ctx.fillText(
      `※ 자재 차액 합계 ${q.materialsDelta >= 0 ? "+" : "-"}${num(Math.abs(q.materialsDelta))}원 · 자재 평균 단가는 오늘의집 인테리어 자재 랭킹 기준이며 최종 금액은 실측 상담에서 확정됩니다.`,
      PAD,
      y + 58,
    );
    ctx.fillText(
      "엉클디자인 by 집고치는삼촌 · 부산시 동래구 명안로 71번길 3 1F · 0507-1357-1254",
      PAD,
      y + 82,
    );
  } else {
    ctx.fillText(
      "엉클디자인 by 집고치는삼촌 · 부산시 동래구 명안로 71번길 3 1F · 0507-1357-1254",
      PAD,
      y + 34,
    );
  }

  const a = document.createElement("a");
  a.href = c.toDataURL("image/png");
  a.download = `엉클디자인_견적서_${m.building}_${m.area}평_${m.grade}.png`;
  a.click();
}

function copyText(txt) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(txt).then(() => true, () => false);
  return Promise.resolve(false);
}

function copyQuoteText() {
  const txt = summaryText(quoteData(true));
  copyText(txt).then((ok) =>
    alert(
      ok
        ? "견적 요약이 복사되었습니다. 카카오톡 등에 붙여넣기 해 주세요."
        : txt,
    ),
  );
}

function consult() {
  const q = quoteData();
  const txt = summaryText(q);
  show(
    "방문 실측 · 무료 상담",
    `<div class="consult">
<p class="copyDone" id="copyDone">${I("check")}견적 내용을 복사하고 있습니다…</p>
<h4>${metaLine(q.meta)}<br>희망 시공 ${scheduleText()}${
      state.startDate ? ` · ${completionLabel(state.startDate, q.duration.days)}` : ""
    } · 합계금액 (VAT별도) ${won(q.total)} · ${q.duration.label}</h4>
<form class="inqForm" id="inqForm" novalidate>
<div class="inqHead">${I("inbox")}<div><strong>간편 견적 의뢰</strong><small>연락처만 남겨 주시면 이 조건 그대로 상담 전화를 드립니다.</small></div></div>
<div class="inqRow"><label class="inqField"><span>성함</span><input type="text" id="inqName" maxlength="20" autocomplete="name" placeholder="홍길동" required></label>
<label class="inqField"><span>연락처</span><input type="tel" id="inqPhone" maxlength="20" inputmode="tel" autocomplete="tel" placeholder="010-0000-0000" required></label></div>
<label class="inqField wide"><span>한 줄 메모 <em>선택</em></span><input type="text" id="inqMemo" maxlength="120" placeholder="예) 3월 중 입주, 발코니 확장도 문의"></label>
<label class="inqAgree"><input type="checkbox" id="inqAgree" required><span>개인정보 수집·이용에 동의합니다. (이름·연락처는 견적 상담 목적으로만 사용하며 상담 완료 후 파기합니다)</span></label>
<button type="submit" class="dark action wide" id="inqSubmit">${I("send")}견적 의뢰 접수하기</button>
<p class="inqMsg" id="inqMsg" role="status"></p>
</form>
<div class="consultDivider"><span>또는 바로 연락하기</span></div>
<textarea id="copyBox" class="copyBox" rows="6" readonly aria-label="복사된 견적 요약">${esc(txt)}</textarea>
<p>전화로 바로 상담하시거나, 네이버 예약 폼에 복사한 견적을 붙여넣어 주시면 방문 실측 일정을 잡아 드립니다. <b class="plain">방문 실측은 무료</b>입니다.</p>
<div class="consultBtns">
<a class="btn dark" href="tel:050713571254">전화 상담 0507-1357-1254</a>
<a class="btn" href="${NABER_FORM}" target="_blank" rel="noopener noreferrer">네이버 예약 폼 열기</a>
</div>
${adminOn() ? B("download", "상세 견적서 먼저 열기 (관리자 전용)", "file-text", "wide") : `<p class="adminOnlyNote">※ 상세 공정별 세부 내역서(PDF)는 방문 실측·상담 후 제공됩니다.</p>`}
${contact}
</div>`,
  );
  bindInquiryForm();
  copyText(txt).then((ok) => {
    const el = $("#copyDone");
    if (!el) return;
    el.innerHTML = ok
      ? `${I("check")}견적 내용이 복사되었습니다. 바로 붙여넣기 하세요.`
      : `${I("check")}아래 견적 요약을 길게 눌러 복사한 뒤 붙여넣기 하세요.`;
    draw();
  });
}

function workDetail(i) {
  const w = showcases[i];
  if (!w) return;
  show(
    `${w.name} · ${w.room}`,
    `<p class="workMeta">${w.areaLabel} · ${w.headline}</p>
<div class="workShot"><img alt="${w.name} ${w.room} 시공 사례" src="${w.photo}" loading="lazy"></div>
<h4>마감 포인트</h4>
<ul class="workList">${w.points.map((p) => `<li>${p}</li>`).join("")}</ul>
<h4>사용 자재 스펙</h4>
<div class="workSpecBox">${w.materials
      .map(([k, v]) => `<div><strong>${k}</strong><span>${v}</span></div>`)
      .join("")}</div>
<p class="workNote">※ 대표님이 직접 시공한 실제 현장 사진이며, 표기한 자재는 그 현장에 실제로 사용한 제품입니다. 새 현장의 자재는 상담에서 색상·모델을 확정합니다.</p>
<a class="btn" href="${w.url}" target="_blank" rel="noopener noreferrer">블로그 후기 보기</a>`,
    true,
    "workDialog",
  );
}

function menu() {
  show(
    '<img class="menuLogo" src="./brand-logo-full.png" alt="엉클디자인 by 집고치는삼촌">',
    '<div class="stack">' +
      B("home", "처음 화면(홈)으로", "house", "wide") +
      `<button type="button" class="adminEntry${adminOn() ? " on" : ""}" data-do="admin">${I("lock")}<span>${adminOn() ? "세밀조정 · 견적서" : "관리자 로그인"}<small>단가·상세견적 · 4자리 비밀번호</small></span></button>` +
      B("scroll-cases", "시공 사례") +
      B("plan-open", `플랜 비교함 ${compare.length}/${COMPARE_MAX}`, "columns-2") +
      B("consult", "상담 신청") +
      B("save", "내 프로젝트") +
      B("profile", "로그인 / 별명") +
      "</div>" +
      contact,
  );
}

function profile() {
  show(
    "이 기기에서 로그인",
    '<p>별명으로 이 브라우저의 프로젝트를 구분합니다. 비밀번호 보호나 기기 간 동기화는 제공되지 않습니다.</p><form><input required maxlength="8" placeholder="별명"><button class="dark action">로그인</button></form>' +
      B("logout", "로그아웃"),
  );
  $("form").onsubmit = (e) => {
    e.preventDefault();
    localStorage.nickname = $("form input").value.trim();
    render();
  };
}

function project() {
  const key = "project-" + (localStorage.nickname || "");
  const saved = JSON.parse(localStorage.getItem(key) || "null");
  const q = quoteData();
  show(
    "내 프로젝트",
    "<p>이 브라우저에 한 개의 프로젝트를 저장합니다.</p><h4>" +
      metaLine(q.meta) +
      "<br>" +
      won(q.total) +
      "</h4>" +
      B("store", saved ? "현재 설정으로 덮어쓰기" : "현재 설정 저장", "", "dark action") +
      (saved ? B("load", saved.label || "저장한 프로젝트 불러오기", "", "wide") : ""),
  );
  $("[data-do=store]").onclick = () => {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          state: { ...state, overrides: undefined, siteChecks: undefined, lineOverrides: undefined, lineSiteChecks: undefined },
          label: `${state.building} ${state.area}평 · ${state.grade}`,
        }),
      );
      show("저장 완료", "<p>내 프로젝트에서 다시 불러올 수 있습니다.</p>");
    } catch {
      alert("저장 공간이 부족합니다.");
    }
  };
  if (saved)
    $("[data-do=load]").onclick = () => {
      state = {
        ...state,
        ...saved.state,
        overrides: state.overrides,
        siteChecks: state.siteChecks,
        lineOverrides: state.lineOverrides,
        lineSiteChecks: state.lineSiteChecks,
      };
      modal.close();
      render();
    };
}

// ── 관리자 페이지 (Cloudflare Worker + KV 실시간 단가) ──────────────────
const WORKER = "https://uncle-design-ai.bbangchae.workers.dev";
/* 관리자 세션 (이 브라우저에 기억)
 * 한 번 비밀번호를 맞히면 이 브라우저에서는 다시 묻지 않고 관리자 화면으로 열립니다.
 * 공용 PC 에서는 관리자 패널의 `로그아웃`을 누르면 저장된 값이 지워집니다.
 */
const ADMIN_KEY = "uncle-admin-pass";
const readAdminPass = () => {
  try {
    return localStorage.getItem(ADMIN_KEY) || "";
  } catch {
    return "";
  }
};
let adminPass = readAdminPass();
// 저장된 비밀번호를 서버에서 검증하기 전에는 관리자 화면을 표시하지 않습니다.
let adminRestored = !!adminPass;
function rememberAdminPass(pw) {
  adminRestored = false;
  try {
    localStorage.setItem(ADMIN_KEY, pw);
  } catch {
    /* 시크릿 모드 등 저장이 막힌 환경에서는 이번 방문만 유지된다 */
  }
}
function forgetAdminPass() {
  adminRestored = false;
  try {
    localStorage.removeItem(ADMIN_KEY);
  } catch {
    /* noop */
  }
}

async function readRemoteConfig() {
  try {
    const res = await fetch(`${WORKER}/config?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.config || null;
  } catch {
    return null;
  }
}

async function postJSON(path, body) {
  try {
    const res = await fetch(WORKER + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    return data || { ok: false, error: "서버 응답을 읽지 못했습니다." };
  } catch {
    return { ok: false, error: "서버에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요." };
  }
}

function adminLogin(message = "") {
  show(
    "관리자 로그인",
    `<div class="adminPanel"><p class="adminSub">단가·설정을 바꾸려면 관리자 비밀번호를 입력하세요.</p>
<form id="adminLoginForm">
<label class="adm"><span>비밀번호</span><input type="password" id="adminPw" inputmode="numeric" autocomplete="current-password" required><em></em></label>
<button class="dark action wide" type="submit">들어가기</button>
</form><p class="adminMsg" id="adminMsg">${esc(message)}</p><p class="adminRemember">${I("lock")}<span>한 번 로그인하면 이 브라우저에서는 다음부터 비밀번호 없이 관리자 화면이 바로 열립니다. 공용 PC에서는 관리자 설정의 <strong>로그아웃</strong>을 눌러 주세요.</span></p></div>`,
  );
  $("#adminLoginForm").onsubmit = async (e) => {
    e.preventDefault();
    const pw = $("#adminPw").value.trim();
    if (!pw) return;
    const res = await postJSON("/config", { password: pw, verify: true });
    if (!modal.open || !e.target.isConnected) return;
    if (res?.ok) {
      adminPass = pw;
      rememberAdminPass(pw);
      await loadAdjustments();
      if (adminOn() && modal.open && e.target.isConnected) adminEntry();
      else render();
    } else {
      $("#adminMsg").textContent =
        res?.status === 401 || res?.error === "비밀번호가 올바르지 않습니다."
          ? "비밀번호가 맞지 않습니다."
          : res?.error || "비밀번호가 맞지 않습니다.";
    }
  };
}

const admField = (label, key, value, unit = "만원") =>
  `<label class="adm"><span>${label}</span><input type="number" min="0" step="1" inputmode="numeric" data-k="${key}" value="${value}"><em>${unit}</em></label>`;

/* ══════════════════ 견적 의뢰 (Cloudflare Worker + KV `inquiries`) ═════════════
 * 손님이 결과 화면의 상담 창에서 성함·연락처를 남기면 그때의 조건과 총액이
 * Worker(`/api/inquiries`)를 거쳐 KV 에 쌓입니다. 대표님은 관리자 패널의
 * `들어온 의뢰 내역`에서 누가·언제·어떤 조건으로 넣었는지 보고, 그 의뢰건의
 * 14공정 상세 견적서를 바로 열어 PDF/인쇄할 수 있습니다.
 */
const INQ_STATUS = ["신규", "상담중", "완료"];
const kstDate = (iso) => {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};
const onlyDigits = (v) => String(v || "").replace(/[^0-9]/g, "");
let inquiries = null; // 관리자로 불러온 의뢰 목록
let inquiryFilter = "전체";
// 의뢰건 상세 견적서를 열어 둔 상태(견적서 안내줄·파일명에 표시)
let sheetContext = null;

async function apiGet(path) {
  try {
    const res = await fetch(`${WORKER}${path}`, {
      cache: "no-store",
      headers: { "X-Admin-Password": adminPass },
    });
    const data = await res.json().catch(() => null);
    if (res.status === 401) return { ok: false, status: 401, error: "비밀번호가 올바르지 않습니다." };
    return data || { ok: false, error: "서버 응답을 읽지 못했습니다." };
  } catch {
    return { ok: false, error: "서버에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요." };
  }
}
async function apiSend(method, path, body) {
  try {
    const res = await fetch(`${WORKER}${path}`, {
      method,
      headers: { "Content-Type": "application/json", "X-Admin-Password": adminPass || "" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    if (res.status === 401) return { ok: false, status: 401, error: "비밀번호가 올바르지 않습니다." };
    return data || { ok: false, error: "서버 응답을 읽지 못했습니다." };
  } catch {
    return { ok: false, error: "서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }
}

/** 손님 의뢰 폼: 조건·총액을 지금 화면 그대로 실어 보냅니다. */
function bindInquiryForm() {
  const form = $("#inqForm");
  if (!form) return;
  form.onsubmit = async (e) => {
    e.preventDefault();
    const name = $("#inqName").value.trim();
    const phone = $("#inqPhone").value.trim();
    const memo = $("#inqMemo").value.trim();
    const agree = $("#inqAgree").checked;
    const msg = $("#inqMsg");
    const btn = $("#inqSubmit");
    const fail = (t) => {
      msg.className = "inqMsg err";
      msg.textContent = t;
    };
    if (name.length < 2) return fail("성함을 2자 이상 적어 주세요.");
    if (onlyDigits(phone).length < 9 || onlyDigits(phone).length > 11)
      return fail("연락처를 정확히 적어 주세요. (예: 010-1234-5678)");
    if (!agree) return fail("개인정보 수집·이용에 동의해 주세요.");
    const q = quoteData();
    btn.disabled = true;
    msg.className = "inqMsg";
    msg.textContent = "접수하고 있습니다…";
    const res = await apiSend("POST", "/api/inquiries", {
      name,
      phone,
      memo,
      agree,
      state: planState(state),
      startDate: state.startDate || "",
      schedule: state.schedule || "",
      scheduleNote: state.scheduleNote || "",
      total: q.total,
      duration: q.duration.label,
      page: location.href.split("#")[0],
    });
    btn.disabled = false;
    if (res?.ok && res.inquiry) {
      form.innerHTML = `<div class="inqDone">${I("check")}<div><strong>견적 의뢰가 접수됐어요</strong><span>접수번호 <b>${esc(res.inquiry.id)}</b> · ${esc(kstDate(res.inquiry.createdAt))}<br>확인 후 대표님이 바로 연락드립니다. 급하시면 0507-1357-1254로 전화 주세요.</span></div></div>`;
      draw();
      return;
    }
    if (res?.status === 401) return fail("접수 처리에 문제가 있었습니다. 전화로 문의해 주세요.");
    fail(res?.error || "접수하지 못했습니다. 전화 주시면 바로 도와드리겠습니다.");
  };
}

/** 의뢰 1건의 조건을 사람이 읽는 말로 */
function inquiryChips(inq) {
  const s = sanitizeState(inq.state || {});
  const q = quote(s);
  const region = (regions.find((r) => r.key === s.region) || regions[0]).label;
  const opts = [
    ...q.extraRows.map((e) =>
      e.variantLabel ? e.label : `${e.label.split(" (")[0]} ${e.count}${e.unit || ""}`.trim(),
    ),
    ...q.furnitureRows.map((f) => `${f.label}${f.unit === "조" ? ` ${f.count}조` : ""}`),
  ];
  return {
    q,
    chips: [
      region,
      `${s.building} ${s.area}평`,
      `방 ${s.rooms} · 욕실 ${s.baths}`,
      s.grade,
      styles[s.style] || "",
      s.scope === "partial" ? `부분 시공 ${ (s.processes||[]).length }개` : "전체 올수리",
      `희망 ${scheduleTextFor(s)}`,
      ...(s.startDate ? [completionLabel(s.startDate, q.duration.days)] : []),
    ],
    opts,
  };
}

let inboxLoading = false;
let inboxFailed = false;
async function adminInquiries(message = "") {
  if (!adminOn() || inboxLoading) return;
  inboxLoading = true;
  inboxFailed = false;
  const session = adminPass;
  const res = await apiGet("/api/inquiries");
  inboxLoading = false;
  if (session !== adminPass) return;
  if (res?.status === 401) {
    logout();
    return adminLogin("로그인이 만료되었습니다. 비밀번호를 다시 입력해 주세요.");
  }
  inquiries = res?.ok && Array.isArray(res.inquiries) ? res.inquiries : null;
  inboxFailed = !inquiries;
  const inbox = $("#inbox");
  if (inbox) {
    inbox.innerHTML = inboxHTML(message);
    draw();
  }
}

function inquiryCardHTML(inq, i) {
  const { q, chips, opts } = inquiryChips(inq);
  const done = inq.status === "완료";
  return `<article class="inqCard${inq.sample ? " inqSample" : ""}${done ? " done" : ""}">
<div class="inqTop">
<div class="inqWho"><strong>${esc(inq.name)}</strong>${inq.sample ? `<em class="inqBadge">[샘플]</em>` : ""}<span class="inqWhen">${esc(kstDate(inq.createdAt))} 접수</span></div>
<div class="inqAmt"><small>예상 총액 (VAT별도)</small><b>${won(q.total)}</b></div>
</div>
<div class="inqContact"><a href="tel:${esc(onlyDigits(inq.phone))}">${I("phone")}${esc(inq.phone)}</a><span class="inqStatus st-${INQ_STATUS.indexOf(inq.status) < 0 ? 0 : INQ_STATUS.indexOf(inq.status)}">${esc(inq.status || "신규")}</span><span class="inqId">접수번호 ${esc(inq.id)}</span></div>
<div class="inqChips">${chips.filter(Boolean).map((c) => `<span>${esc(c)}</span>`).join("")}</div>
${opts.length ? `<div class="inqOpts">추가 옵션 · ${opts.map(esc).join(" / ")}</div>` : ""}
${inq.memo ? `<p class="inqMemo">“${esc(inq.memo)}”</p>` : ""}
<div class="inqBtns">
<button type="button" class="dark" data-do="inq-sheet-${i}">${I("file-text")}이 의뢰건 상세 견적서</button>
<button type="button" data-do="inq-load-${i}">${I("sliders-horizontal")}조건 불러오기</button>
<button type="button" data-do="inq-status-${i}">${I("refresh-cw")}${done ? "완료 → 상담중" : "다음 상태"}</button>
<button type="button" class="inqDel" data-do="inq-del-${i}">${I("trash-2")}삭제</button>
</div></article>`;
}

function inboxHTML(message = "") {
  const list = inquiries;
  if (!list) return !inboxFailed ? "<p>의뢰를 불러오는 중입니다.</p>" :
    `<p>의뢰 내역을 불러오지 못했습니다.</p>${B("inq-refresh", "다시 불러오기")}`;
  const shown = inquiryFilter === "전체" ? list : list.filter((x) => (x.status || "신규") === inquiryFilter);
  const fresh = list.filter((x) => (x.status || "신규") === "신규").length;
  return `<div class="inqPanel">
<div class="inqSummary">
<div><small>전체</small><strong>${list.length}건</strong></div>
<div><small>신규</small><strong class="hot">${fresh}건</strong></div>
<div><small>샘플</small><strong>${list.filter((x) => x.sample).length}건</strong></div>
<div class="inqRefresh"><button type="button" data-do="inq-refresh">${I("refresh-cw")}새로고침</button></div>
</div>
<div class="inqTabs">${["전체", ...INQ_STATUS].map((k) => `<button type="button" class="inqTab${inquiryFilter === k ? " on" : ""}" data-do="inq-filter-${k}">${k}${k === "전체" ? ` ${list.length}` : ""}</button>`).join("")}</div>
${shown.length ? `<div class="inqGrid">${shown.map((x) => inquiryCardHTML(x, list.indexOf(x))).join("")}</div>` : `<p class="adminSub">아직 들어온 의뢰가 없습니다. 손님이 결과 화면의 <b>무료 상담 신청 → 견적 의뢰 접수하기</b>를 누르면 여기에 쌓입니다.</p>`}
<p class="inqMsg">${esc(message)}</p>
<p class="svNote">※ <b>[샘플]</b>은 사이트 기본 예제 4가지 조건을 관리자가 바로 눌러 보도록 넣어 둔 예시입니다. 삭제해도 됩니다.</p>
</div>`;
}

/** 의뢰건 조건을 그대로 불러와 그 의뢰건의 상세 견적서를 연다 */
let sheetRestore = null;
function openInquirySheet(i) {
  const inq = (inquiries || [])[i];
  if (!inq) return;
  sheetRestore = state;
  state = sanitizeState(inq.state || {});
  state.overrides = {};
  state.lineOverrides = {};
  state.lineSiteChecks = [];
  sheetContext = {
    id: inq.id,
    name: inq.name,
    at: kstDate(inq.createdAt),
    sample: !!inq.sample,
  };
  download();
}
/** 의뢰건 견적서를 닫고 원래 계산기 조건으로 되돌립니다. */
function restoreSheetState(silent = false) {
  if (sheetRestore) state = sheetRestore;
  sheetRestore = null;
  sheetContext = null;
  render();
  if (!silent) toast("기존 세밀조정 조건으로 돌아왔습니다");
}

function loadInquiryState(i) {
  const inq = (inquiries || [])[i];
  if (!inq) return;
  const { overrides, siteChecks, lineOverrides, lineSiteChecks } = state;
  state = sanitizeState(inq.state || {});
  Object.assign(state, { overrides, siteChecks, lineOverrides, lineSiteChecks });
  writeMaterials();
  mode = "detail";
  presetFlash = "";
  calMonth = monthOf(state.startDate);
  restoredHint = `${inq.name} 의뢰 조건을 불러왔어요`;
  loadedInquiry = { id: inq.id, name: inq.name, at: kstDate(inq.createdAt), sample: !!inq.sample };
  if (modal.open) closeModal();
  pushView();
  render();
  requestAnimationFrame(() => {
    const target = $("#documents");
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    else window.scrollTo({ top: 0, behavior: "smooth" });
  });
  toast("의뢰 조건을 불러왔어요. 아래에서 견적서를 열 수 있습니다");
}
async function cycleInquiryStatus(i) {
  const inq = (inquiries || [])[i];
  if (!inq) return;
  const cur = INQ_STATUS.indexOf(inq.status || "신규");
  const next = INQ_STATUS[(cur + 1) % INQ_STATUS.length];
  const res = await apiSend("PATCH", `/api/inquiries/${encodeURIComponent(inq.id)}`, { status: next });
  if (!res?.ok) return adminInquiries(res?.error || "상태를 바꾸지 못했습니다.");
  adminInquiries(`${inq.name} 의뢰 상태를 ‘${next}’로 바꿨습니다.`);
}
async function deleteInquiry(i) {
  const inq = (inquiries || [])[i];
  if (!inq) return;
  if (!confirm(`${inq.name} 의뢰를 삭제할까요? 되돌릴 수 없습니다.`)) return;
  const res = await apiSend("DELETE", `/api/inquiries/${encodeURIComponent(inq.id)}`);
  if (!res?.ok) return adminInquiries(res?.error || "삭제하지 못했습니다.");
  adminInquiries("의뢰를 삭제했습니다.");
}

function settingsHTML() {
  const c = getConfig();
  const man = (v) => Math.round(Number(v || 0) / 10000);
  return `<div class="adminPanel">
<p class="adminSub">저장하면 이 사이트를 보는 모든 고객 화면에 바로 반영됩니다.</p>
<form id="adminCfg">
<fieldset><legend>등급별 평당 단가</legend>
${admField("실속형", "grade-실속형", c.gradeRates["실속형"])}
${admField("표준형", "grade-표준형", c.gradeRates["표준형"])}
${admField("고급형", "grade-고급형", c.gradeRates["고급형"])}
</fieldset>
<fieldset><legend>추가 공정 기준비</legend>
${admField("확장·단열", "extra-insulation", man(c.extraBase.insulation))}
${admField("창호 교체 기준가", "extra-sash", man(c.extraBase.sash))}
${admField("시스템에어컨", "extra-aircon", man(c.extraBase.aircon))}
${admField("실링팬 (대당)", "extra-fan", man(c.extraBase.fan))}
${admField("현관 중문 기준가", "extra-door", man(c.extraBase.door))}
</fieldset>
<fieldset><legend>맞춤 가구 옵션</legend>
${admField("독립식 아일랜드", "furn-island", man(c.furniture.island))}
${admField("붙박이장 (조당)", "furn-wardrobe", man(c.furniture.wardrobe))}
${admField("냉장고장", "furn-fridge", man(c.furniture.fridge))}
${admField("현관장", "furn-entry", man(c.furniture.entry))}
</fieldset>
<fieldset><legend>기타</legend>
${admField("공과잡비 (평당)", "overhead-full", man(c.overhead.full))}
${admField("타지역 출장·경비", "travel", man(c.travel))}
<label class="adm wide"><span>A/S 보증 문구</span><input type="text" maxlength="80" data-k="warranty" value="${esc(c.warranty)}"><em></em></label>
</fieldset>
<p class="adminMsg" role="status" id="adminMsg"></p>
<div class="admBtns"><button class="dark action" type="submit">저장</button><button type="button" data-do="admin-pw">비밀번호 변경</button><button type="button" data-do="admin-logout">로그아웃</button></div>
</form></div>`;
}

function bindSettings() {
  $("#adminCfg").onsubmit = async (e) => {
    e.preventDefault();
    const val = (k) => Number($(`[data-k="${k}"]`).value) || 0;
    const toWon = (k) => Math.round(val(k) * 10000);
    const config = {
      gradeRates: {
        실속형: val("grade-실속형"),
        표준형: val("grade-표준형"),
        고급형: val("grade-고급형"),
      },
      extraBase: {
        insulation: toWon("extra-insulation"),
        sash: toWon("extra-sash"),
        aircon: toWon("extra-aircon"),
        fan: toWon("extra-fan"),
        door: toWon("extra-door"),
      },
      furniture: {
        island: toWon("furn-island"),
        wardrobe: toWon("furn-wardrobe"),
        fridge: toWon("furn-fridge"),
        entry: toWon("furn-entry"),
      },
      overhead: { full: toWon("overhead-full"), partial: getConfig().overhead.partial },
      travel: toWon("travel"),
      warranty: $(`[data-k="warranty"]`).value.trim(),
    };
    const res = await postJSON("/config", { password: adminPass, config });
    if (!adminOn() || !e.target.isConnected) return;
    if (res?.ok && res.config) {
      setConfig(res.config);
      render();
      $("#adminMsg").textContent = "저장했습니다. 다른 기기에서도 새 단가가 적용됩니다.";
    } else if (res?.error === "비밀번호가 올바르지 않습니다.") {
      logout();
      adminLogin("로그인이 만료되었습니다. 비밀번호를 다시 입력해 주세요.");
    } else {
      $("#adminMsg").textContent = res?.error || "저장하지 못했습니다.";
    }
  };
}

function adminPassword() {
  show(
    "관리자 비밀번호 변경",
    `<div class="adminPanel"><p class="adminSub">관리자 페이지에 들어올 때 쓰는 비밀번호입니다.</p>
<form id="pwForm">
<label class="adm"><span>새 비밀번호</span><input type="password" inputmode="numeric" id="pwNew" minlength="4" maxlength="30" required><em></em></label>
<label class="adm"><span>새 비밀번호 확인</span><input type="password" inputmode="numeric" id="pwNew2" minlength="4" maxlength="30" required><em></em></label>
<div class="admBtns"><button class="dark action" type="submit">변경 저장</button><button type="button" data-do="admin">돌아가기</button></div>
<p class="adminMsg" id="pwMsg"></p>
</form></div>`,
  );
  $("#pwForm").onsubmit = async (e) => {
    e.preventDefault();
    const a = $("#pwNew").value;
    const b = $("#pwNew2").value;
    if (a.length < 4) return ($("#pwMsg").textContent = "4자 이상으로 정해 주세요.");
    if (a !== b) return ($("#pwMsg").textContent = "두 번 입력한 비밀번호가 다릅니다.");
    const res = await postJSON("/change-password", { currentPassword: adminPass, newPassword: a });
    if (!adminOn()) return;
    if (res?.ok) {
      adminPass = a;
      rememberAdminPass(a);
      if (e.target.isConnected) modal.close();
      toast("비밀번호를 변경했습니다.");
    } else if (e.target.isConnected) {
      $("#pwMsg").textContent = res?.error || "변경하지 못했습니다.";
    }
  };
}

// ── 관리자: 공정별 금액 직접 수정 (즉시 총액 반영 + 관리자 기기 간 동기화) ──────
function setAmountOverride(key, raw) {
  if (raw === "" || raw === null || raw === undefined) return;
  const amount = Math.min(10_000_000_000, Math.max(0, Math.round(Number(raw) || 0)));
  const overrides = { ...(state.overrides || {}) };
  if (amount === baseGroupAmount(key)) delete overrides[key];
  else overrides[key] = amount;
  state.overrides = overrides;
  saveAdjustments();
}

/* ── 상세 견적서 창 안의 세부 품목 단가·수량 수정 (관리자) ─────────────── */
const lineField = (target) =>
  target instanceof Element ? target.closest("[data-line-price], [data-line-qty]") : null;

/** 지금 조건에서 공정 금액을 고치기 전(품목 수정만 반영한) 품목 줄을 찾습니다. */
function baseLineOf(key) {
  const q = quote({ ...state, overrides: {}, siteChecks: [], lineOverrides: {}, lineSiteChecks: [] });
  for (const g of q.groups) for (const l of g.lines) if (l.key === key) return l;
  return null;
}

/**
 * 품목 하나의 단가(price)·수량(qty)을 기억합니다.
 * 원래 값으로 되돌리면 저장을 지워서 '수정 없음'으로 돌아갑니다.
 */
function setLineOverride(key, patch) {
  const base = baseLineOf(key);
  if (!base) return;
  const prev = state.lineOverrides[key] || {};
  const price =
    patch.price === undefined
      ? prev.price ?? Math.round(base.price)
      : Math.min(1_000_000_000, Math.max(0, Math.round(Number(patch.price) || 0)));
  const qty =
    patch.qty === undefined
      ? prev.qty ?? base.qty
      : Math.min(100_000, Math.max(0, Math.round((Number(patch.qty) || 0) * 100) / 100));
  const next = { ...state.lineOverrides };
  if (price === Math.round(base.price) && qty === base.qty) delete next[key];
  else next[key] = { price, qty };
  const same = JSON.stringify(next) === JSON.stringify(state.lineOverrides);
  state.lineOverrides = next;
  if (!same) saveAdjustments();
}

/** 품목 단가·수량 입력칸 하나를 지금 값에 맞춥니다(방금 고친 칸은 건드리지 않습니다). */
function syncLineField(el, lines, baseLines) {
  const isPrice = el.dataset.linePrice !== undefined;
  const key = isPrice ? el.dataset.linePrice : el.dataset.lineQty;
  const l = lines.get(key);
  if (!l) return;
  if (document.activeElement !== el) el.value = isPrice ? Math.round(l.price) : l.qty;
  const base = baseLines.get(key);
  const edited = base
    ? isPrice
      ? Math.round(l.price) !== Math.round(base.price)
      : l.qty !== base.qty
    : false;
  el.classList.toggle("edited", edited);
}

/** 상세 견적서를 다시 그리지 않고 금액 칸만 지금 값으로 맞춥니다(입력 중 포커스 유지). */
function syncSheetAmounts(q) {
  const sheet = $("#quote-sheet");
  if (!modal.open || !sheet) return;
  const groups = new Map(q.groups.map((g) => [g.key, g]));
  sheet.querySelectorAll("[data-grp-amt]").forEach((el) => {
    const g = groups.get(el.dataset.grpAmt);
    if (g) el.textContent = g.siteCheck ? "현장 확인 후" : num(g.amount);
  });
  const lines = new Map();
  q.groups.forEach((g) => g.lines.forEach((l) => lines.set(l.key, l)));
  const baseLines = new Map();
  quote({ ...state, overrides: {}, siteChecks: [], lineOverrides: {}, lineSiteChecks: [] }).groups.forEach(
    (g) => g.lines.forEach((l) => baseLines.set(l.key, l)),
  );
  sheet.querySelectorAll("[data-line-amount]").forEach((el) => {
    const l = lines.get(el.dataset.lineAmount);
    if (l) el.textContent = l.siteCheck ? "현장 확인 후" : num(l.amount);
  });
  sheet.querySelectorAll("[data-line-price-text]").forEach((el) => {
    const l = lines.get(el.dataset.linePriceText);
    if (l) el.textContent = num(l.price);
  });
  sheet.querySelectorAll("[data-line-qty-text]").forEach((el) => {
    const l = lines.get(el.dataset.lineQtyText);
    if (l) el.textContent = num1(l.qty);
  });
  sheet.querySelectorAll("[data-line-price], [data-line-qty]").forEach((el) => syncLineField(el, lines, baseLines));
  const grand = sheet.querySelector("[data-sheet-grand]");
  if (grand) grand.textContent = num(q.total);
  const korean = sheet.querySelector("[data-sheet-korean]");
  if (korean) korean.textContent = q.korean;
  const money = sheet.querySelector("[data-sheet-money]");
  if (money) money.textContent = `₩${num(q.total)}`;
}

/**
 * 조정(공정 금액·품목 단가·현장 확인)이 바뀌었을 때 세밀조정 블록과
 * 창 안 견적서를 한 번에 다시 그립니다.
 */
function rerenderAdjustments() {
  const q = quoteData(true);
  if ($("#adjustments")) $("#adjustments").outerHTML = adjustmentHTML(q);
  const block = $("[data-sheet-adj]");
  if (modal.open && block) block.outerHTML = `<div class="sheetAdjBody" data-sheet-adj>${adjustmentInnerHTML(q)}</div>`;
  const sheet = $("#quote-sheet");
  if (modal.open && sheet) sheet.outerHTML = sheetHTML(q);
  refreshTotals(false);
}

function refreshTotals(repaint = true) {
  const q = quoteData();
  const buckets = summaryBreakdown(q);
  document.querySelectorAll("[data-total]").forEach((el) => (el.textContent = won(q.total)));
  document.querySelectorAll("[data-korean]").forEach((el) => (el.textContent = q.korean));
  document.querySelectorAll("[data-bucket]").forEach((el) => {
    const b = buckets.find((x) => x.key === el.dataset.bucket);
    if (b) el.textContent = won(b.amount);
  });
  document.querySelectorAll("[data-adj-count]").forEach((el) => {
    el.textContent = adjustmentLabel(q);
  });
  document.querySelectorAll("[data-amt]").forEach((el) => {
    if (document.activeElement !== el) el.value = Math.round(groupAmount(el.dataset.amt));
    el.classList.toggle(
      "edited",
      Math.round(Number(el.value) || 0) !== baseGroupAmount(el.dataset.amt),
    );
  });
  syncSheetAmounts(q);
  if (repaint) repaintSheet();
}
// 상세 견적서 창이 떠 있으면 창 안 견적서를 지금 값으로 다시 그립니다(입력 중인 칸은 조정 칸이라 포커스가 유지됩니다).
let sheetRepaint = 0;
function repaintSheet() {
  if (!modal.open || !$("#quote-sheet")) return;
  cancelAnimationFrame(sheetRepaint);
  sheetRepaint = requestAnimationFrame(() => {
    const sheet = $("#quote-sheet");
    if (!modal.open || !sheet) return;
    sheet.outerHTML = sheetHTML(quoteData(true));
  });
}

const amountField = (target) =>
  target instanceof Element ? target.closest("[data-amt]") : null;

/* ───────────────────────── 화면 피드백 · 모달 · 비교함 · 프리셋 ───────── */
let toastTimer = 0;
function toast(text) {
  let el = $("#toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.className = "toast";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("on"), 2400);
}

/** 히스토리에 남긴 모달 칸을 되돌리지 않고 닫을 때(다른 화면으로 이동 등) */
function closeModal() {
  if (!modal.open) return;
  modal.dataset.noBack = "1";
  modal.close();
}

function showCompare() {
  show("플랜 비교함", compareHTML(), true, "cmpDialog");
}

function savePlan() {
  const sig = planSignature();
  const at = new Date().toISOString();
  const i = compare.findIndex((p) => p.sig === sig);
  if (i >= 0) {
    compare = compare.map((p, k) => (k === i ? { ...p, at } : p));
    writeCompare();
    render();
    toast("이미 비교함에 담긴 조건이에요");
    return;
  }
  if (compare.length >= COMPARE_MAX) {
    toast(`비교함은 ${COMPARE_MAX}개까지 담을 수 있어요. 하나를 빼고 담아 주세요`);
    showCompare();
    return;
  }
  compare = [...compare, { sig, at, state: planState(), label: planLabel(state) }];
  writeCompare();
  render();
  toast(`비교함에 담았어요 (${compare.length}/${COMPARE_MAX})`);
}

function removePlan(i) {
  compare = compare.filter((_, k) => k !== i);
  writeCompare();
  render();
  if (modal.open) showCompare();
  else toast("비교함에서 뺐어요");
}

function loadPlan(i) {
  const plan = compare[i];
  if (!plan) return;
  const { overrides, siteChecks, lineOverrides, lineSiteChecks } = state;
  state = sanitizeState(plan.state);
  Object.assign(state, { overrides, siteChecks, lineOverrides, lineSiteChecks });
  writeMaterials();
  mode = "survey";
  step = 5;
  presetFlash = "";
  calMonth = monthOf(state.startDate);
  restoredHint = "";
  closeModal();
  pushView();
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
  toast("비교함의 조건을 불러왔어요");
}

function applyPreset(key) {
  const p = presets.find((x) => x.key === key);
  if (!p) return;
  const { overrides, siteChecks, lineOverrides, lineSiteChecks } = state;
  state = sanitizeState({ ...state, ...p.input, preset: p.key });
  Object.assign(state, { overrides, siteChecks, lineOverrides, lineSiteChecks });
  state.materials = { ...(p.input.materials || {}) };
  writeMaterials();
  mode = "survey";
  step = 5;
  presetFlash = p.key;
  restoredHint = "";
  pushView();
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
  toast(`${p.label} 프리셋으로 조건을 채웠어요`);
}

function compareHTML() {
  if (!compare.length)
    return `<div class="cmpEmpty">${I("columns-2")}<p>아직 담은 플랜이 없습니다. 결과 화면 오른쪽 위 <b class="plain">비교 담기</b>를 누르면 지금 조건이 여기에 담기고, 최대 ${COMPARE_MAX}개까지 나란히 비교할 수 있습니다.</p></div>`;
  const plans = compare.map((p) => ({ p, q: quote({ ...p.state, overrides: {} }) }));
  const min = Math.min(...plans.map((x) => x.q.total));
  return `<p class="cmpLead">총액·공사기간·옵션을 나란히 비교합니다. 금액은 지금 단가로 다시 계산했고, VAT 별도입니다.</p>
<div class="cmpGrid">${plans
    .map(({ p, q }, i) => {
      const m = q.meta;
      const furnitureOn = q.groups.some((g) => g.key === "furniture" && g.active);
      const extrasTxt =
        [
          ...q.extraRows.map((e) => `${e.label}${e.unit ? ` ${e.count}${e.unit}` : ""}`),
          ...(furnitureOn ? q.furnitureRows.map((f) => f.label) : []),
        ].join(" · ") || "없음";
      const mats =
        q.meta.materials
          .filter((r) => r.changed && r.applied)
          .map((r) => `${r.label} ${r.name}`)
          .join(" · ") || "기본 자재";
      return `<article class="cmpCard${q.total === min ? " best" : ""}">
<div class="cmpTop"><strong>${esc(planLabel(p.state))}</strong>${q.total === min && plans.length > 1 ? '<span class="cmpBest">최저가</span>' : ""}<button type="button" class="cmpDel" data-do="plan-del-${i}" aria-label="이 플랜 빼기">${I("trash-2")}</button></div>
<div class="cmpTotal">${won(q.total)}${plans.length > 1 && q.total !== min ? `<small>최저가보다 + ${num(q.total - min)}원</small>` : ""}</div>
<div class="cmpRows">
<div><span>조건</span><strong>${esc(m.building)} ${m.area}평(${m.m2}㎡) · 방 ${m.rooms} / 욕실 ${m.baths}</strong></div>
<div><span>범위</span><strong>${scopeLabel(m.scope)} · ${esc(m.grade)} · ${esc(styles[p.state.style] ?? "")}</strong></div>
<div><span>희망 일정</span><strong>${esc(scheduleTextFor(p.state))}${
                p.state.startDate
                  ? `<br><small>${esc(completionLabel(p.state.startDate, q.duration.days))}</small>`
                  : ""
              }</strong></div>
<div><span>공사 기간</span><strong>${esc(q.duration.label)}</strong></div>
<div><span>지역</span><strong>${esc((regions.find((r) => r.key === m.region) || regions[0]).label)}</strong></div>
<div><span>추가 옵션</span><strong>${esc(extrasTxt)}</strong></div>
<div><span>선택 자재</span><strong>${esc(mats)}</strong></div>
</div>
<div class="cmpBtns"><button type="button" class="dark" data-do="plan-load-${i}">이 조건 불러오기</button></div>
</article>`;
    })
    .join("")}</div>
<p class="svNote">※ 비교 금액은 모두 예상치이며, 정확한 금액은 방문 실측 후 확정됩니다.</p>`;
}

document.addEventListener("input", (e) => {
  const note =
    e.target instanceof Element ? e.target.closest("[data-schedule-note]") : null;
  if (note) {
    state.scheduleNote = note.value.slice(0, 30);
    return;
  }
  // 세부 품목 단가·수량 입력: 포커스를 잃지 않도록 견적서를 통째로 다시 그리지 않고 금액 칸만 맞춥니다.
  const lineEl = lineField(e.target);
  if (lineEl) {
    if (!lineAdminOn() || !modal.open) return;
    const isPrice = lineEl.dataset.linePrice !== undefined;
    setLineOverride(isPrice ? lineEl.dataset.linePrice : lineEl.dataset.lineQty, isPrice ? { price: lineEl.value } : { qty: lineEl.value });
    refreshTotals(false);
    return;
  }
  const el = amountField(e.target);
  if (!el || !adminOn() || (mode !== "detail" && !modal.open)) return;
  setAmountOverride(el.dataset.amt, el.value);
  refreshTotals();
});

document.addEventListener("change", (e) => {
  // 세부 품목 '현장 확인': 그 줄만 파랗게 칠하고 금액을 공정 소계·합계에서 뺍니다.
  const lineKey = e.target.dataset?.lineSiteCheck;
  if (lineKey && lineAdminOn() && modal.open) {
    const checks = new Set(state.lineSiteChecks);
    if (e.target.checked) checks.add(lineKey);
    else checks.delete(lineKey);
    state.lineSiteChecks = [...checks];
    saveAdjustments();
    rerenderAdjustments();
    return;
  }
  // 품목 단가·수량 칸에서 빠져나올 때 값만 정리합니다(견적서 전체 다시 그리기는 포커스·클릭을 방해합니다).
  const lineEl = lineField(e.target);
  if (lineEl && lineAdminOn() && modal.open) {
    refreshTotals(false);
    return;
  }
  const key = e.target.dataset?.siteCheck;
  if (key && adminOn() && !sheetContext && e.target.closest("#adjustments, #quote-sheet, [data-sheet-adj]")) {
    const checks = new Set(state.siteChecks);
    if (e.target.checked) checks.add(key);
    else checks.delete(key);
    state.siteChecks = [...checks];
    saveAdjustments();
    rerenderAdjustments();
    return;
  }
  const el = amountField(e.target);
  if (!el || !adminOn() || mode !== "detail") return;
  // input already saved this edit. Blurring after the debounce must not send another PUT.
  if (Number(el.value) !== groupAmount(el.dataset.amt)) setAmountOverride(el.dataset.amt, el.value);
  el.value = Math.round(groupAmount(el.dataset.amt));
  refreshTotals();
});

document.onclick = (e) => {
  const el = e.target.closest("[data-do]");
  if (!el) return;
  const action = el.dataset.do;
  if (adminAction(action) && !adminOn()) return adminLogin();
  const n = +action.match(/-(\d+)$/)?.[1];
  /* ── 신기능: 추천 프리셋 · 플랜 비교함 ── */
  if (action.startsWith("preset-")) return applyPreset(action.slice(7));
  if (action === "banner-close") {
    restoredHint = "";
    return render();
  }
  if (action === "sv-edit") {
    step = 1;
    presetFlash = "";
    pushView();
    render();
    return $("#survey")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  if (action === "plan-save") return savePlan();
  if (action === "plan-open") return showCompare();
  if (action.startsWith("plan-view-")) return showCompare();
  if (action.startsWith("plan-remove-")) return removePlan(n);
  if (action.startsWith("plan-del-")) return removePlan(n);
  if (action.startsWith("plan-load-")) return loadPlan(n);
  /* ── 희망 시공 일정 달력 ── */
  if (action === "cal-prev" || action === "cal-next") {
    const cur = ensureCalMonth();
    calMonth = shiftMonth(cur.y, cur.m, action === "cal-prev" ? -1 : 1);
    return render();
  }
  if (action === "sched-clear") {
    edited();
    state.startDate = "";
    state.schedule = "";
    state.scheduleNote = "";
    return render();
  }
  if (action.startsWith("sched-day-")) {
    const key = action.slice("sched-day-".length);
    if (!parseDateKey(key) || key < todayKey()) return;
    edited();
    state.startDate = key;
    state.schedule = "";
    state.scheduleNote = "";
    calMonth = monthOf(key);
    return render();
  }
  /* ── 관리자: 들어온 의뢰 내역 ── */
  if (action.startsWith("inq-filter-")) {
    inquiryFilter = action.slice("inq-filter-".length);
    $("#inbox").innerHTML = inboxHTML();
    return draw();
  }
  if (action.startsWith("inq-sheet-")) return openInquirySheet(n);
  if (action.startsWith("inq-load-")) return loadInquiryState(n);
  if (action.startsWith("inq-status-")) return cycleInquiryStatus(n);
  if (action.startsWith("inq-del-")) return deleteInquiry(n);
  if (action.startsWith("building-")) {
    edited();
    state.building = buildings[n].key;
    return render();
  }
  if (action.startsWith("area-")) {
    edited();
    state.area = +action.slice(5);
    return render();
  }
  if (action.startsWith("rooms-")) {
    edited();
    state.rooms = n;
    return render();
  }
  if (action.startsWith("baths-")) {
    edited();
    state.baths = n;
    return render();
  }
  if (action.startsWith("grade-")) {
    edited();
    state.grade = grades[n].key;
    return render();
  }
  if (action.startsWith("style-")) {
    edited();
    state.style = n;
    return render();
  }
  if (action.startsWith("schedule-")) {
    state.schedule = action.slice(9);
    return render();
  }
  if (action.startsWith("proc-")) {
    edited();
    const key = action.slice(5);
    const on = state.processes.includes(key);
    const next = on ? state.processes.filter((k) => k !== key) : [...state.processes, key];
    if (!next.length) {
      toast("부분 시공은 공정을 하나 이상 골라야 합니다");
      return;
    }
    state.processes = next;
    return render();
  }
  if (action.startsWith("photo-")) return styleDetail(n);
  if (action.startsWith("work-")) {
    return workDetail(n);
  }
  if (action.startsWith("mat-")) {
    const [, key, idx] = action.match(/^mat-(.+)-(\d+)$/) || [];
    if (!key) return;
    state.materials = { ...state.materials, [key]: Number(idx) };
    writeMaterials();
    saveView();
    return refreshMaterials();
  }
  if (action.startsWith("extra-")) {
    edited();
    const key = action.slice(6);
    const e = optionOf(key);
    const on = state.extras.includes(key);
    state.extras = on ? state.extras.filter((k) => k !== key) : [...state.extras, key];
    if (e?.max) state.counts = { ...state.counts, [key]: on ? 0 : e.defaultCount || 1 };
    return render();
  }
  if (action.startsWith("variant-")) {
    edited();
    const [, key, variantKey] = action.match(/^variant-(.+)-([a-z]+)$/) || [];
    const e = optionOf(key);
    if (!e?.variants || !variantKey) return;
    if (variantKey === "none") {
      state.extras = state.extras.filter((k) => k !== key);
      const next = { ...state.variants };
      delete next[key];
      state.variants = next;
      return render();
    }
    if (!e.variants.some((v) => v.key === variantKey)) return;
    state.variants = { ...state.variants, [key]: variantKey };
    if (!state.extras.includes(key)) state.extras = [...state.extras, key];
    return render();
  }
  if (action.startsWith("count-")) {
    edited();
    const [, key, dir] = action.match(/^count-(.+)-(up|down)$/) || [];
    const e = optionOf(key);
    if (!e?.max) return;
    const next = countOf(e) + (dir === "up" ? 1 : -1);
    state.counts = { ...state.counts, [key]: Math.min(e.max, Math.max(1, next)) };
    return render();
  }
  if (action.startsWith("region-")) {
    edited();
    state.region = action.slice(7) === "other" ? "other" : "busan";
    return render();
  }
  switch (action) {
    case "close":
      return modal.close();
    case "start-survey":
    case "home":
      return goHome();
    case "mode-survey":
      closeModal();
      mode = "survey";
      loadedInquiry = null;
      pushView();
      render();
      return window.scrollTo({ top: 0, behavior: "smooth" });
    case "clear-loaded":
      loadedInquiry = null;
      render();
      return toast("의뢰 건 선택을 해제했습니다");
    case "mode-detail":
    case "scroll-calc":
    case "admin":
      return adminEntry();
    case "sv-next": {
      restoredHint = "";
      step = Math.min(4, step + 1);
      pushView();
      render();
      const el = $("#survey");
      return el?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    case "sv-prev":
      step = Math.max(1, step - 1);
      if (step === 1) presetFlash = "";
      pushView();
      render();
      return $("#survey")?.scrollIntoView({ behavior: "smooth", block: "start" });
    case "sv-result":
      step = 5;
      pushView();
      render();
      return window.scrollTo({ top: 0, behavior: "smooth" });
    case "sv-restart": {
      const { overrides, siteChecks, lineOverrides, lineSiteChecks } = state;
      state = freshState();
      Object.assign(state, { overrides, siteChecks, lineOverrides, lineSiteChecks });
      writeMaterials();
      mode = "survey";
      step = 1;
      presetFlash = "";
      restoredHint = "";
      pushView();
      render();
      return window.scrollTo({ top: 0, behavior: "smooth" });
    }
    case "scroll-cases":
      if (modal.open) closeModal();
      if (mode !== "survey") goHome();
      return ($("#work") || $("#cases"))?.scrollIntoView({ behavior: "smooth", block: "start" });
    case "scope-full":
      edited();
      state.scope = "full";
      return render();
    case "scope-partial":
      edited();
      state.scope = "partial";
      if (!state.processes.length) state.processes = ["wallpaper", "flooring"];
      return render();
    case "menu":
      return menu();
    case "consult":
      return consult();
    case "download":
      if (!adminOn())
        return adminLogin("상세 견적서(14개 공정)는 대표님 로그인 후 열 수 있습니다.");
      return download();
    case "admin-sheet":
      return adminOn() ? download() : adminLogin();
    case "inq-refresh":
      return adminInquiries();
    case "sheet-back":
      if (modal.open) closeModal();
      return restoreSheetState();
    case "admin-logout":
      return logout();
    case "print-quote":
      return window.print();
    case "save-png":
      return saveQuotePng();
    case "copy-quote":
      return copyQuoteText();
    case "amt-reset":
      state.overrides = {};
      state.siteChecks = [];
      state.lineOverrides = {};
      state.lineSiteChecks = [];
      saveAdjustments("DELETE", 0);
      render();
      // 상세 견적서 창이 떠 있으면 창 안 블록·견적서도 초기화된 값으로 다시 그립니다.
      if (modal.open) {
        const block = $("[data-sheet-adj]");
        if (block) block.outerHTML = `<div class="sheetAdjBody" data-sheet-adj>${adjustmentInnerHTML(quoteData(true))}</div>`;
        const sheet = $("#quote-sheet");
        if (sheet) sheet.outerHTML = sheetHTML(quoteData(true));
      }
      return;
    case "admin-pw":
      return adminPassword();
    case "profile":
      return profile();
    case "logout":
      localStorage.removeItem("nickname");
      return render();
    case "save":
      return project();
  }
};

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modal.open) modal.close();
});

// 모달이 닫힐 때(ESC·배경·닫기 버튼) 쌓아 둔 히스토리 한 칸을 되돌린다
modal.addEventListener("close", () => {
  // 의뢰건 견적서를 닫으면 계산기 조건을 원래대로 되돌린다.
  if (sheetContext) restoreSheetState(true);
  if (!modal.open) modal.replaceChildren();
  if (modal.dataset.noBack) {
    delete modal.dataset.noBack;
    return;
  }
  if (restoring || modal.open) return;
  if (history.state && history.state.d) {
    try {
      history.back();
    } catch {
      /* noop */
    }
  }
});

// 모달 바깥(어두운 배경)을 눌러도 닫힙니다. 휴대폰에서 작은 X를 찾지 않아도 되도록.
modal.addEventListener("click", (e) => {
  if (e.target !== modal) return;
  const r = modal.getBoundingClientRect();
  const inside =
    e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  if (!inside) modal.close();
});

// 브라우저/폰 뒤로가기: 모달 닫기 → 결과→4→3→2→1 단계로 자연스럽게 되돌아간다
window.addEventListener("popstate", (e) => {
  applyView(e.state);
});

/* ── 관리자 진입 동선 ─────────────────────────────────────────────
 * 주소창·북마크에서 로그인 여부에 따라 로그인 창 또는 대시보드를 엽니다.
 *   · https://uncle-design.pages.dev/?admin=1
 *   · https://uncle-design.pages.dev/#admin
 *   · https://uncle-design.pages.dev/admin   (public/admin/index.html 이 #admin 으로 넘깁니다)
 * 상단 `관리자` 버튼과 휴대폰 메뉴의 `관리자 로그인` 버튼도 같은 곳으로 들어갑니다.
 */
const adminRouteWanted = () => adminRoute(new URL(location.href));

function logout() {
  cancelOverrideTimer();
  modal.replaceChildren();
  adminPass = "";
  forgetAdminPass();
  inquiries = null;
  inquiryFilter = "전체";
  goHome();
}

function adminEntry() {
  if (!adminOn()) return adminLogin();
  const replace = modal.open || mode === "detail";
  if (mode !== "detail") {
    inquiries = null;
    inboxFailed = false;
  }
  if (modal.open) closeModal();
  mode = "detail";
  if (replace) syncView();
  else pushView();
  render();
  window.scrollTo(0, 0);
}

/** 주소에 남은 ?admin=1 · #admin 을 지워, 새로고침해도 같은 창이 또 뜨지 않게 합니다. */
function cleanAdminURL() {
  try {
    const u = new URL(location.href);
    u.searchParams.delete("admin");
    if (u.searchParams.get("mode") === "detail") u.searchParams.delete("mode");
    if (/^#(?:admin|detail)\b/i.test(u.hash)) u.hash = "";
    history.replaceState(
      viewSnapshot({ d: modal.open ? 1 : 0 }),
      "",
      u.pathname + u.search + u.hash,
    );
  } catch {
    /* noop */
  }
}

/** 저장된 세션이 아직 유효한지 서버에 한 번 확인합니다(다른 기기에서 비밀번호를 바꾼 경우 대비). */
async function checkRestoredAdmin() {
  if (!adminRestored || !adminPass) return;
  const res = await postJSON("/config", { password: adminPass, verify: true });
  if (!adminRestored) return;
  if (res?.ok) {
    adminRestored = false;
    await loadAdjustments();
    render();
    return;
  }
  if (String(res?.error || "").includes("비밀번호")) {
    adminPass = "";
    forgetAdminPass();
    render();
  }
}

async function init() {
  // 2026-12-15: 입주 전 준비 체크리스트 기능을 없앴습니다. 남아 있는 저장값만 지웁니다.
  try {
    localStorage.removeItem("uncle-quote-checklist");
  } catch {
    /* 저장소를 못 쓰는 환경은 그냥 넘어갑니다 */
  }
  // 주소로 들어온 관리자 요청인지 먼저 기억한다(render 가 주소를 다듬을 수 있다).
  const route = adminRouteWanted();
  // 새 문서에 이전 스크롤 위치가 적용된 뒤 첫 질문과 안내를 보여 줍니다.
  // 설문 내부의 뒤로가기(popstate)와 관리자 진입에는 관여하지 않습니다.
  if (!route) {
    window.addEventListener("pageshow", () => {
      requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, 0)));
    }, { once: true });
  }
  syncView();
  render();
  if (adminRestored) await checkRestoredAdmin();
  if (route) {
    cleanAdminURL();
    adminEntry();
  }
  // 하단 고정 바 높이는 글꼴·화면 폭에 따라 달라지므로 다시 재어 둡니다.
  window.addEventListener("resize", fitSnsBar);
  window.addEventListener("orientationchange", fitSnsBar);
  try {
    document.fonts?.ready?.then(fitSnsBar);
  } catch {
    /* 글꼴 API 가 없는 환경은 그냥 넘어갑니다. */
  }
  const remote = await readRemoteConfig();
  if (remote && !sheetContext) {
    setConfig(remote);
    render();
  }
}

// #admin 링크(즐겨찾기·카톡 공유)를 누르거나 뒤로가기로 돌아온 경우
window.addEventListener("hashchange", () => {
  if (!adminRouteWanted()) return;
  cleanAdminURL();
  adminEntry();
});

init();
