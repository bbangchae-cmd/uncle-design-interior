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
import { quote, stages } from "../src/model.js";

const path = "/api/overrides";
const pass = "0000";
const overrides = { demolition: 0, overhead: 10_000_000_000 };
const payload = { overrides, siteChecks: ["bath"] };

test("조정값 인증 실패 응답은 저장된 금액과 체크를 포함하지 않는다", async () => {
  const e = env();
  await call(e, path, { method: "PUT", pass, body: payload });
  for (const method of ["GET", "PUT", "DELETE"]) {
    for (const password of [undefined, "wrong"]) {
      const res = await bodyOf(await call(e, path, {
        method, pass: password, body: method === "PUT" ? payload : undefined,
      }));
      assert.equal(res.status, 401);
      assert.equal("overrides" in res || "siteChecks" in res, false);
    }
  }
  assert.deepEqual((await bodyOf(await call(e, path, { pass }))).overrides, overrides);
});

test("조정 전체 교체, 체크 호환, 삭제", async () => {
  const e = env();
  const get = async () => bodyOf(await call(e, path, { pass }));
  const empty = { status: 200, ok: true, overrides: {}, siteChecks: [], updatedAt: null };
  assert.deepEqual(await get(), empty);
  const put = await bodyOf(await call(e, path, { method: "PUT", body: { ...payload, password: pass } }));
  assert.equal(put.status, 200);
  assert.equal(new Date(put.updatedAt).toISOString(), put.updatedAt);
  assert.deepEqual(await get(), { ...payload, ok: true, status: 200, updatedAt: put.updatedAt });
  const all = Object.fromEntries(stages.map((g, i) => [g.key, i]));
  assert.equal(Object.keys(all).length, 14);
  assert.equal((await call(e, path, { method: "PUT", pass, body: { overrides: all } })).status, 200);
  assert.deepEqual((await get()).overrides, all);
  assert.deepEqual((await get()).siteChecks, []);
  await call(e, path, { method: "PUT", pass, body: payload });
  const deleted = await bodyOf(await call(e, path, { method: "DELETE", pass }));
  assert.deepEqual(deleted, { status: 200, ok: true, overrides: {}, siteChecks: [] });
  const saved = JSON.parse(await e.UNCLE_CONFIG.get("amount_overrides"));
  assert.equal(new Date(saved.updatedAt).toISOString(), saved.updatedAt);
  assert.deepEqual(saved, { overrides: {}, siteChecks: [], updatedAt: saved.updatedAt });
  assert.deepEqual(await get(), { ...empty, updatedAt: saved.updatedAt });
});

test("손상된 KV JSON은 최초 저장 전 상태로 조회된다", async () => {
  const e = env();
  for (const raw of ["{", "null", "[]"]) {
    await e.UNCLE_CONFIG.put("amount_overrides", raw);
    assert.deepEqual(await bodyOf(await call(e, path, { pass })), {
      status: 200, ok: true, overrides: {}, siteChecks: [], updatedAt: null,
    });
  }
});

test("잘못된 공정, 금액, 체크 및 본문은 모두 거부", async () => {
  const e = env();
  for (const body of [
    null, [], 1, "bad", {}, { overrides: [] }, { overrides: null }, { overrides: { unknown: 1 } },
    ...[-1, 1.2, "1", [], true, null, 10_000_000_001].map((bath) => ({ overrides: { bath } })),
    ...[null, {}, "bath", ["unknown"], [1]].map((siteChecks) => ({ overrides, siteChecks })),
  ]) assert.equal((await call(e, path, { method: "PUT", pass, body })).status, 400);
});

test("기존 의뢰 조회 인증 유지", async () => {
  const e = env();
  assert.equal((await call(e, "/api/inquiries")).status, 401);
  assert.equal((await call(e, "/api/inquiries", { pass })).status, 200);
});

test("현장 확인은 조정보다 우선하고 한글 합계에서도 제외된다", () => {
  const plain = quote({ overrides: { demolition: 1234567 } });
  const checked = quote({ overrides: { demolition: 1234567 }, siteChecks: ["demolition", "demolition"] });
  assert.equal(checked.total, plain.total - 1234567);
  assert.equal(checked.siteCheckCount, 1);
  assert.equal(checked.siteCheckGroups[0].amount, 0);
  assert.equal(checked.siteCheckGroups[0].siteCheck, true);
  assert.equal(checked.korean, quote({ overrides: { demolition: 0 } }).korean);
});

const rawRequest = (method, body) =>
  new Request(`https://uncle-design-ai.example${path}`, {
    method,
    headers: { "X-Admin-Password": pass },
    body,
  });

test("빈 본문 스트림이 있는 DELETE도 저장된 조정액과 체크를 초기화한다", async () => {
  const e = env();
  assert.equal((await call(e, path, { method: "PUT", pass, body: payload })).status, 200);
  const request = rawRequest("DELETE", "");
  assert.ok(request.body);
  assert.equal((await worker.fetch(request, e)).status, 200);
  const saved = await bodyOf(await call(e, path, { pass }));
  assert.deepEqual(saved.overrides, {});
  assert.deepEqual(saved.siteChecks, []);
  assert.ok(saved.updatedAt);
});

test("빈 PUT과 깨진 JSON은 400이며 기존 값을 보존한다", async () => {
  const e = env();
  await call(e, path, { method: "PUT", pass, body: payload });
  for (const [method, body] of [["PUT", ""], ["PUT", "{"], ["DELETE", "{"]]) {
    assert.equal((await worker.fetch(rawRequest(method, body), e)).status, 400);
  }
  assert.deepEqual((await bodyOf(await call(e, path, { pass }))).overrides, overrides);
});
