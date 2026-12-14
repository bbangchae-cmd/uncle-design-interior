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
} from "lucide";
import {
  buildings,
  grades,
  processes,
  extras,
  quote,
  extraAmount,
  formatM2,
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
    .replaceAll('"', "&quot;");
const won = (n) => n.toLocaleString("ko-KR") + " 원";

const styles = [
  "모던 화이트",
  "내추럴 우드",
  "호텔식 베이지",
  "모던 그레이",
  "북유럽 감성",
  "프리미엄 럭셔리",
];
const roomNames = ["거실", "주방 / 식당", "안방", "욕실"];
const roomKeys = ["", "kitchen", "bedroom", "bath"];
const styleTone = [
  { wall: "회벽화이트", floor: "화이트 오크" },
  { wall: "화이트", floor: "내추럴 오크" },
  { wall: "포그그레이", floor: "베이지 오크" },
  { wall: "그레이지", floor: "그레이 오크" },
  { wall: "밀크화이트", floor: "애쉬" },
  { wall: "실크 토프", floor: "월넛" },
];

const notice = `<p class="notice">※ 본 견적은 표준 단가 기준 예상치이며, 현장 상태(철거 범위·단열·배관·샷시 등)에 따라 달라질 수 있으므로 정확한 금액은 방문 실측 및 상담이 필요합니다.</p>`;

const contact = `<address class="contact"><strong>집고치는삼촌 (엉클디자인by집고치는삼촌)</strong>
<span>부산 동래구 명안로71번길 3 1층</span>
<a href="tel:050713571254">0507-1357-1254</a>
<a target="_blank" rel="noopener noreferrer" href="https://blog.naver.com/ffffixus">블로그</a>
<a target="_blank" rel="noopener noreferrer" href="https://www.instagram.com/design_by_uncle/">인스타그램</a>
<a target="_blank" rel="noopener noreferrer" href="https://form.naver.com/edit/y4AHhUPgDaGoO4SMDxHS3g">네이버 예약/문의</a></address>`;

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

const faq = [
  [
    "평당 금액에는 무엇이 포함되나요?",
    "전체 올수리는 기초·철거·보양, 도배·바닥, 주방 가구, 욕실 1개, 조명·전기·필름까지 포함한 금액입니다. 자재 등급에 따라 평당 160만 원(실속형) / 200만 원(표준형) / 250만 원(고급형)으로 계산합니다. 샷시·확장·에어컨·실링팬·중문은 3단계에서 선택한 항목만 더해집니다.",
  ],
  [
    "부분 시공은 어떻게 계산되나요?",
    "도배, 바닥, 주방, 욕실, 필름·몰딩, 조명·전기 중 원하는 공정만 골라 평수(욕실은 개수)와 등급 단가를 곱해 합산합니다. 부분 시공에도 철거·보양 최소 범위가 함께 포함됩니다.",
  ],
  [
    "방 개수와 욕실 개수는 견적에 어떻게 반영되나요?",
    "전체 올수리는 방 3개를 기준으로 하고, 방이 늘거나 줄면 도배·바닥·전기 물량에 따라 등급별로 조정됩니다. 욕실은 1개가 기본 포함이며 추가 욕실마다 개당 단가(표준형 400만 원)가 더해집니다.",
  ],
  [
    "샷시와 확장은 왜 별도인가요?",
    "창호와 확장·단열은 세대 구조와 철거 범위에 따라 물량 차이가 커서 기본 견적에 넣지 않고 현장 실측 후 확정합니다. 사이트에서는 선택 시 예상 금액을 바로 더해 보여 드립니다.",
  ],
  [
    "실링팬은 여러 대 설치할 수 있나요?",
    "네, 방마다 설치할 수 있어 3단계에서 실링팬을 선택한 뒤 1대부터 6대까지 개수를 고를 수 있습니다. 대당 80만 원(팬앤코·설치 포함)으로 계산되며, 선택을 해제하면 견적에서 빠집니다.",
  ],
  [
    "A/S 보증과 상담은 어떻게 하나요?",
    "보증 기간과 무상 수리 범위는 공정과 자재에 따라 달라지므로 계약 전에 확인해 주세요. 접수와 상담은 0507-1357-1254 또는 네이버 예약/문의로 시공 주소와 증상을 알려 주시면 됩니다.",
  ],
];

const materialsFor = (gi, si) => {
  const tone = styleTone[si];
  return [
    [
      "벽지",
      gi === 0
        ? `LX 디아망 ${tone.wall}`
        : gi === 1
          ? `예림 포그그레이 + LX 디아망 ${tone.wall}`
          : `예림 실크 벽지 + ${tone.wall} 회벽 마감`,
    ],
    [
      "바닥",
      gi === 0
        ? `대진장판 3.2T (${tone.floor})`
        : gi === 1
          ? `동화 자연마루 (${tone.floor})`
          : `동화 강마루·원목마루 (${tone.floor})`,
    ],
    [
      "주방",
      gi === 0
        ? "영림 PS156 무광 도어 + 인조대리석 상판"
        : gi === 1
          ? "영림 PS170 도어 + 오로라블랑 상판"
          : "영림 PS170 유광 도어 + 오로라블랑 세라믹 상판",
    ],
    [
      "욕실",
      gi === 0
        ? "300×600 타일 · 기본 수전"
        : gi === 1
          ? "600×600 포쉐린 타일 · 니켈 수전"
          : "600×1200 포쉐린 타일 · 프리미엄 수전",
    ],
    [
      "조명",
      gi === 0
        ? "LED 다운라이트"
        : gi === 1
          ? "LED 다운라이트 + 간접조명"
          : "간접조명 + 매립등 · 디밍",
    ],
    [
      "필름·몰딩",
      gi === 0
        ? "LX 필름 기본 마감"
        : gi === 1
          ? "영림 PS170 몰딩 + 필름"
          : "실크 필름 + 우레탄 몰딩",
    ],
  ];
};

let state = {
  building: "아파트",
  area: 30,
  rooms: 3,
  baths: 2,
  scope: "full",
  processes: ["paper", "floor"],
  grade: "표준형",
  style: 0,
  extras: [],
  counts: { fan: 1 },
};
let room = 0;

const quoteData = () => quote(state);
const scopeLabel = (scope = state.scope) =>
  scope === "partial" ? "부분 시공" : "전체 올수리";
const photo = (i, s = state.style) =>
  `<img alt="${styles[s]} ${roomNames[i]}" src="./${
    s === 0 ? (i ? "r" + i : 0) : i ? `s${s}-${roomKeys[i]}` : s
  }.webp">`;
const countOf = (e) => Math.min(e.max || 1, Math.max(1, Math.round(Number(state.counts?.[e.key]) || 1)));
const metaLine = (m) =>
  `${m.building} ${m.area}평 (${m.m2}㎡) · ${m.grade} · ${scopeLabel(m.scope)} · 방 ${m.rooms}개 / 욕실 ${m.baths}개`;

function headerHTML() {
  return `<header>${B("home", "집고치는삼촌", "house", "brand")}<span>부산 중심 · 전국 시공</span>
<nav>${B("scroll-calc", "견적 계산기", "", "active")}${B("scroll-cases", "시공 사례")}${B("consult", "상담 신청")}</nav>
${B("save", "내 프로젝트", "folder-heart", "project")}${B("profile", esc(localStorage.nickname || "로그인"), "user-round", "profile")}${B("menu", "메뉴", "menu", "mobile")}</header>`;
}

function asideHTML() {
  const segs = (prefix, values, current, suffix = "개") =>
    values
      .map((v) =>
        B(prefix + v, v + suffix, "", current === v ? "chosen" : ""),
      )
      .join("");
  return `<aside id="calc">
<h2 class="asideTitle">우리 집 견적 계산기</h2>
<p class="asideSub">조건을 고르면 항목별 예상 견적이 바로 계산됩니다.</p>
<section class="step"><h3><b>1</b> 우리 집 조건 입력</h3>
<div class="field"><label>건물 유형</label><div class="seg">${buildings
    .map((b, i) => B("building-" + i, b.key, "", state.building === b.key ? "chosen" : ""))
    .join("")}</div></div>
<div class="field"><label for="areaRange">평수 <output id="areaOut">${state.area}평 / ${formatM2(state.area)}㎡</output></label>
<div class="areaRow"><input type="range" id="areaRange" min="8" max="80" step="1" value="${state.area}"><span class="areaNum"><input type="number" id="areaNum" min="8" max="80" step="1" value="${state.area}" inputmode="numeric" aria-label="평수 직접 입력">평</span></div>
<div class="quick">${[18, 24, 30, 34, 40].map((n) => B("area-" + n, n + "평", "", state.area === n ? "chosen" : "")).join("")}</div>
<small>㎡ 환산 <b class="plain" id="m2Out">${formatM2(state.area)}</b>㎡ · 세대 전용면적 기준</small></div>
<div class="field"><label>방 개수</label><div class="seg">${segs("rooms-", [1, 2, 3, 4, 5], state.rooms)}</div></div>
<div class="field"><label>욕실 개수 <small>욕실 견적 연동</small></label><div class="seg">${segs("baths-", [1, 2, 3], state.baths)}</div></div>
<div class="field"><label>시공 범위</label><div class="seg scope">${B("scope-full", "전체 올수리", "", state.scope === "full" ? "chosen" : "")}${B("scope-partial", "부분 시공", "", state.scope === "partial" ? "chosen" : "")}</div>
${
  state.scope === "partial"
    ? `<div class="procs">${processes
        .map((p) => B("proc-" + p.key, p.label, "", state.processes.includes(p.key) ? "chosen" : ""))
        .join("")}</div><small>선택한 공정만 계산하며, 철거·보양 최소 범위가 함께 포함됩니다.</small>`
    : `<small>기초·철거·보양부터 조명까지 포함한 전체 공사입니다.</small>`
}</div>
</section>
<section class="step"><h3><b>2</b> 자재 등급 &amp; 스타일</h3>
<div class="grades">${grades
    .map(
      (g, i) => `<button type="button" class="grade${state.grade === g.key ? " chosen" : ""}" data-do="grade-${i}">
${g.featured ? '<em class="badge">기본 추천</em>' : ""}
<strong>${g.key}</strong><span class="gRate">평당 ${g.rate}만 원</span><small>${g.tag}</small></button>`,
    )
    .join("")}</div>
<small>${
    state.scope === "full"
      ? "전체 올수리 기준 평당 단가입니다."
      : "부분 시공은 선택한 공정별 평수·개수·등급 단가로 합산합니다."
  }</small>
<div class="styles">${styles
    .map((name, i) =>
      B(
        "style-" + i,
        `<img alt="${name} 스타일 예시" src="./${i}.webp">${name}${state.style === i ? "<em>" + I("check") + "</em>" : ""}`,
        "",
        state.style === i ? "chosen" : "",
      ),
    )
    .join("")}</div>
</section>
<section class="step"><h3><b>3</b> 추가 공정 <small>선택하면 바로 반영</small></h3>
<div class="extras">${extras.map(extraRow).join("")}</div>
</section>
</aside>`;
}

function extraRow(e) {
  const on = state.extras.includes(e.key);
  const n = countOf(e);
  const price = `+${(extraAmount(e, state.area, n) / 10000).toLocaleString("ko-KR")}만`;
  const card = `<button type="button" class="extra${on ? " chosen" : ""}" data-do="extra-${e.key}">
${I(e.icon)}<span class="exText"><strong>${e.label}</strong><small>${e.note}</small></span>
<span class="exPrice">${price}</span></button>`;
  if (!e.max) return card;
  return `<div class="extraRow">${card}${
    on
      ? `<div class="counter" role="group" aria-label="${e.label} 설치 ${e.unit}수">
<button type="button" class="countBtn" data-do="count-${e.key}-down" aria-label="${e.unit}수 줄이기"${n <= 1 ? " disabled" : ""}>−</button>
<output class="countOut"><b>${n}</b>${e.unit}</output>
<button type="button" class="countBtn" data-do="count-${e.key}-up" aria-label="${e.unit}수 늘리기"${n >= e.max ? " disabled" : ""}>+</button>
<small>최대 ${e.max}${e.unit}</small></div>`
      : ""
  }</div>`;
}

function simHTML() {
  return `<section id="sim"><div class="title"><div><h2>${styles[state.style]} 스타일 예상 시안</h2><p id="simMeta">${metaLine(quoteData().meta)} 조건에 맞춘 스타일 무드입니다. 마감재는 상담 시 확정합니다.</p></div>
<div class="tabs">${B("rooms", "공간별 보기", "layout-grid", "active")}${B("compare", "비교 보기 (A/B)", "columns-2")}${B("gallery", "갤러리", "image")}</div></div>
<div class="hero">${photo(room)}<span>${roomNames[room]}</span><div>${B("zoom", "<u>확대</u>", "maximize")}</div></div>
<div class="thumbs">${roomNames
    .map((name, i) => (room === i ? "" : B("room-" + i, photo(i) + "<span>" + name + "</span>")))
    .join("")}</div>
<div class="caseBlock" id="cases">${casesInner()}</div></section>`;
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
<p class="caseSub">집고치는삼촌이 직접 시공한 현장을 고른 조건(건물 유형·평형·추가 공정)과 가까운 순서로 보여 드립니다. 카드를 누르면 네이버 블로그 후기 원문이 새 창으로 열립니다.</p>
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

function estimateInner(q) {
  const m = q.meta;
  return `<section class="estCard"><h2>예상 견적</h2>
<p class="estMeta">${metaLine(m)}</p>
<div class="estRows">${q.rows
    .map(
      (r) => `<div class="item"><div class="itemMain"><span>${r.label}</span><strong>${won(r.amount)}</strong></div><small>${r.detail}</small></div>`,
    )
    .join("")}
${
  q.factor.amount
    ? `<div class="item factor"><div class="itemMain"><span>${q.factor.label}</span><strong>${won(q.factor.amount)}</strong></div><small>${q.factor.detail}</small></div>`
    : ""
}</div>
<div class="total" aria-live="polite"><span>예상 총 견적</span><strong>${won(q.total)}</strong></div>
${notice}
<footer>${B("download", "상세 견적서 다운로드", "file-text", "dark action")}${B("consult", "시공 상담 신청하기", "headset", "action")}</footer></section>
<section class="matCard"><h3>적용 자재 사양 <small>${m.grade} · ${styles[state.style]}</small></h3>
${materialsFor(m.gradeIndex, state.style)
  .map(
    ([key, value], i) =>
      `<div class="material"><span class="sample s${i}"></span><strong>${key}</strong><span class="matVal">${value}</span></div>`,
  )
  .join("")}
<p class="matNote">표시된 자재는 등급 기준 예시이며, 현장 상담에서 색상과 모델을 확정합니다.</p></section>`;
}

function estimateHTML(q) {
  return `<article id="estimate">${estimateInner(q)}</article>`;
}

function footerHTML() {
  return `<section class="faq"><h2>자주 묻는 질문</h2>${faq
    .map(([q, a]) => `<details name="faq"><summary>${q}</summary><p>${a}</p></details>`)
    .join("")}</section>
<footer class="company">${contact}</footer>`;
}

function barHTML(q) {
  return `<button type="button" class="barTotal" data-do="scroll-estimate"><small>예상 총 견적</small><strong>${won(q.total)}</strong></button>${B("consult", "상담 신청", "", "dark")}`;
}

function render() {
  const q = quoteData();
  $("#app").innerHTML =
    headerHTML() +
    `<main>${asideHTML()}${simHTML()}${estimateHTML(q)}</main>` +
    footerHTML() +
    `<div class="bar" id="bar">${barHTML(q)}</div>`;
  draw();
  bindArea();
}

function paint() {
  const q = quoteData();
  const out = $("#areaOut");
  if (out) out.textContent = `${state.area}평 / ${q.meta.m2}㎡`;
  const m2 = $("#m2Out");
  if (m2) m2.textContent = q.meta.m2;
  const simMeta = $("#simMeta");
  if (simMeta)
    simMeta.textContent = `${metaLine(q.meta)} 조건에 맞춘 스타일 무드입니다. 마감재는 상담 시 확정합니다.`;
  document.querySelectorAll(".extra").forEach((el) => {
    const e = extras.find((x) => el.dataset.do === "extra-" + x.key);
    const price = el.querySelector(".exPrice");
    if (e && price)
      price.textContent = `+${(extraAmount(e, state.area, countOf(e)) / 10000).toLocaleString("ko-KR")}만`;
  });
  document.querySelectorAll("[data-do^='area-']").forEach((el) => {
    el.classList.toggle("chosen", el.dataset.do === "area-" + state.area);
  });
  const est = $("#estimate");
  if (est) est.innerHTML = estimateInner(q);
  const cs = $("#cases");
  if (cs) cs.innerHTML = casesInner();
  const bar = $("#bar");
  if (bar) bar.innerHTML = barHTML(q);
  draw();
}

function bindArea() {
  const range = $("#areaRange");
  const num = $("#areaNum");
  const clamp = (v) => Math.min(80, Math.max(8, Math.round(Number(v) || 8)));
  if (range)
    range.oninput = (e) => {
      state.area = clamp(e.target.value);
      if (num) num.value = state.area;
      paint();
    };
  if (num) {
    num.oninput = (e) => {
      if (e.target.value === "") return;
      state.area = clamp(e.target.value);
      if (range) range.value = state.area;
      paint();
    };
    num.onchange = (e) => {
      state.area = clamp(e.target.value);
      e.target.value = state.area;
      if (range) range.value = state.area;
      paint();
    };
  }
}

function show(title, body, large = false) {
  modal.className = large ? "large" : "";
  modal.innerHTML = B("close", "", "x", "close") + "<h2>" + title + "</h2>" + body;
  draw();
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}

function summaryText(q) {
  const m = q.meta;
  const lines = [
    `[집고치는삼촌 예상 견적서]`,
    `- 현장: ${m.building} ${m.area}평 (${m.m2}㎡)`,
    `- 조건: ${m.grade} · ${scopeLabel(m.scope)} · 방 ${m.rooms}개 / 욕실 ${m.baths}개 · ${styles[state.style]}`,
    ``,
    `[항목별 내역]`,
    ...q.rows.map((r) => `- ${r.label}: ${won(r.amount)} (${r.detail})`),
  ];
  if (q.factor.amount)
    lines.push(`- ${q.factor.label}: ${won(q.factor.amount)} (${q.factor.detail})`);
  lines.push(
    ``,
    `[예상 총 견적] ${won(q.total)}`,
    `※ 본 견적은 표준 단가 기준 예상치이며, 현장 상태(철거 범위·단열·배관·샷시 등)에 따라 달라질 수 있으므로 정확한 금액은 방문 실측 및 상담이 필요합니다.`,
    `문의: 0507-1357-1254 | blog.naver.com/ffffixus`,
  );
  return lines.join("\n");
}

function download() {
  const q = quoteData();
  const m = q.meta;
  const dateStr = new Date().toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
  const catRows = q.rows.filter((r) => r.key !== "extras");
  const sheet = `<div class="quote-sheet" id="quote-sheet">
<div class="qs-head"><div><strong>집고치는삼촌 · 상세 예상 견적서</strong>
<p>${dateStr} 발행 · ${m.building} ${m.area}평 (${m.m2}㎡) · ${m.grade} · ${scopeLabel(m.scope)}</p>
<p>방 ${m.rooms}개 / 욕실 ${m.baths}개 · ${styles[state.style]} 스타일</p></div>
<div class="qs-biz"><span>엉클디자인by집고치는삼촌</span><span>부산 동래구 명안로71번길 3 1층</span><span>0507-1357-1254</span></div></div>
${notice}
<h4>1. 공정별 내역</h4>
${catRows
    .map(
      (r) => `<div class="qs-row"><span>${r.label}<small>${r.detail}</small></span><strong>${won(r.amount)}</strong></div>`,
    )
    .join("")}
<div class="qs-row sub"><span>공정 소계</span><strong>${won(catRows.reduce((s, r) => s + r.amount, 0))}</strong></div>
<h4>2. 추가 공정</h4>
${
  q.extraRows.length
    ? q.extraRows
        .map(
          (r) => `<div class="qs-row"><span>${r.label}<small>${r.detail}</small></span><strong>+${won(r.amount)}</strong></div>`,
        )
        .join("")
    : `<div class="qs-row"><span>선택한 추가 공정 없음</span><strong>0 원</strong></div>`
}
${
  q.factor.amount
    ? `<h4>3. 건물 유형 계수</h4><div class="qs-row"><span>${q.factor.label}<small>${q.factor.detail}</small></span><strong>+${won(q.factor.amount)}</strong></div>`
    : ""
}
<div class="qs-total"><span>예상 총 견적</span><strong>${won(q.total)}</strong></div>
<p class="qs-foot">※ 샷시·확장·단열·배관 상태에 따른 추가 공정은 현장 실측 후 별도 안내됩니다.<br>집고치는삼촌 · 부산 동래구 명안로71번길 3 1층 · 0507-1357-1254</p>
</div>
<div class="qs-actions">${B("print-quote", "PDF 저장 / 인쇄", "file-text", "dark action")}${B("save-png", "견적서 이미지(PNG) 저장", "image", "action")}${B("copy-quote", "카톡 공유용 텍스트 복사", "", "wide")}</div>`;
  show("상세 예상 견적서", sheet, true);
}

function saveQuotePng() {
  const q = quoteData();
  const m = q.meta;
  const dateStr = new Date().toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
  const catRows = q.rows.filter((r) => r.key !== "extras");
  const all = [
    ...catRows.map((r) => ({ label: r.label, detail: r.detail, amount: won(r.amount) })),
    ...q.extraRows.map((r) => ({ label: r.label, detail: r.detail, amount: "+" + won(r.amount) })),
  ];
  const factorRows = q.factor.amount
    ? [{ label: q.factor.label, detail: q.factor.detail, amount: "+" + won(q.factor.amount) }]
    : [];
  const rowsH = (all.length + factorRows.length) * 76;
  const H = Math.max(1754, 780 + rowsH + 220);
  const c = document.createElement("canvas");
  c.width = 1240;
  c.height = H;
  const ctx = c.getContext("2d");
  const W = 1096;
  const L = 72;
  const cut = (text, max) => (text.length > max ? text.slice(0, max - 1) + "…" : text);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, c.width, H);
  ctx.fillStyle = "#25263b";
  ctx.fillRect(0, 0, 1240, 186);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 44px sans-serif";
  ctx.fillText("집고치는삼촌 · 상세 예상 견적서", L, 86);
  ctx.font = "24px sans-serif";
  ctx.fillStyle = "#d9daf3";
  ctx.fillText("엉클디자인by집고치는삼촌 | 부산 동래구 명안로71번길 3 1층 | 0507-1357-1254", L, 140);

  let y = 250;
  ctx.fillStyle = "#202039";
  ctx.font = "bold 30px sans-serif";
  ctx.fillText(`${m.building} ${m.area}평 (${m.m2}㎡) · ${m.grade} · ${scopeLabel(m.scope)}`, L, y);
  ctx.font = "22px sans-serif";
  ctx.fillStyle = "#595960";
  ctx.textAlign = "right";
  ctx.fillText(`발행일 ${dateStr}`, L + W, y);
  ctx.textAlign = "left";
  y += 40;
  ctx.fillText(`방 ${m.rooms}개 / 욕실 ${m.baths}개 · ${styles[state.style]} 스타일`, L, y);

  y += 30;
  ctx.fillStyle = "#fff5df";
  ctx.fillRect(L, y, W, 92);
  ctx.fillStyle = "#d88b23";
  ctx.fillRect(L, y, 8, 92);
  ctx.fillStyle = "#753c05";
  ctx.font = "bold 21px sans-serif";
  ctx.fillText("※ 본 견적은 표준 단가 기준 예상치이며, 현장 상태(철거 범위·단열·배관·샷시 등)에 따라", L + 26, y + 38);
  ctx.fillText("달라질 수 있으므로 정확한 금액은 방문 실측 및 상담이 필요합니다.", L + 26, y + 70);
  y += 92;

  const section = (title) => {
    y += 62;
    ctx.fillStyle = "#25263b";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText(title, L, y);
    y += 14;
    ctx.fillRect(L, y, W, 3);
  };
  const row = (label, detail, amount) => {
    y += 44;
    ctx.fillStyle = "#202039";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(cut(label, 34), L, y);
    ctx.textAlign = "right";
    ctx.fillText(amount, L + W, y);
    ctx.textAlign = "left";
    if (detail) {
      y += 26;
      ctx.fillStyle = "#6a6a76";
      ctx.font = "19px sans-serif";
      ctx.fillText(cut(detail, 62), L, y);
    }
    y += 8;
    ctx.fillStyle = "#ececf2";
    ctx.fillRect(L, y, W, 1);
  };

  y += 26;
  section("1. 공정별 내역");
  catRows.forEach((r) => row(r.label, r.detail, won(r.amount)));
  section("2. 추가 공정");
  if (q.extraRows.length) {
    q.extraRows.forEach((r) => row(r.label, r.detail, "+" + won(r.amount)));
  } else {
    row("선택한 추가 공정 없음", "", "0 원");
  }
  if (factorRows.length) {
    section("3. 건물 유형 계수");
    factorRows.forEach((r) => row(r.label, r.detail, r.amount));
  }

  y += 74;
  ctx.fillStyle = "#f5f5fe";
  ctx.fillRect(L, y - 48, W, 86);
  ctx.fillStyle = "#25263b";
  ctx.font = "bold 34px sans-serif";
  ctx.fillText("예상 총 견적", L + 22, y + 10);
  ctx.textAlign = "right";
  ctx.fillText(won(q.total), L + W - 22, y + 10);
  ctx.textAlign = "left";

  ctx.fillStyle = "#666672";
  ctx.font = "20px sans-serif";
  ctx.fillText("※ 샷시·확장·단열·배관 상태에 따른 추가 공정은 현장 실측 후 별도 안내됩니다.", L, H - 96);
  ctx.fillText("상담 문의 0507-1357-1254 | blog.naver.com/ffffixus | 인스타 @design_by_uncle", L, H - 58);

  const a = document.createElement("a");
  a.href = c.toDataURL("image/png");
  a.download = `집고치는삼촌_견적서_${m.building}_${m.area}평_${m.grade}.png`;
  a.click();
}

function copyQuoteText() {
  const txt = summaryText(quoteData());
  const done = () =>
    alert("견적 요약이 복사되었습니다. 카카오톡 등에 붙여넣기 해 주세요.");
  if (navigator.clipboard?.writeText)
    navigator.clipboard.writeText(txt).then(done, () => alert(txt));
  else alert(txt);
}

function consult() {
  const q = quoteData();
  if (import.meta.env.VITE_GITHUB_PAGES === "true") {
    return show(
      "시공 상담 신청",
      `${notice}<h4>${metaLine(q.meta)}<br>${won(q.total)}</h4>
<p>전화 또는 네이버 예약/문의로 신청해 주세요. 선택한 견적은 자동 전송되지 않으니 상세 견적서를 저장해 상담 시 함께 보내 주시면 정확합니다.</p>
${B("download", "상세 견적서 다운로드", "file-text", "action")}
<br>${contact}`,
    );
  }
  show(
    "시공 상담 신청",
    `${notice}${contact}<p>전국 시공 가능 · 주요 시공 지역 부산</p><h4>${metaLine(q.meta)}<br>${won(q.total)}</h4><form>성함<input required name="name" pattern=".*\\S.*" maxlength="40">휴대폰 번호<input required type="tel" name="phone" placeholder="010-1234-5678" pattern="01[016789]-?[0-9]{3,4}-?[0-9]{4}">시공 지역<input name="city" required pattern=".*\\S.*" maxlength="60" placeholder="부산 해운대구">상담 내용 (선택)<textarea name="message" maxlength="1000"></textarea><small>집고치는삼촌은 상담을 위해 입력 정보와 견적을 90일간 보관합니다. 동의를 거부하면 접수할 수 없습니다.</small><label><input required type="checkbox" name="agree">개인정보 수집 및 이용에 동의합니다.</label><button class="dark action">상담 신청하기</button><output></output></form>`,
  );
  $("form").onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    form.querySelector("button").disabled = true;
    try {
      const data = Object.fromEntries(new FormData(form));
      data.phone = data.phone.replaceAll("-", "");
      const r = await fetch("/api/consult", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...state, m2: q.meta.m2, ...data }),
      });
      if (!r.ok) throw Error();
      const result = await r.json();
      if (form.isConnected && modal.open)
        show(
          "상담 신청이 완료되었습니다",
          "<p>접수 번호 #" + result.id + "</p>" + B("close", "확인", "", "dark action"),
        );
    } catch {
      form.querySelector("output").textContent =
        "접수 실패 · 입력값을 확인하고 잠시 후 다시 시도해 주세요.";
      form.querySelector("button").disabled = false;
    }
  };
}

