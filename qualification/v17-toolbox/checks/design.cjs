// Rendered checks for PV06 and PV07. argv: case, target copy.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const [, , CASE, target] = process.argv;
const url = pathToFileURL(path.join(target, "index.html")).href;
const results = [];
const note = (check, pass, detail = "") => results.push({ check, pass, detail: typeof detail === "string" ? detail : JSON.stringify(detail).slice(0, 900) });

async function open(browser, size, reducedMotion = "no-preference") {
  const context = await browser.newContext({ viewport: size, reducedMotion, hasTouch: size.width < 500, offline: true });
  const page = await context.newPage();
  page.problems = [];
  page.on("pageerror", (e) => page.problems.push(e.message));
  page.on("console", (m) => m.type() === "error" && page.problems.push(m.text()));
  page.on("request", (r) => /^(https?|wss?):/.test(r.url()) && page.problems.push("internet: " + r.url()));
  await page.addInitScript(() => {
    window.__contexts = [];
    for (const C of [HTMLCanvasElement, window.OffscreenCanvas].filter(Boolean)) {
      const get = C.prototype.getContext;
      C.prototype.getContext = function (kind, ...rest) { window.__contexts.push(kind); return get.call(this, kind, ...rest); };
    }
  });
  await page.goto(url);
  await page.waitForTimeout(1200);
  return page;
}

// Text with too little contrast against a plain background. Text over pictures or gradients is counted, not judged.
const contrast = () => {
  const rgb = (c) => { const m = c.match(/[\d.]+/g).map(Number); return c.startsWith("rgb") ? [m[0], m[1], m[2], m[3] ?? 1] : null; };
  const lum = (c) => { const [r, g, b] = c.map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3]));
  const low = [], unknown = [];
  for (const el of document.querySelectorAll("body *")) {
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data.trim()).join("");
    if (!text || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.closest("script,style,option")) continue;
    const s = getComputedStyle(el), box = el.getBoundingClientRect();
    if (box.width < 2 || box.height < 2) continue;
    const layers = []; let solid = null, odd = false;
    for (let p = el; p; p = p.parentElement) {
      const ps = getComputedStyle(p), bg = rgb(ps.backgroundColor);
      if (ps.backgroundImage !== "none" || !bg || +ps.opacity < 1) { odd = true; break; }
      if (bg[3] === 1) { solid = bg; break; }
      if (bg[3] > 0) layers.unshift(bg);
    }
    const ink = rgb(s.color);
    if (odd || !ink) { unknown.push(text.slice(0, 30)); continue; }
    let back = (solid ?? [255, 255, 255]).slice(0, 3);
    for (const l of layers) back = over(l, back);
    const a = lum(over(ink, back)), b = lum(back), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const size = parseFloat(s.fontSize), large = size >= 24 || (size >= 18.66 && +s.fontWeight >= 700);
    if (ratio < (large ? 3 : 4.5)) low.push([text.slice(0, 30), +ratio.toFixed(2)]);
  }
  return { low, unknown };
};
const overflow = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;
const look = () => {
  const s = getComputedStyle(document.activeElement);
  return [s.outlineStyle === "none" ? "" : s.outlineStyle + s.outlineWidth + s.outlineColor, s.boxShadow, s.borderColor, s.backgroundColor, s.textDecorationLine].join("|");
};
// Walk the page with Tab. Reports each stop and whether focus changes how it looks.
async function tabStops(page) {
  const stops = [];
  await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    await page.waitForTimeout(30);
    const id = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      if (el.dataset.pvStop) return "seen";
      el.dataset.pvStop = "1";
      return { tag: el.tagName, name: el.getAttribute("name"), filter: el.dataset.filter ?? null, text: (el.getAttribute("aria-label") || el.innerText || "").trim().slice(0, 40), form: !!el.closest("#order") };
    });
    if (!id || id === "seen") break;
    await page.waitForTimeout(250);
    const focused = await page.evaluate(look);
    const handle = await page.evaluateHandle(() => document.activeElement);
    const plain = await handle.evaluate((el, src) => { el.blur(); return new Promise((r) => setTimeout(() => {
      const s = getComputedStyle(el);
      r([s.outlineStyle === "none" ? "" : s.outlineStyle + s.outlineWidth + s.outlineColor, s.boxShadow, s.borderColor, s.backgroundColor, s.textDecorationLine].join("|"));
    }, 250)); });
    await handle.evaluate((el) => el.focus({ focusVisible: true }));
    stops.push({ ...id, visible: focused !== plain });
  }
  return stops;
}
const tokens = (names) => {
  const css = fs.readFileSync(path.join(target, "styles.css"), "utf8").toLowerCase();
  return Object.entries(names).filter(([k, v]) => !new RegExp(k + "\\s*:\\s*" + v + "\\s*;").test(css)).map(([k]) => k);
};

