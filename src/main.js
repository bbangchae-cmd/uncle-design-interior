import "pretendard/dist/web/variable/pretendardvariable.css";
import "./style.css";
import {
  createIcons,
  House,
  Search,
  Upload,
  Check,
  LayoutGrid,
  Box,
  Columns2,
  FolderHeart,
  UserRound,
  Maximize,
  Image,
  Expand,
  CookingPot,
  Bath,
  Lightbulb,
  AirVent,
  Fan,
  DoorOpen,
  Sparkles,
  FileText,
  Headset,
  ChevronRight,
  X,
  Menu,
  Building2,
} from "lucide";
import { styles, extras, amounts, quote } from "./model";
const icons = {
  House,
  Search,
  Upload,
  Check,
  LayoutGrid,
  Box,
  Columns2,
  FolderHeart,
  UserRound,
  Maximize,
  Image,
  Expand,
  CookingPot,
  Bath,
  Lightbulb,
  AirVent,
  Fan,
  DoorOpen,
  Sparkles,
  FileText,
  Headset,
  ChevronRight,
  X,
  Menu,
  Building2,
};
const draw = () => createIcons({ icons });
const $ = (s) => document.querySelector(s),
  modal = $("dialog");
const I = (n) => (n ? '<i data-lucide="' + n + '"></i>' : "");
const B = (action, label, icon = "", cls = "") =>
  `<button type="button" class="${cls}" data-do="${action}">${I(icon)}${label}</button>`;
const esc = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const won = (n) => n.toLocaleString("ko-KR") + " 원";
const included = "기본 포함 · 주방·욕실·도배·마루·조명";
const contact = `<address class="contact"><strong>집고치는삼촌 (엉클디자인by집고치는삼촌)</strong>
<span>부산 동래구 명안로71번길 3 1층</span>
<a href="tel:050713571254">0507-1357-1254</a>
<a target="_blank" rel="noopener noreferrer" href="https://blog.naver.com/ffffixus">블로그</a>
<a target="_blank" rel="noopener noreferrer" href="https://www.instagram.com/design_by_uncle/">인스타그램</a>
<a target="_blank" rel="noopener noreferrer" href="https://form.naver.com/edit/y4AHhUPgDaGoO4SMDxHS3g">네이버 예약/문의</a></address>`;

