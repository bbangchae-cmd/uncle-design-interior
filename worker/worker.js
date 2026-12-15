// 집고치는삼촌 Cloudflare Worker
// 1) POST /            : AI 인테리어 이미지 생성 (flux-2-klein)
// 2) GET  /config      : 고객 화면이 읽는 실시간 단가/설정 JSON (공개)
// 3) POST /config      : 관리자 비밀번호 확인 후 단가/설정 저장 (KV)
// 4) POST /change-password : 관리자 비밀번호 변경

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS, GET, PUT, PATCH, DELETE",
  "Access-Control-Allow-Headers": "Content-Type, X-Admin-Password",
  "Access-Control-Max-Age": "86400",
};

const KEY_CONFIG = "site_config";
const KEY_PASS = "admin_password_hash";
const KEY_INQUIRIES = "inquiries";
const DEFAULT_PASSWORD = "0000";
// KV 에 저장된 해시가 없을 때(초기 상태·키 삭제) 쓰는 fallback = sha256("0000")
const DEFAULT_PASSWORD_HASH =
  "9af15b336e6a9619928537df30b2e6a2376569fcf9d7e773eccede65606529a0";
const INQUIRY_MAX = 300;

// 프론트엔드(src/model.js)의 DEFAULT_CONFIG와 같은 값이어야 합니다.
const DEFAULT_CONFIG = {
  version: 1,
  // 등급별 기준 평당 단가 (만원)
  gradeRates: { 실속형: 160, 표준형: 200, 고급형: 250 },
  // 추가 공정 기준 금액 (원) — 기준값에서 바꾸면 해당 공정 금액이 같은 비율로 조정됩니다.
  extraBase: {
    insulation: 5500000,
    sash: 7000000,
    aircon: 4500000,
    fan: 300000,
    door: 1600000,
  },
  // 맞춤 가구 옵션 단가 (원, 고정 금액)
  furniture: {
    island: 3200000,
    wardrobe: 1500000,
    fridge: 1250000,
    entry: 1950000,
  },
  // 공과잡비 평당 단가 (원)
  overhead: { full: 30000, partial: 20000 },
  // 타지역(경남·경북 등) 출장·숙박 경비 (원)
  travel: 2000000,
  // A/S 보증 문구
  warranty: "시공 완료 후 1년 무상 A/S 보증",
  updatedAt: null,
};

const STYLES = {
  "모던 화이트": "clean modern white minimalist Korean apartment interior, white walls, light oak flooring, recessed LED lighting, sleek built-in furniture",
  "내추럴 우드": "warm natural wood Korean apartment interior, warm oak wood cabinetry, cozy beige fabric sofa, linen curtains, soft natural daylight",
  "호텔식 베이지": "luxury hotel style beige Korean apartment interior, travertine stone accent wall, warm indirect cove lighting, champagne gold details",
  "모던 그레이": "chic modern grey Korean apartment interior, charcoal and light grey tones, matte porcelain tile floor, sleek minimalist furniture",
  "북유럽 감성": "Scandinavian Nordic Korean apartment interior, bright white walls and birch wood, indoor green plants, cozy pastel accents",
  "프리미엄 럭셔리": "high-end luxury Korean penthouse interior, dark walnut wood paneling, marble island, brass chandelier, dramatic warm lighting",
};

const ROOMS = {
  living: "spacious living room with large floor-to-ceiling windows and Korean apartment balcony view",
  kitchen: "modern kitchen and dining area with island counter, upper and lower cabinets, and pendant lights",
  bedroom: "cozy master bedroom with king bed, upholstered headboard, built-in wardrobe, and sheer curtains",
  bath: "clean modern bathroom with large porcelain tiles, floating vanity mirror with LED backlight, and glass shower booth",
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      "CDN-Cache-Control": "no-store",
      "Vary": "Origin",
    },
  });

const num = (value, min, max, fallback) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
};

const text = (value, max, fallback) => {
  const s = String(value ?? "").trim().replace(/\s+/g, " ");
  return s ? s.slice(0, max) : fallback;
};

