"use strict";
const fs = require("node:fs");
const path = require("node:path");
const read = (p) => fs.readFileSync(path.join(__dirname, p), "utf8");
const mime = { ".woff2": "font/woff2", ".png": "image/png", ".svg": "image/svg+xml" };
function data(file) {
  const bytes = fs.readFileSync(path.join(__dirname, file));
  return "data:" + mime[path.extname(file)] + ";base64," + bytes.toString("base64");
}
const css = read("style.css").replace(
  /url\(["']?(assets\/[\w.-]+)["']?\)/g,
  (_, p) => "url(" + data(p) + ")",
);
const html = read("index.html")
  .replace("assets/mark.svg", () => data("assets/mark.svg"))
  .replace(/<link rel="stylesheet" href="style.css"\s*\/?>/, () => "<style>" + css + "</style>")
  .replace(/<script src="(\w+\.js)"><\/script>/g, (_, name) => "<script>" + read(name) + "</script>");
if (/\b(?:src|href)="(assets\/|style\.css|\w+\.js)|url\(["']?assets\//.test(html))
  throw Error("External file left in offline bundle");
const notices = [
  "LICENSE",
  "assets/Galmuri-LICENSE.txt",
  "assets/Pretendard-LICENSE.txt",
  "assets/PressStart-LICENSE.txt",
]
  .map((f) => read(f))
  .join("\n\n");
fs.writeFileSync(
  process.argv[2] || "RUNWAY.html",
  html.replace("</body>", () => `<!--\n${notices.replaceAll("--", "—")}\n-->\n</body>`),
);
