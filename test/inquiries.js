// Worker(`uncle-design-ai`)의 견적 의뢰 API 검사 — 가짜 KV 로 실제 fetch 핸들러를 돌립니다.
import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../worker/worker.js";

class FakeKV {
  constructor() {
    this.map = new Map();
  }
  async get(key) {
    return this.map.has(key) ? this.map.get(key) : null;
  }
  async put(key, value) {
    this.map.set(key, String(value));
  }
  async delete(key) {
    this.map.delete(key);
  }
}

const env = () => ({ UNCLE_CONFIG: new FakeKV() });
const call = (e, path, { method = "GET", body, pass } = {}) =>
  worker.fetch(
    new Request(`https://uncle-design-ai.example${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(pass ? { "X-Admin-Password": pass } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    e,
  );
const bodyOf = async (res) => ({ status: res.status, ...(await res.json()) });

const sample = {
  name: "김서연",
  phone: "010-2481-7735",
  memo: "3월 입주 예정입니다",
  agree: true,
  total: 59_783_500,
  duration: "5~6주",
  schedule: "m1-2",
  state: {
    building: "아파트",
    area: 34,
    rooms: 3,
    baths: 2,
    scope: "full",
    region: "busan",
    grade: "표준형",
    style: 0,
    extras: ["aircon", "fan", "wardrobe"],
    counts: { aircon: 3, fan: 2, wardrobe: 1 },
    processes: [],
    materials: { wallpaper: 1 },
    schedule: "m1-2",
  },
};

test("관리자 비밀번호 기본값은 0000이고 1254는 통하지 않는다", async () => {
  const e = env();
  const old = await call(e, "/config", { method: "POST", body: { password: "1254", verify: true } });
  assert.equal(old.status, 401);
  const now = await call(e, "/config", { method: "POST", body: { password: "0000", verify: true } });
  const data = await bodyOf(now);
  assert.equal(data.ok, true);
  assert.equal(data.verified, true);
});

test("손님 의뢰는 이름·연락처·동의를 검사하고 접수번호를 돌려준다", async () => {
  const e = env();
  const noAgree = await bodyOf(await call(e, "/api/inquiries", { method: "POST", body: { ...sample, agree: false } }));
  assert.equal(noAgree.ok, false);
  assert.match(noAgree.error, /동의/);

  const badPhone = await bodyOf(await call(e, "/api/inquiries", { method: "POST", body: { ...sample, phone: "123" } }));
  assert.equal(badPhone.ok, false);
  assert.match(badPhone.error, /연락처/);

  const shortName = await bodyOf(await call(e, "/api/inquiries", { method: "POST", body: { ...sample, name: "김" } }));
  assert.equal(shortName.ok, false);

  const ok = await bodyOf(await call(e, "/api/inquiries", { method: "POST", body: sample }));
  assert.equal(ok.ok, true);
  assert.match(ok.inquiry.id, /^INQ-\d{6}-[0-9A-Z]{4}$/);
  assert.ok(ok.inquiry.createdAt);
});

test("의뢰 목록은 관리자만 읽을 수 있고, 처음 열면 샘플 4건이 채워진다", async () => {
  const e = env();
  await call(e, "/api/inquiries", { method: "POST", body: sample });

  const locked = await call(e, "/api/inquiries", {});
  assert.equal(locked.status, 401);

  const wrong = await call(e, "/api/inquiries", { pass: "1254" });
  assert.equal(wrong.status, 401);

  const first = await bodyOf(await call(e, "/api/inquiries", { pass: "0000" }));
  assert.equal(first.ok, true);
  assert.equal(first.inquiries.length, 5); // 실제 의뢰 1 + 샘플 4
  assert.equal(first.inquiries.filter((x) => x.sample).length, 4);
  const ids = first.inquiries.map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  // 최신순 정렬
  const times = first.inquiries.map((x) => x.createdAt);
  assert.deepEqual(times, [...times].sort().reverse());

  // 두 번째에는 샘플이 중복되지 않는다
  const second = await bodyOf(await call(e, "/api/inquiries", { pass: "0000" }));
  assert.equal(second.inquiries.length, 5);
});

test("샘플 4건은 사이트 기본 예제 4가지 조건을 담고 있다", async () => {
  const e = env();
  const list = (await bodyOf(await call(e, "/api/inquiries", { pass: "0000" }))).inquiries;
  const samples = list.filter((x) => x.sample);
  assert.equal(samples.length, 4);
  const presets = samples.map((x) => x.state.preset).sort();
  assert.deepEqual(presets, ["family", "honeymoon", "hotel", "refresh"]);
  const hotel = samples.find((x) => x.state.preset === "hotel");
  assert.equal(hotel.state.counts.aircon, 3);
  assert.ok(hotel.state.extras.includes("aircon"));
  const partial = samples.find((x) => x.state.preset === "refresh");
  assert.equal(partial.state.scope, "partial");
  samples.forEach((x) => {
    assert.match(x.name, /^샘플/);
    assert.equal(x.status, "신규");
  });
});

test("의뢰 상태 변경과 삭제는 관리자만 가능하다", async () => {
  const e = env();
  const created = (await bodyOf(await call(e, "/api/inquiries", { method: "POST", body: sample }))).inquiry;

  const denied = await call(e, `/api/inquiries/${created.id}`, {
    method: "PATCH",
    body: { status: "상담중" },
    pass: "1254",
  });
  assert.equal(denied.status, 401);

  const patched = await bodyOf(
    await call(e, `/api/inquiries/${created.id}`, {
      method: "PATCH",
      body: { status: "상담중" },
      pass: "0000",
    }),
  );
  assert.equal(patched.ok, true);
  assert.equal(patched.inquiry.status, "상담중");

  const badStatus = await bodyOf(
    await call(e, `/api/inquiries/${created.id}`, {
      method: "PATCH",
      body: { status: "몰라" },
      pass: "0000",
    }),
  );
  assert.equal(badStatus.ok, false);

  const deleted = await bodyOf(
    await call(e, `/api/inquiries/${created.id}`, { method: "DELETE", pass: "0000" }),
  );
  assert.equal(deleted.ok, true);
  const list = (await bodyOf(await call(e, "/api/inquiries", { pass: "0000" }))).inquiries;
  assert.equal(list.some((x) => x.id === created.id), false);
  // 샘플을 지워도 다시 자동 생성되지 않는다(한 번만 채움)
  assert.equal(list.filter((x) => x.sample).length, 4);
});

test("손님이 보낸 조건은 허용 범위로 정리되어 저장된다", async () => {
  const e = env();
  await call(e, "/api/inquiries", {
    method: "POST",
    body: {
      ...sample,
      state: {
        ...sample.state,
        area: 999,
        grade: "몰라",
        extras: ["aircon", "hack"],
        counts: { aircon: 99 },
        scope: "partial",
        processes: ["furniture", "wallpaper", "hack"],
        variants: { sash: "premium", door: "sliding" },
      },
    },
  });
  const list = (await bodyOf(await call(e, "/api/inquiries", { pass: "0000" }))).inquiries;
  const mine = list.find((x) => !x.sample);
  assert.equal(mine.state.area, 30); // 범위를 벗어난 평수는 기본값으로 보정
  assert.equal(mine.state.grade, "표준형");
  assert.deepEqual(mine.state.extras, ["aircon", "fan", "wardrobe"].filter((k) => k === "aircon"));
  assert.equal(mine.state.counts.aircon, undefined); // 범위를 벗어난 대수는 저장하지 않음(고객 화면에서 기본값 사용)
  assert.equal(mine.total, 59_783_500);
  // 부분 시공에서 고른 공정은 프런트(주방·가구=furniture)와 같은 키로 저장된다
  assert.deepEqual(mine.state.processes, ["furniture", "wallpaper"]);
  // 창호·중문 종류도 정해진 값만 저장된다
  assert.deepEqual(mine.state.variants, { sash: "premium", door: "sliding" });
});
