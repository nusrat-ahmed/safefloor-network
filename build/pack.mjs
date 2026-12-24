// Copy out/live/<site> to out/deploy/<site> without runtime/ and rt/ (except the patched llm.js), video/ and the Astryx
// theme.css and fonts (served through rewrites), minifying JS, CSS and JSON so the upload is small.
import fs from "node:fs";
import path from "node:path";
import { transformSync } from "esbuild";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../out");
fs.rmSync(path.join(ROOT, "deploy"), { recursive: true, force: true });
for (const site of fs.readdirSync(path.join(ROOT, "live"))) {
  const src = path.join(ROOT, "live", site);
  const dst = path.join(ROOT, "deploy", site);
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const rel = path.relative(src, full);
      if (rel === "runtime" || rel === "rt" || rel === "video" || rel.endsWith(".hocon")) continue;
      // The Astryx theme.css and fonts come from the CDN through rewrites (see make.mjs).
      if (rel === path.join("astryx", "theme.css") || rel === path.join("astryx", "fonts")) continue;
      if (entry.isDirectory()) { walk(full); continue; }
      if (rel.startsWith(`astryx${path.sep}`)) {
        // The vendored Astryx theme files (CSS and woff2 fonts) are copied as they are.
        fs.mkdirSync(path.dirname(path.join(dst, rel)), { recursive: true });
        fs.copyFileSync(full, path.join(dst, rel));
        continue;
      }
      let text = fs.readFileSync(full, "utf8");
      if (rel.endsWith(".js")) {
        text = transformSync(text, { loader: "js", format: "esm", target: "es2022", minifyWhitespace: true, minifySyntax: true, legalComments: "none", charset: "utf8" }).code;
      } else if (rel.endsWith(".css")) {
        text = transformSync(text, { loader: "css", minify: true, charset: "utf8" }).code;
      } else if (rel.endsWith(".json")) {
        text = JSON.stringify(JSON.parse(text));
      }
      fs.mkdirSync(path.dirname(path.join(dst, rel)), { recursive: true });
      fs.writeFileSync(path.join(dst, rel), text);
    }
  };
  walk(src);
  // The patched llm.js (see runtime-patch/) is served from the site itself; the rest of runtime/ comes through a rewrite.
  fs.mkdirSync(path.join(dst, "runtime"), { recursive: true });
  fs.copyFileSync(path.join(src, "runtime/llm.js"), path.join(dst, "runtime/llm.js"));
  fs.mkdirSync(path.join(dst, "rt"), { recursive: true });
  fs.copyFileSync(path.join(src, "rt/llm.js"), path.join(dst, "rt/llm.js"));
  const files = [];
  const list = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const f = path.join(dir, e.name); if (e.isDirectory()) list(f); else files.push([path.relative(dst, f), fs.statSync(f).size]); } };
  list(dst);
  console.log(site, files.length, "files", files.reduce((s, f) => s + f[1], 0), "bytes");
}