async function sha256(value) {
  const data = new TextEncoder().encode(String(value));
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function sanitize(input = {}) {
  const d = DEFAULT_CONFIG;
  const c = typeof input === "object" && input ? input : {};
  const grades = c.gradeRates || {};
  const extra = c.extraBase || {};
  const furn = c.furniture || {};
  const over = c.overhead || {};
  return {
    version: 1,
    gradeRates: {
      실속형: num(grades["실속형"], 50, 1000, d.gradeRates["실속형"]),
      표준형: num(grades["표준형"], 50, 1000, d.gradeRates["표준형"]),
      고급형: num(grades["고급형"], 50, 1000, d.gradeRates["고급형"]),
    },
    extraBase: {
      insulation: num(extra.insulation, 0, 100000000, d.extraBase.insulation),
      sash: num(extra.sash, 0, 100000000, d.extraBase.sash),
      aircon: num(extra.aircon, 0, 100000000, d.extraBase.aircon),
      fan: num(extra.fan, 0, 10000000, d.extraBase.fan),
      door: num(extra.door, 0, 100000000, d.extraBase.door),
    },
    furniture: {
      island: num(furn.island, 0, 100000000, d.furniture.island),
      wardrobe: num(furn.wardrobe, 0, 100000000, d.furniture.wardrobe),
      fridge: num(furn.fridge, 0, 100000000, d.furniture.fridge),
      entry: num(furn.entry, 0, 100000000, d.furniture.entry),
    },
    overhead: {
      full: num(over.full, 0, 500000, d.overhead.full),
      partial: num(over.partial, 0, 500000, d.overhead.partial),
    },
    travel: num(c.travel, 0, 50000000, d.travel),
    warranty: text(c.warranty, 80, d.warranty),
    updatedAt: new Date().toISOString(),
  };
}

async function readConfig(env) {
  const raw = await env.UNCLE_CONFIG.get(KEY_CONFIG);
  if (!raw) return { ...DEFAULT_CONFIG, updatedAt: null };
  try {
    const saved = JSON.parse(raw);
    return { ...DEFAULT_CONFIG, ...saved };
  } catch {
    return { ...DEFAULT_CONFIG, updatedAt: null };
  }
}

async function isAdmin(env, given) {
  const pass = String(given ?? "");
  if (!pass) return false;
  const stored = await env.UNCLE_CONFIG.get(KEY_PASS);
  if (!stored) return (await sha256(pass)) === DEFAULT_PASSWORD_HASH;
  return (await sha256(pass)) === stored;
}

const passwordFrom = (request, body) =>
  request.headers.get("X-Admin-Password") || body?.password || body?.currentPassword || body?.current || "";

async function handleConfig(request, env) {
  if (request.method === "GET") {
    return json({ ok: true, config: await readConfig(env) });
  }
  if (request.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405);

  let body = {};
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "JSON 본문이 필요합니다." }, 400);
  }
  if (!(await isAdmin(env, passwordFrom(request, body)))) {
    return json({ ok: false, error: "비밀번호가 올바르지 않습니다." }, 401);
  }
  if (body.verify === true) return json({ ok: true, verified: true });

  const config = sanitize(body.config || body);
  await env.UNCLE_CONFIG.put(KEY_CONFIG, JSON.stringify(config));
  return json({ ok: true, verified: true, config });
}

async function handleChangePassword(request, env) {
  if (request.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405);
  let body = {};
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "JSON 본문이 필요합니다." }, 400);
  }
  if (!(await isAdmin(env, passwordFrom(request, body)))) {
    return json({ ok: false, error: "현재 비밀번호가 올바르지 않습니다." }, 401);
  }
  const next = String(body.newPassword || "").trim();
  if (next.length < 4 || next.length > 30) {
    return json({ ok: false, error: "새 비밀번호는 4~30자로 정해 주세요." }, 400);
  }
  await env.UNCLE_CONFIG.put(KEY_PASS, await sha256(next));
  return json({ ok: true, changed: true });
}

/* ══════════════════ 간편 견적 의뢰 (KV `inquiries`) ══════════════════
 * 손님이 결과 화면에서 남긴 의뢰를 KV 한 키(배열)로 보관합니다.
 *  - POST   /api/inquiries      (공개) 새 의뢰 접수
 *  - GET    /api/inquiries      (관리자) 의뢰 목록 (첫 요청에 샘플 4건을 채웁니다)
 *  - PATCH  /api/inquiries/:id  (관리자) 상태 변경 (신규/상담중/완료)
 *  - DELETE /api/inquiries/:id  (관리자) 삭제
 * 손님 개인정보(이름·연락처)는 관리자 비밀번호 없이 읽을 수 없습니다.
 */
