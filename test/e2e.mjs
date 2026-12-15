// 집고치는삼촌 — 전수 시나리오 검사 (모바일 390×844 · 데스크톱 1280×800)
// 로컬 dist 를 띄워 검사하고, BASE_URL 을 주면 그 주소(라이브)를 검사합니다.
//   node test/e2e.mjs
//   BASE_URL=https://uncle-design.pages.dev/ node test/e2e.mjs
import { chromium } from "playwright";
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { existsSync } from "node:fs";
import worker from "../worker/worker.js";

const ROOT = path.resolve(import.meta.dirname, "../dist");
const WORKER = "https://uncle-design-ai.bbangchae.workers.dev";
const ADMIN_PW = "0000";
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
};
const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, "http://x");
    // 호스팅(GitHub Pages·Cloudflare Pages)과 같게: 폴더 주소는 index.html, /admin 은 /admin/ 로 이동
    if (u.pathname === "/admin") {
      res.writeHead(308, { location: "/admin/" });
      return res.end();
    }
    const rel = decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname);
    const p = path.join(ROOT, /\/$/.test(rel) ? rel + "index.html" : rel);
    const buf = await readFile(p);
    res.writeHead(200, { "content-type": MIME[path.extname(p)] || "application/octet-stream" });
    res.end(buf);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
const live = process.env.BASE_URL || "";
let base = live;
if (!base) {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}/`;
}
console.log("BASE =", base);

const results = [];
const check = (name, ok, extra = "") => {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${extra ? " :: " + extra : ""}`);
};
const wonToNum = (s) => Number(String(s).replace(/[^\d]/g, "")) || 0;

const browser = await chromium.launch({
  executablePath: !existsSync(chromium.executablePath()) && existsSync("/usr/bin/chromium")
    ? "/usr/bin/chromium" : undefined,
});

// 로컬 테스트는 실제 Worker 핸들러를 격리된 KV로 실행해 운영 의뢰·설정을 건드리지 않습니다.
async function localWorker(ctx, kv = new Map(), onOverride = () => {}) {
  const env = { UNCLE_CONFIG: { get: (key) => kv.get(key), put: (key, value) => kv.set(key, value), delete: (key) => kv.delete(key) } };
  const dispatch = (url, init) => worker.fetch(new Request(url, init), env);
  await ctx.route(WORKER + "/**", async (route) => {
    const req = route.request();
    if (new URL(req.url()).pathname === "/api/overrides") onOverride(req.method());
    const headers = req.headers();
    let body = req.postDataBuffer();
    // Cloudflare can expose a zero-byte DELETE as a non-null ReadableStream.
    if (req.url() === WORKER + "/api/overrides" && req.method() === "DELETE" && !body?.length) {
      headers["content-length"] = "0";
      body = "";
    }
    const response = await dispatch(req.url(), {
      method: req.method(), headers, body,
    });
    await route.fulfill({
      status: response.status, headers: Object.fromEntries(response.headers),
      body: Buffer.from(await response.arrayBuffer()),
    });
  });
  return dispatch;
}

const sharedKV = new Map();
async function syncSuite() {
  const devices = [];
  const device = async () => {
    const ctx = await browser.newContext();
    devices.push(ctx);
    const calls = [];
    await localWorker(ctx, sharedKV, (method) => calls.push(method));
    const page = await ctx.newPage();
    await page.goto(base, { waitUntil: "networkidle" });
    check("고객 화면 조정 API 요청 없음", calls.length === 0 && !(await page.locator("[data-site-check]").count()));
    // 비로그인 손님: 상세 견적서를 열 수 있는 입구도, 창 안 조정 UI 도, 조정 요청도 없어야 합니다.
    check(
      "고객 화면에 견적서·조정 UI 없음",
      (await page.locator('[data-do="admin-sheet"], #quote-sheet, [data-amt], .sheetAdj, [data-sheet-adj], [data-line-price], [data-line-qty], [data-line-site-check]').count()) === 0,
    );
    await page.goto(base + "?admin=1");
    await page.fill("#adminPw", ADMIN_PW);
    await page.click("#adminLoginForm button[type=submit]");
    await page.waitForSelector(".dashboard #adjustments");
    return { page, calls };
  };
  // 창(dialog) 안에도 같은 [data-amt]·[data-total] 이 그려지므로 페이지(대시보드)로 범위를 좁힙니다.
  const field = (p) => p.locator(".dashboard [data-amt]").first();
  const amount = async (p) => Number(await field(p).inputValue());
  const total = async (p) => wonToNum(await p.locator(".dashboard .adminTotal [data-total]").innerText());
  const toggle = (p) => p.locator("#adjustments [data-site-check]").first();
  const reload = async (p) => {
    await p.goto(base + "?admin=1", { waitUntil: "networkidle" });
    await p.waitForSelector(".dashboard #adjustments");
  };
  const blue = async (row) => row.evaluate((el) => {
    const style = getComputedStyle(el);
    return style.backgroundColor === "rgb(239, 246, 255)" && style.color === "rgb(29, 78, 216)" &&
      el.innerText.includes("현장 확인 후");
  });
  try {
    const { page: a, calls } = await device();
    const before = await total(a);
    const value = await amount(a) + 1000000;
    await field(a).fill(String(value - 1));
    await field(a).fill(String(value));
    check("A 조정 총액", await total(a) === before + 1000000);
    await a.waitForTimeout(1100);
    check("연속 입력 PUT 한 번", calls.filter((m) => m === "PUT").length === 1);
    const { page: b, calls: bCalls } = await device();
    check("A → B 금액 및 합계", await amount(b) === value && await total(b) === await total(a));
    await field(b).fill(String(value + 1000000));
    await b.waitForTimeout(1100);
    await reload(a);
    check("B → A 금액 및 합계", await amount(a) === value + 1000000 && await total(a) === await total(b));
    await toggle(a).check();
    const row = a.locator(".admAmtRow").first();
    check("현장 확인 색상·금액 제외", await blue(row) && await total(a) === before + 1000000 - value &&
      (await a.locator("#adjustments").innerText()).includes("현장 확인 1개 공정 별도"));
    await a.click('[data-do="admin-sheet"]');
    const sheet = a.locator("#quote-sheet");
    const sheetToggle = sheet.locator("[data-site-check]").first();
    const sheetRow = sheet.locator("tr.siteChecked").first();
    check("견적서 현장 확인 공유", await sheetToggle.isChecked() && await blue(sheetRow));
    await a.emulateMedia({ media: "print" });
    check("인쇄 현장 확인 색상·문구", await blue(sheetRow) &&
      (await sheet.innerText()).includes("현장 확인 1개 공정 별도"));
    await a.emulateMedia({ media: "screen" });
    await a.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    a.once("dialog", (dialog) => dialog.accept());
    await a.click('[data-do="copy-quote"]');
    const summary = await a.evaluate(() => navigator.clipboard.readText());
    check("카톡 복사 현장 확인", summary.includes("🟦") && summary.includes("현장 확인 후") &&
      summary.includes("현장 확인 1개 공정 별도"));
    const download = a.waitForEvent("download");
    await a.click('[data-do="save-png"]');
    check("체크 포함 PNG 저장", (await download).suggestedFilename().endsWith(".png"));
    await a.waitForTimeout(1100);
    await reload(b);
    check("체크 A → B", await toggle(b).isChecked() && await total(b) === await total(a));
    await sheetToggle.uncheck();
    check("견적서 해제 시 조정값 복구", !(await toggle(a).isChecked()) && await amount(a) === value + 1000000);
    await a.keyboard.press("Escape");
    const resetResponse = a.waitForResponse((res) =>
      res.url() === WORKER + "/api/overrides" && res.request().method() === "DELETE");
    await a.click('[data-do="amt-reset"]');
    check("Content-Length 0 DELETE 초기화 응답 200", (await resetResponse).status() === 200);
    await a.waitForTimeout(800);
    const stored = () => JSON.parse(sharedKV.get("amount_overrides") || "{}");
    const reset = stored();
    check("초기화 DELETE 후 예약 PUT 없음", calls.at(-1) === "DELETE" && !!reset.updatedAt &&
      Object.keys(reset.overrides).length === 0 && reset.siteChecks.length === 0);
    const cache = (p) => p.evaluate(() => ({
      overrides: JSON.parse(localStorage.getItem("uncle-quote-amount-overrides")),
      siteChecks: JSON.parse(localStorage.getItem("uncle-quote-site-checks")),
    }));
    const stale = await cache(b);
    check("B에 옛 금액과 체크가 남아 있음", stale.overrides.demolition === value + 1000000 &&
      stale.siteChecks.includes("demolition"));
    const start = bCalls.length;
    await reload(b);
    await reload(a);
    check("B 재로그인 후 서버 초기화 유지", bCalls.slice(start).join() === "GET" &&
      JSON.stringify(stored()) === JSON.stringify(reset));
    for (const [name, page] of [["A", a], ["B", b]]) {
      const local = await cache(page);
      check(name + " 초기화 후 캐시·화면 원복", !Object.keys(local.overrides).length &&
        !local.siteChecks.length && !(await toggle(page).isChecked()) && await total(page) === before &&
        await page.locator(".dashboard [data-adj-count]").innerText() === "조정 없음");
    }
    await toggle(a).check();
    check("현장 확인만 표시", await a.locator(".dashboard [data-adj-count]").innerText() === "현장 확인 1개 공정");
    await field(a).fill(String(value));
    check("조정과 현장 확인 함께 표시", await a.locator(".dashboard [data-adj-count]").innerText() ===
      "1개 공정 조정 · 현장 확인 1개");
    // 상세 견적서 창 안에서 바꾼 값도 같은 서버 상태를 공유합니다.
    await a.click('[data-do="admin-sheet"]');
    await a.waitForSelector("dialog[open] [data-sheet-adj]", { timeout: 15000 });
    const dlgA = a.locator("dialog[open]");
    await dlgA.locator("[data-amt]").first().fill(String(value + 2000000));
    await a.waitForTimeout(1100);
    await a.keyboard.press("Escape");
    await a.waitForTimeout(300);
    await reload(b);
    check("창에서 바꾼 금액이 B 서버 상태에 반영",
      await amount(b) === value + 2000000 && await total(b) === await total(a),
      `${await amount(b)} / ${await total(b)} vs ${await total(a)}`);
    await a.click('[data-do="amt-reset"]');
    await a.waitForTimeout(800);

    // 별도 시나리오: 한 번도 저장되지 않은 KV와 기존 로컬 캐시
    sharedKV.delete("amount_overrides");
    await b.evaluate((old) => {
      localStorage.setItem("uncle-quote-amount-overrides", JSON.stringify(old.overrides));
      localStorage.setItem("uncle-quote-site-checks", JSON.stringify(old.siteChecks));
    }, stale);
    await reload(b);
    check("기존 로컬 금액과 체크 이전", stored().overrides?.demolition === value + 1000000 &&
      stored().siteChecks?.includes("demolition"));
    await b.route(WORKER + "/api/overrides", (route) => route.abort(), { times: 1 });
    await toggle(b).uncheck();
    await b.waitForTimeout(850);
    check("저장 실패 후 로컬 유지", !(await toggle(b).isChecked()) && stored().siteChecks.length === 1);
    await field(b).fill(String(value));
    await b.waitForTimeout(850);
    check("다음 편집으로 전체 재시도", stored().overrides.demolition === value && stored().siteChecks.length === 0);
  } finally {
    for (const ctx of devices) await ctx.close();
  }
}
/* ── 세부 품목 단가·수량 수정과 품목 단위 현장 확인 (관리자 상세 견적서) ──
 * 손님 화면 0건 → 품목 수정 → 소계·합계 재계산 → 서버 동기화 → 품질 확인(파란 줄·제외·
 * 인쇄/PNG/카톡) → 조정 전체 초기화까지 한 번에 검사합니다.
 */
