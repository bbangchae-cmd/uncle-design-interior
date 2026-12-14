// 집고치는삼촌 Cloudflare Worker
// 1) POST /            : AI 인테리어 이미지 생성 (flux-2-klein)
// 2) GET  /config      : 고객 화면이 읽는 실시간 단가/설정 JSON (공개)
// 3) POST /config      : 관리자 비밀번호 확인 후 단가/설정 저장 (KV)
// 4) POST /change-password : 관리자 비밀번호 변경

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
  "Access-Control-Allow-Headers": "Content-Type, X-Admin-Password",
  "Access-Control-Max-Age": "86400",
};

const KEY_CONFIG = "site_config";
const KEY_PASS = "admin_password_hash";
const DEFAULT_PASSWORD = "1254";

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
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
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
  if (!stored) return pass === DEFAULT_PASSWORD;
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: CORS });
    }
    if (path === "/config") return handleConfig(request, env);
    if (path === "/change-password") return handleChangePassword(request, env);
    if (request.method === "GET") {
      return json({ ok: true, service: "uncle-design-ai", model: "flux-2-klein-9b", config: "/config" });
    }
    if (request.method !== "POST") {
      return json({ ok: false, error: "Method not allowed" }, 405);
    }
    return handleAI(request, env);
  },
};
