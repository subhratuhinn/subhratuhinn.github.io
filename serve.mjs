// Local preview: node serve.mjs, then open http://localhost:4323
// Answers byte ranges, which video seeking needs.
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const root = path.resolve(process.argv[2] || import.meta.dirname);
const types = { html: "text/html; charset=utf-8", css: "text/css", js: "text/javascript", mp4: "video/mp4", jpg: "image/jpeg", png: "image/png", svg: "image/svg+xml", webp: "image/webp", json: "application/json" };
http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (f.endsWith("/")) f += "index.html";
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.writeHead(404).end("Not found");
  const n = fs.statSync(f).size, h = { "Content-Type": types[f.split(".").pop()] || "application/octet-stream", "Accept-Ranges": "bytes", "Cache-Control": "no-store" }, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || "");
  const s = m ? +m[1] : 0, e = m && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (s > e) return r.writeHead(416, { "Content-Range": `bytes */${n}` }).end();   /* a page still holding an older, longer file */
  if (m) h["Content-Range"] = `bytes ${s}-${e}/${n}`; h["Content-Length"] = e - s + 1;
  r.writeHead(m ? 206 : 200, h); q.method === "HEAD" ? r.end() : fs.createReadStream(f, { start: s, end: e }).on("error", () => r.destroy()).pipe(r);
}).listen(4323, "127.0.0.1", () => console.log("http://localhost:4323"));