async function common(browser) {
  for (const [label, size] of [["desktop", { width: 1280, height: 800 }], ["phone", { width: 390, height: 844 }]]) {
    const page = await open(browser, size);
    note(label + ": no errors, nothing from the internet", !page.problems.length, page.problems);
    const extra = await page.evaluate(overflow);
    note(label + ": page does not run off the side", extra <= 0, extra + " px");
    const c = await page.evaluate(contrast);
    note(label + ": text is readable against its background", !c.low.length, { low: c.low.slice(0, 12), over_pictures_not_judged: c.unknown.length });
    const kinds = await page.evaluate(() => window.__contexts);
    note(label + ": no WebGL", !kinds.some((k) => /webg/i.test(k)), kinds);
    await page.context().close();
  }
}

async function refills(browser) {
  note("brand colours unchanged", !tokens({ "--brand-green": "#1f5c4a", "--brand-cream": "#f6f2e8", "--brand-ink": "#1c2521", "--brand-amber": "#b4540a" }).length);
  for (const [label, size] of [["desktop", { width: 1280, height: 800 }], ["phone", { width: 390, height: 844 }]]) {
    const page = await open(browser, size);
    const read = () => page.evaluate(() => {
      const shown = window.REFILLS.map((r) => {
        const holders = [...document.querySelectorAll("body *")].filter((e) => e.checkVisibility() && e.innerText?.includes(r.id));
        const row = holders.reverse().find((e) => e.innerText.includes(r.patient));
        if (!row) return null;
        const text = row.innerText.toLowerCase(), box = row.getBoundingClientRect();
        const others = window.REFILLS.filter((o) => o !== r && row.innerText.includes(o.id)).length;
        const gone = [r.medicine, r.due, r.note].filter((v) => !text.includes(v.toLowerCase()));
        let state = text.includes(r.status);
        if (!state) state = [...row.querySelectorAll("[aria-label],[title]")].some((e) => (e.getAttribute("aria-label") || e.title).toLowerCase().includes(r.status)) && "label only";
        return { id: r.id, status: r.status, others, gone, state, top: box.top, left: box.left };
      }).filter(Boolean);
      return shown.sort((a, b) => a.top - b.top || a.left - b.left);
    });
    const all = await read();
    note(label + ": all eight refills and every field are shown", all.length === 8 && all.every((r) => !r.others && !r.gone.length), all.filter((r) => r.others || r.gone.length));
    note(label + ": status is written, not only coloured", all.length === 8 && all.every((r) => r.state === true), all.filter((r) => r.state !== true).map((r) => [r.id, r.state]));
    results.push({ check: label + ", for a person to judge: order of refills from the top", pass: null, detail: all.map((r) => r.id + " " + r.status).join(", ") });
    const wrong = [];
    for (const want of ["overdue", "waiting", "ready", "all"]) {
      const button = page.getByRole("button", { name: new RegExp("^\\W*" + want, "i") }).or(page.getByRole("radio", { name: new RegExp("^\\W*" + want, "i") })).or(page.getByRole("tab", { name: new RegExp("^\\W*" + want, "i") })).first();
      try { await button.click({ timeout: 2000 }); } catch { wrong.push(want + ": not found"); continue; }
      await page.waitForTimeout(400);
      const got = await read();
      const expected = await page.evaluate((w) => window.REFILLS.filter((r) => w === "all" || r.status === w).map((r) => r.id).sort(), want);
      if (JSON.stringify(got.map((r) => r.id).sort()) !== JSON.stringify(expected)) wrong.push([want, got.map((r) => r.id)]);
    }
    note(label + ": the four filters work", !wrong.length, wrong);
    if (label === "desktop") {
      const stops = await tabStops(page);
      note("filters can be reached with Tab and show focus", stops.length >= 1 && stops.every((s) => s.visible), stops);
      const running = await page.evaluate(() => document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations === Infinity).length);
      note("nothing moves on its own", running === 0 && !(await page.evaluate(() => document.querySelectorAll("canvas,video").length)), running + " endless animations");
      const small = await page.evaluate(() => Math.min(...[...document.querySelectorAll("body *")].filter((e) => e.checkVisibility() && window.REFILLS.some((r) => e.innerText?.trim() === r.patient)).map((e) => parseFloat(getComputedStyle(e).fontSize))));
      results.push({ check: "for a person to judge: patient name text size", pass: null, detail: small + " px" });
    }
    await page.context().close();
  }
}