const INQ_STATUS = ["신규", "상담중", "완료"];
const pad = (n, w = 2) => String(n).padStart(w, "0");
const makeId = () => {
  const d = new Date(Date.now() + 9 * 3600 * 1000);
  const tail = [...crypto.getRandomValues(new Uint8Array(2))]
    .map((b) => b.toString(36).toUpperCase().padStart(2, "0"))
    .join("")
    .slice(0, 4);
  return `INQ-${String(d.getUTCFullYear()).slice(2)}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}-${tail}`;
};

const phoneDigits = (v) => String(v || "").replace(/[^0-9]/g, "");
/** 달력에서 고른 희망 시작일(YYYY-MM-DD)만 저장합니다. */
const dateKey = (v) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || ""));
  if (!m) return "";
  const y = +m[1], mo = +m[2], d = +m[3];
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return "";
  const at = new Date(Date.UTC(y, mo - 1, d));
  return at.getUTCFullYear() === y && at.getUTCMonth() === mo - 1 && at.getUTCDate() === d
    ? `${m[1]}-${m[2]}-${m[3]}`
    : "";
};

function sanitizeState(raw) {
  const s = typeof raw === "object" && raw ? raw : {};
  const arr = (v, allowed, max) =>
    (Array.isArray(v) ? v : []).filter((k) => allowed.includes(k)).slice(0, max);
  const counts = {};
  if (s.counts && typeof s.counts === "object") {
    Object.entries(s.counts).forEach(([k, v]) => {
      const n = num(v, 0, 20, 0);
      if (n > 0) counts[String(k).slice(0, 20)] = n;
    });
  }
  const materials = {};
  if (s.materials && typeof s.materials === "object") {
    Object.entries(s.materials).forEach(([k, v]) => {
      materials[String(k).slice(0, 20)] = num(v, 0, 30, 0);
    });
  }
  // 창호·중문처럼 종류를 고르는 항목의 선택지. 정해진 값만 저장합니다.
  const variants = {};
  const allowedVariants = { sash: ["partial", "full", "premium"], door: ["slim", "swing", "sliding"] };
  if (s.variants && typeof s.variants === "object") {
    Object.entries(allowedVariants).forEach(([key, keys]) => {
      if (keys.includes(s.variants[key])) variants[key] = s.variants[key];
    });
  }
  return {
    building: ["아파트", "빌라·주택", "상가·사무실"].includes(s.building) ? s.building : "아파트",
    area: num(s.area, 8, 80, 30),
    rooms: num(s.rooms, 1, 5, 3),
    baths: num(s.baths, 1, 3, 2),
    scope: s.scope === "partial" ? "partial" : "full",
    region: s.region === "other" ? "other" : "busan",
    grade: ["실속형", "표준형", "고급형"].includes(s.grade) ? s.grade : "표준형",
    style: num(s.style, 0, 5, 0),
    extras: arr(
      s.extras,
      ["insulation", "sash", "aircon", "fan", "door", "island", "wardrobe", "fridge", "entry"],
      12,
    ),
    counts,
    variants,
    processes: arr(
      s.processes,
      // 프런트엔드(model.js processes)의 8개 공정 + 예전 저장값 호환용 "kitchen"
      ["wallpaper", "flooring", "furniture", "bath", "tile", "film", "electric", "door", "kitchen"],
      10,
    ),
    materials,
    startDate: dateKey(s.startDate),
    schedule: ["fast", "m1-2", "m2-3", "later"].includes(s.schedule) ? s.schedule : "",
    scheduleNote: text(s.scheduleNote, 30, ""),
    preset: text(s.preset, 20, ""),
  };
}

async function readInquiries(env) {
  const raw = await env.UNCLE_CONFIG.get(KEY_INQUIRIES);
  if (!raw) return [];
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((x) => x && x.id) : [];
  } catch {
    return [];
  }
}
const writeInquiries = (env, list) =>
  env.UNCLE_CONFIG.put(KEY_INQUIRIES, JSON.stringify(list.slice(0, INQUIRY_MAX)));

