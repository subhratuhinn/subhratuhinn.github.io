/* Adds a fingerprint of each script and stylesheet to its address in
   index.html, so a browser never pairs a new page with an old saved file.
   Runs by itself before every commit (.git/hooks/pre-commit). */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const at = f => new URL(f, import.meta.url), page = readFileSync(at("index.html"), "utf8");
const next = page.replace(/(href|src)="([\w-]+\.(?:css|js))(?:\?v=\w+)?"/g, (_, a, f) => `${a}="${f}?v=${createHash("sha256").update(readFileSync(at(f))).digest("hex").slice(0, 8)}"`);
if (next !== page) writeFileSync(at("index.html"), next);