async function lineSuite() {
  const devices = [];
  const kv = new Map();
  const open = async (role = "guest") => {
    const calls = [];
    const ctx = await browser.newContext();
    devices.push(ctx);
    await localWorker(ctx, kv, (method) => calls.push(method));
    const page = await ctx.newPage();
    await page.goto(base, { waitUntil: "networkidle" });
    if (role === "admin") {
      await page.goto(base + "?admin=1", { waitUntil: "networkidle" });
      if (!(await page.locator(".dashboard #adjustments").count())) {
        await page.fill("#adminPw", ADMIN_PW);
        await page.click("#adminLoginForm button[type=submit]");
      }
      await page.waitForSelector(".dashboard #adjustments");
    }
    return { page, calls };
  };
  const sheetOf = async (page) => {
    if (!(await page.locator("dialog[open] #quote-sheet").count())) {
      await page.click('[data-do="admin-sheet"]');
      await page.waitForSelector("dialog[open] #quote-sheet", { timeout: 15000 });
    }
    return page.locator("dialog[open]");
  };
  const money = async (loc) => wonToNum(await loc.innerText());
  const blue = (row) =>
    row.evaluate((el) => {
      const style = getComputedStyle(el);
      return (
        style.backgroundColor === "rgb(239, 246, 255)" &&
        style.color === "rgb(29, 78, 216)" &&
        el.innerText.includes("현장 확인 후")
      );
    });
  const KEY = "electric::2인치 다운라이트";
  const FEE = "electric::시공비";
  try {
    // 1) 손님 화면: 품목 입력칸·체크박스·조정 요청이 전혀 없습니다.
    const guest = await open();
    check(
      "손님 화면에 품목 단가·수량 입력칸 없음",
      (await guest.page.locator("[data-line-price], [data-line-qty], [data-line-site-check]").count()) === 0,
    );
    check("손님 화면 품목 조정 API 요청 0건", guest.calls.length === 0, guest.calls.join());

    // 2) 관리자 A: 상세 견적서에서 품목 수량을 바꾸면 그 줄·소계·합계가 바로 다시 계산됩니다.
    const { page: a, calls: aCalls } = await open("admin");
    const baseTotal = await money(a.locator(".dashboard .adminTotal [data-total]"));
    const dlg = await sheetOf(a);
    const priceIn = dlg.locator(`[data-line-price="${KEY}"]`);
    const qtyIn = dlg.locator(`[data-line-qty="${KEY}"]`);
    check(
      "품목 단가·수량이 입력칸으로 열린다",
      (await priceIn.count()) === 1 && (await qtyIn.count()) === 1 &&
        (await priceIn.inputValue()) === "6000" && (await qtyIn.inputValue()) === "72",
    );
    const before = {
      total: await money(dlg.locator("[data-sheet-grand]")),
      group: await money(dlg.locator('[data-grp-amt="electric"]').first()),
      line: await money(dlg.locator(`[data-line-amount="${KEY}"]`)),
    };
    check("견적서 합계가 대시보드 합계와 같다", before.total === baseTotal, `${before.total}/${baseTotal}`);
    await qtyIn.fill("20");
    await a.waitForTimeout(250);
    check("품목 수량 수정 → 그 줄 금액 재계산", (await money(dlg.locator(`[data-line-amount="${KEY}"]`))) === 120000);
    check(
      "품목 수정 → 공정 소계·집계표 재계산",
      (await money(dlg.locator('[data-grp-amt="electric"]').first())) === before.group - before.line + 120000 &&
        (await money(dlg.locator('[data-grp-amt="electric"]').last())) === before.group - before.line + 120000,
    );
    check(
      "품목 수정 → 합계금액·한글 금액 재계산",
      (await money(dlg.locator("[data-sheet-grand]"))) === before.total - before.line + 120000 &&
        (await dlg.locator("[data-sheet-korean]").innerText()).includes("원"),
    );
    check(
      "품목 수정 → 세밀조정 14공정 칸·6묶음·대시보드 합계 반영",
      Number(await dlg.locator('[data-amt="electric"]').inputValue()) === before.group - before.line + 120000 &&
        (await money(a.locator(".dashboard .adminTotal [data-total]"))) === before.total - before.line + 120000,
    );
    await a.keyboard.press("Tab");
    await a.waitForTimeout(1200);
    const stored = () => JSON.parse(kv.get("amount_overrides") || "{}");
    check(
      "품목 수정이 서버(KV)에 저장된다",
      stored().lineOverrides?.[KEY]?.qty === 20 && stored().lineOverrides?.[KEY]?.price === 6000,
      JSON.stringify(stored().lineOverrides),
    );

    // 3) 관리자 B(다른 기기): 같은 품목 수정과 금액이 그대로 보입니다.
    const { page: b } = await open("admin");
    const dlgB = await sheetOf(b);
    check(
      "다른 기기에 품목 수정 반영",
      (await dlgB.locator(`[data-line-qty="${KEY}"]`).inputValue()) === "20" &&
        (await money(dlgB.locator("[data-sheet-grand]"))) === before.total - before.line + 120000,
    );

    // 4) 품목 현장 확인: 그 줄만 파랗게, 금액은 소계·합계에서 빠집니다.
    const feeAmount = await money(dlg.locator(`[data-line-amount="${FEE}"]`));
    const totalNoFee = before.total - before.line + 120000 - feeAmount;
    await dlg.locator(`[data-line-site-check="${FEE}"]`).check();
    await a.waitForTimeout(350);
    const feeRow = dlg.locator("tr.siteChecked").filter({ hasText: "시공비" }).first();
    check("품목 현장 확인 → 그 줄만 파란 배경·파란 글자·'현장 확인 후'", await blue(feeRow));
    check(
      "품목 현장 확인 → 같은 공정 다른 품목은 그대로, 소계·합계에서만 제외",
      (await money(dlg.locator('[data-grp-amt="electric"]').first())) === before.group - before.line + 120000 - feeAmount &&
        (await money(dlg.locator("[data-sheet-grand]"))) === totalNoFee &&
        (await dlg.locator(`[data-line-amount="${KEY}"]`).innerText()).includes("120,000"),
    );
    check(
      "품목 현장 확인 안내 문구·개수",
      (await dlg.locator("[data-site-note]").first().innerText()).includes("현장 확인 1개 품목 별도") &&
        (await a.locator(".dashboard [data-adj-count]").innerText()).includes("현장 확인 1개"),
    );
    check(
      "품목 현장 확인 → 대시보드 합계·14공정 칸도 제외 반영",
      (await money(a.locator(".dashboard .adminTotal [data-total]"))) === totalNoFee &&
        Number(await a.locator('.dashboard [data-amt="electric"]').first().inputValue()) ===
          before.group - before.line + 120000 - feeAmount,
    );

    // 5) 인쇄: 입력칸·체크박스 없이 숫자 텍스트와 파란 줄만 찍힙니다.
    await a.emulateMedia({ media: "print" });
    check(
      "인쇄 → 입력칸 대신 숫자 텍스트",
      !(await dlg.locator(`[data-line-price="${KEY}"]`).isVisible()) &&
        (await dlg.locator(`[data-line-price-text="${KEY}"]`).isVisible()),
    );
    check("인쇄 → 현장 확인 체크박스 숨김", !(await dlg.locator(`[data-line-site-check="${FEE}"]`).isVisible()));
    check("인쇄 → 현장 확인 파란 줄·'현장 확인 후' 유지", await blue(feeRow));
    await a.emulateMedia({ media: "screen" });

    // 6) 카톡 공유 텍스트·PNG 저장에도 품목 현장 확인이 그대로 들어갑니다.
    await a.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    a.once("dialog", (dialog) => dialog.accept());
    await a.click('[data-do="copy-quote"]');
    const summary = await a.evaluate(() => navigator.clipboard.readText());
    check(
      "카톡 복사 → 품목 현장 확인 표기·제외된 합계",
      summary.includes("› 시공비: 현장 확인 후") &&
        summary.includes("현장 확인 1개 품목 별도") &&
        summary.includes(`₩${totalNoFee.toLocaleString("ko-KR")}`),
      summary.slice(0, 200),
    );
    const png = a.waitForEvent("download");
    await a.click('[data-do="save-png"]');
    check("품목 현장 확인 PNG 저장", (await png).suggestedFilename().endsWith(".png"));

    // 7) 다른 기기(B)에도 품목 현장 확인이 동기화됩니다(?admin=1 은 로그인 뒤 주소에서지므로 다시 열어 들어갑니다).
    await b.waitForTimeout(200);
    await b.goto(base + "?admin=1", { waitUntil: "networkidle" });
    await b.waitForSelector(".dashboard #adjustments");
    const dlgB2 = await sheetOf(b);
    check(
      "품목 현장 확인 → 다른 기기 동기화",
      (await dlgB2.locator(`[data-line-site-check="${FEE}"]`).isChecked()) &&
        (await money(dlgB2.locator("[data-sheet-grand]"))) === totalNoFee,
    );

    // 8) 조정 전체 초기화: 품목 수정·현장 확인이 서버·기기·화면에서 한 번에 원복됩니다.
    await b.keyboard.press("Escape");
    await a.keyboard.press("Escape");
    await a.waitForTimeout(300);
    const resetResponse = a.waitForResponse(
      (res) => res.url() === WORKER + "/api/overrides" && res.request().method() === "DELETE",
    );
    await a.locator('.dashboard [data-do="amt-reset"]').first().click();
    check("초기화 DELETE 응답 200", (await resetResponse).status() === 200);
    await a.waitForTimeout(900);
    check(
      "초기화 → 서버의 품목 수정·현장 확인 0건",
      Object.keys(stored().lineOverrides || {}).length === 0 && (stored().lineSiteChecks || []).length === 0,
      JSON.stringify(stored().lineOverrides),
    );
    check(
      "초기화 → 이 기기 캐시·화면·합계 원복",
      (await a.evaluate(() => localStorage.getItem("uncle-quote-line-overrides"))) === "{}" &&
        (await a.evaluate(() => localStorage.getItem("uncle-quote-line-site-checks"))) === "[]" &&
        (await money(a.locator(".dashboard .adminTotal [data-total]"))) === baseTotal &&
        (await a.locator(".dashboard [data-adj-count]").innerText()) === "조정 없음",
    );
    const dlgA2 = await sheetOf(a);
    check(
      "초기화 후 견적서도 원래 단가로 돌아온다",
      (await dlgA2.locator(`[data-line-qty="${KEY}"]`).inputValue()) === "72" &&
        !(await dlgA2.locator(`[data-line-site-check="${FEE}"]`).isChecked()) &&
        (await aCalls.filter((m) => m === "PUT" || m === "DELETE").at(-1)) === "DELETE",
    );
    check("초기화 후 조정 저장 PUT 재전송 없음", aCalls.at(-1) === "DELETE", aCalls.join());
  } finally {
    for (const ctx of devices) await ctx.close();
  }
}
if (!live) await syncSuite();
if (!live) await lineSuite();