/** 사이트 기본 예제 4가지(추천 프리셋)를 그대로 샘플 의뢰로 넣어 둡니다. */
function sampleInquiries() {
  const now = Date.now();
  const base = { region: "busan", building: "아파트", materials: {}, processes: [] };
  const rows = [
    {
      name: "샘플 · 신혼부부 가성비",
      memo: "24평 실속형 · 붙박이장 1조 + 냉장고장. 3월 입주 예정입니다.",
      schedule: "m1-2",
      state: {
        ...base,
        area: 24,
        rooms: 2,
        baths: 1,
        grade: "실속형",
        style: 1,
        scope: "full",
        extras: ["wardrobe", "fridge"],
        counts: { wardrobe: 1 },
        preset: "honeymoon",
      },
    },
    {
      name: "샘플 · 아이 있는 집 수납형",
      memo: "34평 표준형 · 붙박이장 3조, 현관장·냉장고장까지. 방 4개·욕실 2개.",
      schedule: "m2-3",
      state: {
        ...base,
        area: 34,
        rooms: 4,
        baths: 2,
        grade: "표준형",
        style: 0,
        scope: "full",
        extras: ["wardrobe", "entry", "fridge"],
        counts: { wardrobe: 3 },
        preset: "family",
      },
    },
    {
      name: "샘플 · 호텔식 프리미엄",
      memo: "39평 고급형 · 시스템에어컨 3대 + 아일랜드 + 샷시 + 중문. 단내림 포함.",
      schedule: "later",
      state: {
        ...base,
        area: 39,
        rooms: 3,
        baths: 2,
        grade: "고급형",
        style: 2,
        scope: "full",
        extras: ["island", "aircon", "sash", "door"],
        counts: { aircon: 3 },
        variants: { sash: "full", door: "slim" },
        preset: "hotel",
      },
    },
    {
      name: "샘플 · 도배·바닥만 빠르게",
      memo: "24평 부분 시공 · 도배·바닥·필름만. 이사 전에 마무리하고 싶어요.",
      schedule: "fast",
      state: {
        ...base,
        area: 24,
        rooms: 2,
        baths: 1,
        grade: "실속형",
        style: 4,
        scope: "partial",
        extras: [],
        counts: {},
        processes: ["wallpaper", "flooring", "film"],
        preset: "refresh",
      },
    },
  ];
  return rows.map((r, i) => ({
    id: `SAMPLE-${i + 1}`,
    createdAt: new Date(now - (i + 1) * 36 * 3600 * 1000).toISOString(),
    name: r.name,
    phone: "010-0000-0000",
    memo: r.memo,
    status: "신규",
    sample: true,
    total: 0,
    duration: "",
    state: sanitizeState(r.state),
    schedule: r.schedule,
  }));
}

