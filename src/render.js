// Render frames of scene.html with Playwright.
// usage:
//   node src/render.js stills <outdir> <scale> t1 t2 ...      -> PNG per time
//   node src/render.js video  <outdir> <scale> <fps> [from] [to] -> numbered PNG frames
//   node src/render.js static <outfile> <scale>               -> static cover (no particles)
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

(async () => {
  const [mode, out, scaleArg, ...rest] = process.argv.slice(2);
  const scale = parseFloat(scaleArg || "1");
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--disable-web-security"] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1620 }, deviceScaleFactor: scale });
  page.on("console", m => { if (m.type() === "error") console.error("console:", m.text()); });
  page.on("pageerror", e => console.error("pageerror:", e.message));
  await page.goto("file://" + path.resolve(__dirname, "scene.html"));
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  const shot = async (t, file, opts = {}) => {
    await page.evaluate(([t, o]) => window.render(t, o), [t, opts]);
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    await page.screenshot({ path: file, type: file.endsWith(".jpg") ? "jpeg" : "png", quality: file.endsWith(".jpg") ? 95 : undefined });
  };
  if (mode === "stills") {
    fs.mkdirSync(out, { recursive: true });
    for (const t of rest) await shot(parseFloat(t), path.join(out, `t_${String(t).padStart(5, "0")}.png`));
  } else if (mode === "video") {
    fs.mkdirSync(out, { recursive: true });
    const fps = parseFloat(rest[0] || "30"), from = parseFloat(rest[1] || "0"), to = parseFloat(rest[2] || "39");
    const n0 = Math.round(from * fps), n1 = Math.round(to * fps);
    const t0 = Date.now();
    for (let n = n0; n < n1; n++) {
      await shot(n / fps, path.join(out, `f_${String(n).padStart(5, "0")}.jpg`));
      if (n % 60 === 0) console.log(`frame ${n}/${n1}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
  } else if (mode === "prep") {
    // bake gate pieces: out = directory
    const ids = await page.evaluate(() => ["svgL", "svgR", "svgFrame", ...[...document.querySelectorAll(".tendril")].map(e => e.id)]);
    for (const id of ids) {
      await page.goto("file://" + path.resolve(__dirname, "scene.html") + "?prep=" + id);
      await page.waitForFunction(() => window.__ready === true);
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(out, `gate_${id}.png`), omitBackground: true });
      console.log("baked", id);
    }
  } else if (mode === "static") {
    await shot(99, out, { static: true });
  }
  await browser.close();
})();
