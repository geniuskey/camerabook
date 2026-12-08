// This book moved to a new shelf. After the build, every page in the output
// directory is replaced by a short notice that sends readers and search engines
// to the same path at the new address (an immediate refresh plus a canonical
// link), and the sitemap is removed. The book's sources stay as they were.
// Usage: node .github/moved.mjs <output dir> <new base URL, no trailing slash>
import { readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const [dir, base] = process.argv.slice(2);
if (!dir || !/^https:\/\/[^/]+\/[^/]+$/.test(base ?? "")) {
  throw new Error("usage: node .github/moved.mjs <dir> https://<host>/<book>");
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const page = (target, script) => `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>새 주소로 옮겼습니다</title>
<link rel="canonical" href="${esc(target)}">
<meta http-equiv="refresh" content="0; url=${esc(target)}">
<script>${script}</script>
</head>
<body>
<p>이 책은 새 주소로 옮겼습니다: <a href="${esc(target)}">${esc(target)}</a></p>
</body>
</html>
`;
// Keep the query string and fragment when the browser runs the script.
const keep = (target) => `location.replace(${JSON.stringify(target)} + location.search + location.hash);`;

let count = 0;
const walk = (d) => {
  for (const name of readdirSync(d)) {
    const file = path.join(d, name);
    if (statSync(file).isDirectory()) { walk(file); continue; }
    if (!name.endsWith(".html")) continue;
    const rel = path.relative(dir, file).split(path.sep).join("/");
    if (rel === "404.html") continue;
    const target = `${base}/${rel.replace(/(^|\/)index\.html$/, "$1")}`;
    writeFileSync(file, page(target, keep(target)));
    count++;
  }
};
walk(dir);

// Any other address: the same path at the new shelf.
const prefix = JSON.stringify(base);
writeFileSync(
  path.join(dir, "404.html"),
  page(`${base}/`, `location.replace(${prefix} + location.pathname + location.search + location.hash);`)
    .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex">'),
);
rmSync(path.join(dir, "sitemap.xml"), { force: true });
writeFileSync(path.join(dir, "robots.txt"), "User-agent: *\nAllow: /\n");
console.log(`moved: ${count} pages now point at ${base}/`);
