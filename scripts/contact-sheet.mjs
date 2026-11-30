/**
 * Builds browsable contact sheets for picking the story photos.
 *
 * Every sub folder of the photo root becomes one self-contained HTML page with
 * lazy-loaded thumbnails, a full-size preview, tick boxes, a "hero" star and an
 * export of the chosen filenames. Picks are kept in the browser (localStorage),
 * so a sheet can be closed and reopened. Nothing is written inside the repo.
 *
 * Run with:
 *   node scripts/contact-sheet.mjs [photoRoot] [outputDir]
 *
 * Defaults: photoRoot = ~/Downloads/Marriage, outputDir = ~/Downloads/marriage-picker
 * Re-running skips thumbnails that already exist, so new folders can be added later.
 */
import { mkdir, readdir, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

const downloads = path.join(os.homedir(), "Downloads");
const ROOT = path.resolve(process.argv[2] ?? path.join(downloads, "Marriage"));
const OUT = path.resolve(process.argv[3] ?? path.join(downloads, "marriage-picker"));
const THUMB = 480;
const WORKERS = 6;
const IMAGE = /\.(jpe?g|png|webp)$/i;

const slug = (name) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const escapeHtml = (value) =>
  value.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

async function exists(file) {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

async function runPool(items, worker) {
  let next = 0;
  let done = 0;
  const lanes = Array.from({ length: WORKERS }, async () => {
    while (next < items.length) {
      const item = items[next++];
      await worker(item);
      done += 1;
      if (done % 100 === 0 || done === items.length) {
        process.stdout.write(`\r  thumbnails ${done}/${items.length}   `);
      }
    }
  });
  await Promise.all(lanes);
  process.stdout.write("\n");
}

async function buildFolder(folderName) {
  const folderPath = path.join(ROOT, folderName);
  const id = slug(folderName);
  const thumbDir = path.join(OUT, "thumbs", id);
  await mkdir(thumbDir, { recursive: true });

  const files = (await readdir(folderPath))
    .filter((name) => IMAGE.test(name))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  console.log(`${folderName}: ${files.length} photos`);

  const photos = new Array(files.length);
  await runPool(
    files.map((name, index) => ({ name, index })),
    async ({ name, index }) => {
      const thumbFile = path.join(thumbDir, `${name}.webp`);
      const source = path.join(folderPath, name);
      let width;
      let height;
      try {
        if (await exists(thumbFile)) {
          const meta = await sharp(thumbFile).metadata();
          width = meta.width;
          height = meta.height;
        } else {
          const info = await sharp(source, { failOn: "none" })
            .rotate()
            .resize({ width: THUMB, height: THUMB, fit: "inside", withoutEnlargement: true })
            .webp({ quality: 62 })
            .toFile(thumbFile);
          width = info.width;
          height = info.height;
        }
      } catch (error) {
        console.warn(`\n  skipped ${name}: ${error.message}`);
        return;
      }
      photos[index] = {
        f: name,
        w: width,
        h: height,
        t: `thumbs/${id}/${encodeURIComponent(name)}.webp`,
        o: pathToFileURL(source).href
      };
    }
  );

  const page = sheetHtml(folderName, id, photos.filter(Boolean));
  await writeFile(path.join(OUT, `${id}.html`), page);
  return { id, name: folderName, count: files.length };
}

const baseStyles = `
:root{--h:170px;--gold:#d8b46a;--bg:#15090b;--panel:#241114;--ink:#f3e7cf}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.4 system-ui,Segoe UI,sans-serif}
a{color:var(--gold)}
button{font:inherit;color:var(--ink);background:#3a1c20;border:1px solid #5b3338;border-radius:8px;padding:.4rem .8rem;cursor:pointer}
button:hover{border-color:var(--gold)}
button.on{background:var(--gold);color:#2b0e12;border-color:var(--gold)}
`;

function sheetHtml(folderName, id, photos) {
  const data = JSON.stringify({ id, folder: folderName, photos }).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(folderName)} | photo picker</title>
<style>${baseStyles}
header{position:sticky;top:0;z-index:5;background:rgba(21,9,11,.96);border-bottom:1px solid #3a1c20;padding:.6rem 1rem;display:flex;flex-wrap:wrap;gap:.6rem;align-items:center}
header h1{font-size:1.05rem;margin:0 .6rem 0 0;color:var(--gold)}
.count{margin-left:auto;font-variant-numeric:tabular-nums}
#grid{display:flex;flex-wrap:wrap;gap:6px;padding:10px}
figure{margin:0;position:relative;height:var(--h);background:#000;border-radius:4px;overflow:hidden;outline:3px solid transparent;flex:0 0 auto}
figure img{display:block;height:100%;width:auto;cursor:zoom-in}
figure.sel{outline-color:var(--gold)}
figure.hero{outline-color:#ff8a5c}
.tick,.star{position:absolute;top:6px;width:30px;height:30px;border-radius:50%;border:2px solid #fff;background:rgba(0,0,0,.45);color:#fff;display:grid;place-items:center;padding:0;font-size:16px;line-height:1}
.tick{left:6px}.star{right:6px}
figure.sel .tick{background:var(--gold);border-color:var(--gold);color:#2b0e12}
figure.hero .star{background:#ff8a5c;border-color:#ff8a5c;color:#2b0e12}
figcaption{position:absolute;left:0;right:0;bottom:0;padding:2px 6px;font-size:11px;background:linear-gradient(transparent,rgba(0,0,0,.8));opacity:0;transition:opacity .15s}
figure:hover figcaption{opacity:1}
#box{position:fixed;inset:0;z-index:20;background:rgba(0,0,0,.94);display:none;flex-direction:column}
#box.open{display:flex}
#bar{display:flex;gap:.6rem;align-items:center;padding:.6rem 1rem;flex-wrap:wrap}
#stage{flex:1;min-height:0;display:grid;place-items:center;padding:0 .5rem .5rem}
#stage img{max-width:100%;max-height:100%;object-fit:contain}
#toast{position:fixed;bottom:16px;left:50%;transform:translateX(-50%);background:var(--gold);color:#2b0e12;padding:.5rem 1rem;border-radius:8px;display:none;z-index:30}
@media (max-width:600px){:root{--h:120px}}
</style></head><body>
<header>
  <h1>${escapeHtml(folderName)}</h1>
  <a href="index.html">All folders</a>
  <button data-filter="all" class="on">All</button>
  <button data-filter="sel">Selected</button>
  <button data-filter="hero">Heroes</button>
  <button data-filter="portrait">Portrait</button>
  <button data-filter="landscape">Landscape</button>
  <label>Size <input id="size" type="range" min="90" max="420" value="170"></label>
  <span class="count"><b id="nSel">0</b> picked, <b id="nHero">0</b> hero</span>
  <button id="copy">Copy list</button>
  <button id="save">Download JSON</button>
  <button id="clear">Clear</button>
</header>
<div id="grid"></div>
<div id="box">
  <div id="bar">
    <button id="prev">Prev</button><button id="next">Next</button>
    <button id="boxSel">Pick (Space)</button><button id="boxHero">Hero (H)</button>
    <span id="boxName"></span>
    <button id="close" style="margin-left:auto">Close (Esc)</button>
  </div>
  <div id="stage"><img id="big" alt=""></div>
</div>
<div id="toast"></div>
<script>
const DATA = ${data};
const KEY = "pick:" + DATA.id;
const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
const state = { sel: new Set(saved.sel || []), hero: new Set(saved.hero || []) };
const grid = document.getElementById("grid");
let filter = "all", current = -1, lastClicked = -1;

function persist() {
  localStorage.setItem(KEY, JSON.stringify({ sel: [...state.sel], hero: [...state.hero] }));
  document.getElementById("nSel").textContent = state.sel.size;
  document.getElementById("nHero").textContent = state.hero.size;
}
function toast(text) {
  const el = document.getElementById("toast");
  el.textContent = text; el.style.display = "block";
  clearTimeout(toast.t); toast.t = setTimeout(() => (el.style.display = "none"), 1800);
}
function toggle(set, name) { set.has(name) ? set.delete(name) : set.add(name); }
function paint(i) {
  const fig = grid.children[i], name = DATA.photos[i].f;
  fig.classList.toggle("sel", state.sel.has(name));
  fig.classList.toggle("hero", state.hero.has(name));
  if (i === current) {
    document.getElementById("boxSel").classList.toggle("on", state.sel.has(name));
    document.getElementById("boxHero").classList.toggle("on", state.hero.has(name));
  }
}
function pick(i, range) {
  const name = DATA.photos[i].f;
  if (range && lastClicked >= 0) {
    const on = !state.sel.has(name);
    for (let k = Math.min(i, lastClicked); k <= Math.max(i, lastClicked); k++) {
      on ? state.sel.add(DATA.photos[k].f) : state.sel.delete(DATA.photos[k].f);
      paint(k);
    }
  } else { toggle(state.sel, name); paint(i); }
  lastClicked = i; persist(); applyFilter();
}
function setHero(i) {
  const name = DATA.photos[i].f;
  toggle(state.hero, name);
  if (state.hero.has(name)) state.sel.add(name);
  paint(i); persist(); applyFilter();
}
function applyFilter() {
  DATA.photos.forEach((p, i) => {
    const fig = grid.children[i];
    const show = filter === "all" ||
      (filter === "sel" && state.sel.has(p.f)) ||
      (filter === "hero" && state.hero.has(p.f)) ||
      (filter === "portrait" && p.h > p.w) ||
      (filter === "landscape" && p.w >= p.h);
    fig.style.display = show ? "" : "none";
  });
}
DATA.photos.forEach((p, i) => {
  const fig = document.createElement("figure");
  fig.style.aspectRatio = p.w + " / " + p.h;
  fig.innerHTML = '<img loading="lazy" decoding="async" width="' + p.w + '" height="' + p.h + '" src="' + p.t + '" alt="">' +
    '<button class="tick" title="Pick (shift-click for a range)">&#10003;</button>' +
    '<button class="star" title="Mark as hero">&#9733;</button>' +
    '<figcaption>' + p.f + '</figcaption>';
  fig.querySelector("img").addEventListener("click", () => openBox(i));
  fig.querySelector(".tick").addEventListener("click", (e) => pick(i, e.shiftKey));
  fig.querySelector(".star").addEventListener("click", () => setHero(i));
  grid.appendChild(fig);
  paint(i);
});
persist();

function visible(i) { return grid.children[i].style.display !== "none"; }
function step(dir) {
  let i = current;
  do { i += dir; } while (i >= 0 && i < DATA.photos.length && !visible(i));
  if (i >= 0 && i < DATA.photos.length) openBox(i);
}
function openBox(i) {
  current = i;
  document.getElementById("box").classList.add("open");
  document.getElementById("big").src = DATA.photos[i].o;
  document.getElementById("boxName").textContent = DATA.photos[i].f + "  (" + (i + 1) + "/" + DATA.photos.length + ")";
  paint(i);
}
function closeBox() { document.getElementById("box").classList.remove("open"); document.getElementById("big").src = ""; current = -1; }
document.getElementById("close").onclick = closeBox;
document.getElementById("prev").onclick = () => step(-1);
document.getElementById("next").onclick = () => step(1);
document.getElementById("boxSel").onclick = () => current >= 0 && pick(current, false);
document.getElementById("boxHero").onclick = () => current >= 0 && setHero(current);
document.addEventListener("keydown", (e) => {
  if (current < 0) return;
  if (e.key === "Escape") closeBox();
  else if (e.key === "ArrowRight") step(1);
  else if (e.key === "ArrowLeft") step(-1);
  else if (e.key === " ") { e.preventDefault(); pick(current, false); }
  else if (e.key.toLowerCase() === "h") setHero(current);
});
document.querySelectorAll("[data-filter]").forEach((b) => b.addEventListener("click", () => {
  filter = b.dataset.filter;
  document.querySelectorAll("[data-filter]").forEach((x) => x.classList.toggle("on", x === b));
  applyFilter();
}));
document.getElementById("size").addEventListener("input", (e) =>
  document.documentElement.style.setProperty("--h", e.target.value + "px"));

function exportText() {
  const lines = ["# " + DATA.folder];
  DATA.photos.forEach((p) => { if (state.sel.has(p.f)) lines.push(p.f + (state.hero.has(p.f) ? "   HERO" : "")); });
  return lines.join("\\n");
}
document.getElementById("copy").onclick = async () => {
  try { await navigator.clipboard.writeText(exportText()); toast("Copied " + state.sel.size + " filenames"); }
  catch { prompt("Copy this list", exportText()); }
};
document.getElementById("save").onclick = () => {
  const body = JSON.stringify({ folder: DATA.folder, selected: DATA.photos.map((p) => p.f).filter((f) => state.sel.has(f)), hero: DATA.photos.map((p) => p.f).filter((f) => state.hero.has(f)) }, null, 2);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type: "application/json" }));
  a.download = DATA.id + "-picks.json"; a.click();
};
document.getElementById("clear").onclick = () => {
  if (!confirm("Clear all picks in this folder?")) return;
  state.sel.clear(); state.hero.clear(); DATA.photos.forEach((_, i) => paint(i)); persist(); applyFilter();
};
</script></body></html>`;
}

function indexHtml(folders) {
  const data = JSON.stringify(folders);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Photo picker</title>
<style>${baseStyles}
main{max-width:640px;margin:0 auto;padding:2rem 1rem}
h1{color:var(--gold)}
li{margin:.6rem 0;font-size:1.1rem}
.n{opacity:.7;font-size:.9rem}
p{opacity:.85}
</style></head><body><main>
<h1>Pick the story photos</h1>
<p>Open a folder, click a photo to preview it, tick the ones you like (shift-click ticks a range) and star one hero per chapter, ideally a portrait shot. Picks are saved in this browser. When you are done, use "Export all picks" below, or "Copy list" on each page.</p>
<ul id="list"></ul>
<button id="all">Export all picks (JSON)</button>
<script>
const folders = ${data};
const list = document.getElementById("list");
folders.forEach((f) => {
  const saved = JSON.parse(localStorage.getItem("pick:" + f.id) || "{}");
  const li = document.createElement("li");
  li.innerHTML = '<a href="' + f.id + '.html">' + f.name + '</a> <span class="n">' + f.count + ' photos, ' + (saved.sel || []).length + ' picked, ' + (saved.hero || []).length + ' hero</span>';
  list.appendChild(li);
});
document.getElementById("all").onclick = () => {
  const out = {};
  folders.forEach((f) => {
    const saved = JSON.parse(localStorage.getItem("pick:" + f.id) || "{}");
    out[f.name] = { selected: saved.sel || [], hero: saved.hero || [] };
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: "application/json" }));
  a.download = "all-picks.json"; a.click();
};
</script></main></body></html>`;
}

await mkdir(OUT, { recursive: true });
const folders = (await readdir(ROOT, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

const built = [];
for (const folder of folders) {
  built.push(await buildFolder(folder));
}
await writeFile(path.join(OUT, "index.html"), indexHtml(built));
console.log(`\nDone. Open: ${path.join(OUT, "index.html")}`);
