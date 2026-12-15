import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { adminAction, adminRoute, styleGuides, stylePhotos } from "../src/views.js";

test("관리자와 상세 주소만 로그인 진입으로 처리", () => {
  for (const path of ["?admin=1", "#admin", "?mode=detail", "#detail"])
    assert.ok(adminRoute(new URL(path, "https://example.org/")));
  assert.ok(!adminRoute(new URL("https://example.org/?admin=0#home")));
});

test("관리자 전환과 의뢰·금액·견적 액션 보호", () => {
  for (const action of ["mode-detail", "admin", "admin-sheet", "inq-sheet-0", "amt-reset", "print-quote", "scroll-calc"])
    assert.ok(adminAction(action));
  for (const action of ["home", "consult", "photo-0", "work-1"]) assert.ok(!adminAction(action));
});

test("여섯 스타일의 공간 사진 4장과 마감 가이드", () => {
  assert.equal(styleGuides.length, 6);
  styleGuides.forEach(({ wall, floor, concept, points }, i) => {
    assert.ok(wall && floor && concept && points.length === 3);
    const photos = stylePhotos(i);
    assert.deepEqual(photos.map(p => p.room), ["거실", "주방 / 식당", "안방", "욕실"]);
    assert.equal(new Set(photos.map(p => p.src)).size, 4);
    for (const { src } of photos) assert.ok(existsSync(new URL("../public/" + src, import.meta.url)), src);
  });
});