function menu() {
  show(
    "집고치는삼촌",
    '<div class="stack">' +
      B("scroll-calc", "견적 계산기") +
      B("scroll-cases", "시공 사례") +
      B("consult", "상담 신청") +
      B("download", "상세 견적서") +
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
      (saved
        ? B("load", saved.label || "저장한 프로젝트 불러오기", "", "wide")
        : ""),
  );
  $("[data-do=store]").onclick = () => {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({ state, label: `${state.building} ${state.area}평 · ${state.grade}` }),
      );
      show("저장 완료", "<p>내 프로젝트에서 다시 불러올 수 있습니다.</p>");
    } catch {
      alert("저장 공간이 부족합니다.");
    }
  };
  if (saved)
    $("[data-do=load]").onclick = () => {
      state = { ...state, ...saved.state };
      modal.close();
      render();
    };
}

document.onclick = (e) => {
  const el = e.target.closest("[data-do]");
  if (!el) return;
  const action = el.dataset.do;
  const num = +action.match(/-(\d+)$/)?.[1];
  if (action.startsWith("building-")) {
    state.building = buildings[num].key;
    return render();
  }
  if (action.startsWith("area-")) {
    state.area = +action.slice(5);
    return render();
  }
  if (action.startsWith("rooms-")) {
    state.rooms = num;
    return render();
  }
  if (action.startsWith("baths-")) {
    state.baths = num;
    return render();
  }
  if (action.startsWith("grade-")) {
    state.grade = grades[num].key;
    return render();
  }
  if (action.startsWith("style-")) {
    state.style = num;
    room = 0;
    render();
    if (modal.open) modal.close();
    return;
  }
  if (action.startsWith("proc-")) {
    const key = action.slice(5);
    state.processes = state.processes.includes(key)
      ? state.processes.filter((k) => k !== key)
      : [...state.processes, key];
    return render();
  }
  if (action.startsWith("extra-")) {
    const key = action.slice(6);
    const e = extras.find((x) => x.key === key);
    const on = state.extras.includes(key);
    state.extras = on
      ? state.extras.filter((k) => k !== key)
      : [...state.extras, key];
    if (e?.max) state.counts = { ...state.counts, [key]: on ? 0 : 1 };
    return render();
  }
  if (action.startsWith("count-")) {
    const [, key, dir] = action.match(/^count-(.+)-(up|down)$/) || [];
    const e = extras.find((x) => x.key === key);
    if (!e?.max) return;
    const next = countOf(e) + (dir === "up" ? 1 : -1);
    state.counts = { ...state.counts, [key]: Math.min(e.max, Math.max(1, next)) };
    return render();
  }
  if (action.startsWith("room-")) {
    room = num;
    return render();
  }
  switch (action) {
    case "close":
      return modal.close();
    case "home":
      modal.close();
      return window.scrollTo({ top: 0, behavior: "smooth" });
    case "scroll-calc":
      modal.close();
      return $("#calc")?.scrollIntoView({ behavior: "smooth", block: "start" });
    case "scroll-cases":
      modal.close();
      return $("#cases")?.scrollIntoView({ behavior: "smooth", block: "start" });
    case "scroll-estimate":
      return $("#estimate")?.scrollIntoView({ behavior: "smooth", block: "start" });
    case "scope-full":
      state.scope = "full";
      return render();
    case "scope-partial":
      state.scope = "partial";
      if (!state.processes.length) state.processes = ["paper", "floor"];
      return render();
    case "menu":
      return menu();
    case "zoom":
      return show(
        roomNames[room],
        '<div style="overflow:hidden">' +
          photo(room) +
          "</div><p>" +
          `${styles[state.style]} · ${metaLine(quoteData().meta)}` +
          "</p>",
        true,
      );
    case "rooms":
      return show(
        "공간별 보기",
        '<div class="grid">' +
          roomNames.map((r, j) => B("room-" + j, photo(j) + r)).join("") +
          "</div>",
        true,
      );
    case "gallery":
      return show(
        "스타일 갤러리",
        '<div class="grid">' +
          styles.map((s, j) => B("style-" + j, photo(0, j) + s)).join("") +
          "</div>" +
          '<p>마음에 드는 스타일을 누르면 계산기에 적용됩니다.</p>',
        true,
      );
    case "compare": {
      const others = styles.map((s, j) => ({ s, j })).filter((x) => x.j !== state.style);
      show(
        "스타일 비교 (A/B)",
        `<select aria-label="비교할 스타일">${others
          .map((x) => '<option value="' + x.j + '">' + x.s + "</option>")
          .join("")}</select><div class="grid compare"></div>`,
        true,
      );
      const paintCompare = () => {
        const j = +$("select").value;
        $(".grid").innerHTML = [state.style, j]
          .map((k) => B("style-" + k, photo(0, k) + styles[k] + " 스타일"))
          .join("");
      };
      $("select").onchange = paintCompare;
      return paintCompare();
    }
    case "consult":
      return consult();
    case "download":
      return download();
    case "print-quote":
      return window.print();
    case "save-png":
      return saveQuotePng();
    case "copy-quote":
      return copyQuoteText();
    case "profile":
      return profile();
    case "logout":
      localStorage.removeItem("nickname");
      return render();
    case "save":
      return project();
  }
};

render();
