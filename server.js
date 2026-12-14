import express from "express";
import { rateLimit } from "express-rate-limit";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import {
  buildings,
  grades,
  processes,
  extras,
  furnitureOptions,
  quote,
} from "./src/model.js";
const app = express(),
  dir = process.env.DATA_DIR || "data";
mkdirSync(dir, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(dir + "/requests.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS requests (id INTEGER PRIMARY KEY, created INTEGER, details TEXT)",
);
function prune() {
  db.exec("DELETE FROM requests WHERE created < unixepoch('now','-90 days')");
}
prune();
setInterval(prune, 3600000).unref();
app.post(
  "/api/consult",
  rateLimit({ windowMs: 60000, limit: 20 }),
  express.json({ limit: "12kb" }),
  (req, res) => {
    const {
      name,
      phone,
      city,
      message,
      agree,
      building,
      grade,
      area,
      rooms,
      baths,
      scope,
      region,
      processes: chosenProcesses,
      extras: chosenExtras,
      counts: chosenCounts,
      style,
    } = req.body || {};
    const validKeys = (list, allowed) =>
      Array.isArray(list) &&
      list.length <= allowed.length &&
      list.every((k) => allowed.includes(k));
    const countable = [...extras, ...furnitureOptions].filter((e) => e.max);
    const validCounts = (c) =>
      c === undefined ||
      (!!c &&
        typeof c === "object" &&
        !Array.isArray(c) &&
        Object.entries(c).every(([k, v]) => {
          const e = countable.find((x) => x.key === k);
          return !!e && (v === 0 || (Number.isInteger(v) && v >= 1 && v <= e.max));
        }));
    if (
      ![name, city, phone].every(
        (s) => typeof s === "string" && s.trim() && s.length <= 80,
      ) ||
      typeof message !== "string" ||
      message.length > 1000 ||
      agree !== "on" ||
      !/^01[016789]\d{7,8}$/.test(phone) ||
      ![area, rooms, baths].every(Number.isInteger) ||
      area < 1 ||
      area > 200 ||
      rooms < 1 ||
      rooms > 5 ||
      baths < 1 ||
      baths > 3 ||
      !buildings.some((b) => b.key === building) ||
      !grades.some((g) => g.key === grade) ||
      !["full", "partial"].includes(scope) ||
      (region !== undefined && !["busan", "other"].includes(region)) ||
      !validKeys(chosenProcesses, processes.map((p) => p.key)) ||
      !validKeys(chosenExtras, [
        ...extras.map((e) => e.key),
        ...furnitureOptions.map((o) => o.key),
      ]) ||
      !validCounts(chosenCounts) ||
      !Number.isInteger(style) ||
      style < 0 ||
      style > 5
    )
      return res.sendStatus(400);
    const details = {
      name,
      phone,
      city,
      message,
      agree,
      building,
      grade,
      area,
      rooms,
      baths,
      scope,
      region,
      processes: chosenProcesses,
      extras: chosenExtras,
      counts: chosenCounts || {},
      style,
      ...quote({
        area,
        building,
        grade,
        rooms,
        baths,
        scope,
        region,
        processes: chosenProcesses,
        extras: chosenExtras,
        counts: chosenCounts,
      }),
    };
    res.json({
      id: db
        .prepare("INSERT INTO requests (created,details) VALUES(unixepoch(),?)")
        .run(JSON.stringify(details)).lastInsertRowid,
    });
  },
);
if (process.argv.includes("--dev")) {
  const vite = await import("vite");
  app.use(
    (
      await vite.createServer({
        server: {
          middlewareMode: true,
          fs: {
            deny: ["**/data/**", "**/*.sqlite*", "**/.env*", "**/.git/**"],
          },
        },
      })
    ).middlewares,
  );
} else app.use(express.static("dist"));
app.listen(Number(process.env.PORT || 5173));