async function suite(label, viewport) {
  const mobile = viewport.width < 500;
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: mobile ? 2 : 1,
    isMobile: mobile,
    hasTouch: mobile,
  });
  const dispatch = live ? null : await localWorker(ctx);
  const page = await ctx.newPage();
  const errors = [];
  const bad = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => m.type() === "error" && errors.push("console: " + m.text()));
  page.on("response", (r) => {
    if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`);
  });
  // 의뢰 카드 견적서 창에서 고친 값이 서버(/api/overrides)로 가는지 보려고 요청을 세어 둡니다.
  const ovCalls = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/overrides")) ovCalls.push(r.method());
  });
  const total = () => page.locator("[data-total]").first().innerText();
  const totalNum = async () => wonToNum(await total());
  const noHScroll = async (where) => {
    const [s, c] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.clientWidth,
    ]);
    check(`[${label}] 가로 스크롤 없음 · ${where}`, s <= c, `${s}/${c}`);
  };
  const fresh = async () => {
    await page.goto(base, { waitUntil: "networkidle" });
    await page.evaluate(() => localStorage.clear());
    await page.goto(base, { waitUntil: "networkidle" });
    await page.waitForTimeout(250);
  };
  const home = async () => {
    await page.locator('header [data-do="home"]:visible').first().click();
    await page.waitForTimeout(300);
  };
  const next = async () => {
    await page.click('[data-do="sv-next"]');
    await page.waitForTimeout(220);
  };
  const showResult = async () => {
    await page.click('[data-do="sv-result"]');
    await page.waitForTimeout(380);
  };
  const toResult = async () => {
    await next();
    await next();
    await next();
    await showResult();
  };

  const restored = page.locator('.svBanner[role="status"]');
  const storage = (key) => page.evaluate((k) => localStorage.getItem(k), key);
  const checkStart = async (from) => {
    check(`[${label}] ${from} → 설문 1단계`,
      await page.locator("#survey.svFirst .svTitle").filter({ hasText: "어디에 있는" }).isVisible() &&
      (await page.locator("#calc, .svChips, [data-total]").count()) === 0 &&
      (await page.evaluate(() => window.scrollY)) === 0);
    const view = JSON.parse(await storage("uncle-quote-view"));
    check(`[${label}] ${from} → v1 형식과 시작 위치`,
      view?.v === 1 && view.mode === "survey" && view.step === 1 && !!view.state);
  };
  const reloadToStart = async (from) => {
    await page.reload({ waitUntil: "networkidle" });
    await checkStart(from);
  };

  /* ── 1. 첫 화면 ── */
  await fresh();
  await noHScroll("첫 화면");
  check(`[${label}] 첫 방문 복원 안내 없음`, !(await restored.count()));
  check(`[${label}] 프리셋 4개 노출`, (await page.locator(".presetCard").count()) === 4);
  check(`[${label}] 손님에게 방식 탭 숨김`, (await page.locator(".modeTabs").count()) === 0);
  check(`[${label}] 첫 화면에 금액 미노출`, (await page.locator("[data-total]").count()) === 0);
  check(`[${label}] 상담 사례 섹션 노출`, (await page.locator("#cases").count()) === 1);
  const stepOrder = await page.evaluate(() => {
    const labels = [...document.querySelectorAll(".svQ .svLabel")].map((el) => el.textContent.trim());
    const nextBtn = document.querySelector('[data-do="sv-next"]');
    const preset = document.querySelector(".presetQ");
    const card = document.querySelector(".presetCard");
    const foot = nextBtn && nextBtn.closest(".svFoot");
    let cardHit = null;
    if (card) {
      card.scrollIntoView({ block: "center" });
      const r = card.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      cardHit = !!(hit && hit.closest(".presetCard"));
      window.scrollTo({ top: 0 });
    }
    return {
      first: labels[0] || "",
      last: labels[labels.length - 1] || "",
      all: labels,
      nextBeforePreset: !!(
        nextBtn &&
        preset &&
        nextBtn.compareDocumentPosition(preset) & Node.DOCUMENT_POSITION_FOLLOWING
      ),
      footPos: foot ? getComputedStyle(foot).position : "none",
      cardHit,
    };
  });
  check(`[${label}] 1단계 맨 위가 시공 지역`, /^시공 지역/.test(stepOrder.first), stepOrder.first);
  check(
    `[${label}] 추천 프리셋은 1단계 맨 아래`,
    /^추천 프리셋/.test(stepOrder.last),
    stepOrder.all.join(" / "),
  );
  check(`[${label}] 다음 단계 버튼이 추천 프리셋보다 위`, stepOrder.nextBeforePreset);
  check(`[${label}] 1단계 하단 줄이 프리셋을 가리지 않음(붙박이 아님)`, stepOrder.footPos === "static", stepOrder.footPos);
  check(`[${label}] 프리셋 카드를 그대로 누를 수 있음`, stepOrder.cardHit === true, String(stepOrder.cardHit));
  check(`[${label}] 1단계에 희망 일정 달력 없음`, (await page.locator(".calCard").count()) === 0);
  check(
    `[${label}] 1단계에 희망 시공 일정 문구 없음`,
    !/희망 시공 일정/.test(await page.locator("#survey").innerText()),
  );

  // 예전 상세 화면 위치는 무시하고 프리셋을 포함한 답변만 복원합니다.
  await page.evaluate(() => {
    localStorage.setItem("uncle-quote-view", JSON.stringify({
      v: 1, mode: "detail", step: 5,
      state: { region: "other", area: 47, rooms: 4, preset: "family" },
    }));
  });
  await reloadToStart("예전 상세·5단계 저장값");
  check(`[${label}] 복원 후 관리자 탭·전환 버튼 없음`, !(await page.locator('.modeTabs, [data-do="mode-detail"], .dashboard').count()));
  check(`[${label}] 이전 지역과 프리셋 복원 안내`,
    await page.locator('[data-do="region-other"].on').isVisible() &&
    (await restored.innerText()).includes("지난번에 고른 조건을 불러왔어요"));
  await restored.locator('[data-do="banner-close"]').click();
  check(`[${label}] 안내 닫기 후 지역 유지`,
    !(await restored.count()) && await page.locator('[data-do="region-other"].on').isVisible());
  await next();
  check(`[${label}] 이전 평수와 방 개수 유지`,
    (await page.locator("#svAreaOut").innerText()).includes("47평") &&
    await page.locator('[data-do="rooms-4"].on').isVisible());
  await page.locator("#areaRange").evaluate((el) => {
    el.value = "42";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.goto(base, { waitUntil: "networkidle" });
  await checkStart("2단계에서 재접속");
  await next();
  check(`[${label}] 슬라이더 조정 직후 재접속해도 평수 유지`,
    (await page.locator("#svAreaOut").innerText()).includes("42평"));
  await reloadToStart("2단계 새로고침");
  await restored.locator('[data-do="sv-restart"]').click();
  check(`[${label}] 처음부터 → 기본 지역과 안내 제거`,
    !(await restored.count()) && await page.locator('[data-do="region-busan"].on').isVisible());
  await reloadToStart("처음부터 직후 새로고침");
  check(`[${label}] 초기화한 기본값에는 안내 없음`, !(await restored.count()));

  /* ── 2. 프리셋 ── */
  await page.click('[data-do="preset-family"]');
  await page.waitForTimeout(400);
  const presetTotal = await totalNum();
  check(
    `[${label}] 프리셋 적용 시 결과 화면`,
    /예상 견적이 나왔습니다/.test(await page.locator(".svTitle").first().innerText()),
    String(presetTotal),
  );
  check(`[${label}] 프리셋 총액 계산`, presetTotal > 0, String(presetTotal));
  check(
    `[${label}] 프리셋 안내 배너`,
    /프리셋 적용/.test(await page.locator(".svBanner").first().innerText()),
  );
  await noHScroll("프리셋 결과");

  /* ── 2-1. 뒤로가기로 1단계에 돌아오면 프리셋 카드는 미선택 ── */
  await page.goBack();
  await page.waitForTimeout(350);
  check(
    `[${label}] 뒤로가기 → 1단계`,
    /어디에 있는/.test(await page.locator(".svTitle").first().innerText()),
  );
  check(
    `[${label}] 돌아온 1단계에서 프리셋 강조 해제`,
    (await page.locator(".presetCard.on").count()) === 0,
    String(await page.locator(".presetCard.on").count()),
  );
  check(
    `[${label}] 프리셋 조건 값은 유지(아파트 선택)`,
    (await page.locator('.svCard.on:has-text("아파트")').count()) >= 1,
  );
  // 다시 앞으로 가서 결과 화면으로 돌아옵니다.
  await page.goForward();
  await page.waitForTimeout(350);

  /* ── 3. 조건 바꾸기 → 1단계 → 4단계 ── */
  await page.click('[data-do="sv-edit"]');
  await page.waitForTimeout(300);
  check(`[${label}] 조건 바꾸기 → 1단계`, /어디에 있는/.test(await page.locator(".svTitle").first().innerText()));
  check(
    `[${label}] 조건 바꾸기로 돌아온 1단계도 프리셋 미선택`,
    (await page.locator(".presetCard.on").count()) === 0,
  );
  await next();
  check(`[${label}] 2단계 진입`, /평수/.test(await page.locator(".svTitle").first().innerText()));
  await noHScroll("2단계");
  const areaBefore = await page.locator("#svAreaOut").innerText();
  await page.click('[data-do="area-39"]');
  await page.waitForTimeout(200);
  const areaAfter = await page.locator("#svAreaOut").innerText();
  check(`[${label}] 평수 퀵 버튼 반영`, areaBefore !== areaAfter && /39평/.test(areaAfter), areaAfter);
  await page.click('[data-do="rooms-4"]');
  await page.click('[data-do="baths-3"]');
  await page.waitForTimeout(150);
  check(
    `[${label}] 방·욕실 개수 선택`,
    (await page.locator('[data-do="rooms-4"].on').count()) === 1 &&
      (await page.locator('[data-do="baths-3"].on').count()) === 1,
  );
  await page.locator("#areaRange").evaluate((el) => {
    el.value = "40";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.waitForTimeout(200);
  check(`[${label}] 평수 슬라이더 반영`, /40평/.test(await page.locator("#svAreaOut").innerText()));
  await next();
  check(`[${label}] 3단계 진입`, /시공 범위/.test(await page.locator(".svTitle").first().innerText()));
  await page.click('[data-do="grade-2"]');
  await page.locator(".svStyle").nth(3).click();
  await page.waitForTimeout(200);
  check(
    `[${label}] 등급·스타일 선택`,
    (await page.locator('[data-do="grade-2"].on').count()) === 1 &&
      (await page.locator(".svStyle").nth(3).evaluate((el) => el.classList.contains("on"))),
  );
  async function checkPhotoSizes(images, name) {
    const sizes = await images.evaluateAll(els => els.map(img => {
      const { width, height } = img.getBoundingClientRect();
      return { width, height, fit: getComputedStyle(img).objectFit };
    }));
    const spread = key => {
      const values = sizes.map(size => size[key]);
      return Math.max(...values) - Math.min(...values);
    };
    check(`[${label}] ${name} 4컷 크기 일치`,
      sizes.length === 4 && spread("width") <= 0.5 && spread("height") <= 0.5, JSON.stringify(sizes));
    check(`[${label}] ${name} 4:3 비율·채우기`, sizes.length === 4 &&
      sizes.every(({ width, height, fit }) => fit === "cover" && Math.abs(width / height / (4 / 3) - 1) <= 0.01));
  }

  async function inspectPhoto(selector, close, work = false) {
    const button = page.locator(selector).first();
    await button.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const y = await page.evaluate(() => scrollY);
    const expected = await button.evaluate(el =>
      el.closest(".styleChoice")?.querySelector(".svStyle span").textContent ||
      el.closest(".stylePanel")?.querySelector("small").textContent ||
      el.closest(".workCard").querySelector(".workBody strong").textContent);
    await button.click();
    const dialog = page.locator("dialog.workDialog[open]");
    await dialog.waitFor();
    if (!work) await checkPhotoSizes(dialog.locator(".photoGrid img"), selector);
    const box = await dialog.boundingBox();
    const content = await dialog.innerText();
    check(`[${label}] ${selector} 제목·접근성 이름`, (await dialog.locator("h2").innerText()).includes(expected) &&
      (await dialog.getAttribute("aria-label")).includes(expected));
    check(`[${label}] ${selector} 사진·설명·마감`,
      (await dialog.locator('img[loading="lazy"]').count()) === (work ? 1 : 4) &&
      (await dialog.locator(".workList li").count()) >= 3 &&
      (work ? /사용 자재 스펙/.test(content) : /벽 .*바닥/.test(content) && !!(await dialog.locator("h2").innerText())));
    check(`[${label}] ${selector} 모달 크기`, box.width <= viewport.width && box.height <= viewport.height &&
      await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1), JSON.stringify(box));
    if (close === "esc") await page.keyboard.press("Escape");
    else if (close === "outside") await page.mouse.click(2, 2);
    else await dialog.locator(".close").click();
    await page.waitForTimeout(400);
    check(`[${label}] ${close} 닫기·위치 복귀`, !(await dialog.count()) && y === await page.evaluate(() => scrollY));
  }
  check(`[${label}] 스타일별 독립 상세 버튼`, (await page.locator(".styleChoice .svStyle + .photoMore").count()) === 6);
  await inspectPhoto('[data-do="photo-0"]', "esc");
  check(`[${label}] 3단계 선택 유지`, await page.locator(".svStyle").nth(3).evaluate(el => el.classList.contains("on")));
  await next();
  check(`[${label}] 4단계 진입`, /추가로 챙길/.test(await page.locator(".svTitle").first().innerText()));
  await noHScroll("4단계");

  /* ── 3-0. 희망 시공 일정: 4단계 맨 아래 달력 ── */
  check(`[${label}] 4단계 맨 아래에 달력`, (await page.locator("#svSchedule .calCard").count()) === 1);
  const calTitle = await page.locator(".calTitle").innerText();
  const thisMonth = await page.evaluate(() => {
    const d = new Date(Date.now() + 9 * 3600000);
    return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월`;
  });
  check(`[${label}] 달력은 이번 달부터`, calTitle === thisMonth, `${calTitle} vs ${thisMonth}`);
  check(
    `[${label}] 오늘 이전 날짜는 선택 불가`,
    (await page.locator(".calDay[disabled]").count()) > 0,
  );
  check(
    `[${label}] 기본은 '아직 미정' 선택 상태`,
    (await page.locator(".calUndecided.on").count()) === 1 &&
      (await page.locator(".calDay.on").count()) === 0,
  );
  const dayBox = await page.locator(".calDay:not([disabled])").first().boundingBox();
  check(
    `[${label}] 달력 칸 터치 영역 40px 이상`,
    dayBox && dayBox.height >= 38 && dayBox.width >= 38,
    dayBox ? `${Math.round(dayBox.width)}×${Math.round(dayBox.height)}` : "none",
  );
  await page.click('[data-do="cal-next"]');
  await page.waitForTimeout(220);
  const nextTitle = await page.locator(".calTitle").innerText();
  check(`[${label}] 다음 달로 이동`, nextTitle !== calTitle, nextTitle);
  await page.click('[data-do="cal-prev"]');
  await page.waitForTimeout(220);
  check(
    `[${label}] 이전 달로 복귀`,
    (await page.locator(".calTitle").innerText()) === calTitle,
  );
  check(
    `[${label}] 이번 달에서는 이전 달 버튼 비활성`,
    await page.locator('[data-do="cal-prev"]').isDisabled(),
  );
  // 이번 달에서 고를 수 있는 마지막 날을 선택
  const dayButtons = page.locator(".calDay:not([disabled])");
  const pickable = await dayButtons.count();
  await dayButtons.nth(pickable - 1).click();
  await page.waitForTimeout(260);
  const pickedKey = await page.locator(".calDay.on").first().getAttribute("data-do");
  const pickedDay = pickedKey ? Number(pickedKey.slice(-2)) : 0;
  const hintText = await page.locator(".calHint").innerText();
  check(
    `[${label}] 날짜를 고르면 대략 표기·완공 예상`,
    /년 \d{1,2}월 (초순|중순|하순)/.test(hintText) && /완공 예상/.test(hintText),
    hintText,
  );
  check(
    `[${label}] 고른 날짜가 강조되고 '미정'은 해제`,
    (await page.locator(".calDay.on").count()) === 1 &&
      (await page.locator(".calUndecided.on").count()) === 0,
  );
  check(`[${label}] 고른 날짜 표기 일치`, hintText.includes(`/${pickedDay} 시작`), hintText);

  await reloadToStart("일정 선택 4단계 새로고침");
  await next();
  await next();
  await next();
  check(`[${label}] 4단계에서 고른 시작일 유지`, (await page.locator(".calDay.on").getAttribute("data-do")) === pickedKey);

  // 실링팬 대수: 카드 금액은 대당 단가 그대로, 합계는 카운터에 표시
  await page.click('[data-do="extra-fan"]');
  await page.waitForTimeout(220);
  const fanUnit1 = await page.locator('[data-do="extra-fan"] .exPrice').innerText();
  await page.click('[data-do="count-fan-up"]');
  await page.waitForTimeout(260);
  const fanUnit2 = await page.locator('[data-do="extra-fan"] .exPrice').innerText();
  const fanCounter = (await page.locator('[data-do="count-fan-up"]').locator("xpath=..").innerText()).replace(/\n/g, " ");
  check(`[${label}] 대수 늘려도 카드는 대당 단가`, fanUnit1 === fanUnit2 && /\/대/.test(fanUnit2), `${fanUnit1} → ${fanUnit2}`);
  const unitMan = Number((fanUnit2.match(/\+(\d+)만/) || [])[1] || 0);
  check(
    `[${label}] 카운터에 합계 금액 표시`,
    unitMan > 0 && fanCounter.includes(`합계 +${unitMan * 2}만`),
    fanCounter,
  );
  await page.click('[data-do="count-fan-down"]');
  await page.waitForTimeout(150);
  await page.click('[data-do="extra-fan"]');
  await page.waitForTimeout(150);
  await showResult();
  const baseTotal = await totalNum();
  check(`[${label}] 결과 총액 표시`, baseTotal > 0, String(baseTotal));
  const chipsWithDate = await page.locator(".svChips").innerText();
  check(
    `[${label}] 결과 칩에 고른 희망 일정·완공 예상`,
    /시공 희망 .*시작\)/.test(chipsWithDate) && /완공 예상/.test(chipsWithDate),
    chipsWithDate.replace(/\n/g, " | "),
  );
  await reloadToStart("일정 선택 결과 새로고침");
  await toResult();
  const chipsAfterReload = await page.locator(".svChips").innerText();
  check(
    `[${label}] 새로고침해도 희망 일정 유지`,
    chipsAfterReload === chipsWithDate && (await totalNum()) === baseTotal,
    chipsAfterReload.replace(/\n/g, " | "),
  );
  // '아직 미정'을 누르면 일정이 비워집니다.
  await home();
  await next();
  await next();
  await next();
  check(
    `[${label}] 저장된 일정이 달력에도 강조`,
    (await page.locator(".calDay.on").getAttribute("data-do")) === pickedKey,
  );
  await page.click('[data-do="sched-clear"]');
  await page.waitForTimeout(220);
  check(
    `[${label}] '아직 미정'으로 되돌리기`,
    (await page.locator(".calDay.on").count()) === 0 &&
      (await page.locator(".calUndecided.on").count()) === 1,
  );
  await showResult();
  check(
    `[${label}] 미정이면 결과 칩에 상담 조율`,
    /시공 희망 미정 · 상담에서 조율/.test(await page.locator(".svChips").innerText()),
  );

  /* ── 3-1. 시스템에어컨 대수 (기본 2대 450만 · 1대 추가 +150만) ── */
  await home();
  await next();
  await next();
  await next();
  await page.click('[data-do="extra-aircon"]');
  await page.waitForTimeout(280);
  const airPrice2 = await page.locator('[data-do="extra-aircon"] .exPrice').innerText();
  const airCount1 = (
    await page.locator('[data-do="count-aircon-up"]').locator("xpath=..").innerText()
  ).replace(/\n/g, " ");
  await showResult();
  const totalAir2 = await totalNum();
  await home();
  await next();
  await next();
  await next();
  await page.click('[data-do="count-aircon-up"]');
  await page.waitForTimeout(300);
  const airPrice3 = await page.locator('[data-do="extra-aircon"] .exPrice').innerText();
  const airCounter = (
    await page.locator('[data-do="count-aircon-up"]').locator("xpath=..").innerText()
  ).replace(/\n/g, " ");
  await showResult();
  const totalAir3 = await totalNum();
  const man = (t) => Number((t.match(/\+\s*([\d,]+)만/) || [])[1]?.replace(/,/g, "") || 0);
  check(`[${label}] 시스템에어컨 기본 2대 카운터`, /2\s*대/.test(airCount1), airCount1);
  check(`[${label}] 시스템에어컨 카드에 현재 총액`, man(airPrice2) > 0, airPrice2);
  check(`[${label}] 에어컨 카운터에 대수 표시`, /3\s*대/.test(airCounter), airCounter);
  check(
    `[${label}] 에어컨 1대 추가 = 카드 금액 상승분만큼 총액 상승`,
    (totalAir3 - totalAir2) / 10000 === man(airPrice3) - man(airPrice2) && totalAir3 > totalAir2,
    `${totalAir2} → ${totalAir3} / 카드 ${airPrice2} → ${airPrice3}`,
  );
  await reloadToStart("에어컨 선택 결과 새로고침");
  await next();
  await next();
  await next();
  check(`[${label}] 복원한 에어컨 3대`,
    /3\s*대/.test(await page.locator('[data-do="count-aircon-up"]').locator("xpath=..").innerText()));
  await showResult();
  check(`[${label}] 에어컨 3대 총액 유지`, (await totalNum()) === totalAir3);
  // 원래대로 에어컨을 끄고 이어서 진행
  await home();
  await next();
  await next();
  await next();
  await page.click('[data-do="extra-aircon"]');
  await page.waitForTimeout(220);
  await showResult();

  /* ── 4. 추가 공정 금액 = 실제 총액 증가분 ── */
  await home();
  await toResult();
  const beforeExtra = await totalNum();
  await home();
  await next();
  await next();
  await next();
  const insShown = wonToNum(await page.locator('[data-do="extra-insulation"] .exPrice').innerText()) * 10000;
  await page.click('[data-do="extra-insulation"]');
  await page.waitForTimeout(200);
  await showResult();
  const withExtra = await totalNum();
  check(
    `[${label}] 확장·단열 표시 금액이 실제 총액 증가분과 일치`,
    withExtra - beforeExtra === insShown,
    `표시 ${insShown} / 실제 ${withExtra - beforeExtra}`,
  );
  check(
    `[${label}] 확장 선택 시 준비 체크리스트 없음(제거됨)`,
    (await page.locator("#ckPanel").count()) === 0,
  );
  await home();
  await next();
  await next();
  await next();
  await page.click('[data-do="extra-insulation"]');
  await page.waitForTimeout(150);
  await showResult();
  check(`[${label}] 확장 해제 시 총액 원복`, (await totalNum()) === beforeExtra, `${await totalNum()}`);

  /* ── 4-1. 창호·중문 종류 선택 (미선택 · 부분/전체/프리미엄 · 3연동/스윙/원슬라이딩) ── */
  const toStep4 = async () => {
    await home();
    await next();
    await next();
    await next();
  };
  await toStep4();
  const sashChips = page.locator('[data-do^="variant-sash-"]');
  const doorChips = page.locator('[data-do^="variant-door-"]');
  const chipTexts = (await sashChips.allTextContents()).join(" | ");
  check(
    `[${label}] 창호 선택지 4개(미선택 포함)`,
    (await sashChips.count()) === 4 && (await page.locator('[data-do="variant-sash-none"]').count()) === 1,
    String(await sashChips.count()),
  );
  check(
    `[${label}] 중문 선택지 4개(미선택 포함)`,
    (await doorChips.count()) === 4 && (await page.locator('[data-do="variant-door-none"]').count()) === 1,
    String(await doorChips.count()),
  );
  check(
    `[${label}] 창호 선택지 이름 노출`,
    /미선택/.test(chipTexts) && /부분 교체/.test(chipTexts) && /전체 PVC 이중창/.test(chipTexts) && /프리미엄 시스템창호/.test(chipTexts),
    chipTexts,
  );
  await showResult();
  const noSash = await totalNum();
  await toStep4();
  const chipMan = async (sel) => wonToNum(await page.locator(`${sel} .vPrice`).innerText());
  const partialMan = await chipMan('[data-do="variant-sash-partial"]');
  await page.click('[data-do="variant-sash-partial"]');
  await page.waitForTimeout(250);
  await showResult();
  const partialTotal = await totalNum();
  check(
    `[${label}] 창호 부분 교체 = 표시 금액만큼 총액 상승`,
    partialTotal - noSash === partialMan * 10000 && partialMan > 0,
    `${noSash} → ${partialTotal} / 표시 ${partialMan}만`,
  );
  await toStep4();
  const fullMan = await chipMan('[data-do="variant-sash-full"]');
  await page.click('[data-do="variant-sash-full"]');
  await page.waitForTimeout(250);
  await showResult();
  const fullTotal = await totalNum();
  await toStep4();
  const premiumMan = await chipMan('[data-do="variant-sash-premium"]');
  await page.click('[data-do="variant-sash-premium"]');
  await page.waitForTimeout(250);
  await showResult();
  const premiumTotal = await totalNum();
  check(
    `[${label}] 창호 부분 < 전체 < 프리미엄 금액 순서`,
    partialMan < fullMan && fullMan < premiumMan && partialTotal < fullTotal && fullTotal < premiumTotal,
    `${partialMan}/${fullMan}/${premiumMan}만`,
  );
  check(
    `[${label}] 프리미엄 창호도 표시 금액만큼 상승`,
    premiumTotal - noSash === premiumMan * 10000,
    `${noSash} → ${premiumTotal} / 표시 ${premiumMan}만`,
  );
  check(
    `[${label}] 결과에 고른 창호 종류 표시`,
    /프리미엄 시스템창호/.test(await page.locator(".inclList").first().innerText()),
  );
  await reloadToStart("창호 선택 결과 새로고침");
  await toResult();
  check(
    `[${label}] 새로고침해도 창호 종류 유지`,
    (await totalNum()) === premiumTotal &&
      /프리미엄 시스템창호/.test(await page.locator(".inclList").first().innerText()),
    String(await totalNum()),
  );
  await toStep4();
  const doorMan = await chipMan('[data-do="variant-door-swing"]');
  await page.click('[data-do="variant-door-swing"]');
  await page.waitForTimeout(250);
  await showResult();
  const withDoor = await totalNum();
  check(
    `[${label}] 중문(스윙) = 표시 금액만큼 총액 상승`,
    withDoor - premiumTotal === doorMan * 10000 && doorMan > 0,
    `${premiumTotal} → ${withDoor} / 표시 ${doorMan}만`,
  );
  check(
    `[${label}] 결과에 고른 중문 종류 표시`,
    /스윙도어·양개 중문/.test(await page.locator(".inclList").first().innerText()),
  );
  await toStep4();
  await page.click('[data-do="variant-door-none"]');
  await page.click('[data-do="variant-sash-none"]');
  await page.waitForTimeout(250);
  await showResult();
  check(
    `[${label}] 창호·중문 미선택으로 되돌리면 총액 원복`,
    (await totalNum()) === noSash,
    `${await totalNum()} vs ${noSash}`,
  );
  check(
    `[${label}] 미선택 시 결과에 '기존 창호 유지' 안내`,
    /기존 창호 유지/.test(await page.locator(".inclList").first().innerText()),
  );

  /* ── 5. 결과 화면 구성 ── */
  check(`[${label}] 예상 공정 일정 패널`, (await page.locator("#tlPanel").count()) === 1);
  const phases = await page.locator(".tlItem").count();
  check(`[${label}] 공정 단계 6개 이상`, phases >= 6, String(phases));
  const maxWeek = await page.evaluate(() =>
    Math.max(
      ...[...document.querySelectorAll(".tlWhen")].map((el) => {
        const m = el.textContent.match(/(\d+)(?:~(\d+))?주차/);
        return m ? Number(m[2] || m[1]) : 0;
      }),
    ),
  );
  const durText = await page.locator(".badgeCard strong").first().innerText();
  const durMax = Number((durText.match(/(\d+)주/) || [])[1] || 0);
  check(
    `[${label}] 일정 주차가 공사기간을 넘지 않음`,
    maxWeek > 0 && maxWeek <= durMax,
    `마지막 ${maxWeek}주 / 기간 ${durText}`,
  );
  check(`[${label}] 입주 전 체크리스트 섹션 없음`,
    (await page.locator("#ckPanel, .ckRow, .ckList").count()) === 0,
  );
  check(`[${label}] 포함 공정 체크리스트 6행`, (await page.locator(".inclRow").count()) === 6);
  // 전체 올수리 예상 기간은 최소 5주
  check(`[${label}] 전체 올수리 최소 5주`, durMax >= 5, durText);
  // 비교함은 결과 제목 오른쪽 끝(우측 상단)에 있다
  const cmpPlace = await page.evaluate(() => {
    const tools = document.querySelector(".svCmpTools");
    const head = document.querySelector(".svHead");
    const title = document.querySelector(".svResult .svTitle");
    const saved = document.querySelector('.svResult [data-do="plan-save"]');
    const open = document.querySelector('.svResult [data-do="plan-open"]');
    const hero = document.querySelector(".svHero");
    if (!tools || !head || !title || !saved || !open || !hero) return null;
    const t = tools.getBoundingClientRect();
    const h = head.getBoundingClientRect();
    const ti = title.getBoundingClientRect();
    return {
      inHead: head.contains(tools),
      topAligned: t.top <= ti.top + 28,
      rightEdge: Math.round(h.right - t.right),
      headWidth: Math.round(h.width),
      aboveHero: t.bottom <= hero.getBoundingClientRect().top + 1,
      overlap: !(t.left >= ti.right - 1 || t.bottom <= ti.top + 1 || t.top >= ti.bottom - 1),
      savedW: Math.round(saved.getBoundingClientRect().width),
      openW: Math.round(open.getBoundingClientRect().width),
    };
  });
  check(
    `[${label}] 비교함 버튼이 결과 제목 오른쪽 끝`,
    !!cmpPlace && cmpPlace.inHead && cmpPlace.topAligned && cmpPlace.aboveHero && cmpPlace.rightEdge <= 6,
    cmpPlace ? `오른쪽 여백 ${cmpPlace.rightEdge} / 상단 ${cmpPlace.topAligned} / 우측정렬 ${cmpPlace.rightEdge <= 6}` : "없음",
  );
  check(`[${label}] 제목과 비교함 버튼 겹침 없음`, !!cmpPlace && !cmpPlace.overlap);
  check(
    `[${label}] 비교함 버튼 컴팩트(폭 150px 이하)`,
    !!cmpPlace && cmpPlace.savedW <= 150 && cmpPlace.openW <= 150,
    cmpPlace ? `담기 ${cmpPlace.savedW}px / 열기 ${cmpPlace.openW}px` : "없음",
  );
  check(
    `[${label}] 중앙 비교함 행·칩 목록 제거됨`,
    (await page.locator(".planTools, .planChips, .planChip").count()) === 0,
  );
  check(
    `[${label}] 새 접속 비교함 0/3`,
    /0\/3/.test(await page.locator('.svResult [data-do="plan-open"]').innerText()),
    (await page.locator('.svResult [data-do="plan-open"]').innerText()).replace(/\s+/g, " "),
  );

  /* ── 6. 인기 자재 ── */
  const matBefore = await totalNum();
  await page.locator("#matPick .mpRow").first().locator(".mpOpt").nth(0).click();
  await page.waitForTimeout(300);
  const matAfter = await totalNum();
  check(`[${label}] 인기 자재 선택 시 총액 변화`, matAfter !== matBefore, `${matBefore} → ${matAfter}`);
  check(`[${label}] 자재 차액 합계 표시`, (await page.locator("[data-mat-delta]").count()) === 1);
  check(`[${label}] 포함 자재 목록에 선택 자재 반영`, /신한벽지|개나리|LX지인/.test(await page.locator("#inclPanel").innerText()));
  const planOneTotal = await totalNum();
  await reloadToStart("자재 변경 직후 새로고침");
  await toResult();
  check(`[${label}] 자재 선택과 총액 유지`, (await totalNum()) === planOneTotal &&
    /신한벽지|개나리|LX지인/.test(await page.locator("#inclPanel").innerText()));

  /* ── 7. 비교함 ── */
  await page.click('[data-do="plan-save"]');
  await page.waitForTimeout(300);
  check(`[${label}] 비교함 담기`, /담았/.test(await page.locator('[data-do="plan-save"]').innerText()));
  await home();
  await page.click('[data-do="preset-refresh"]');
  await page.waitForTimeout(400);
  check(`[${label}] 부분 시공 프리셋`, /부분 시공/.test(await page.locator(".svChips").innerText()));
  const planTwoTotal = await totalNum();
  await page.click('[data-do="plan-save"]');
  await page.waitForTimeout(300);
  await page.click('[data-do="plan-open"]');
  await page.waitForTimeout(450);
  check(`[${label}] 비교함 카드 2개`, (await page.locator(".cmpCard").count()) === 2);
  check(`[${label}] 최저가 표시`, (await page.locator(".cmpBest").count()) === 1);
  const cmpText = await page.locator(".cmpGrid").innerText();
  check(
    `[${label}] 비교에 두 조건 금액·기간 모두`,
    cmpText.includes(planOneTotal.toLocaleString("ko-KR")) &&
      cmpText.includes(planTwoTotal.toLocaleString("ko-KR")) &&
      /주|일/.test(cmpText),
  );
  await page.locator('[data-do="plan-load-0"]').click();
  await page.waitForTimeout(500);
  check(`[${label}] 비교함 조건 불러오기`, (await totalNum()) === planOneTotal, `${await totalNum()} vs ${planOneTotal}`);
  await page.click('[data-do="plan-open"]');
  await page.waitForTimeout(400);
  await page.locator('[data-do="plan-del-1"]').click();
  await page.waitForTimeout(400);
  check(`[${label}] 비교함에서 빼기`, (await page.locator(".cmpCard").count()) === 1);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  check(`[${label}] ESC로 모달 닫힘`, (await page.locator("dialog[open]").count()) === 0);
  await noHScroll("비교함 닫은 결과");

  /* ── 8. 상담 팝업 · 배경 클릭 ── */
  await page.locator('[data-do="consult"]:visible').last().click();
  await page.waitForTimeout(450);
  check(`[${label}] 상담 팝업 열림`, (await page.locator("dialog[open]").count()) === 1);
  const dlgText = await page.locator("dialog[open]").innerText();
  check(`[${label}] 상담 팝업 전화·네이버 안내`, /0507-1357-1254/.test(dlgText) && /네이버 예약/.test(dlgText));
  check(`[${label}] 상담 팝업 견적 요약`, /합계금액/.test(dlgText) && /방문 실측은 무료|무료/.test(dlgText));
  check(
    `[${label}] 전화·폼 링크는 실제 연결하지 않음(존재만 확인)`,
    (await page.locator('dialog[open] a[href^="tel:"]').count()) >= 1,
  );

  /* ── 8-1. 간편 견적 의뢰 접수 (Worker /api/inquiries) ── */
  check(`[${label}] 상담 창에 견적 의뢰 폼`, (await page.locator("#inqForm").count()) === 1);
  await page.fill("#inqName", "E2E 자동점검");
  await page.fill("#inqPhone", "010-0000-9999");
  await page.fill("#inqMemo", "자동 점검용 의뢰 — 확인 후 삭제합니다");
  await page.check("#inqAgree");
  await page.click("#inqSubmit");
  await page.waitForTimeout(3000);
  const inqDone = (await page.locator(".inqDone").count())
    ? (await page.locator(".inqDone").innerText()).replace(/\n/g, " ")
    : (await page.locator("#inqMsg").innerText());
  const inqId = (inqDone.match(/INQ-\d{6}-[0-9A-Z]{4}/) || [])[0] || "";
  check(`[${label}] 견적 의뢰 접수번호 발급`, !!inqId, inqDone.slice(0, 70));
  if (inqId) {
    // 테스트로 만든 의뢰는 바로 정리합니다(실제 의뢰만 남김).
    const url = WORKER + "/api/inquiries/" + inqId;
    const headers = { "X-Admin-Password": ADMIN_PW };
    const status = dispatch
      ? (await dispatch(url, { method: "DELETE", headers })).status
      : (await page.request.delete(url, { headers })).status();
    check(`[${label}] 테스트 의뢰 정리`, status === 200, String(status));
  }
  await page.mouse.click(3, 3);
  await page.waitForTimeout(450);
  check(`[${label}] 배경 클릭으로 팝업 닫힘`, (await page.locator("dialog[open]").count()) === 0);

  /* ── 9. 결과에서 새로고침하면 1단계로 돌아가고 답변만 유지 ── */
  const compareBefore = await storage("uncle-quote-compare-v2");
  await page.locator('header [data-do="save"]').click();
  await page.click('[data-do="store"]');
  // 저장 완료 창을 닫을 때 발생하는 history.back()이 끝난 뒤 새로고침합니다.
  await Promise.all([page.waitForEvent("framenavigated"), page.keyboard.press("Escape")]);
  const projectBefore = await storage("project-");
  await reloadToStart("결과 5단계 새로고침");
  check(`[${label}] 비교함 저장값 보존`, JSON.parse(compareBefore)?.length === 1 &&
    (await storage("uncle-quote-compare-v2")) === compareBefore);
  check(`[${label}] 내 프로젝트 보존`, !!JSON.parse(projectBefore)?.state &&
    (await storage("project-")) === projectBefore);
  check(`[${label}] 1단계 복원 안내와 처음부터 버튼`,
    (await restored.innerText()).includes("지난번에 고른 조건을 불러왔어요") &&
    await restored.getByRole("button", { name: "처음부터" }).isVisible());
  await toResult();
  check(`[${label}] 다시 진행한 결과 총액 유지`, (await totalNum()) === planOneTotal);
  check(`[${label}] 제거된 체크리스트는 새로고침 후에도 없음`, (await page.locator("#ckPanel").count()) === 0);

  /* ── 10. 다시 고르기 → 기본값 ── */
  await page.click('[data-do="sv-restart"]');
  await page.waitForTimeout(400);
  check(`[${label}] 다시 고르기 → 1단계`, /어디에 있는/.test(await page.locator(".svTitle").first().innerText()));
  await next();
  check(`[${label}] 다시 고르기 후 30평 기본값`, /30평/.test(await page.locator("#svAreaOut").innerText()));

  /* ── 11. 부분 시공 · 맞춤 가구 안내 ── */
  await next();
  await page.click('[data-do="scope-partial"]');
  await page.waitForTimeout(200);
  // 공정을 모두 끄면 0개가 되지 않게 막는다
  await page.click('[data-do="proc-wallpaper"]');
  await page.waitForTimeout(150);
  await page.click('[data-do="proc-flooring"]');
  await page.waitForTimeout(250);
  check(`[${label}] 부분 시공 공정 0개 방지`, (await page.locator(".svProc.on").count()) >= 1);
  await page.click('[data-do="proc-wallpaper"]');
  await page.waitForTimeout(150);
  await next();
  check(`[${label}] 부분 시공 가구 안내`, (await page.locator(".optHint").count()) === 1);
  await page.locator('[data-do="proc-furniture"]').first().click();
  await page.waitForTimeout(300);
  check(`[${label}] 가구 공정 추가 후 안내 사라짐`, (await page.locator(".optHint").count()) === 0);
  await showResult();
  check(`[${label}] 부분 시공 결과 공정 수 줄어듦`, (await page.locator(".tlItem").count()) < phases);
  await noHScroll("부분 시공 결과");

  /* ── 12. 갤러리 · FAQ ── */
  check(`[${label}] 내 스타일 사진 4컷`, (await page.locator(".styleThumbs img").count()) === 4);
  await checkPhotoSizes(page.locator(".styleThumbs img"), "결과 썸네일");
  await inspectPhoto(".stylePanel .photoMore", "x");
  check(`[${label}] 시공 상세·블로그 3건`, (await page.locator(".workMore").count()) === 3 &&
    (await page.locator(".workLinks a[href]").count()) === 3);
  await inspectPhoto(".workMore", "outside", true);
  const faq = page.locator(".faq details").first();
  await faq.locator("summary").click();
  await page.waitForTimeout(200);
  check(`[${label}] FAQ 펼침`, await faq.evaluate((el) => el.open));

  /* ── 13. 손님은 상세 모드 진입 불가 ── */
  const privateUI = page.locator('.dashboard, #calc, .modeTabs, [data-do="mode-detail"], [data-amt]');
  check(`[${label}] 손님 결과에 관리자 UI 없음`, !(await privateUI.count()));
  for (const route of ["?mode=detail", "#detail", "action"]) {
    if (route === "action") await page.evaluate(() => {
      const button = document.createElement("button");
      button.dataset.do = "mode-detail";
      document.body.append(button);
      button.click();
      button.remove();
    });
    else await page.goto(base + route, { waitUntil: "networkidle" });
    await page.waitForSelector("#adminPw");
    check(`[${label}] ${route} 로그인 창만 표시`, !(await privateUI.count()) && await page.locator("#survey.svFirst").isVisible());
    await page.keyboard.press("Escape");
    await page.waitForTimeout(350);
  }

  /* ── 14. 모바일 터치 영역 ── */
  if (mobile) {
    const small = await page.evaluate(() => {
      const out = [];
      document
        .querySelectorAll("header button, .countBtn, .quick button, .svQuick button, dialog .close, .svCmpTools button, .svNext")
        .forEach((el) => {
          const r = el.getBoundingClientRect();
          if (!r.width) return;
          if (r.height < 40 || r.width < 40)
            out.push(`${el.dataset.do || el.textContent.trim().slice(0, 8)}:${Math.round(r.width)}x${Math.round(r.height)}`);
        });
      return out;
    });
    check(`[${label}] 주요 버튼 40px 이상`, small.length === 0, small.join(" / "));
  }

  await reloadToStart("손님 상세 접근 후 새로고침");

  /* ── 15. 관리자 진입 동선 (메뉴·해더·주소·로그인 유지) ── */
  await fresh();
  // (a) 한 번에 들어가는 버튼: 휴대폰은 메뉴 맨 위, 데스크톱은 상단 해더
  if (mobile) {
    await page.locator('[data-do="menu"]:visible').first().click();
    await page.waitForTimeout(450);
    const logo = page.locator('dialog[open] img.menuLogo[src$="brand-logo-full.png"]');
    check(`[${label}] 메뉴 상단 풀 로고`, await logo.isVisible() &&
      await logo.evaluate((img) => img.naturalWidth > 0 && img.height >= 44 && img.height <= 56));
    const entry = page.locator("dialog[open] .adminEntry");
    check(`[${label}] 메뉴 안 관리자 버튼`, (await entry.count()) === 1);
    check(
      `[${label}] 메뉴 관리자 버튼 문구`,
      /관리자 로그인/.test(await entry.innerText()),
      (await entry.innerText()).replace(/\s+/g, " "),
    );
    const seen = await entry.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const d = el.closest("dialog").getBoundingClientRect();
      return r.height > 0 && r.top >= d.top - 1 && r.bottom <= d.bottom + 1;
    });
    check(`[${label}] 메뉴 열면 관리자 버튼 바로 보임`, seen);
    await entry.click();
    await page.waitForTimeout(450);
  } else {
    const top = page.locator('header [data-do="admin"]:visible');
    check(`[${label}] 상단 해더 관리자 버튼`, (await top.count()) === 1);
    await top.first().click();
    await page.waitForTimeout(450);
  }
  check(`[${label}] 버튼 한 번으로 관리자 로그인 창`, (await page.locator("#adminPw").count()) === 1);
  check(
    `[${label}] 로그인 창 기억 안내`,
    /다음부터 비밀번호 없이/.test(await page.locator("dialog[open]").innerText()),
  );

  // (b) 로그인 → 이 브라우저에 기억 → 새로고침해도 다시 묻지 않는다
  await page.fill("#adminPw", ADMIN_PW);
  await page.locator("#adminLoginForm button[type=submit]").click();
  await page.waitForTimeout(1700);
  const adminPanelOpen = await page.locator(".dashboard #adjustments").isVisible() && !(await page.locator("dialog[open]").count());
  check(`[${label}] 관리자 로그인`, adminPanelOpen);
  check(
    `[${label}] 로그인 상태 이 기기에 저장`,
    (await page.evaluate(() => localStorage.getItem("uncle-admin-pass"))) === "0000",
  );
  if (adminPanelOpen) {
    check(`[${label}] 관리자 단가 3등급`, (await page.locator('[data-k^="grade-"]').count()) === 3);
    check(`[${label}] 단가 기본값 그대로(200)`, (await page.inputValue('[data-k="grade-표준형"]')) === "200");
    // 공정 금액 직접 조정 → 새로고침 후에도 유지 → 초기화 (localStorage 캐시 유지, KV 단가는 건드리지 않음)
    const panel = page.locator(".dashboard");
    const order = await page.evaluate(() =>
      [...document.querySelectorAll("main.dashboard > section")].map((s) => s.id || s.className));
    check(
      `[${label}] 관리자 화면 순서: 의뢰 내역 → 견적서 → 세밀조정 → 관리자 설정`,
      order.length === 4 && order[0] === "inboxSection" && order[1] === "documents" &&
        !/settings/.test(order[2]) && order[3] === "settings", JSON.stringify(order),
    );
    await panel.locator("#adjustments").scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    const fields = panel.locator("[data-amt]");
    const boxes = await fields.evaluateAll(els => els.map(el => el.getBoundingClientRect().toJSON()));
    check(`[${label}] 세밀조정 14개 금액 입력칸`, boxes.length === 14 && boxes.every(b => b.height >= 40 && b.width > 0),
      JSON.stringify([boxes[0], boxes.at(-1)]));
    // 금액 입력칸 오른쪽 '원'이 칸 밖으로 잘리지 않는지(넓은 화면에서 3·4·5번째 열이 문제였음)
    const units = await page.evaluate(() => [...document.querySelectorAll(".dashboard .admAmtIn")].map((box) => {
      const em = box.querySelector("em");
      const b = box.getBoundingClientRect();
      const e = em.getBoundingClientRect();
      return { inside: e.right <= b.right - 1, width: Math.round(e.width), text: em.textContent };
    }));
    check(`[${label}] 금액 입력칸 '원' 잘리지 않음`, units.length === 14 &&
      units.every(u => u.text === "원" && u.inside && u.width >= 14),
      JSON.stringify(units.slice(0, 5)));
    const settingsDetails = panel.locator("#settings .dashOptions");
    check(`[${label}] 분류 6개`, (await panel.locator(".admBucket").count()) === 6);
    check(`[${label}] 관리자 설정 기본 접힘`, !(await settingsDetails.evaluate(el => el.open)));
    await settingsDetails.locator("summary").click();
    check(`[${label}] 관리자 설정 펼치면 비밀번호·로그아웃 버튼`,
      await panel.locator('[data-do="admin-pw"]').isVisible() && await panel.locator('[data-do="admin-logout"]').isVisible());
    await settingsDetails.locator("summary").click();
    await noHScroll("관리자");
    const korean = await panel.locator("[data-korean]").innerText();
    const amtIn = panel.locator("[data-amt]").first();
    const beforeAmt = Number(await amtIn.inputValue());
    const beforeTotal = wonToNum(await panel.locator("[data-total]").first().innerText());
    await amtIn.fill(String(beforeAmt + 1000000));
    await page.waitForTimeout(350);
    const afterTotal = wonToNum(await panel.locator("[data-total]").first().innerText());
    check(
      `[${label}] 관리자 금액 조정 즉시 반영`,
      afterTotal === beforeTotal + 1000000,
      `${beforeTotal} → ${afterTotal}`,
    );
    check(
      `[${label}] 조정값 이 기기에 저장`,
      (await page.evaluate(() => localStorage.getItem("uncle-quote-amount-overrides")))?.includes(String(beforeAmt + 1000000)),
    );
    const overridesBefore = await storage("uncle-quote-amount-overrides");
    check(`[${label}] 조정 개수·한글금액`, /1개/.test(await panel.locator("[data-adj-count]").innerText()) &&
      korean !== await panel.locator("[data-korean]").innerText());
    await page.click('[data-do="admin-sheet"]');
    const sheet = page.locator("dialog[open] #quote-sheet");
    check(`[${label}] 현재 조건 집계표·세부 내역`, /집 계 표/.test(await sheet.innerText()) &&
      (await sheet.locator(".qs-detail").count()) === 14 && (await sheet.innerText()).includes(afterTotal.toLocaleString("ko-KR")));
    await page.keyboard.press("Escape");
    await page.waitForTimeout(350);
    await reloadToStart("관리자 상세 견적 새로고침");
    check(`[${label}] 관리자 조정 금액 저장값 보존`,
      !!overridesBefore && (await storage("uncle-quote-amount-overrides")) === overridesBefore);
    check(
      `[${label}] 새로고침 후 비밀번호 없이 관리자`,
      (await page.locator("#adminPw").count()) === 0 && (await page.locator(".modeTabs").count()) === 1,
    );
    // 관리자 대시보드은 해더·메뉴·바닥글 어디서든 한 번에 열린다(비밀번호를 다시 묻지 않음)
    await page.locator(".adminLink").first().click();
    await page.waitForTimeout(800);
    const panelAfter = panel;
    check(
      `[${label}] 새로고침 후에도 비밀번호 없이 대시보드`,
      (await page.locator("#adminPw").count()) === 0 && (await panelAfter.count()) === 1,
    );
    const keptTotal = wonToNum(await panelAfter.locator("[data-total]").first().innerText());
    check(
      `[${label}] 조정 금액 새로고침 후 유지`,
      keptTotal === afterTotal,
      `${keptTotal} vs ${afterTotal}`,
    );
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
    // ?admin=1: 이미 로그인된 브라우저에서는 비밀번호 없이 대시보드이 바로 열리고 주소는 정리된다
    await page.goto(base + "?admin=1", { waitUntil: "networkidle" });
    await page.waitForTimeout(1400);
    check(
      `[${label}] ?admin=1 로그인 유지 시 대시보드 바로`,
      (await page.locator("#adminPw").count()) === 0 && (await page.locator(".adminPanel").count()) > 0,
    );
    check(`[${label}] ?admin=1 주소 정리`, !/admin=1/.test(page.url()), page.url());
    await panel.locator('[data-do="amt-reset"]').click();
    const resetTotal = await totalNum();
    check(
      `[${label}] 조정 초기화로 원복`,
      resetTotal === beforeTotal,
      `${resetTotal} vs ${beforeTotal}`,
    );

    /* ── 14-2. 관리자: 상세 견적서 창 안에서 바로 세밀조정 ── */
    await page.click('[data-do="admin-sheet"]');
    await page.waitForSelector("dialog[open] #quote-sheet", { timeout: 15000 });
    await page.waitForTimeout(500);
    const dlg = page.locator("dialog[open]");
    const dlgAdj = dlg.locator("[data-sheet-adj]");
    check(`[${label}] 견적서 창 안 세밀조정 보임·처음부터 펼침`,
      (await dlgAdj.count()) === 1 && await dlg.locator(".sheetAdj").evaluate(el => el.open));
    check(`[${label}] 창 안 14개 공정 금액 입력·현장 확인`,
      (await dlgAdj.locator("[data-amt]").count()) === 14 && (await dlgAdj.locator("[data-site-check]").count()) === 14 &&
      await dlgAdj.locator('[data-do="amt-reset"]').isVisible());
    const sheetTotal = async () => wonToNum(await dlg.locator(".qs-sum b").innerText());
    const s0 = await sheetTotal();
    const dlgField = dlgAdj.locator("[data-amt]").first();
    const dlgBase = Number(await dlgField.inputValue());
    await dlgField.fill(String(dlgBase + 1000000));
    await page.waitForTimeout(600);
    const s1 = await sheetTotal();
    check(`[${label}] 창에서 금액 수정 → 창 안 합계·견적서 즉시 반영`,
      s1 === s0 + 1000000 && (await dlg.locator("#quote-sheet").innerText()).includes(s1.toLocaleString("ko-KR")),
      `${s0} → ${s1}`);
    await dlgAdj.locator("[data-site-check]").first().check();
    await page.waitForTimeout(700);
    const s2 = await sheetTotal();
    check(`[${label}] 창에서 현장 확인 → 합계 제외·파란 표시`,
      s2 === s1 - (dlgBase + 1000000) && (await dlgAdj.locator(".admAmtGrid .siteChecked").count()) === 1 &&
      (await dlgAdj.innerText()).includes("현장 확인 후") &&
      (await dlg.locator("#quote-sheet tr.siteChecked").count()) > 0 &&
      (await dlg.locator("#quote-sheet").innerText()).includes("현장 확인 1개 공정 별도"),
      `${s1} → ${s2}`);
    await page.emulateMedia({ media: "print" });
    await page.waitForTimeout(300);
    check(`[${label}] 인쇄 시 세밀조정 숨김·현장 확인 파란 줄 유지`,
      !(await dlg.locator(".sheetAdj").isVisible()) && (await dlg.locator("#quote-sheet tr.siteChecked").count()) > 0);
    await page.emulateMedia({ media: "screen" });
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
    check(`[${label}] 창을 닫으면 페이지가 같은 값`,
      (await totalNum()) === s2 && (await panel.locator("[data-adj-count]").innerText()).includes("1개 공정") &&
      (await panel.locator(".admAmtGrid .siteChecked").count()) === 1);
    // 다시 열면 유지 → 창 안 초기화로 창과 페이지가 함께 원복
    await page.click('[data-do="admin-sheet"]');
    await page.waitForSelector("dialog[open] [data-sheet-adj]", { timeout: 15000 });
    await page.waitForTimeout(500);
    const dlg2 = page.locator("dialog[open]");
    check(`[${label}] 창을 다시 열어도 조정값 유지`, (await sheetTotal()) === s2, String(s2));
    await dlg2.locator('[data-do="amt-reset"]').click();
    await page.waitForTimeout(700);
    check(`[${label}] 창에서 조정 초기화 → 창·페이지 함께 원복`,
      wonToNum(await dlg2.locator(".qs-sum b").innerText()) === beforeTotal && (await totalNum()) === beforeTotal);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);

    /* ── 15-1. 관리자: 들어온 의뢰 내역 · 샘플 4건 · 의뢰건 상세 견적서 ── */
    check(`[${label}] 옵션 기본 접힘`, !(await panel.locator("#procOptions").evaluate(el => el.open)));
    await panel.locator("#procOptions summary").click();
    await page.fill("#areaNum", "51");
    check(`[${label}] 조건 변경 금액 반영·자재 선택`, (await totalNum()) !== resetTotal && await panel.locator("#matPick").isVisible());
    await noHScroll("옵션 펼침");
    check(`[${label}] 관리자 입력 높이·숫자 키패드`, await panel.locator("input").evaluateAll(els =>
      els.filter(el => el.getBoundingClientRect().height > 0)
        .every(el => el.getBoundingClientRect().height >= 40 && (el.type !== "number" || el.inputMode === "numeric"))));
    await panel.locator('[data-do="area-34"]').click();
    check(`[${label}] 옵션 변경 후 패널·총액 연동`, await page.locator("#areaNum").isVisible() &&
      await page.inputValue("#areaNum") === "34" && await totalNum() !== resetTotal);
    await panel.locator("#procOptions summary").click();
    await page.waitForSelector(".inqCard");
    const cards = await page.locator(".inqCard").count();
    if (!live) check(`[${label}] 테스트 접수 정리 후 실제 의뢰 0건`, cards === 4);
    check(`[${label}] 의뢰 내역 카드`, cards >= 4, String(cards));
    check(`[${label}] 샘플 의뢰 4건`, (await page.locator(".inqCard.inqSample").count()) === 4);
    const firstCard = (await page.locator(".inqCard").first().innerText()).replace(/\n/g, " ");
    check(
      `[${label}] 의뢰 카드에 누가·언제·조건·총액`,
      /샘플|접수번호/.test(firstCard) && /원/.test(firstCard) && /평/.test(firstCard),
      firstCard.slice(0, 110),
    );
    const chipText = await page.locator(".inqCard").first().locator(".inqChips").innerText();
    check(`[${label}] 의뢰 조건 칩(지역·평수·등급)`, /평/.test(chipText) && /(실속형|표준형|고급형)/.test(chipText), chipText.replace(/\n/g, " "));
    const firstCardName = (await page.locator(".inqCard").first().locator(".inqWho strong").innerText()).trim();
    await page.locator('[data-do^="inq-sheet-"]').first().click();
    await page.waitForSelector("dialog[open] #quote-sheet", { timeout: 15000 });
    await page.waitForTimeout(900);
    const dlgInq = page.locator("dialog[open]");
    const sheetLogo = page.locator('.qs-title img[src$="brand-logo-full.png"]');
    check(`[${label}] 견적서 제목과 풀 로고 분리`, await sheetLogo.isVisible() &&
      await sheetLogo.evaluate((img) => {
        const text = document.createRange();
        text.selectNode(img.parentElement.firstChild);
        return img.naturalWidth > 0 && img.height >= 34 && img.height <= 42 &&
          text.getBoundingClientRect().right < img.getBoundingClientRect().left;
      }));
    const sheetTxt = (await dlgInq.innerText()).replace(/\n/g, " ");
    check(
      `[${label}] 의뢰건 상세 견적서 열림`,
      /의뢰건 견적서/.test(sheetTxt) && /집 계 표/.test(sheetTxt),
      sheetTxt.slice(0, 90),
    );
    check(`[${label}] 의뢰건 견적서에 접수번호`, /SAMPLE-|INQ-/.test(sheetTxt));
    check(
      `[${label}] 의뢰 카드 견적서 → 그 의뢰 건 이름·접수번호로 열림`,
      sheetTxt.includes(firstCardName) && (await page.evaluate(() =>
        document.querySelector("dialog[open] .inqSheetBar strong")?.textContent || "")).includes("의뢰건 견적서"),
      firstCardName,
    );
    /* 의뢰 카드의 `견적서` 버튼: `조건 불러오기 → 상세 견적서 열기`와 똑같이 창 안에서 바로 고칠 수 있어야 합니다. */
    const inqAdj = dlgInq.locator("[data-sheet-adj]");
    check(`[${label}] 의뢰 카드 견적서 → 창 안 세밀조정·현장 확인 즉시 노출`,
      (await inqAdj.count()) === 1 &&
        (await dlgInq.locator(".sheetAdj").evaluate((el) => el.open)) &&
        (await dlgInq.locator(".sheetAdj summary").innerText()).includes("세밀조정"));
    check(`[${label}] 의뢰 카드 견적서 → 14공정 금액칸·현장 확인·조정 전체 초기화`,
      (await inqAdj.locator("[data-amt]").count()) === 14 &&
        (await inqAdj.locator("[data-site-check]").count()) === 14 &&
        await inqAdj.locator('[data-do="amt-reset"]').isVisible());
    const inqQty = dlgInq.locator("#quote-sheet [data-line-qty]");
    const inqPrice = dlgInq.locator("#quote-sheet [data-line-price]");
    const inqLineChk = dlgInq.locator("#quote-sheet [data-line-site-check]");
    check(`[${label}] 의뢰 카드 견적서 → 품목 수량·단가 입력칸·품목 현장 확인`,
      (await inqQty.count()) > 0 && (await inqPrice.count()) > 0 && (await inqLineChk.count()) > 0 &&
        await inqQty.first().isVisible() && await inqPrice.first().isVisible() &&
        await inqLineChk.first().isEditable(),
      `${await inqQty.count()}/${await inqPrice.count()}/${await inqLineChk.count()}`);
    const inqGrand = async () => wonToNum(await dlgInq.locator("[data-sheet-grand]").innerText());
    const inqTotal0 = await inqGrand();
    // 품목 수량 수정 → 그 줄 금액·공정 소계·합계가 창 안에서 바로 다시 계산됩니다.
    const lineKey = await inqQty.first().getAttribute("data-line-qty");
    const lineAmount = async () => wonToNum(await dlgInq.locator(`[data-line-amount="${lineKey}"]`).innerText());
    const lineBefore = await lineAmount();
    const qtyBefore = Number(await inqQty.first().inputValue());
    const ovBefore = ovCalls.length;
    await inqQty.first().fill(String(qtyBefore + 1));
    await page.waitForTimeout(350);
    const lineAfter = await lineAmount();
    check(`[${label}] 의뢰 카드 견적서 → 창 안 품목 수량 수정·합계 재계산`,
      lineAfter > lineBefore && (await inqGrand()) === inqTotal0 + (lineAfter - lineBefore),
      `${lineBefore} → ${lineAfter} / 총 ${inqTotal0} → ${await inqGrand()}`);
    await page.waitForTimeout(900);
    check(`[${label}] 의뢰 카드 견적서 → 창 안 수정이 서버(/api/overrides)로 동기화`,
      ovCalls.slice(ovBefore).includes("PUT"), ovCalls.slice(ovBefore).join());
    // 공정 단위 현장 확인 → 금액은 합계에서 제외되고 파란 표시로 바뀝니다.
    const grpKey = await inqAdj.locator("[data-amt]").first().getAttribute("data-amt");
    const grpAmt = Number(await inqAdj.locator("[data-amt]").first().inputValue());
    const beforeCheck = await inqGrand();
    await inqAdj.locator("[data-site-check]").first().check();
    await page.waitForTimeout(600);
    check(`[${label}] 의뢰 카드 견적서 → 창 안 현장 확인 체크·합계 제외`,
      (await inqAdj.locator(".admAmtGrid .siteChecked").count()) === 1 &&
        (await inqGrand()) === beforeCheck - grpAmt &&
        (await dlgInq.locator("#quote-sheet").innerText()).includes("현장 확인 후"),
      `${beforeCheck} → ${await inqGrand()} (−${grpAmt}, ${grpKey})`);
    // 창 안 조정 전체 초기화 → 창·뒤 화면이 함께 이 의뢰의 기준 금액으로 원복됩니다.
    await inqAdj.locator('[data-do="amt-reset"]').click();
    await page.waitForTimeout(900);
    check(`[${label}] 의뢰 카드 견적서 → 창 안 조정 초기화로 원복`,
      (await inqGrand()) === inqTotal0 &&
        (await inqAdj.locator("[data-adj-count]").innerText()) === "조정 없음");
    await page.locator('[data-do="sheet-back"]').first().click();
    await page.waitForTimeout(1000);
    check(
      `[${label}] 의뢰건 견적서 닫으면 뒤 화면이 그 의뢰 조건 그대로`,
      (await page.locator("dialog[open]").count()) === 0 &&
        (await totalNum()) === inqTotal0 &&
        (await panel.locator("[data-adj-count]").first().innerText()) === "조정 없음" &&
        (await panel.locator(".inqSheetBar").innerText()).includes("의뢰 조건으로 작업 중") &&
        (await panel.locator("#adjustments [data-amt]").count()) === 14,
      `${await totalNum()} vs ${inqTotal0}`,
    );
    await page.click("header .brand");
    await checkStart("대시보드 로고");
    await page.click('header [data-do="mode-detail"]');
    check(`[${label}] 관리자 세밀조정 탭`, await page.locator('.modeBtn.on[data-do="mode-detail"]').isVisible());
    await panel.locator("#settings .dashOptions summary").click();
    await page.click('[data-do="admin-pw"]');
    check(`[${label}] 변경 창 열기`, await page.locator("#pwNew").isVisible());
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !history.state?.d);
    // 로그아웃 → 기억 삭제
    await page.locator('[data-do="admin-logout"]').first().click();
    await page.waitForTimeout(900);
    await checkStart("로그아웃");
    check(`[${label}] 로그아웃 시 관리자 UI 제거`, !(await privateUI.count()));
    check(
      `[${label}] 로그아웃 시 기억 삭제`,
      (await page.evaluate(() => localStorage.getItem("uncle-admin-pass"))) === null,
    );
  }
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);

  await page.goto(base + "?admin=1", { waitUntil: "networkidle" });
  check(`[${label}] ?admin=1 로그아웃 시 로그인 창`, await page.locator("#adminPw").isVisible());
  await page.keyboard.press("Escape");

  await page.waitForFunction(() => !history.state?.d);
  // (c) #admin 주소 (로그아웃 상태)
  await page.goto(base + "#admin", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  check(`[${label}] #admin 로그인 창`, (await page.locator("#adminPw").count()) === 1);
  check(`[${label}] #admin 주소 정리`, !/#admin/.test(page.url()), page.url());
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);

  // (d) /admin 경로 → #admin 으로 넘겨 바로 로그인 창
  await page.goto(base + "admin", { waitUntil: "networkidle" });
  await page.waitForTimeout(1800);
  check(`[${label}] /admin 경로 로그인 창`, (await page.locator("#adminPw").count()) === 1, page.url());
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  check(
    `[${label}] 로그아웃 후 손님 화면`,
    (await page.locator(".modeTabs").count()) === 0 && (await page.locator("#adminPw").count()) === 0,
  );

  /* ── 15-2. 하단 중앙 홈 버튼 · 고정 SNS 바 ── */
  const boxOf = (sel) =>
    page.evaluate((s) => {
      const el = document.querySelector(s);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        top: Math.round(r.top),
        bottom: Math.round(r.bottom),
        h: Math.round(r.height),
        pos: cs.position,
        disp: cs.display,
        vh: window.innerHeight,
      };
    }, sel);
  /** 화면에 실제로 걸쳐 있는 고정/붙박이 바가 SNS 바를 침범하는지 */
  const clash = (el, bar) =>
    !!el && el.disp !== "none" && el.h > 0 && el.top < el.vh && el.bottom > bar.top;

  check(`[${label}] 상단 홈은 로고만 유지`,
    (await page.locator('header [data-do="home"]:not(.brand)').count()) === 0);
  const checkBar = async ({ width, height }) => {
    const tag = `[${width}×${height}]`;
    const sns = await page.locator("#snsBar").evaluate((bar) => {
      // WCAG 상대 휘도. 반투명 전화번호는 실제 바 색 위에 합성한 뒤 비교합니다.
      const rgb = (color) => color.match(/[\d.]+/g).map(Number);
      const luminance = (channels) => {
        const [r, g, b] = channels.map((v) => {
          const c = v / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const background = getComputedStyle(bar).backgroundColor;
      const bg = rgb(background);
      const contrast = (el, base) => {
        const [r, g, b, alpha = 1] = rgb(getComputedStyle(el).color);
        const text = luminance([r, g, b].map((v, i) => v * alpha + base[i] * (1 - alpha)));
        const fill = luminance(base);
        return (Math.max(text, fill) + 0.05) / (Math.min(text, fill) + 0.05);
      };
      const items = [...bar.querySelectorAll("a, button")];
      const rects = items.map((el) => el.getBoundingClientRect());
      const centers = rects.map((r) => r.top + r.height / 2);
      const home = items[2];
      const r = bar.getBoundingClientRect();
      const scroll = document.scrollingElement;
      const labels = [...bar.querySelectorAll("span, small")].filter((el) => el.clientHeight);
      const cta = document.querySelector(".svSticky");
      return {
        height: r.height,
        fixed: getComputedStyle(bar).position === "fixed" && r.bottom === innerHeight,
        centered: home?.matches('button[data-do="home"]') && home.innerText.trim() === "홈" &&
          !!home.querySelector('svg[data-lucide="house"]') &&
          Math.abs(rects[2].left + rects[2].width / 2 - innerWidth / 2) < 1,
        oneRow: Math.max(...centers) - Math.min(...centers) <= 2 &&
          rects.every((a) => a.top >= r.top && a.bottom <= r.bottom && a.left >= r.left && a.right <= r.right),
        fits: rects.length === 5 && rects.every((a, i) =>
          a.height >= 34 && a.width > 0 && (i === 0 || rects[i - 1].right <= a.left) &&
          items[i].scrollWidth <= items[i].clientWidth + 1),
        noOverflow: scroll.scrollWidth <= scroll.clientWidth + 1 &&
          labels.every((el) => el.scrollHeight <= el.clientHeight + 1 &&
            el.scrollWidth <= el.clientWidth + 1 && getComputedStyle(el).whiteSpace === "nowrap"),
        offset: parseFloat(getComputedStyle(document.body).paddingBottom) === Math.ceil(r.height),
        dark: luminance(bg) < 0.2 && (bg[3] ?? 1) === 1 && background !== "rgb(255, 255, 255)" &&
          (!cta.offsetHeight || background !== getComputedStyle(cta).backgroundColor),
        background,
        minContrast: Math.min(...labels.map((el) => contrast(el, bg)),
          contrast(home, rgb(getComputedStyle(home).backgroundColor))),
        links: items.map((el) => ({
          label: el.innerText.replace(/\s+/g, " ").trim(),
          name: el.getAttribute("aria-label"),
          title: el.title,
          href: el.getAttribute("href"),
          target: el.getAttribute("target"),
        })),
      };
    });
    const compact = width <= 920;
    check(`${tag} 화면 맨 아래 고정`, sns.fixed);
    check(`${tag} 하단 바 가운데 홈 버튼`, sns.centered);
    check(`${tag} 하단 바 한 줄·높이 제한`, sns.oneRow && sns.height <= (compact ? 52 : 60), `${sns.height}px`);
    check(`${tag} 하단 5개 항목 겹침 없음·높이 34px 이상`, sns.fits);
    check(`${tag} 라벨 줄바꿈·넘침 없음`, sns.noOverflow);
    check(`${tag} 하단 바 실제 높이 보정`, sns.offset);
    check(`${tag} 상담 바와 구분되는 다크 배경`, sns.dark, sns.background);
    check(`${tag} 글자 대비 4.5 이상`, sns.minContrast >= 4.5, sns.minContrast.toFixed(2));
    const [brand, blog, , , instagram] = sns.links;
    const full = "엉클디자인 by 집고치는삼촌 0507-1357-1254";
    check(`${tag} 상호 전화 링크와 접근성 이름`,
      brand.href === "tel:050713571254" && brand.name === full && brand.title === full &&
      brand.label === (compact ? "집고삼" : full), brand.label);
    check(`${tag} SNS 전체 이름 유지`,
      blog.name === "네이버블로그" && blog.title === blog.name &&
      instagram.name === "인스타그램" && instagram.title === instagram.name);
    const names = compact ? "블로그|홈|유튜브|인스타" : "네이버블로그|홈|유튜브|인스타그램";
    const want = [
      "tel:050713571254",
      "https://blog.naver.com/ffffixus",
      null, // 홈 버튼
      "https://www.youtube.com/channel/UCTQDYakDlTt7gSH-zsIpyeA",
      "https://instagram.com/design_by_uncle",
    ];
    check(`${tag} 하단 바 순서와 링크`, sns.links.length === 5 &&
      want.every((url, i) => sns.links[i].href === url) &&
      sns.links.slice(1).map((l) => l.label).join("|") === names);
    check(`${tag} SNS 링크는 새 창(_blank)`,
      sns.links.slice(1).filter((l) => l.href).every((l) => l.target === "_blank"));
    await noHScroll(`하단 바 ${width}px`);
  };

  const sizes = mobile ? [{ width: 360, height: 800 }, viewport] : [viewport];
  for (const size of sizes) {
    await page.setViewportSize(size);
    await fresh();
    const tag = `[${size.width}×${size.height}]`;
    const brand = page.locator('header .brand[data-do="home"]');
    const homeName = "엉클디자인 by 집고치는삼촌 · 맨 처음 화면으로";
    check(`${tag} 헤더 심볼과 브랜드명`,
      await brand.locator('img.brandSym[src$="brand-symbol.png"][alt=""]').isVisible() &&
      await brand.locator(".brandName").innerText() === "UNCLE DESIGN");
    check(`${tag} 로고 홈 버튼 접근성 이름`,
      await brand.getAttribute("aria-label") === homeName && await brand.getAttribute("title") === homeName);
    const layout = await brand.evaluate(async (button) => {
      const image = button.querySelector("img");
      await Promise.all([document.fonts.ready, image.decode()]);
      const symbol = image.getBoundingClientRect();
      const name = button.querySelector(".brandName").getBoundingClientRect();
      const box = button.getBoundingClientRect();
      const header = button.closest("header");
      const project = header.querySelector(".project").getBoundingClientRect();
      const center = (r) => r.top + r.height / 2;
      return {
        width: box.width, height: box.height, gap: project.left - box.right,
        row: Math.abs(center(name) - center(symbol)) <= 2 &&
          Math.abs(center(project) - center(box)) <= 2 && symbol.right <= name.left &&
          name.right <= box.right + 1 && box.height <= header.getBoundingClientRect().height,
      };
    });
    check(`${tag} 로고 한 줄·헤더 높이 이내`, layout.row, `${layout.width.toFixed(2)}×${layout.height}px`);
    check(`${tag} 내 프로젝트와 겹침 없음`, layout.gap > 0, `${layout.gap.toFixed(2)}px`);
    await noHScroll(`헤더 ${size.width}px`);
    // 1~4단계: 이전/다음 줄이 SNS 바를 가리지 않음
    for (let s = 1; s <= 4; s++) {
      if (s > 1) {
        await page.click('[data-do="sv-next"]');
        await page.waitForTimeout(280);
      }
      await page.evaluate(() => {
        const el = document.querySelector("#survey");
        window.scrollTo(0, Math.round(el.offsetTop + 60));
      });
      await page.waitForTimeout(260);
      const foot = await boxOf(".svFoot");
      const bar = await boxOf("#snsBar");
      check(`[${size.width}px] ${s}단계 이전/다음 줄이 SNS 바와 겹치지 않음`, !clash(foot, bar), foot ? `${foot.top}-${foot.bottom}(${foot.pos}) / bar ${bar.top}` : "none");
    }

    // 결과 화면: 무료 상담 고정 바 · 맨 아래 관리자 버튼
    await page.click('[data-do="sv-result"]');
    await page.waitForTimeout(500);
    await page.evaluate(() => window.scrollTo(0, 700));
    await page.waitForTimeout(300);
    await checkBar(size);
    const stickyBar = await boxOf(".svSticky");
    const snsBar = await boxOf("#snsBar");
    check(`[${size.width}px] 결과 무료 상담 바가 SNS 바와 겹치지 않음`, !clash(stickyBar, snsBar), stickyBar ? `${stickyBar.top}-${stickyBar.bottom} / bar ${snsBar.top}` : "none");
    await page.click('[data-do="plan-save"]');
    await page.waitForSelector(".toast.on");
    const toast = await boxOf(".toast.on");
    check(`[${size.width}px] 토스트가 하단 바 위에 표시됨`, toast.bottom <= snsBar.top);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(400);
    const adminHit = await page.evaluate(() => {
      const el = document.querySelector("footer .adminLink");
      const b = document.querySelector("#snsBar").getBoundingClientRect();
      const a = el.getBoundingClientRect();
      const hit = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2);
      return { bottom: Math.round(a.bottom), barTop: Math.round(b.top), hit: !!hit && !!hit.closest(".adminLink") };
    });
    check(`[${size.width}px] 결과 맨 아래 관리자 버튼이 SNS 바에 가리지 않음`, adminHit.bottom <= adminHit.barTop && adminHit.hit, JSON.stringify(adminHit));

  }

  // 어느 화면에서든 상단 로고/하단 홈 → 맨 처음 화면(1단계 · 맨 위)
  const viewNow = () =>
    page.evaluate(() => ({
      title: document.querySelector("#survey .svTitle")?.textContent?.trim() || "",
      scrollY: Math.round(window.scrollY),
      detail: !!document.querySelector("#calc"),
      dialog: !!document.querySelector("dialog[open]"),
    }));
  const goTop = async (sel) => {
    await page.locator(sel).first().click();
    await page.waitForTimeout(500);
    const v = await viewNow();
    return { ...v, ok: /어디에 있는/.test(v.title) && v.scrollY === 0 && !v.detail && !v.dialog };
  };
  await page.evaluate(() => window.scrollTo(0, 900));
  await page.waitForTimeout(200);
  let homeView = await goTop('header .brand:visible');
  check(`[${label}] 결과 화면에서 로고 → 맨 처음 화면`, homeView.ok, `${homeView.title}@${homeView.scrollY}`);

  await page.click('[data-do="sv-next"]');
  await page.waitForTimeout(250);
  await page.click('[data-do="sv-next"]');
  await page.waitForTimeout(250);
  await page.click('[data-do="sv-next"]');
  await page.waitForTimeout(250);
  await page.evaluate(() => window.scrollTo(0, 800));
  await page.waitForTimeout(200);
  homeView = await goTop('header .brand:visible');
  check(`[${label}] 4단계에서 로고 → 맨 처음 화면`, homeView.ok, `${homeView.title}@${homeView.scrollY}`);
  // 하단 `홈` 버튼도 같은 곳으로
  await page.click('[data-do="sv-next"]');
  await page.waitForTimeout(250);
  homeView = await goTop('#snsBar [data-do="home"]:visible');
  check(`[${label}] 2단계에서 하단 홈 버튼 → 맨 처음 화면`, homeView.ok, `${homeView.title}@${homeView.scrollY}`);

  // 상세 견적 모드에서 홈
  if (mobile) {
    await page.locator('[data-do="menu"]:visible').first().click();
    await page.waitForTimeout(300);
    await page.locator('dialog[open] [data-do="home"]').first().click();
    await page.waitForTimeout(500);
    const menuHome = await viewNow();
    check(`[${label}] 메뉴의 '홈' → 맨 처음 화면`, /어디에 있는/.test(menuHome.title) && menuHome.scrollY === 0 && !menuHome.dialog, `${menuHome.title}@${menuHome.scrollY}`);
  }

  /* ── 16. 리소스·콘솔 ── */
  const brokenImgs = await page.evaluate(() =>
    [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc),
  );
  check(`[${label}] 깨진 이미지 없음`, brokenImgs.length === 0, brokenImgs.slice(0, 3).join(" "));
  check(`[${label}] 콘솔 오류 없음`, errors.length === 0, errors.slice(0, 3).join(" / "));
  check(`[${label}] 4xx·5xx 없음`, bad.length === 0, bad.slice(0, 3).join(" "));
  await noHScroll("마지막");

  /* ── 17. 뒤로가기 전 구간 (새 이력) ── */
  await fresh();
  await toResult();
  check(`[${label}] 뒤로가기 준비(결과)`, /예상 견적이 나왔습니다/.test(await page.locator(".svTitle").first().innerText()));
  await page.goBack();
  await page.waitForTimeout(400);
  check(`[${label}] 뒤로가기 결과→4단계`, /추가로 챙길/.test(await page.locator(".svTitle").first().innerText()));
  await page.goBack();
  await page.waitForTimeout(350);
  check(`[${label}] 뒤로가기 4→3단계`, /시공 범위/.test(await page.locator(".svTitle").first().innerText()));
  await page.goBack();
  await page.waitForTimeout(350);
  check(`[${label}] 뒤로가기 3→2단계`, /평수/.test(await page.locator(".svTitle").first().innerText()));
  await page.goBack();
  await page.waitForTimeout(350);
  check(`[${label}] 뒤로가기 2→1단계`, /어디에 있는/.test(await page.locator(".svTitle").first().innerText()));
  // 모달 열고 뒤로가기로 닫기
  if (mobile) await page.locator('[data-do="menu"]:visible').first().click();
  else await page.locator('header [data-do="save"]:visible').first().click();
  await page.waitForTimeout(400);
  check(`[${label}] 메뉴 모달 열림`, (await page.locator("dialog[open]").count()) === 1);
  await page.goBack();
  await page.waitForTimeout(400);
  check(`[${label}] 뒤로가기로 모달 닫힘`, (await page.locator("dialog[open]").count()) === 0);
  check(
    `[${label}] 모달 닫을 때 화면 위치 유지`,
    (await page.evaluate(() => window.scrollY)) >= 0,
    `scrollY=${await page.evaluate(() => Math.round(window.scrollY))}`,
  );

  await ctx.close();
}

async function checkLightScheme(viewport) {
  const ctx = await browser.newContext({ colorScheme: "dark", viewport });
  if (!live) await localWorker(ctx);
  const page = await ctx.newPage();
  await page.goto(base);
  await page.click('[data-do="preset-family"]');
  await page.waitForSelector(".svPanel");
  const colors = await page.evaluate(() => {
    const background = selector => getComputedStyle(document.querySelector(selector)).backgroundColor;
    const meta = name => document.querySelector(`meta[name="${name}"]`)?.content;
    return {
      dark: matchMedia("(prefers-color-scheme: dark)").matches,
      scheme: getComputedStyle(document.documentElement).colorScheme,
      meta: meta("color-scheme"),
      supported: meta("supported-color-schemes"),
      theme: meta("theme-color"),
      html: background("html"),
      body: background("body"),
      text: getComputedStyle(document.body).color,
      header: background("header"),
      brand: background("header .brand"),
      card: background(".svPanel"),
    };
  });
  const label = `[dark ${viewport.width}]`;
  check(`${label} 다크 설정 활성화`, colors.dark, JSON.stringify(colors));
  check(`${label} 라이트 메타·테마`, colors.meta === "light only" &&
    colors.supported === "light" && colors.theme === "#ffffff");
  check(`${label} 라이트 고정`, colors.scheme.includes("light") && colors.scheme.includes("only"));
  check(`${label} 페이지 배경·글자`, colors.html === "rgb(248, 250, 252)" &&
    colors.body === colors.html && colors.text === "rgb(17, 24, 39)");
  check(`${label} 흰 헤더·브랜드·카드`,
    [colors.header, colors.brand, colors.card].every(color => color === "rgb(255, 255, 255)"));
  await ctx.close();
}

await checkLightScheme({ width: 390, height: 844 });
await checkLightScheme({ width: 1280, height: 800 });
await suite("mobile", { width: 390, height: 844 });
await suite("desktop", { width: 1280, height: 800 });

/* ── 문서 메타(공유 미리보기) ── */
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(base, { waitUntil: "domcontentloaded" });
  const meta = await page.evaluate(() => Object.fromEntries(
    [...document.querySelectorAll("meta[property], meta[name]")].map((m) =>
      [m.getAttribute("property") || m.name, m.content]),
  ));
  const title = "엉클디자인 by 집고치는삼촌 | 인테리어 1분 예상 견적";
  const image = "https://uncle-design.pages.dev/og-image.png";
  check("공유 제목", meta["og:title"] === title && meta["twitter:title"] === title);
  check("공유 설명", meta["og:description"]?.includes("엉클디자인") &&
    meta["og:description"] === meta["twitter:description"]);
  check("공유 사이트 정보", meta["og:site_name"] === "엉클디자인 by 집고치는삼촌" &&
    meta["og:url"] === "https://uncle-design.pages.dev/" && meta["og:locale"] === "ko_KR");
  check("OG 이미지 절대 주소", meta["og:image"] === image);
  check("OG 이미지 크기와 형식", meta["og:image:width"] === "1200" &&
    meta["og:image:height"] === "630" && meta["og:image:type"] === "image/png");
  check("OG 이미지 대체 텍스트", meta["og:image:alt"] === "엉클디자인 by 집고치는삼촌 로고");
  check("트위터 대형 이미지", meta["twitter:card"] === "summary_large_image" && meta["twitter:image"] === image);
  check("PNG 파비콘", await page.locator('link[rel="icon"][type="image/png"]').getAttribute("href") === "./brand-symbol.png");
  check("애플 터치 아이콘", await page.locator('link[rel="apple-touch-icon"]').getAttribute("href") === "./brand-icon-180.png");
  for (const [file, width, height] of [
    ["brand-symbol.png", 546, 546], ["brand-logo-full.png", 940, 764],
    ["og-image.png", 1200, 630], ["brand-icon-180.png", 180, 180],
  ]) {
    if (!live) check(`dist/${file} 존재`, existsSync(path.join(ROOT, file)));
    const res = await page.request.get(new URL(file, base).href);
    const data = await res.body();
    check(`${file} HTTP 200 및 PNG 크기`, res.status() === 200 &&
      res.headers()["content-type"]?.startsWith("image/png") && data.length >= 24 &&
      data.toString("hex", 0, 8) === "89504e470d0a1a0a" &&
      data.readUInt32BE(16) === width && data.readUInt32BE(20) === height);
  }
  await ctx.close();
}

await browser.close();
server.close();

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) {
  console.log("실패:");
  failed.forEach((f) => console.log(" - " + f.name));
}
process.exit(failed.length ? 1 : 0);
