import express from "express";
import { rateLimit } from "express-rate-limit";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { quote } from "./src/model.js";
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
    const { name, phone, city, message, agree, area, style, selected, home } =
      req.body || {};
    if (
      ![name, city, home, phone].every(
        (s) => typeof s === "string" && s.trim() && s.length <= 80,
      ) ||
      typeof message !== "string" ||
      message.length > 1000 ||
      agree !== "on" ||
      !/^01[016789]\d{7,8}$/.test(phone) ||
      ![area, style].every(Number.isInteger) ||
      area < 1 ||
      area > 500 ||
      style < 0 ||
      style > 5 ||
      !Array.isArray(selected) ||
      selected.length > 7 ||
      !selected.every((i) => Number.isInteger(i) && i >= 0 && i < 7)
    )
      return res.sendStatus(400);
    const details = {
      name,
      phone,
      city,
      message,
      agree,
      home,
      area,
      style,
      selected,
      ...quote({ area, style, selected }),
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
