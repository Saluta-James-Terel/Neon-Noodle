#!/usr/bin/env node
// Neon Noodle brand scanner. Node 18+, no dependencies.
// Usage: node .claude/skills/consistency-check/scripts/check-tokens.mjs [projectDir]
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, extname, basename } from "node:path";

const ROOT = process.argv[2] || ".";

const BRAND_HEX = {
  "#0b0a12": "--nn-night",
  "#16141f": "--nn-alley",
  "#252233": "--nn-steam",
  "#f4f1ea": "--nn-rice",
  "#9a96ad": "--nn-smoke",
  "#ff2e88": "--nn-pink",
  "#22e4ff": "--nn-cyan",
  "#ffb547": "--nn-broth",
};
const ALLOWED_FONTS = [
  "dela gothic one", "space grotesk", "space mono",
  "arial black", "system-ui", "sans-serif", "monospace", "ui-monospace", "inherit", "initial", "unset",
];
const SKIP_DIRS = new Set(["node_modules", ".git", ".claude", "dist", "build", ".vscode"]);
const EXTS = new Set([".css", ".html", ".htm", ".js", ".mjs", ".svg"]);

const findings = [];
const add = (level, code, file, line, msg) => findings.push({ level, code, file, line, msg });

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) { if (!SKIP_DIRS.has(name)) walk(p); }
    else if (EXTS.has(extname(name).toLowerCase())) scan(p);
  }
}

const lineOf = (text, idx) => text.slice(0, idx).split("\n").length;
const expandHex = (h) => {
  h = h.toLowerCase();
  if (h.length === 4) return "#" + [...h.slice(1)].map((c) => c + c).join("");
  if (h.length === 9) return h.slice(0, 7);
  return h;
};

// Split CSS into rules {selector, body, index}. Good enough for flat + one-level @media CSS.
function cssRules(css) {
  const rules = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const lead = m[1].length - m[1].trimStart().length;
    rules.push({ selector: m[1].trim(), body: m[2], index: m.index + lead });
  }
  return rules;
}