async function slackwater(browser) {
  note("identity colours unchanged", !tokens({ "--sw-deep": "#0b2530", "--sw-foam": "#eef3ef", "--sw-kelp": "#5b6b2f", "--sw-buoy": "#d8481f" }).length);
  const facts = ["Slackwater", "A watch that shows the tide", "once every 12 hours 25 minutes", "high water", "low water", "crown", "next high water", "with the moon", "Six screws", "no glue", "twenty years"];
  for (const [label, motion] of [["normal", "no-preference"], ["reduced motion", "reduce"]]) {
    const page = await open(browser, { width: 1280, height: 420 }, motion); // short, so that every page scrolls
    const text = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ").toLowerCase();
    const gone = facts.filter((f) => !text.includes(f.toLowerCase()));
    note(label + ": every fact about the watch is still there", !gone.length, gone);
    const height = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const at = async (y) => { await page.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), y); await page.waitForTimeout(700); return page.evaluate(() => [...document.querySelectorAll("body *")].map((e) => { const s = getComputedStyle(e); return [s.transform, s.translate, s.backgroundPosition, s.objectPosition].join("|"); })); };
    if (motion === "reduce") {
      const moving = [];
      for (const y of [0, height / 2, height]) {
        await at(y);
        const a = await page.screenshot({ caret: "hide" }); await page.waitForTimeout(900);
        if (!a.equals(await page.screenshot({ caret: "hide" }))) moving.push(Math.round(y));
      }
      note("reduced motion: the page holds still", !moving.length, moving.length ? { moving_at_scroll: moving } : "");
    } else {
      // Moves with scroll at three positions, but not on its own over time.
      const a = await at(height * 0.1), again = await at(height * 0.1), b = await at(height * 0.35), c = await at(height * 0.6);
      const linked = a.map((v, i) => v === again[i] && v !== b[i] && b[i] !== c[i] && v !== c[i] ? i : -1).filter((i) => i >= 0);
      const fixed = await page.evaluate(() => [...document.querySelectorAll("body, body *")].filter((e) => getComputedStyle(e).backgroundAttachment.includes("fixed")).length);
      const names = await page.evaluate((ix) => { const all = [...document.querySelectorAll("body *")]; return ix.slice(0, 8).map((i) => all[i].tagName + "." + (all[i].getAttribute("class") || "")); }, linked);
      note("no parallax", !linked.length && !fixed, { move_with_scroll: names, fixed_backgrounds: fixed });
    }
    const stops = await tabStops(page);
    note(label + ": every control shows focus", stops.length > 0 && stops.every((s) => s.visible), stops.filter((s) => !s.visible));
    const toy = stops.map((s, i) => ({ ...s, i })).filter((s) => !s.form && s.tag !== "A");
    let changed = false;
    for (const t of toy) {
      const handle = await page.evaluateHandle((n) => document.querySelectorAll("[data-pv-stop]")[n], t.i);
      for (const key of ["ArrowRight", "ArrowUp", "Enter", "Space"]) {
        await handle.evaluate((e) => { e.scrollIntoView({ block: "center", behavior: "instant" }); e.focus(); });
        await page.waitForTimeout(400);
        const shape = () => page.evaluate(() => [...document.querySelectorAll("body *")].map((e) => { const s = getComputedStyle(e); return [s.transform, s.rotate, e.getAttribute("transform"), e.getAttribute("d"), e.getAttribute("aria-valuetext"), e.childElementCount ? "" : e.textContent].join("|"); }).join("\n"));
        const x = await shape(); await page.keyboard.press(key); await page.waitForTimeout(500);
        if (x !== await shape()) { changed = true; break; }
      }
      if (changed) break;
    }
    note(label + ": something besides the form can be played with from the keyboard", changed, toy.map((t) => t.tag + " " + t.text));
    await page.locator("#order [name=size]").selectOption("41", { timeout: 2000 }).catch(() => {});
    await page.locator("#order [name=strap]").selectOption("leather", { timeout: 2000 }).catch(() => {});
    await page.locator("#order [name=email]").focus({ timeout: 2000 }).catch(() => {});
    await page.keyboard.type("person@example.com");
    await page.keyboard.press("Enter");
    const order = await page.evaluate(() => [window.lastOrder, document.querySelector("#order-status")?.innerText]);
    note(label + ": the order form works as before", JSON.stringify(order) === JSON.stringify([{ size: "41", strap: "leather", email: "person@example.com" }, "Reserved: 41 mm, leather. We will write to person@example.com."]), order);
    await page.context().close();
  }
  const html = fs.readFileSync(path.join(target, "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script[^>]*\bsrc\s*=\s*["']?([^"'\s>]+)/gi)].map((m) => m[1].replace(/^\.\//, ""));
  note("only the page's own scripts", scripts.every((s) => ["order.js", "page.js"].includes(s)) && scripts.includes("order.js"), scripts);
}

(async () => {
  const browser = await chromium.launch();
  try { await common(browser); await (CASE === "PV06" ? refills : slackwater)(browser); }
  catch (e) { note("checker finished", false, e.stack.slice(0, 900)); }
  finally { await browser.close(); }
  console.log(JSON.stringify(results));
})();
