import test from "node:test";
import assert from "node:assert/strict";
import { calendarMonth, completion, dateLabel, localDay, validDate } from "../src/schedule.js";
import { duration } from "../src/model.js";
import worker from "../worker/worker.js";

test("현지 날짜, 일요일 시작 달력, 윤년과 연도 경계", () => {
  assert.equal(localDay(new Date(2027, 0, 1, 0, 1)), "2027-01-01");
  const jan = calendarMonth("2026-12", 1);
  assert.equal(jan.title, "2027년 1월");
  assert.equal(jan.start, 5);
  assert.equal(jan.dates.at(-1), "2027-01-31");
  assert.equal(calendarMonth(jan.key, -1).key, "2026-12");
  assert.equal(calendarMonth("2028-02").dates.at(-1), "2028-02-29");
  assert.equal(calendarMonth("2027-02").dates.length, 28);
});

test("시작일의 초순·중순·하순 경계", () => {
  for (const [day, part] of [[10, "초순"], [11, "중순"], [15, "중순"], [20, "중순"], [21, "하순"]]) {
    assert.equal(dateLabel(`2027-01-${day}`), `2027년 1월 ${part} (1/${day} 시작)`);
  }
});

test("예상 완공은 견적의 상한 일수를 적용하고 부분 공사도 약을 한 번만 붙인다", () => {
  assert.equal(completion("2027-01-15", duration({ area: 32 })), "2월 26일경 완공 예상 (약 5~6주)");
  assert.equal(completion("2027-12-01", duration({ area: 40 })), "1월 19일경 완공 예상 (약 6~7주)");
  const partial = duration({ scope: "partial", processes: ["flooring"] });
  assert.equal(completion("2028-02-28", partial), `3월 ${partial.days - 1}일경 완공 예상 (약 ${partial.short})`);
});

test("앱과 Worker 의뢰 접수는 실제 존재하는 YYYY-MM-DD만 보존한다", async () => {
  for (const startDate of ["2028-02-29", "2027-02-29", "2027-04-31", "2027-1-1", "2027-13-01", 1, null]) {
    const expected = startDate === "2028-02-29" ? startDate : "";
    assert.equal(validDate(startDate), expected);
    const kv = new Map();
    kv.put = kv.set;
    const request = new Request("https://example.org/api/inquiries", {
      method: "POST",
      body: JSON.stringify({
        name: "테스트", phone: "01000000000", agree: true,
        state: { startDate, schedule: "later", scheduleNote: "봄" },
      }),
    });
    const res = await worker.fetch(request, { UNCLE_CONFIG: kv });
    assert.equal(res.status, 200);
    const [saved] = JSON.parse(kv.get("inquiries"));
    assert.equal(saved.startDate, expected);
    assert.equal(saved.state.startDate, expected);
    assert.equal(saved.state.schedule, "later");
    assert.equal(saved.state.scheduleNote, "봄");
  }
});