function scanCss(css, file, offset = 0, fullText = css) {
  const isTokens = basename(file) === "tokens.css";
  const L = (i) => lineOf(fullText, offset + i);
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, (s) => " ".repeat(s.length));

  if (!isTokens) {
    for (const m of noComments.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
      if (![4, 7, 9].includes(m[0].length)) continue;
      const hex = expandHex(m[0]);
      if (BRAND_HEX[hex]) add("warn", "RAW_HEX", file, L(m.index), `${m[0]} → use var(${BRAND_HEX[hex]})`);
      else add("error", "OFF_BRAND_HEX", file, L(m.index), `${m[0]} is not in the Neon Noodle palette`);
    }
    for (const m of noComments.matchAll(/\b(rgba?|hsla?)\(\s*\d/g))
      add("error", "OFF_BRAND_RGB", file, L(m.index), `${m[0]}…) literal — use a token or color-mix()`);
  }

  for (const m of noComments.matchAll(/font-family\s*:\s*([^;}]+)/g)) {
    const fams = m[1].split(",").map((f) => f.trim().replace(/["']/g, "").toLowerCase());
    for (const f of fams) {
      if (!f || f.startsWith("var(")) continue;
      if (!ALLOWED_FONTS.includes(f)) add("error", "FONT", file, L(m.index), `font "${f}" is not allowed`);
    }
  }

  const hasKeyframes = /@keyframes|animation(-name)?\s*:/.test(noComments);
  if (hasKeyframes && !/prefers-reduced-motion/.test(fullText))
    add("error", "MOTION", file, 1, "animations without a prefers-reduced-motion guard");

  for (const r of cssRules(noComments)) {
    const body = r.body;
    const neonBg = /background(-color)?\s*:\s*[^;]*var\(--nn-(pink|cyan|broth|primary|interactive|highlight)\)/.test(body);
    const lightText = /(^|[;\s])color\s*:\s*(#fff\b|#ffffff\b|white\b|var\(--nn-(rice|text)\))/i.test(body);
    if (neonBg && lightText)
      add("error", "WHITE_ON_NEON", file, L(r.index), `"${r.selector}" puts light text on a neon fill — use var(--nn-on-neon)`);

    if (/var\(--nn-glow-(pink|cyan)\)/.test(body) && /(^|[\s,>])(p|li|body|td|dd|small|span\.nn-body)\b/.test(r.selector) && !/:hover|:focus/.test(r.selector))
      add("warn", "GLOW_BODY", file, L(r.index), `glow on body-text selector "${r.selector}"`);

    if (/!important/.test(body) && !/prefers-reduced-motion/.test(fullText.slice(Math.max(0, offset + r.index - 300), offset + r.index)))
      add("warn", "IMPORTANT", file, L(r.index), `!important in "${r.selector}"`);

    if (/outline\s*:\s*(none|0)\b/.test(body) && !/box-shadow|outline-(color|style|width)/.test(body))
      add("warn", "OUTLINE_NONE", file, L(r.index), `"${r.selector}" removes outline without a replacement focus style`);
  }
}

function scanHtml(html, file) {
  for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi))
    scanCss(m[1], file, m.index + m[0].indexOf(m[1]), html);
  for (const m of html.matchAll(/style\s*=\s*"([^"]*)"/gi))
    scanCss(`x{${m[1]}}`, file, m.index, html);

  for (const m of html.matchAll(/<img\b[^>]*>/gi))
    if (!/\balt\s*=/.test(m[0])) add("error", "IMG_ALT", file, lineOf(html, m.index), "<img> missing alt");

  const jaRe = /<([a-z0-9]+)\b([^>]*)>([^<]*[぀-ヿ一-鿿][^<]*)</gi;
  for (const m of html.matchAll(jaRe)) {
    if (["script", "style", "title"].includes(m[1].toLowerCase())) continue;
    if (!/\blang\s*=\s*["']ja/.test(m[2]))
      add("warn", "JA_LANG", file, lineOf(html, m.index), `Japanese text "${m[3].trim().slice(0, 12)}" without lang="ja"`);
  }

  for (const m of html.matchAll(/<section\b[\s\S]*?<\/section>/gi)) {
    const n = (m[0].match(/nn-btn--primary/g) || []).length;
    if (n > 1) add("warn", "PRIMARY_COUNT", file, lineOf(html, m.index), `${n} primary buttons in one section`);
  }
}

function scanSvgOrJs(text, file) {
  // Only hex checks for JS/SVG (inline styles built in JS, SVG fills).
  for (const m of text.matchAll(/["'`(\s:=]#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)) {
    const hex = expandHex("#" + m[1]);
    const idx = m.index + 1;
    if (BRAND_HEX[hex]) add("warn", "RAW_HEX", file, lineOf(text, idx), `#${m[1]} → use var(${BRAND_HEX[hex]})`);
    else add("error", "OFF_BRAND_HEX", file, lineOf(text, idx), `#${m[1]} is not in the Neon Noodle palette`);
  }
}

// ----- Comment rules (see /neonnoodle-code-comments) -----
function scanComments(text, file, ext) {
  // NO_HEADER: a comment must appear before any code (HTML may have <!doctype> first).
  let head = text.replace(/^﻿/, "").trimStart();
  if (ext === ".html" || ext === ".htm") head = head.replace(/^<!doctype[^>]*>\s*/i, "").replace(/^<html[^>]*>\s*/i, "");
  if (ext === ".mjs" || ext === ".js") head = head.replace(/^#!.*\n\s*/, "");
  const startsWithComment = head.startsWith("<!--") || head.startsWith("/*") || head.startsWith("//");
  if (!startsWithComment && ext !== ".svg")
    add("warn", "NO_HEADER", file, 1, "file has no header comment describing what it does");

  // NO_JSDOC: every named JS function needs a /** … */ block right above it.
  if (ext === ".js" || ext === ".mjs") {
    const fnRe = /^[ \t]*(?:export\s+)?(?:async\s+)?(?:function\s+([A-Za-z_$][\w$]*)|(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:function\b|\([^)]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>))/gm;
    for (const m of text.matchAll(fnRe)) {
      const before = text.slice(0, m.index).trimEnd();
      if (!before.endsWith("*/") && !/\/\/[^\n]*$/.test(before))
        add("warn", "NO_JSDOC", file, lineOf(text, m.index), `function "${m[1] || m[2]}" has no comment above it`);
    }
  }

  // NO_SECTION_MARK: each <section>/<header>/<footer>/<nav> in HTML needs a comment just above it.
  if (ext === ".html" || ext === ".htm") {
    for (const m of text.matchAll(/<(section|header|footer)\b/gi)) {
      const before = text.slice(Math.max(0, m.index - 400), m.index).trimEnd();
      if (!before.endsWith("-->"))
        add("warn", "NO_SECTION_MARK", file, lineOf(text, m.index), `<${m[1]}> has no section marker comment above it`);
    }
  }

  // EDIT_MARKERS: info only — count customization points.
  const edits = (text.match(/EDIT:/g) || []).length;
  if (edits === 0 && (ext === ".js" || ext === ".html") && text.length > 1500)
    add("warn", "NO_EDIT_MARKS", file, 1, "no EDIT: markers — tag copy, prices, limits or timings people may change");
}

function scan(path) {
  const text = readFileSync(path, "utf8");
  const file = relative(ROOT, path) || path;
  const ext = extname(path).toLowerCase();
  if (ext === ".css") scanCss(text, file);
  else if (ext === ".html" || ext === ".htm") scanHtml(text, file);
  else scanSvgOrJs(text, file);
  scanComments(text, file, ext);
}

walk(ROOT);

const errors = findings.filter((f) => f.level === "error");
const warns = findings.filter((f) => f.level === "warn");
const byFile = {};
for (const f of findings) (byFile[f.file] ||= []).push(f);

if (!findings.length) {
  console.log("✔ Neon Noodle consistency check passed — no issues found.");
  process.exit(0);
}
for (const [file, list] of Object.entries(byFile)) {
  console.log(`\n${file}`);
  for (const f of list.sort((a, b) => a.line - b.line))
    console.log(`  ${f.level === "error" ? "✖" : "⚠"} ${String(f.line).padStart(4)}  ${f.code.padEnd(14)} ${f.msg}`);
}
console.log(`\n${errors.length} error(s), ${warns.length} warning(s).`);
process.exit(errors.length ? 1 : 0);