// 실측 자료가 없는 단지는 예시 구획으로 표시한다.
function floorPlan() {
  if (plan) return plan;
  const layout = homes.find(([name]) => name === state.home)?.[2];
  if (!layout) return "./plan.svg";
  const [left, right, depth, reverse] = layout;
  const bottom = state.area < 30 ? 228 : 256;
  const split = 292 - right;
  const center = (left + split) / 2;
  const label = (x, y, text) =>
    `<text x="${reverse ? 300 - x : x}" y="${y}">${text}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">
  <g stroke="#242424" stroke-width="3" fill="#fffcf7" transform="${reverse ? "translate(300 0) scale(-1 1)" : ""}">
  <rect x="8" y="28" width="284" height="${bottom - 28}"/>
  <path fill="#f1f1ee" d="M8 ${bottom}h284v24H8Z M${left} 28V8H${split}v20Z"/>
  <path fill="none" d="M${left} 28V${depth - 16}m0 16H8M8 ${depth + 46}H${left}v-27m0 46V${bottom}M${split} 28V${depth - 16}m0 16H292M292 ${depth + 46}H${split}v-27m0 46V${bottom}"/>
  </g><g text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="bold">
  ${label(center, 75, "주방 / 식당")}${label(center, (depth + bottom) / 2, "거실")}
  ${label((left + 8) / 2, 66, "침실 2")}${label((left + 8) / 2, depth + 28, "욕실")}
  ${label((left + 8) / 2, (depth + 46 + bottom) / 2, "안방")}
  ${label(split + right / 2, 66, "침실 3")}${label(split + right / 2, depth + 28, "현관")}
  ${label(split + right / 2, (depth + 46 + bottom) / 2, state.area < 30 ? "수납실" : "드레스룸")}
  ${label(150, bottom + 17, "발코니")}${label(150, 297, state.area + "평 · 예시 평면도")}</g></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
const homes = [
  ["부산 해운대 아이파크", 39],
  ["부산 대연자이", 34],
  ["부산 명지 더샵", 25],
  ["서울 헬리오시티", 32],
  ["구미 옥계 현진에버빌", 39],
  ["부산 반여동 센텀롯데캐슬 2차", 34, [101, 75, 110, false], true],
  ["부산더샵파크시티", 34, [92, 87, 123, true], true],
  ["부산 안락뜨란채", 24, [86, 69, 100, false]],
  ["부산 해운대 센텀협성르네상스", 33, [95, 83, 117, false]],
  ["부산 온천동 삼정그린코아", 31, [90, 76, 104, true]],
  ["양산 물금 대방노블랜드 7차", 34, [107, 80, 115, true], true],
];
const rooms = ["거실", "주방 / 식당", "안방", "욕실"],
  symbols = [
    "expand",
    "cooking-pot",
    "bath",
    "lightbulb",
    "air-vent",
    "fan",
    "door-open",
  ];
let state = {
    home: homes[0][0],
    area: 39,
    style: 0,
    selected: [],
  },
  plan = "",
  room = 0,
  alternate = false;
const tones = [
  "none",
  "sepia(.32) saturate(1.4)",
  "sepia(.2) brightness(.94)",
  "grayscale(.75) brightness(.76)",
  "brightness(1.13)",
  "brightness(.72) contrast(1.2)",
];
const photo = (i, s = state.style) =>
  `<img alt="${styles[s]} ${rooms[i]}" src="./${i ? "r" + i : alternate && !s ? 6 : s}.webp" style="filter:${i ? tones[s] : "none"} brightness(${state.selected.includes(3) ? 1 : 0.91});transform:scaleX(${alternate && s ? -1 : 1}) scale(${1 + Math.max(0, 40 - state.area) * 0.004 + (state.selected.includes(0) ? 0 : 0.025)})">`;
const info = () => esc(state.home) + " " + state.area + "평";
const summary = () =>
  `${info()} · ${styles[state.style]} · ${state.selected.map((i) => extras[i]).join(", ") || "기본 구성"}`;
const rows = () =>
  quote(state)
    .lines.map(
      ([label, value]) =>
        `<div class="line">${I(symbols[extras.indexOf(label)] || "house")}${label}<strong>${won(value)}</strong></div>`,
    )
    .join("");
const nav = () =>
  B("home", "홈") +
  B("sim", "인테리어 시뮬레이션", "", "active") +
  B("estimate", "리모델링 견적") +
  B("service", "시공사 찾기") +
  B("gallery", "포트폴리오");
const notice = `<p class="notice">※ 본 견적은 표준 단가 기준 예상치이며, 현장 상태(철거 범위·단열·배관·샷시 등)에 따라 달라질 수 있으므로 정확한 금액은 방문 실측 및 상담이 필요합니다.</p>`;
const faq = [
  ["30평대 전체 공사는 얼마나 걸리나요?", "보통 착공부터 6~8주를 예상합니다. 철거 범위와 자재 수급, 관리사무소 공사 규정에 따라 일정이 달라질 수 있습니다."],
  ["평당 200만 원에 무엇이 포함되나요?", "기본 주방·욕실·도배·마루·조명이 포함됩니다. 주방·욕실·조명을 고급형으로 바꾸면 차액만 더합니다."],
  ["샷시와 시스템에어컨도 포함되나요?", "샷시는 실측 후 별도 견적을 드립니다. 시스템에어컨과 확장공사, 실링팬, 중문은 선택한 항목만 합산합니다. 단열·배관 등 추가 공정은 현장 확인이 필요합니다."],
  ["부산 외 지역도 시공 가능한가요?", "부산을 중심으로 전국 시공 상담이 가능합니다. 시공 지역과 희망 일정을 알려주시면 방문 가능일과 시공 일정을 확인해 드립니다."],
  ["A/S 보증 기간과 접수 방법은 어떻게 되나요?", "보증 기간과 무상 수리 범위는 공정과 자재에 따라 달라집니다. 계약 전 보증 조건을 확인해 주세요. 접수는 0507-1357-1254로 연락해 시공 주소와 증상을 알려주세요."],
  ["내 도면을 올리면 어떻게 활용되나요?", "도면은 이 기기에서만 표시되며 3D로 자동 변환되거나 상담 신청서에 첨부되지 않습니다. 면적을 입력하면 예상 금액을 확인할 수 있습니다. 상담 시 도면을 별도로 공유해 주시면 구조가 비슷한 실제 시공 사례와 맞춤 가견적을 안내해 드립니다."],
];
const questions = document.createElement("section");
questions.className = "faq";
questions.innerHTML = "<h2>자주 묻는 질문</h2>" + faq.map(([q,a])=>`<details name="faq"><summary>${q}</summary><p>${a}</p></details>`).join("");
function render() {
  const { area, style, selected } = state;
  const total = won(quote(state).total);
  const materials = [
    [
      "벽지",
      [
        "LX 디아망 화이트",
        "웜 아이보리",
        "샌드 베이지",
        "스톤 그레이",
        "밀크 화이트",
        "실크 토프",
      ][style],
    ],
    [
      "바닥",
      [
        "한솔 강마루 오크",
        "내추럴 오크",
        "베이지 타일",
        "그레이 타일",
        "애쉬 원목",
        "월넛 원목",
      ][style],
    ],
    ["주방", selected.includes(1) ? "인조대리석 상판" : "무광 도어"],
    ["욕실", selected.includes(2) ? "포세린 타일 (2개소)" : "기본 세라믹 타일"],
    ["조명", selected.includes(3) ? "간접조명 + 다운라이트" : "기본 LED 조명"],
    ...selected
      .filter((i) => i === 0 || i >= 4)
      .map((i) => [
        extras[i],
        [
          "거실 · 주방",
          "",
          "",
          "",
          "거실 · 안방 (2대)",
          "거실 1대",
          "현관 3연동",
        ][i],
      ]),
  ];
  $("#app").innerHTML =
    `<header>${B("home", "집고치는삼촌", "house", "brand")}<span>전국 시공 · 부산 중심</span><nav>${nav()}</nav>${B("save", "내 프로젝트", "folder-heart", "project")}${B("profile", esc(localStorage.nickname || "로그인"), "user-round", "profile")}${B("menu", "메뉴", "menu", "mobile")}</header>
<main><aside><h3><b>1</b> 평면도 선택 <em>${I("check")}</em></h3>
${B("search", "아파트 검색으로 찾기", "search", "wide")}<input hidden type=file accept="image/png,image/jpeg,image/webp">
<div class="apt"><img src="./apt.webp"><div><strong>${esc(state.home)}</strong><p>${area}평 (${Math.round(area * 3.3058)}㎡) · ${plan ? "직접 등록" : "예시 도면"}</p></div>${B("search", "변경")}</div>
<button class="plan" data-do="plan"><img alt="평면도 확대" src="${floorPlan()}" style="transform:scale(${!plan && area < 34 ? 0.9 : 1})"></button>
<div class="planInfo"><strong>${info()}</strong><br>${plan?"직접 올린 도면 · 구조는 상담 시 확인":"예시 구조 · 방 3개 · 거실 · 주방"}${B("upload","내 도면 직접 올리기","upload","active")}<small>JPG · PNG · WebP | 상담 시 별도 공유</small></div>
<h3><b>2</b> 인테리어 스타일 선택</h3><div class="styles">${styles.map((name, i) => B("style" + i, `<img src="./${i}.webp">${name}${style === i ? "<em>" + I("check") + "</em>" : ""}`, "", style === i ? "chosen" : "")).join("")}</div>
<h3><b>3</b> 옵션 선택 <small>(고급형은 차액만 추가)</small></h3><div class="options">${extras
      .slice(0, 4)
      .map((name, i) =>
        B("opt" + i, `${name}<small>+${amounts[i]}만 원</small>`, symbols[i], selected.includes(i) ? "chosen" : ""),
      )
      .join("")}</div>
<div class="checks">${extras
      .slice(4)
      .map(
        (name, i) =>
          `<label><input type=checkbox data-do="opt${i + 4}" ${selected.includes(i + 4) ? "checked" : ""}><span>${name}<br><small>+${amounts[i+4]}만 원</small></span></label>`,
      )
      .join(
        "",
      )}</div>${B("generate", "실사 인테리어 생성하기", "sparkles", "dark action")}</aside>
<section id="sim"><div class="title"><div><h2>인테리어 시뮬레이션 결과</h2><p>선택한 평면도와 스타일로 완성한 우리집 리모델링 예시입니다.</p></div><div class="tabs">${B("rooms", "공간별 보기", "layout-grid", "active")}${B("tour", "3D 투어 (베타)", "box")}${B("compare", "비교 보기 (A/B)", "columns-2")}</div></div>
<div class="hero">${photo(room)}${selected.includes(5) && !room ? '<i class="fan">' + I("fan") + "</i>" : ""}<span>${rooms[room]}</span><div>${B("gallery", "<u>갤러리</u>", "image")}${B("zoom", "<u>확대</u>", "maximize")}</div></div>
<div class="thumbs">${rooms.map((name, i) => (room === i ? "" : B("room" + i, photo(i) + "<span>" + name + "</span>"))).join("")}</div>
<div class="others"><h3>다른 스타일도 비교해보세요</h3><div class="thumbs">${styles
      .map((name, i) =>
        i === style
          ? ""
          : B("style" + i, `<img src="./${i}.webp"><span>${name} 스타일</span>`),
      )
      .filter(Boolean)
      .slice(0, 3)
      .join("")}</div></div></section>
<article id="estimate"><section><h2>예상 리모델링 견적</h2><p>평당 200만 원 · 스타일 추가금 없음<br>${included}</p><h4>${info()} (${Math.round(area * 3.3058)}㎡)</h4>${rows()}<div class="total" aria-live="polite">예상 총 견적<strong>${total}</strong></div>${notice}</section>
<section><h3>적용된 자재/옵션 정보</h3>${materials.map(([key, val], i) => B("material", `<span class="sample s${i}" style="filter:${tones[style]}"></span><strong>${key}</strong>${val}${I("chevron-right")}`, "", "material")).join("")}</section>
<footer>${B("download", "상세 견적서 다운로드", "file-text", "dark action")}${B("consult", "시공 상담 신청하기", "headset", "action")}</footer></article></main><footer class="company">${contact}</footer><div class="bar">${B("estimate", `<small>예상 총 견적</small><strong>${total}</strong>`)}${B("consult", "상담 신청", "", "dark")}</div>`;
  $(".company").before(questions);
  draw();
  $("input[type=file]").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const bitmap = await createImageBitmap(f);
      const c = document.createElement("canvas");
      const ratio = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
      c.width = bitmap.width * ratio;
      c.height = bitmap.height * ratio;
      c.getContext("2d").drawImage(bitmap, 0, 0, c.width, c.height);
      edit(c.toDataURL("image/webp", 0.8));
    } catch {
      alert("이미지 파일을 확인해 주세요.");
    }
  };
}
function show(title, body, large = false) {
  modal.className = large ? "large" : "";
  modal.innerHTML =
    B("close", "", "x", "close") + "<h2>" + title + "</h2>" + body;
  draw();
  modal.showModal();
  modal.scrollTop = 0;
}
function edit(image) {
  show(
    image ? "업로드한 평면도" : "아파트 검색 및 직접 입력",
    `${image ? '<img class="preview" src="' + image + '">' : '<input id="query" placeholder="지역이나 아파트 이름 검색"><div id="list" style="max-height:32vh;overflow:auto"></div><p>단지와 면적은 예시입니다. 전국 어디든 직접 입력하세요.</p>'}
<form>아파트 또는 주소<input required maxlength="70" name="home" value="${image ? "내 평면도" : esc(state.home)}">면적 (평)<input required type="number" name="area" value="${state.area}" min="1" max="500"><button class="dark action">평면도 적용</button></form>`,
  );
  if (!image) {
    const search = () => {
      const term = $("#query").value.trim();
      const compact = term.replace(/\s/g, "");
      const list = $("#list");
      list.innerHTML = homes
        .map(([name, a, , sample], i) =>
          (name + a + "평").replaceAll(" ", "").includes(compact)
            ? B(
                "apt" + i,
                name + (sample ? " · 예시 " : " · ") + a + "평",
                "building-2",
                "wide",
              )
            : "",
        )
        .join("");
      const fields = $("form").elements;
      if (!term) {
        fields.home.value = state.home;
        fields.area.value = state.area;
        return;
      }
      const size = term.match(/(\d+)\s*평$/);
      fields.home.value = term.replace(/\d+\s*평$/, "").trim();
      fields.area.value = size?.[1] || "";
      if (!list.childElementCount) {
        list.textContent = "등록된 단지가 없습니다. 아래에서 단지명과 평형을 확인해 주세요. 기본 예시 도면이 표시됩니다.";
      }
    };
    $("#query").maxLength = 70;
    $("#query").oninput = search;
    search();
  }
  $("form").onsubmit = (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    if (!data.get("home").trim()) return;
    state.home = data.get("home").trim();
    state.area = +data.get("area");
    plan = image;
    alternate = false;
    room = 0;
    refresh();
  };
}
function refresh() {
  modal.close();
  render();
}
function consult() {
  if (import.meta.env.VITE_GITHUB_PAGES === "true") {
    return show(
      "시공 상담 신청",
      `${notice}<h4>${summary()}<br>${won(quote(state).total)}</h4>
      <p>전화 또는 네이버 예약/문의로 신청해 주세요. 선택한 견적은 자동 전송되지 않으니 다운로드한 견적서를 상담 시 공유해 주세요.</p>
      ${B("download", "상세 견적서 다운로드", "file-text", "action")}
      <br>${contact}`,
    );
  }
  show(
    "시공 상담 신청",
    `${notice}${contact}<p>전국 시공 가능 · 주요 시공 지역 부산</p><h4>${summary()}<br>${won(quote(state).total)}</h4><form>성함<input required name="name" pattern=".*\\S.*" maxlength="40">휴대폰 번호<input required type="tel" name="phone" placeholder="010-1234-5678" pattern="01[016789]-?[0-9]{3,4}-?[0-9]{4}">시공 지역<input name="city" required pattern=".*\\S.*" maxlength="60" placeholder="부산 해운대구">상담 내용 (선택)<textarea name="message" maxlength="1000"></textarea><small>집고치는삼촌은 상담을 위해 입력 정보와 견적을 90일간 보관합니다. 동의를 거부하면 접수할 수 없습니다.</small><label><input required type="checkbox" name="agree">개인정보 수집 및 이용에 동의합니다.</label><button class="dark action">상담 신청하기</button><output></output></form>`,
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
        body: JSON.stringify({ ...state, ...data }),
      });
      if (!r.ok) throw Error();
      const result = await r.json();
      if (form.isConnected && modal.open)
        show(
          "상담 신청이 완료되었습니다",
          "<p>접수 번호 #" +
            result.id +
            "</p>" +
            B("close", "확인", "", "dark action"),
        );
    } catch {
      form.querySelector("output").textContent =
        "접수 실패 · 입력값을 확인하고 잠시 후 다시 시도해 주세요.";
      form.querySelector("button").disabled = false;
    }
  };
}
function download() {
  const {lines,total}=quote(state);
  const [[,base],...options]=lines;
  const doc = `<!doctype html><html lang="ko"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>집고치는삼촌 상세 견적서</title><style>
@page{size:A4;margin:15mm}
body{max-width:720px;margin:24px auto;padding:0 16px;color:#202039;font:14px/1.55 sans-serif;overflow-wrap:anywhere}
h1{font-size:24px;margin:0}h2{font-size:16px;border-bottom:2px solid;padding-bottom:5px;margin:16px 0 4px}
address{font-style:normal}address>*{display:inline-block;margin-right:12px}a{color:inherit}
div{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid #ddd;padding:6px 0;break-inside:avoid}
strong{white-space:nowrap}ul{padding:0;list-style:none;margin:6px 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}
.total{font-size:19px;font-weight:bold;border-top:2px solid;margin-top:12px}
.notice{padding:10px;border:1px solid #ae681d;color:#763a00;font-weight:bold;break-inside:avoid}
@media print{body{margin:0;padding:0;font-size:12px}button{display:none}}
</style><body>
<h1>집고치는삼촌 · 상세 예상 견적서</h1>${contact}
<p>${new Date().toLocaleDateString("ko-KR",{timeZone:"Asia/Seoul"})} 발행 · ${info()} · ${styles[state.style]}</p>
${notice}
<h2>기본 전체 리모델링</h2>
<div>${state.area}평 × 2,000,000원<strong>${won(base)}</strong></div>
<ul>${["주방 · 기본 주방 시공","욕실 · 기본 욕실 시공","도배 · 기본 벽지 마감","마루 · 기본 바닥 시공","조명 · 기본 LED 설치"].map(item=>"<li>"+item+"</li>").join("")}</ul>
<h2>선택 옵션 및 고급형 차액</h2>
${options.map(([name,price])=>`<div>${name}<strong>+${won(price)}</strong></div>`).join("")||"<p>추가 선택 없음</p>"}
<div>추가 금액 소계<strong>${won(total-base)}</strong></div>
<div class="total">예상 총 견적<strong>${won(total)}</strong></div>
<p>샷시 교체는 별도 견적입니다. 고급형은 기본 공정과의 차액만 반영했습니다.</p>
<button onclick="window.print()">인쇄 / PDF 저장</button></body></html>`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([doc], { type: "text/html;charset=utf-8" }),
  );
  a.download = "집고치는삼촌_" + state.home.replace(/[^가-힣a-zA-Z0-9 -]/g, "_") + "_" + state.area + "평_견적서.html";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
document.onclick = (e) => {
  const el = e.target.closest("[data-do]");
  if (!el) return;
  const action = el.dataset.do,
    i = +action.match(/\d+$/)?.[0];
  if (action.startsWith("apt")) {
    const [name, a] = homes[i];
    $("form").elements.home.value = name;
    $("form").elements.area.value = a;
    $("form").elements.area.focus();
    return;
  }
  if (action.startsWith("style")) {
    state.style = i;
    alternate = false;
    room = 0;
    return refresh();
  }
  if (action.startsWith("opt")) {
    state.selected = state.selected.includes(i)
      ? state.selected.filter((n) => n !== i)
      : [...state.selected, i];
    room = { 1: 1, 2: 3, 4: 2, 6: 1 }[i] || 0;
    refresh();
    return;
  }
  if (/^room\d/.test(action)) {
    room = i;
    return refresh();
  }
  switch (action) {
    case "close":
      return modal.close();
    case "home":
    case "sim":
    case "estimate":
      modal.close();
      return $(action === "home" ? "header" : "#" + action).scrollIntoView({
        behavior: "smooth",
      });
    case "menu":
      return show(
        "집고치는삼촌",
        '<div class="stack">' + nav() + B("profile", "로컬 로그인") + "</div>",
      );
    case "search":
      return edit("");
    case "upload":
      return $("input[type=file]").click();
    case "plan":
      return show(info(), '<img class="preview" src="' + floorPlan() + '">');
    case "generate":
      alternate = !alternate;
      room = 0;
      refresh();
    case "zoom":
      return show(
        rooms[room],
        '<div style="overflow:hidden">' +
          photo(room) +
          "</div>" +
          "<p>" +
          summary() +
          "</p>",
        true,
      );
    case "rooms":
      return show(
        "공간별 보기",
        '<div class="grid">' +
          rooms.map((r, j) => B("room" + j, photo(j) + r)).join("") +
          "</div>",
        true,
      );
    case "gallery":
      return show(
        "스타일 포트폴리오",
        contact +
          '<p>인테리어 시뮬레이션 예시</p><div class="grid">' +
          styles.map((s, j) => B("style" + j, photo(0, j) + s)).join("") +
          "</div>",
        true,
      );
    case "compare": {
      show(
        "스타일 비교 (A/B)",
        "<select>" +
          styles
            .map((s, j) =>
              j === state.style
                ? ""
                : '<option value="' + j + '">' + s + "</option>",
            )
            .join("") +
          '</select><div class="grid"></div>',
        true,
      );
      const compare = () =>
        ($(".grid").innerHTML = [state.style, +$("select").value]
          .map((j) =>
            B(
              "style" + j,
              photo(0, j) +
                styles[j] +
                " · " +
                won(quote({ ...state, style: j }).total),
            ),
          )
          .join(""));
      $("select").onchange = compare;
      return compare();
    }
    case "tour": {
      show(
        "3D 투어 (베타)",
        '<p>슬라이더를 움직여 공간별 예시 이미지를 둘러보세요.</p><div class="stage"><div>' +
          rooms
            .map(
              (r, j) =>
                '<figure style="transform:rotateY(' +
                j * 90 +
                'deg) translateZ(32cqw)">' +
                photo(j) +
                "<span>" +
                r +
                "</span></figure>",
            )
            .join("") +
          '</div></div><input type="range" min="0" max="360" value="0">',
        true,
      );
      $("dialog input").oninput = (e) =>
        ($(".stage div").style.transform =
          "translateZ(-32cqw) rotateY(-" + e.target.value + "deg)");
      return;
    }
    case "material":
      return show(
        el.querySelector("strong").textContent,
        "<p>" +
          styles[state.style] +
          " · " +
          el.innerText +
          "</p><p>현장 상담 시 색상과 모델을 확정합니다.</p>" +
          B("consult", "자재 상담 신청", "", "dark action"),
      );
    case "service":
      return show(
        "전국 시공 상담",
        "<h4>집고치는삼촌 · 부산 중심 전국 서비스</h4><p>시공 지역을 남겨주시면 담당 시공팀 배정을 요청할 수 있습니다.</p>" +
          B("consult", "시공 상담 신청", "", "dark action"),
      );
    case "consult":
      return consult();
    case "download":
      return download();
    case "profile":
      show(
        "이 기기에서 로그인",
        '<p>별명으로 이 브라우저의 프로젝트를 구분합니다. 비밀번호 보호나 기기 간 동기화는 제공되지 않습니다.</p><form><input required maxlength="8" placeholder="별명"><button class="dark action">로그인</button></form>' +
          B("logout", "로그아웃"),
      );
      $("form").onsubmit = (e) => {
        e.preventDefault();
        localStorage.nickname = $("form input").value.trim();
        refresh();
      };
      return;
    case "logout":
      localStorage.removeItem("nickname");
      return refresh();
    case "save": {
      const key = "project-" + (localStorage.nickname || ""),
        saved = JSON.parse(localStorage.getItem(key) || "null");
      show(
        "내 프로젝트",
        "<p>이 브라우저에 한 개의 프로젝트를 저장합니다.</p><h4>" +
          summary() +
          "</h4>" +
          B(
            "store",
            saved ? "현재 설정으로 덮어쓰기" : "현재 설정 저장",
            "",
            "dark action",
          ) +
          (saved
            ? B(
                "load",
                esc(saved.state.home) + " " + saved.state.area + "평 불러오기",
                "",
                "wide",
              )
            : ""),
      );
      $("[data-do=store]").onclick = () => {
        try {
          localStorage.setItem(key, JSON.stringify({ state, plan }));
          show("저장 완료", "<p>내 프로젝트에서 다시 불러올 수 있습니다.</p>");
        } catch {
          alert("저장 공간이 부족합니다.");
        }
      };
      if (saved)
        $("[data-do=load]").onclick = () => {
          state = saved.state;
          plan = saved.plan;
          room = 0;
          refresh();
        };
      return;
    }
  }
};
render();
