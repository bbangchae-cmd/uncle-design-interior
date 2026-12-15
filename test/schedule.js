// 희망 시공 일정 달력 — 날짜 계산·표기·완공 예상·의뢰 API 저장 검사
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  dateKey,
  parseDateKey,
  todayKey,
  dayPart,
  scheduleLabel,
  completionLabel,
  calendarMonth,
  shiftMonth,
  monthOf,
  monthIndex,
} from "../src/model.js";
import worker from "../worker/worker.js";

test("달력에서 고른 날짜는 '2027년 1월 중순 (1/15 시작)' 처럼 대략 표기로 바뀐다", () => {
  assert.equal(scheduleLabel("2027-01-15"), "2027년 1월 중순 (1/15 시작)");
  assert.equal(scheduleLabel("2027-01-05"), "2027년 1월 초순 (1/5 시작)");
  assert.equal(scheduleLabel("2027-01-25"), "2027년 1월 하순 (1/25 시작)");
  assert.equal(scheduleLabel("2026-12-31"), "2026년 12월 하순 (12/31 시작)");
  // 날짜가 아니면 빈 문자열 (예전 schedule 키만 있는 저장값은 달력 표기를 쓰지 않음)
  assert.equal(scheduleLabel(""), "");
  assert.equal(scheduleLabel("2027-1-5"), "");
  assert.equal(scheduleLabel(undefined), "");
});

test("날짜 키는 실제 존재하는 날짜만 통과시킨다", () => {
  assert.deepEqual(parseDateKey("2027-01-15"), {
    y: 2027,
    m: 1,
    d: 15,
    ms: Date.UTC(2027, 0, 15),
  });
  ["2026-02-31", "2026-13-01", "2026-00-10", "2026-04-31", "26-01-05", "", null].forEach((v) =>
    assert.equal(parseDateKey(v), null, String(v)),
  );
  assert.equal(dateKey(2027, 1, 5), "2027-01-05");
  assert.deepEqual(monthOf("2027-01-15"), { y: 2027, m: 1 });
  assert.equal(monthOf("몰라"), null);
});

test("공사 기간을 더해 완공 예상 시기를 알려 준다", () => {
  // 1월 15일 + 42일(5~6주 중 최대) = 2월 26일
  assert.equal(completionLabel("2027-01-15", 42), "2월 26일경 완공 예상");
  // 해를 넘기면 연도도 함께 표기
  assert.equal(completionLabel("2026-12-20", 42), "2027년 1월 31일경 완공 예상");
  assert.equal(completionLabel("2027-03-01", 35), "4월 5일경 완공 예상");
  assert.equal(completionLabel("", 42), "");
  assert.equal(completionLabel("2027-01-15", 0), "");
});

test("달력 한 달치는 일요일 시작 요일 칸과 지난 날짜·오늘을 표시한다", () => {
  // 2027-01-01 은 금요일 → 앞 빈칸 5칸 + 31일
  const jan = calendarMonth(2027, 1, "2026-12-15");
  assert.equal(jan.label, "2027년 1월");
  assert.equal(jan.cells.length, 5 + 31);
  assert.equal(jan.cells.filter((c) => c.empty).length, 5);
  assert.equal(jan.cells[5].key, "2027-01-01");
  assert.equal(jan.cells[5].dow, 5);
  assert.equal(jan.firstKey, "2027-01-01");
  assert.equal(jan.lastKey, "2027-01-31");

  const dec = calendarMonth(2026, 12, "2026-12-15");
  assert.equal(dec.cells.find((c) => !c.empty).d, 1);
  assert.equal(dec.cells.find((c) => !c.empty).dow, 2); // 2026-12-01 은 화요일
  assert.equal(dec.cells.find((c) => c.d === 14).past, true);
  assert.equal(dec.cells.find((c) => c.d === 15).today, true);
  assert.equal(dec.cells.find((c) => c.d === 15).past, false);
  assert.equal(dec.cells.find((c) => c.d === 16).past, false);
});

test("이전·다음 달 이동은 해를 넘겨도 정확하다", () => {
  assert.deepEqual(shiftMonth(2026, 12, 1), { y: 2027, m: 1 });
  assert.deepEqual(shiftMonth(2027, 1, -1), { y: 2026, m: 12 });
  assert.deepEqual(shiftMonth(2027, 1, 0), { y: 2027, m: 1 });
  assert.equal(monthIndex(2027, 1) - monthIndex(2026, 12), 1);
  assert.equal(dayPart(1), "초순");
  assert.equal(dayPart(10), "초순");
  assert.equal(dayPart(11), "중순");
  assert.equal(dayPart(21), "하순");
});

test("한국 시간 오늘 날짜를 날짜 키로 돌려준다", () => {
  // UTC 2026-12-14 16:30 = 한국 시간 2026-12-15 01:30
  assert.equal(todayKey(new Date("2026-12-14T16:30:00Z")), "2026-12-15");
  assert.equal(todayKey(new Date("2026-12-14T14:59:00Z")), "2026-12-14");
});

/* ── 의뢰 API: 달력에서 고른 시작일 저장 ── */
class FakeKV {
  constructor() {
    this.map = new Map();
  }
  async get(k) {
    return this.map.has(k) ? this.map.get(k) : null;
  }
  async put(k, v) {
    this.map.set(k, String(v));
  }
  async delete(k) {
    this.map.delete(k);
  }
}
const call = (env, path, { method = "GET", body, pass } = {}) =>
  worker.fetch(
    new Request(`https://uncle-design-ai.example${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(pass ? { "X-Admin-Password": pass } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    env,
  );
const sampleInquiry = {
  name: "김서연",
  phone: "010-2481-7735",
  agree: true,
  total: 59_783_500,
  duration: "5~6주",
  startDate: "2027-01-15",
  state: { building: "아파트", area: 30, startDate: "2027-01-15" },
};

test("손님이 고른 희망 시작일은 의뢰에 그대로 저장된다", async () => {
  const env = { UNCLE_CONFIG: new FakeKV() };
  const res = await call(env, "/api/inquiries", { method: "POST", body: sampleInquiry });
  assert.equal((await res.json()).ok, true);
  const list = await (await call(env, "/api/inquiries", { pass: "0000" })).json();
  const mine = list.inquiries.find((x) => !x.sample);
  assert.equal(mine.startDate, "2027-01-15");
  assert.equal(mine.state.startDate, "2027-01-15");
});

test("달력에 없는 날짜(2027-02-31 등)는 저장하지 않는다", async () => {
  const env = { UNCLE_CONFIG: new FakeKV() };
  await call(env, "/api/inquiries", {
    method: "POST",
    body: { ...sampleInquiry, startDate: "2027-02-31", state: { ...sampleInquiry.state, startDate: "2027-02-31" } },
  });
  const list = await (await call(env, "/api/inquiries", { pass: "0000" })).json();
  const mine = list.inquiries.find((x) => !x.sample);
  assert.equal(mine.startDate, "");
  assert.equal(mine.state.startDate, "");
});

test("예전 의뢰(schedule 키만 있는 값)도 schedule 로 남아 관리자 화면에서 읽힌다", async () => {
  const env = { UNCLE_CONFIG: new FakeKV() };
  await call(env, "/api/inquiries", {
    method: "POST",
    body: { ...sampleInquiry, startDate: "", schedule: "m1-2", state: { ...sampleInquiry.state, startDate: "" } },
  });
  const list = await (await call(env, "/api/inquiries", { pass: "0000" })).json();
  const mine = list.inquiries.find((x) => !x.sample);
  assert.equal(mine.schedule, "m1-2");
  assert.equal(mine.startDate, "");
});