async function handleInquiries(request, env, id) {
  const admin = await isAdmin(env, passwordFrom(request));

  if (request.method === "GET" && !id) {
    if (!admin) return json({ ok: false, error: "비밀번호가 올바르지 않습니다." }, 401);
    let list = await readInquiries(env);
    // 첫 관리자 열람 때 기본 예제 4가지를 샘플 의뢰로 채워 둡니다(한 번만).
    if (!list.some((x) => x.sample) && !(await env.UNCLE_CONFIG.get("inquiries_seeded"))) {
      list = [...list, ...sampleInquiries()];
      await writeInquiries(env, list);
      await env.UNCLE_CONFIG.put("inquiries_seeded", new Date().toISOString());
    }
    const sorted = [...list].sort((a, b) =>
      String(b.createdAt).localeCompare(String(a.createdAt)),
    );
    return json({ ok: true, count: sorted.length, inquiries: sorted });
  }

  if (request.method === "POST" && !id) {
    let body = {};
    try {
      body = await request.json();
    } catch {
      return json({ ok: false, error: "JSON 본문이 필요합니다." }, 400);
    }
    const name = text(body.name, 20, "");
    const digits = phoneDigits(body.phone);
    const memo = text(body.memo, 120, "");
    if (name.length < 2) return json({ ok: false, error: "성함을 2자 이상 적어 주세요." }, 400);
    if (digits.length < 9 || digits.length > 11)
      return json({ ok: false, error: "연락처를 정확히 적어 주세요." }, 400);
    if (body.agree !== true)
      return json({ ok: false, error: "개인정보 수집·이용 동의가 필요합니다." }, 400);

    const list = await readInquiries(env);
    const inquiry = {
      id: makeId(),
      createdAt: new Date().toISOString(),
      name,
      phone: String(body.phone || "").trim().slice(0, 20),
      memo,
      status: "신규",
      sample: false,
      total: num(body.total, 0, 10000000000, 0),
      duration: text(body.duration, 20, ""),
      state: sanitizeState(body.state),
      startDate: dateKey(body.startDate || body.state?.startDate),
      schedule: ["fast", "m1-2", "m2-3", "later"].includes(body.schedule) ? body.schedule : "",
    };
    await writeInquiries(env, [inquiry, ...list]);
    return json({ ok: true, inquiry: { id: inquiry.id, createdAt: inquiry.createdAt } });
  }

  if (!admin) return json({ ok: false, error: "비밀번호가 올바르지 않습니다." }, 401);

  if (request.method === "PATCH" && id) {
    let body = {};
    try {
      body = await request.json();
    } catch {
      return json({ ok: false, error: "JSON 본문이 필요합니다." }, 400);
    }
    const status = String(body.status || "");
    if (!INQ_STATUS.includes(status))
      return json({ ok: false, error: "상태는 신규·상담중·완료 중 하나입니다." }, 400);
    const list = await readInquiries(env);
    const i = list.findIndex((x) => x.id === id);
    if (i < 0) return json({ ok: false, error: "의뢰를 찾을 수 없습니다." }, 404);
    list[i] = { ...list[i], status, updatedAt: new Date().toISOString() };
    await writeInquiries(env, list);
    return json({ ok: true, inquiry: list[i] });
  }

  if (request.method === "DELETE" && id) {
    const list = await readInquiries(env);
    const next = list.filter((x) => x.id !== id);
    if (next.length === list.length)
      return json({ ok: false, error: "의뢰를 찾을 수 없습니다." }, 404);
    await writeInquiries(env, next);
    return json({ ok: true, deleted: id });
  }

  return json({ ok: false, error: "Method not allowed" }, 405);
}

async function handleAI(request, env) {
  try {
    const fd = await request.formData();
    const style = String(fd.get("style") || "모던 화이트");
    const room = String(fd.get("room") || "living");
    const opts = String(fd.get("options") || "");
    const plan = fd.get("image");

    const styleDesc = STYLES[style] || STYLES["모던 화이트"];
    const roomDesc = ROOMS[room] || ROOMS.living;
    const optDesc = opts ? `, featuring ${opts}` : "";

    const prompt = plan
      ? `Based on the apartment floor plan layout and room structure shown in image 0, create a photorealistic eye-level interior design photograph of the ${roomDesc}, ${styleDesc}${optDesc}, architectural interior photography, natural lighting, high detail`
      : `Photorealistic eye-level interior design photograph of a Korean apartment ${roomDesc}, ${styleDesc}${optDesc}, architectural interior photography, natural lighting, high detail`;

    const form = new FormData();
    form.append("prompt", prompt);
    form.append("width", "1024");
    form.append("height", "768");
    if (plan && typeof plan !== "string") {
      form.append("input_image_0", plan);
    }

    const req = new Response(form);
    const out = await env.AI.run("@cf/black-forest-labs/flux-2-klein-9b", {
      multipart: {
        body: req.body,
        contentType: req.headers.get("content-type"),
      },
    });

    return json({ ok: true, model: "flux-2-klein-9b", image: out.image });
  } catch (err) {
    return json({ ok: false, error: err?.message || "AI generation failed" }, 500);
  }
}

const OVERRIDE_KEY = "amount_overrides";
const stageKeys = new Set([
  "demolition", "electric", "window", "door", "carpentry", "film", "tile",
  "bath", "paint", "wallpaper", "flooring", "furniture", "facility", "overhead",
]);
const isRecord = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

/* 세부 품목(줄) 단위 조정: "공정::품목" 키와 { price, qty } 값.
 * 품목 이름은 앱의 견적 단가표에서 오고, 서버는 키 모양·공정 이름·값 범위만 검사합니다.
 * 수량은 '주방가구 3.9식'처럼 소수(0.01 단위)가 쓰입니다.
 */
const LINE_KEY = /^[a-z]+::[^\u0000-\u001f]{1,116}$/;
const LINE_PRICE_MAX = 1_000_000_000;
const LINE_QTY_MAX = 100_000;
const LINE_MAX_ITEMS = 400;
const isLineKey = (key) =>
  typeof key === "string" && key.length <= 120 && LINE_KEY.test(key) && stageKeys.has(key.slice(0, key.indexOf("::")));
const isLineQty = (n) =>
  typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= LINE_QTY_MAX &&
  Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;
const isLineOverride = (v) =>
  isRecord(v) &&
  Number.isInteger(v.price) && v.price >= 0 && v.price <= LINE_PRICE_MAX &&
  isLineQty(v.qty);
const lineOverridesOk = (v) =>
  isRecord(v) &&
  Object.keys(v).length <= LINE_MAX_ITEMS &&
  Object.entries(v).every(([key, value]) => isLineKey(key) && isLineOverride(value));
const lineChecksOk = (v) =>
  Array.isArray(v) && v.length <= LINE_MAX_ITEMS && v.every(isLineKey);
const emptyAdjustments = () => ({ overrides: {}, siteChecks: [], lineOverrides: {}, lineSiteChecks: [] });

async function handleOverrides(request, env) {
  const { method } = request;
  const text = request.body ? await request.text() : "";
  let body;
  try {
    body = text.trim() ? JSON.parse(text) : undefined;
  } catch {
    body = null;
  }
  if (!(await isAdmin(env, passwordFrom(request, body)))) return json({ ok: false }, 401);
  if (body !== undefined && !isRecord(body)) return json({ ok: false }, 400);
  const kv = env.UNCLE_CONFIG;
  if (method === "GET") {
    const raw = await kv.get(OVERRIDE_KEY);
    let saved;
    try {
      saved = JSON.parse(raw);
    } catch {
      saved = null;
    }
    if (!isRecord(saved)) return json({ ok: true, ...emptyAdjustments(), updatedAt: null });
    return json({
      ok: true,
      overrides: saved.overrides ?? {},
      siteChecks: saved.siteChecks ?? [],
      lineOverrides: saved.lineOverrides ?? {},
      lineSiteChecks: saved.lineSiteChecks ?? [],
      updatedAt: saved.updatedAt ?? null,
    });
  }
  if (method === "DELETE") {
    // A timestamp distinguishes a reset from a new installation with local data to migrate.
    const reset = { ...emptyAdjustments(), updatedAt: new Date().toISOString() };
    await kv.put(OVERRIDE_KEY, JSON.stringify(reset));
    return json({ ok: true, ...emptyAdjustments() });
  }
  if (method !== "PUT") return json({ ok: false }, 405);
  const { overrides, siteChecks = [], lineOverrides = {}, lineSiteChecks = [] } = body || {};
  if (
    !isRecord(overrides) ||
    !Object.entries(overrides).every(([key, value]) =>
      stageKeys.has(key) && Number.isInteger(value) && value >= 0 && value <= 10_000_000_000
    ) ||
    !Array.isArray(siteChecks) || !siteChecks.every((key) => stageKeys.has(key)) ||
    !lineOverridesOk(lineOverrides) ||
    !lineChecksOk(lineSiteChecks)
  ) return json({ ok: false }, 400);
  const saved = {
    overrides,
    siteChecks: [...new Set(siteChecks)],
    lineOverrides,
    lineSiteChecks: [...new Set(lineSiteChecks)],
    updatedAt: new Date().toISOString(),
  };
  await kv.put(OVERRIDE_KEY, JSON.stringify(saved));
  return json({ ok: true, ...saved });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: CORS });
    }
    if (path === "/api/overrides") return handleOverrides(request, env);
    if (path === "/config") return handleConfig(request, env);
    if (path === "/change-password") return handleChangePassword(request, env);
    if (path === "/api/inquiries") return handleInquiries(request, env, "");
    if (path.startsWith("/api/inquiries/"))
      return handleInquiries(
        request,
        env,
        decodeURIComponent(path.slice("/api/inquiries/".length)),
      );
    if (request.method === "GET") {
      return json({
        ok: true,
        service: "uncle-design-ai",
        model: "flux-2-klein-9b",
        config: "/config",
        inquiries: "/api/inquiries",
      });
    }
    if (request.method !== "POST") {
      return json({ ok: false, error: "Method not allowed" }, 405);
    }
    return handleAI(request, env);
  },
};
