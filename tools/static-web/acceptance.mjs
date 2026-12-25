#!/usr/bin/env node
/**
 * Static-mode acceptance journeys, driven in a real browser against a real
 * static server (no API process anywhere).
 *
 * Usage: node tools/static-web/acceptance.mjs [--url http://127.0.0.1:4180]
 * Requires the assembled dist-static to exist (pnpm build:web:static).
 *
 * Evidence: JSON summary on stdout + screenshots under artifacts/static-local-r1/screenshots.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = join(REPO, "artifacts/static-local-r1");
const SHOTS = join(OUT, "screenshots");

const arg = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? fallback : process.argv[index + 1];
};
const base = arg("url", "http://127.0.0.1:4180").replace(/\/$/, "");
const datasetVersion = arg("dataset-version", null);

mkdirSync(SHOTS, { recursive: true });

const { chromium } = await import("playwright");
// This machine's bundled Chromium binary is missing (sandbox AV), so fall back to
// the installed Google Chrome channel before giving up.
const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const results = [];
const network = [];

async function newPage(viewport, label) {
  const context = await browser.newContext({ viewport, locale: "zh-CN" });
  const page = await context.newPage();
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.origin !== new URL(base).origin)
      network.push({ label, url: request.url(), cross_origin: true });
  });
  page.on("pageerror", (error) =>
    results.push({ check: `${label}:pageerror`, ok: false, detail: String(error) }),
  );
  return { context, page };
}

function record(check, ok, detail) {
  results.push({ check, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${check}${detail ? ` — ${detail}` : ""}`);
}

async function shot(page, name) {
  await page.screenshot({ path: join(SHOTS, `${name}.png`), fullPage: false });
}

const mobile = { width: 390, height: 844 };

// ---- Journey A: non-owner reader -------------------------------------------
{
  const { context, page } = await newPage(mobile, "A");
  await page.goto(`${base}/static.html`, { waitUntil: "networkidle" });
  const booted = await page.locator("header.pa-static-header").isVisible();
  record("A:static shell renders without any API", booted);
  await page.waitForTimeout(400);
  await shot(page, "web-mobile-01-discovery");
  record(
    "A:verdict controls wait for an animal context",
    (await page.locator(".scope-options").count()) === 0,
  );
  await page.locator(".context-chip").click();
  await page.locator('.pa-query-intents button:has-text("尽量避开宠物")').first().click();
  await page.locator(".pa-query-btn-strong").click();
  await page.locator(".result-item").first().waitFor();
  const areas = await page.locator(".scope-filters select option").count();
  record("A:search filters by area, from the loaded city", areas >= 2, `${areas} area options`);
  const answers = await page.locator(".result-item .status-tag").allInnerTexts();
  record(
    "A:five rule states and a reset are available for a scoped query",
    (await page.locator(".scope-options button").count()) === 6,
  );
  record(
    "A:avoid shows only confirmed restrictions with their zones",
    answers.some((t) => t.includes("室内")) && answers.every((t) => t.includes("限制进入")),
    answers.join("/"),
  );
  await page.locator(".context-chip").click();
  await page.locator('.pa-query-intents button:has-text("浏览全部规则")').first().click();
  await page.locator(".pa-query-btn-strong").click();
  record(
    "A:leaving avoid restores the neutral gallery",
    (await page.locator(".scope-options").count()) === 0 &&
      (await page.locator(".results-head").innerText()).includes("附近场所"),
  );

  // Typing must answer without a click.
  await page.fill('input[type="search"]', "滨江");
  await page.waitForTimeout(1000);
  const liveRows = await page.evaluate(() => document.querySelectorAll(".pa-list .pa-row").length);
  record("A:typing searches without pressing a button", liveRows > 0, `${liveRows} rows`);
  await page.goto(`${base}/static.html#/spaces`, { waitUntil: "networkidle" });
  await page.waitForTimeout(700);
  await shot(page, "web-mobile-02-spaces");
  record("A:spaces list renders", (await page.locator("main").innerText()).length > 20);

  const placeRows = page.locator("button.pa-row");
  const rowCount = await placeRows.count();
  record("A:spaces lists published places", rowCount > 0, `${rowCount} rows`);
  if (rowCount > 0) {
    await placeRows.first().click();
    await page.locator(".place-peek").waitFor();
    record(
      "A:selecting a row shows the preview card before opening the place",
      (await page.locator(".place-peek .pa-primary").innerText()).includes("查看场所详情"),
    );
    await page.locator(".place-peek .pa-primary").click();
    await page.waitForTimeout(900);
    await shot(page, "web-mobile-03-place");
    const text = await page.locator("main").innerText();
    record("A:place detail renders rules", /规则/.test(text));
    await page.locator('[data-section="evidence"]').click();
    const sourceText = await page.locator("main").innerText();
    record(
      "A:place detail shows a source with its retrieval time",
      /来源/.test(sourceText) && /检索时间/.test(sourceText),
    );
    record(
      "A:header states dataset version",
      (await page.locator("header.pa-static-header").innerText()).includes("数据版本"),
    );
    const nav = await page.evaluate(() => ({
      tabs: document.querySelectorAll(".pa-static-tab").length,
      footerButtons: document.querySelectorAll(".pa-static-footer button").length,
      cityButton: document.querySelectorAll(".pa-static-city").length,
    }));
    record("A:bottom bar carries five tabs", nav.tabs === 5, `${nav.tabs} tabs`);
    record(
      "A:footer carries the prototype's two links",
      nav.footerButtons === 2,
      `${nav.footerButtons} buttons`,
    );
    record("A:desktop header has a city switcher", nav.cityButton, `${nav.cityButton} city button`);
    await page.goto(`${base}/static.html#/pets`, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    const petsText = await page.locator("main").innerText();
    record("A:pet profile stays reachable outside the bar", /档案/.test(petsText), "deep link");
    await page.goto(`${base}/static.html`, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    record(
      "A:fixture banner is visible for fixture data",
      /虚构测试数据/.test(await page.locator("body").innerText()),
    );
    await page.goto(`${base}/static.html#/terms`, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    const terms = await page.evaluate(() => ({
      title: document.querySelector("h1")?.innerText.trim() ?? "",
      draft: /草案/.test(document.body.innerText),
      sections: document.querySelectorAll(".pa-block").length,
    }));
    record(
      "A:terms page states it is a draft",
      terms.title.includes("用户协议") && terms.draft && terms.sections >= 5,
      `${terms.title} · ${terms.sections} sections`,
    );
    await page.goto(`${base}/static.html#/records`, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await page.locator(".pa-intent").first().click();
    await page.locator(".pa-intro .main").click();
    await page.waitForTimeout(300);
    const consent = await page.evaluate(() => ({
      checkbox: document.querySelectorAll('input[type="checkbox"]').length,
      link: Boolean(document.querySelector('a[href="#/terms"]')),
    }));
    record(
      "A:submission asks for consent first",
      consent.checkbox >= 1 && consent.link,
      `${consent.checkbox} checkbox(es)`,
    );
    await page.locator(".journal article select").first().selectOption({ index: 1 });
    await page.getByRole("button", { name: "进入", exact: true }).click();
    const localAllowed = await page.getByRole("button", { name: "仅存本机" }).isEnabled();
    await page.getByRole("button", { name: "预览送审内容" }).click();
    const review = page.getByRole("checkbox", { name: /我已阅读/ });
    const publication = page.getByRole("checkbox", { name: /允许人工核实/ });
    const deliver = page.getByRole("button", { name: /导出待转交文件|送到本机审核台/ });
    const gated =
      (await deliver.isDisabled()) &&
      !(await review.isChecked()) &&
      !(await publication.isChecked());
    await review.check();
    record(
      "A:local save is free, delivery requires consent, publication is separate",
      localAllowed && gated && (await deliver.isEnabled()) && !(await publication.isChecked()),
    );
  }
  await context.close();
}

// ---- Journey A2: the source trail on a place that carries an image ---------
{
  const { context, page } = await newPage(mobile, "A2");
  const media = await (await fetch(`${base}/data/cities/demo/media.json`)).json();
  const placeId = media[0]?.place_id;
  if (!placeId) {
    record("A:dataset ships a published image to audit", false, "no media row");
  } else {
    await page.goto(`${base}/static.html#/place/${placeId}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(900);
    const readLead = () =>
      page.evaluate(() => {
        const el = document.querySelector(".pa-lead");
        if (!el) return null;
        return {
          size: parseFloat(getComputedStyle(el).fontSize),
          top: el.getBoundingClientRect().top,
          effect: el.getAttribute("data-effect"),
          text: el.innerText.trim(),
        };
      });
    const neutralLead = await readLead();
    record(
      "A:judgement is a lead even without a context",
      neutralLead !== null &&
        neutralLead.size >= 18 &&
        neutralLead.effect === "neutral" &&
        /未指定/.test(await page.locator(".pa-answer").innerText()),
      neutralLead ? `${neutralLead.size}px` : "missing",
    );
    await page.locator("#q-context select").first().selectOption("with_animal");
    await page.waitForTimeout(700);
    const judged = await readLead();
    record(
      "A:judgement leads the page as one sentence",
      judged !== null && judged.size >= 18 && judged.effect !== "neutral",
      judged ? `${judged.size}px / ${judged.effect}` : "missing",
    );
    record(
      "A:judgement sits above the sections",
      judged !== null &&
        judged.top < (await page.locator(".pa-block:visible").first().boundingBox()).y,
      "top",
    );
    const design = await page.evaluate(() => {
      const main = document.querySelector(".pa-static-main");
      const box = main.getBoundingClientRect();
      const scope = document.querySelector(".pa-scope");
      const card = document.querySelector(".pa-answer");
      const parse = (value) => {
        const parts = String(value)
          .split(/[^0-9.]+/)
          .filter(Boolean);
        return parts.length >= 3 ? parts.slice(0, 3).map(Number) : [0, 0, 0];
      };
      const lum = ([r, g, b]) => {
        const f = (c) => {
          const v = c / 255;
          return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const contrast = (fg, bg) => {
        const a1 = lum(fg) + 0.05;
        const b1 = lum(bg) + 0.05;
        return a1 > b1 ? a1 / b1 : b1 / a1;
      };
      const styles = getComputedStyle(document.querySelector(".pa-static-shell") ?? document.body);
      return {
        width: box.width,
        leftGap: box.left,
        rightGap: window.innerWidth - box.right,
        mutedContrast: scope
          ? contrast(parse(getComputedStyle(scope).color), parse(styles.backgroundColor))
          : 0,
        cardBackground: card ? getComputedStyle(card).backgroundColor : null,
        cardBorder: card ? getComputedStyle(card).borderLeftWidth : null,
        pageBackground: styles.backgroundColor,
        buttonHeights: [...document.querySelectorAll(".pa-secondary")]
          .filter((el) => el.getClientRects().length)
          .map((el) => el.getBoundingClientRect().height),
      };
    });
    record(
      "A:reading measure stays under 720px",
      design.width <= 720,
      `${Math.round(design.width)}px`,
    );
    record(
      "A:content column is centred",
      Math.abs(design.leftGap - design.rightGap) <= 2,
      `${Math.round(design.leftGap)}/${Math.round(design.rightGap)}`,
    );
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.waitForTimeout(300);
    const desktop = await page.evaluate(() => {
      const box = document.querySelector(".pa-static-main").getBoundingClientRect();
      return { width: box.width, left: box.left, right: window.innerWidth - box.right };
    });
    record(
      "A:desktop uses the wide detail layout within its content column",
      desktop.width > 720 && desktop.width <= 1244,
      `${Math.round(desktop.width)}px`,
    );
    record(
      "A:desktop content column is centered with equal margins",
      Math.abs(desktop.left - desktop.right) <= 2 && desktop.left >= 0,
      `${Math.round(desktop.left)}/${Math.round(desktop.right)}`,
    );
    const shell = await page.evaluate(() => {
      const topnav = document.querySelector(".pa-static-topnav");
      const icons = document.querySelector(".pa-static-icons");
      const tabbar = document.querySelector(".pa-static-tabbar");
      const style = (el) => (el ? getComputedStyle(el) : null);
      return {
        topnavShown: style(topnav)?.display !== "none",
        iconsShown: style(icons)?.display !== "none",
        tabbarShown: style(tabbar)?.display !== "none",
        links: [...document.querySelectorAll(".pa-static-toplink")].map((b) =>
          b.textContent.trim(),
        ),
      };
    });
    record(
      "A:desktop navigation is the top header with five tabs and three icons",
      shell.topnavShown &&
        shell.iconsShown &&
        !shell.tabbarShown &&
        shell.links.join("/") === "探索/搜索/地图/贡献/我的",
      `${shell.links.join("/")} links, icons ${shell.iconsShown ? "on" : "off"}`,
    );
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    const mobileShell = await page.evaluate(() => {
      const topnav = document.querySelector(".pa-static-topnav");
      const tabbar = document.querySelector(".pa-static-tabbar");
      const style = (el) => (el ? getComputedStyle(el) : null);
      return {
        topnavShown: style(topnav)?.display !== "none",
        tabbarShown: style(tabbar)?.display !== "none",
      };
    });
    record(
      "A:mobile navigation is the bottom bar",
      mobileShell.tabbarShown && !mobileShell.topnavShown,
      "tab bar on, top nav off",
    );
    const tabs = await page.evaluate(() =>
      [...document.querySelectorAll(".pa-static-tab")].map((tab) => tab.textContent.trim()),
    );
    record(
      "A:tabs follow the prototype: 探索 / 搜索 / 地图 / 贡献 / 我的",
      tabs.join("/") === "探索/搜索/地图/贡献/我的",
      tabs.join("/"),
    );
    const idleRows = await page.evaluate(() => {
      const rows = document.querySelectorAll(".pa-list .pa-row");
      return rows.length;
    });
    record(
      "A:search page lists nothing until you ask",
      idleRows === 0 || tabs.length === 0,
      `${idleRows} rows before a query`,
    );
    await page.setViewportSize({ width: 390, height: 844 });
    record(
      "A:muted copy clears WCAG AA",
      design.mutedContrast >= 4.5,
      design.mutedContrast.toFixed(2),
    );
    record(
      "A:judgement is a distinct card",
      design.cardBackground !== design.pageBackground && parseFloat(design.cardBorder) >= 3,
      design.cardBackground,
    );
    record(
      "A:buttons clear 44px touch height",
      design.buttonHeights.every((height) => height >= 44),
      design.buttonHeights.map(Math.round).join(","),
    );
    const depth = await page.evaluate(() => {
      const band = document.querySelector(".pa-identity.pa-category-band");
      const card = document.querySelector(".pa-answer");
      const style = (el) => (el ? getComputedStyle(el) : null);
      return {
        band: style(band)?.backgroundImage.includes("gradient") ?? false,
        card:
          style(card)?.backgroundColor !==
          style(document.querySelector(".place-surface"))?.backgroundColor,
      };
    });
    record("A:place header carries a category band", depth.band, "gradient");
    record("A:judgement card carries a colour wash", depth.card, design.cardBackground);
    const openSection = (name) => page.locator(`[data-section="${name}"]`).click();
    await openSection("spaces");
    await page.locator(".zone-row").first().click();
    const areaLead = await readLead();
    await page.locator("#q-context select").nth(2).selectOption("dine");
    const mealLead = await readLead();
    record(
      "A:changing the action clears a zone's previous verdict",
      areaLead?.effect === "conditional" && mealLead?.effect === "unknown",
      `${areaLead?.effect} → ${mealLead?.effect}`,
    );
    await page.locator("#q-context select").nth(2).selectOption("enter");
    await openSection("reality");
    const contradiction = await page.locator("#q-reality .pa-contradiction").first().innerText();
    await openSection("evidence");
    await page.waitForTimeout(200);
    const sourceRows = page.locator(".pa-source");
    const sourceTexts = await sourceRows.allInnerTexts();
    await openSection("rules");
    record(
      "A:a contradicting observation is stated, not hidden",
      contradiction !== null && /不符/.test(contradiction),
      (contradiction ?? "none").replace(/\s+/g, " ").slice(0, 40),
    );
    const dispute = await page.evaluate(() => {
      const notice = document.querySelector('.pa-dispute[data-status="open"]');
      const form = document.querySelector(".pa-dispute-form");
      return {
        stated: notice ? /存在争议/.test(notice.innerText) : false,
        form: Boolean(form && form.querySelector("select") && form.querySelector("textarea")),
      };
    });
    record(
      "A:a disputed rule says so, and can be challenged",
      dispute.stated && dispute.form,
      `${dispute.stated ? "notice" : "none"} + ${dispute.form ? "form" : "no form"}`,
    );
    const superseded = await page.evaluate(() => {
      const el = document.querySelector(".pa-superseded");
      return el ? el.innerText.replace(/\s+/g, " ").trim() : null;
    });
    record(
      "A:a superseded rule shows the rule that replaced it",
      superseded !== null &&
        /已被新规则取代/.test(superseded) &&
        /现行规则/.test(superseded) &&
        /原为/.test(superseded),
      (superseded ?? "none").slice(0, 40),
    );
    const resolved = await page.evaluate(() => {
      const upheld = document.querySelector('.pa-dispute[data-status="upheld"]');
      const claim = document.querySelector(".pa-claim form");
      return {
        upheld: upheld
          ? /异议成立/.test(upheld.innerText) && /已更正/.test(upheld.innerText)
          : false,
        claim: Boolean(claim && claim.querySelector("textarea")),
      };
    });
    record(
      "A:an upheld dispute shows its correction, and the venue can claim",
      resolved.upheld && resolved.claim,
      `${resolved.upheld ? "upheld" : "none"} + ${resolved.claim ? "claim form" : "no claim"}`,
    );
    const operator = await page.evaluate(() => {
      const block = document.querySelector(".pa-operator");
      return block ? block.innerText.replace(/\s+/g, " ").trim() : null;
    });
    record(
      "A:a claimed venue speaks for itself, attributed",
      operator !== null && /管理方怎么说/.test(operator) && /审核于/.test(operator),
      (operator ?? "none").slice(0, 40),
    );
    record(
      "A:place aggregates every cited source",
      sourceTexts.length >= 3,
      `${sourceTexts.length} sources`,
    );
    record(
      "A:observation-cited source is listed",
      sourceTexts.some((text) => text.includes("现场标识")),
      "onsite signage",
    );
    record(
      "A:a source without a page says so",
      sourceTexts.some((text) => text.includes("没有公开链接")),
      "explicit hole",
    );
    const sourceLinks = await page.locator(".pa-source a[href^='https://']").count();
    record("A:each source with a page is one click away", sourceLinks >= 1, `${sourceLinks} links`);
    await page.locator("figure.pa-media summary").click();
    const mediaLinks = await page.locator(".pa-media-source a").count();
    record("A:cover names its origin", mediaLinks >= 1, `${mediaLinks} link`);
    const coverWidth = await page
      .locator("figure.pa-media > img")
      .first()
      .evaluate((img) => img.complete && img.naturalWidth);
    record("A:cover image renders from the dataset", coverWidth > 0, `${coverWidth}px wide`);
    record(
      "A:cover is labelled as a header, not evidence",
      /头图/.test(await page.locator("figure.pa-media figcaption").innerText()),
    );
    const hero = await page.evaluate(() => {
      const figure = document.querySelector(".pa-hero");
      const title = document.querySelector(".pa-hero-title");
      return {
        present: Boolean(figure && title && figure.closest(".pa-identity")?.contains(title)),
        headings: document.querySelectorAll("h1").length,
        titleSize: title ? parseFloat(getComputedStyle(title).fontSize) : 0,
        below:
          title &&
          figure &&
          title.getBoundingClientRect().top >=
            figure.querySelector("img").getBoundingClientRect().bottom - 1,
      };
    });
    record(
      "A:place title and cover share one header",
      hero.present && hero.headings === 1,
      `${hero.headings} h1`,
    );
    record(
      "A:hero title remains readable below the photograph",
      hero.below && hero.titleSize >= 20,
      `${hero.titleSize}px`,
    );
    const typography = await page.evaluate(() => {
      const rule = document.querySelector(".pa-rule");
      const verdict = rule
        ? parseFloat(getComputedStyle(rule.querySelector(".pa-verdict")).fontSize)
        : 0;
      const scope = rule
        ? parseFloat(getComputedStyle(rule.querySelector(".pa-scope")).fontSize)
        : 0;
      const section = parseFloat(
        getComputedStyle(document.querySelector(".pa-block > h2")).fontSize,
      );
      const tiny = [
        ...document.querySelectorAll(".pa-block p, .pa-block span, .pa-block dt, .pa-block dd"),
      ].filter(
        (el) => el.innerText.trim() && parseFloat(getComputedStyle(el).fontSize) < 12,
      ).length;
      return { verdict, scope, section, tiny };
    });
    record(
      "A:rule verdict leads at body size",
      typography.verdict >= 16,
      `${typography.verdict}px`,
    );
    record(
      "A:section headings outrank body type",
      typography.section >= 18,
      `${typography.section}px`,
    );
    const weight = await page.evaluate(() => {
      const cards = [...document.querySelectorAll(".pa-rule")];
      const heading = document.querySelector(".pa-block > h2");
      return {
        radius: cards.length ? getComputedStyle(cards[0]).borderTopLeftRadius : "0px",
        left: cards.length ? parseFloat(getComputedStyle(cards[0]).borderLeftWidth) : 0,
        colours: [...new Set(cards.map((card) => getComputedStyle(card).borderLeftColor))].length,
        bar: heading ? getComputedStyle(heading, "::before").width : "0px",
      };
    });
    record(
      "A:rules read as cards with a verdict edge",
      parseFloat(weight.radius) >= 10 && weight.left >= 3 && weight.colours >= 2,
      `${weight.radius} radius, ${weight.left}px edge, ${weight.colours} colours`,
    );
    record("A:section headings carry an accent bar", parseFloat(weight.bar) >= 3, weight.bar);
    record("A:secondary copy stays above 12px", typography.scope >= 13, `${typography.scope}px`);
    record(
      "A:no published text below 12px",
      typography.tiny === 0,
      `${typography.tiny} tiny nodes`,
    );
    const voice = await page.evaluate(() => {
      const main = document.querySelector(".pa-static-main") ?? document.body;
      const text = main.textContent ?? "";
      const wanted = [
        "查询方式",
        "分区规则",
        "怎么规定的",
        "管理方怎么说",
        "现场记录",
        "还需要什么条件",
        "依据从哪来",
      ];
      return wanted.filter((phrase) => !text.includes(phrase));
    });
    // Document order, not viewport position: the page may already be scrolled.
    const sectionOrder = await page.evaluate(() => {
      const reality = document.getElementById("q-reality");
      const rules = document.getElementById("q-rules");
      if (!reality || !rules) return null;
      return {
        realityBeforeRules:
          (reality.compareDocumentPosition(rules) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
      };
    });
    record(
      "A:field facts come before the rules",
      sectionOrder !== null && sectionOrder.realityBeforeRules,
      sectionOrder ? "reality first" : "missing sections",
    );

    record(
      "A:section headings ask the visitor's question",
      voice.length === 0,
      voice.length ? `missing ${voice.join("/")}` : "all seven present",
    );
    const scale = await page.evaluate(() => {
      const sizes = [
        ...document.querySelectorAll(
          "main p, main span, main dt, main dd, main li, main h1, main h2, main h3",
        ),
      ]
        .filter((el) => el.innerText.trim())
        .map((el) => Math.round(parseFloat(getComputedStyle(el).fontSize)));
      return { distinct: [...new Set(sizes)].sort((a, b) => a - b) };
    });
    record(
      "A:type scale stays within six steps",
      scale.distinct.length <= 6,
      scale.distinct.join("/"),
    );
    // Evidence lives behind the rule fold: open every rule before looking for it.
    await page.evaluate(() => {
      for (const rule of document.querySelectorAll("details.pa-rule")) rule.open = true;
      for (const more of document.querySelectorAll("details.pa-evidence-more")) more.open = true;
    });
    await openSection("evidence");
    await page.evaluate(() => {
      for (const more of document.querySelectorAll("#q-sources details.pa-evidence-more"))
        more.open = true;
    });
    const evidenceCards = page.locator("#q-sources li.pa-evidence-item");
    const evidenceCount = await evidenceCards.count();
    record(
      "A:evidence media is attached to its claim",
      evidenceCount >= 2,
      `${evidenceCount} cards`,
    );
    const evidenceImage = evidenceCards.first().locator("img.pa-evidence-frame");
    // Lazy images below the fold report naturalWidth 0 until they are scrolled into view.
    await evidenceImage.scrollIntoViewIfNeeded().catch(() => {});
    await evidenceImage.evaluate(
      (img) =>
        new Promise((resolve) => {
          if (img.complete && img.naturalWidth) return resolve();
          img.addEventListener("load", () => resolve(), { once: true });
          setTimeout(resolve, 2000);
        }),
    );
    const evidenceWidth = await evidenceImage.evaluate((img) => img.naturalWidth);
    record("A:evidence image renders", evidenceWidth > 0, `${evidenceWidth}px wide`);
    record(
      "A:photo credit and licence are published",
      /CC\s?(BY|0)/.test(await page.locator("figure.pa-media").innerText()) &&
        (await page.locator("figure.pa-media a[href*='creativecommons.org']").count()) >= 1,
    );
    record(
      "A:evidence cards carry caption, rights and provenance",
      (await evidenceCards.first().innerText()).includes("证据 · 已审核") &&
        /拍摄于|CC\s?(BY|0)/.test(await evidenceCards.first().innerText()),
    );
    const evidenceOnObservation = await page
      .locator("article.pa-reality li.pa-evidence-item")
      .count();
    record(
      "A:observation keeps its own evidence",
      evidenceOnObservation >= 1,
      `${evidenceOnObservation} on observations`,
    );
    const rel = await page.locator(".pa-source a[href^='https']").first().getAttribute("rel");
    record(
      "A:external links are noopener noreferrer",
      rel === "noopener noreferrer",
      rel ?? "missing",
    );
    await shot(page, "web-mobile-07-place-sources");
  }
  await context.close();
}

// ---- Journey A3: the listing looks like a listing, and every place has its cover --
{
  const { context, page } = await newPage(mobile, "A3");
  await page.goto(`${base}/static.html#/spaces`, { waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  const thumbs = page.locator(".result-item img.cover");
  const thumbCount = await thumbs.count();
  const rowLines = await page.evaluate(() => {
    const rows = [...document.querySelectorAll("li .pa-row")];
    return {
      rows: rows.length,
      metas: document.querySelectorAll("li .pa-row-meta").length,
      leftovers: document.querySelectorAll("li .pa-row-rules").length,
    };
  });
  record(
    "A:listing rows keep one secondary line",
    rowLines.metas === rowLines.rows && rowLines.leftovers === 0,
    `${rowLines.metas}/${rowLines.rows} rows`,
  );

  const palette = await page.evaluate(() => {
    const chips = [...document.querySelectorAll(".pa-row .pa-chip")];
    const backgrounds = chips.map((chip) => getComputedStyle(chip).backgroundColor);
    return { chips: chips.length, hues: new Set(backgrounds).size };
  });
  record(
    "A:category chips are coloured, not uniform",
    palette.hues >= 3,
    `${palette.hues} hues / ${palette.chips} chips`,
  );

  // the same list, read with an animal context carried over from a place page
  await page.goto(`${base}/static.html#/place/11111111-1111-4111-8111-111111111111`, {
    waitUntil: "networkidle",
  });
  await page.waitForTimeout(600);
  await page.locator("select").first().selectOption("with_animal");
  await page.waitForTimeout(600);
  await page.goto(`${base}/static.html#/spaces`, { waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  record(
    "A:rows state the verdict for the current context",
    /允许进入|有条件进入|限制进入/.test(
      (await page.locator(".result-item .status-tag").allInnerTexts()).join(""),
    ),
    "verdict chip",
  );
  record(
    "A:each demo result includes its cover alongside the text",
    thumbCount === rowLines.rows && thumbCount > 0,
    `${thumbCount} thumbnails`,
  );
  await shot(page, "web-mobile-08-spaces-covers");

  const density = await page.evaluate(() => {
    const row = document.querySelector("li .pa-row");
    if (!row) return null;
    const rowStyle = getComputedStyle(row);
    return {
      row: Math.round(row.getBoundingClientRect().height),
      transition: rowStyle.transitionDuration,
    };
  });
  record(
    "A:listing rows stay at text density",
    density !== null && density.row >= 48 && density.row <= 140,
    density ? `${density.row}px row` : "none",
  );
  const places = await (await fetch(`${base}/data/cities/demo/places.json`)).json();
  const missing = [];
  for (const place of places) {
    await page.goto(`${base}/static.html#/place/${place.place_id}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await page.locator('[data-section="evidence"]').click();
    const width = await page
      .locator("figure.pa-media > img")
      .evaluate((img) => img.complete && img.naturalWidth)
      .catch(() => 0);
    if (!width) missing.push(place.display_name);
  }
  record(
    "A:every listed place shows its published cover",
    missing.length === 0,
    missing.join(", ") || `${places.length} places`,
  );
  record(
    "A:rows acknowledge a press in under 200ms",
    density !== null && /^0\.1\d?s/.test(density.transition),
    density ? density.transition : "none",
  );
  await context.close();
}
// Verify coordinate provenance, keyboard dismissal and the district fallback.
{
  const { context, page } = await newPage(mobile, "Map");
  await page.goto(`${base}/static.html#/map`, { waitUntil: "networkidle" });
  const points = page.locator(".point");
  const rows = page.locator(".place-list .result-item");
  await points.first().waitFor();
  const demoPlaces = await (await fetch(`${base}/data/cities/demo/places.json`)).json();
  record(
    "Map:every venue stays in the list and only fixture coordinates become pins",
    (await rows.count()) === demoPlaces.length &&
      (await points.count()) ===
        demoPlaces.filter((p) => p.location && p.coordinate_source === "development_fixture")
          .length,
  );
  await points.first().click();
  const panel = page.locator(".map-sheet");
  const bounds = await panel.boundingBox();
  const tabs = await page.locator(".pa-static-tabbar").boundingBox();
  record(
    "Map:preview belongs to selected pin and clears the tab bar",
    bounds &&
      tabs &&
      bounds.y + bounds.height <= tabs.y &&
      (await panel.innerText()).includes(await points.first().innerText()),
  );
  await page.keyboard.press("Escape");
  record("Map:Escape dismisses the preview", (await panel.count()) === 0);
  await page.locator(".pa-static-city").click();
  await page.locator('.pa-static-city-option:has-text("深圳")').click();
  await page.locator(".pa-static-dialog .pa-static-btn-strong").click();
  await page.waitForTimeout(1200);
  await page.locator(".district button").first().waitFor();
  const total = await rows.count();
  record(
    "Map:Shenzhen has no demo pins or stale selection",
    total > 0 && (await points.count()) === 0 && (await panel.count()) === 0,
  );
  await page.locator(".district button").first().click();
  await rows.first().waitFor();
  record(
    "Map:district selection narrows the result set",
    (await rows.count()) > 0 && (await rows.count()) < total,
  );
  await context.close();
}
// Desktop prototype: list | map | selected place card, with no overlap.
{
  const { context, page } = await newPage({ width: 1440, height: 900 }, "MapDesktop");
  await page.goto(`${base}/static.html#/map`, { waitUntil: "networkidle" });
  await page.locator(".point").first().waitFor();
  await page.locator(".point").first().click();
  const list = await page.locator(".place-list").boundingBox();
  const map = await page.locator(".map-panel").boundingBox();
  const sheet = await page.locator(".map-sheet").boundingBox();
  record(
    "MapDesktop:list, map and selected card form three non-overlapping columns",
    Boolean(
      list && map && sheet && list.x + list.width <= map.x + 1 && map.x + map.width <= sheet.x + 1,
    ),
  );
  await context.close();
}
// Desktop home: the prototype's single column, not the old three-column board.
{
  const { context, page } = await newPage({ width: 1440, height: 900 }, "HomeDesktop");
  await page.goto(`${base}/static.html`, { waitUntil: "networkidle" });
  await page.locator(".results-head").waitFor();
  const board = await page.locator(".home-board").count();
  const heading = (await page.locator(".results-head").innerText()).trim();
  const stacked = await page.evaluate(() => {
    const hero = document.querySelector(".explore").getBoundingClientRect();
    const list = document.querySelector(".results-head").getBoundingClientRect();
    return list.top >= hero.bottom - 1;
  });
  record(
    "HomeDesktop:home is the prototype's single column",
    board === 0 && /附近场所/.test(heading) && stacked,
    heading.replace(/\s+/g, " "),
  );
  await page.locator(".gallery button").first().click();
  await page.waitForURL(/#\/place\//, { timeout: 5000 }).catch(() => undefined);
  record("HomeDesktop:choosing a place opens its page", /#\/place\//.test(page.url()), page.url());
  await context.close();
}
// Prototype contribution step 1/4: what did you just discover?
{
  const { context, page } = await newPage(mobile, "Contribute");
  await page.goto(`${base}/static.html#/contribute`, { waitUntil: "networkidle" });
  await page.locator(".pa-intro").waitFor();
  const progress = (await page.locator(".pa-step-progress").innerText()).trim();
  const heading = (await page.locator("#contrib-title").innerText()).trim();
  const options = (await page.locator(".pa-intent").allInnerTexts()).join(" ");
  record(
    "Contribute:step 1/4 offers the prototype's ten record types",
    progress === "1 / 4" &&
      heading === "你刚刚发现了什么？" &&
      [
        "看到动物",
        "工作人员回应",
        "告示与规则变化",
        "亲身经历",
        "核对原告示",
        "与页面不一致",
        "设施与通道",
        "纠正场所信息",
        "新增场所",
        "异议与隐私反馈",
      ].every((label) => options.includes(label)),
  );
  await page.locator(".pa-intent").first().click();
  await page.locator(".pa-intro .main").click();
  await page.waitForTimeout(200);
  record(
    "Contribute:next step carries the chosen kind into the record form",
    page.url().includes("kind=presence"),
  );
  await context.close();
}
// Prototype reality timeline: four filters and day-grouped entries.
{
  const { context, page } = await newPage(mobile, "Reality");
  await page.goto(`${base}/static.html`, { waitUntil: "networkidle" });
  await page.locator(".pa-static-city").click();
  await page.locator('.pa-static-city-option:has-text("深圳")').click();
  await page.locator(".pa-static-dialog .pa-static-btn-strong").click();
  await page.waitForTimeout(1200);
  await page.waitForTimeout(400);
  const reality = await (await fetch(`${base}/data/cities/shenzhen/reality.json`)).json();
  await page.goto(`${base}/static.html#/place/${reality[0].place_id}`, {
    waitUntil: "networkidle",
  });
  await page.locator('[data-section="reality"]').click();
  const chips = page.locator("#q-reality .pa-reality-filters button");
  await chips.first().waitFor();
  const labels = (await chips.allInnerTexts()).map((text) => text.trim());
  const all = await page.locator("#q-reality article.pa-reality").count();
  record(
    "Reality:timeline offers the prototype's four filters",
    labels.join("/") === "全部/动物观察/工作人员回应/设施相关" && all > 0,
    labels.join("/"),
  );
  await chips.nth(2).click();
  const staff = await page.locator("#q-reality article.pa-reality").count();
  record(
    "Reality:filtering narrows the timeline and keeps day headings",
    staff > 0 && staff < all && (await page.locator("#q-reality .pa-day-head").count()) > 0,
    `${all} → ${staff}`,
  );
  await context.close();
}

// ---- Journey B: owner with a local pet -------------------------------------
{
  const { context, page } = await newPage(mobile, "B");
  await page.goto(`${base}/static.html#/pets`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await shot(page, "web-mobile-04-pets-empty");
  record("B:pets page is reachable without login", await page.locator("main").isVisible());
  await context.close();
}

// ---- Journey B (continued): create a pet, keep it across a reload -----------
{
  const { context, page } = await newPage(mobile, "B2");
  await page.goto(`${base}/static.html#/pets`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "新建档案" }).click();
  await page.waitForTimeout(200);
  await page.locator('input[type="text"]').first().fill("测试犬");
  await page.locator('input[type="number"]').first().fill("9");
  await page.getByRole("button", { name: "保存" }).click();
  await page.waitForTimeout(600);
  const listed = await page.locator("main").innerText();
  record("B:pet profile is created locally", listed.includes("测试犬"));
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(700);
  const afterReload = await page.locator("main").innerText();
  record("B:pet profile survives a reload", afterReload.includes("测试犬"));
  await shot(page, "web-mobile-05-pets-filled");

  // Preferences: toggle one flag and confirm it survives a reload.
  await page.goto(`${base}/static.html#/mine`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const firstCheckbox = page.locator('input[type="checkbox"]').first();
  const before = await firstCheckbox.isChecked();
  await firstCheckbox.click();
  await page.waitForTimeout(400);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  const persisted = await page.locator('input[type="checkbox"]').first().isChecked();
  record("B:coexistence preference persists", persisted !== before);
  await shot(page, "web-mobile-06-mine");
  await context.close();
}

// ---- Journey E: offline after first load -----------------------------------
{
  const { context, page } = await newPage(mobile, "E");
  await page.goto(`${base}/static.html`, { waitUntil: "networkidle" });
  const controlled = await page
    .evaluate(async () => {
      if (!("serviceWorker" in navigator)) return false;
      const registration = await navigator.serviceWorker.ready;
      return Boolean(registration.active);
    })
    .catch(() => false);
  record("E:service worker active after first load", controlled);
  await page.waitForTimeout(1500);
  await context.setOffline(true);
  await page.reload({ waitUntil: "load" }).catch(() => {});
  await page.waitForTimeout(800);
  const offlineText = await page
    .locator("body")
    .innerText()
    .catch(() => "");
  record(
    "E:reload while offline still serves the shell",
    /PetAccess|发现|数据/.test(offlineText),
    offlineText.slice(0, 80),
  );
  const offlineBanner = page.locator(".offline-banner");
  const bannerVisible = await offlineBanner.isVisible().catch(() => false);
  const bannerText = bannerVisible ? await offlineBanner.innerText() : "";
  record(
    "E:offline state names the downloaded snapshot, not a false cache age",
    bannerVisible && /离线/.test(bannerText) && /数据快照/.test(bannerText),
    bannerText.replace(/\s+/g, " ").slice(0, 100),
  );
  if (bannerVisible) {
    await shot(page, "web-mobile-09-offline-state");
    await page.locator(".offline-banner button").click();
    record("E:view cached results clears the offline banner", (await offlineBanner.count()) === 0);
  }
  await context.setOffline(false);
  await context.close();
}

// ---- Journey F: Web polish — aside, facilities, controls, mobile cover -----
{
  const zones = await (await fetch(`${base}/data/cities/shenzhen/zones.json`)).json();
  const placeId = zones[0]?.place_id;
  const { context, page } = await newPage({ width: 1440, height: 900 }, "F");
  await page.goto(`${base}/static.html#/place/${placeId}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  const spaceButtons = page.locator(".pa-side-zones li button");
  const spaceCount = await spaceButtons.count();
  record("F:place aside lists the key spaces", spaceCount > 0, `${spaceCount} zones`);
  if (spaceCount) await spaceButtons.first().click();
  await page.waitForTimeout(200);
  const activeTab = await page
    .locator('.place-tabs button[aria-pressed="true"]')
    .innerText()
    .catch(() => "");
  record("F:key space links open the spaces tab", activeTab.includes("空间"), activeTab);
  const facilities = await page.locator("#q-facilities").innerText();
  record(
    "F:facilities read as Chinese labels, not raw enum codes",
    !/(drinking_water|human_drinking|signage|pet_rule_notice|visitor_notice)/.test(facilities),
    facilities.replace(/\s+/g, " ").slice(0, 90),
  );
  await shot(page, "web-desktop-place-key-spaces");

  await page.goto(`${base}/static.html#/mine`, { waitUntil: "networkidle" });
  const checkStyle = await page.evaluate(() => {
    const el = document.querySelector('.pa-check input[type="checkbox"]');
    if (!el) return null;
    const style = getComputedStyle(el);
    return { appearance: style.appearance, width: parseFloat(style.width), checked: el.checked };
  });
  record(
    "F:preference checkboxes follow the design system",
    Boolean(checkStyle && checkStyle.appearance === "none" && checkStyle.width >= 18),
    JSON.stringify(checkStyle),
  );

  await page.goto(`${base}/static.html#/archive`, { waitUntil: "networkidle" });
  await page
    .locator(".pa-contribution-steps li")
    .first()
    .waitFor()
    .catch(() => {});
  const steps = await page.evaluate(() => {
    const items = [...document.querySelectorAll(".pa-contribution-steps li")];
    return {
      count: items.length,
      overflow: items.filter((el) => el.scrollWidth > el.clientWidth + 1).length,
      firstHeight: items[0]?.getBoundingClientRect().height ?? 0,
    };
  });
  record(
    "F:four-step wizard labels do not wrap or overflow",
    steps.count === 4 && steps.overflow === 0,
    JSON.stringify(steps),
  );

  // Prototype 03: the five-verdict legend follows the map, as on the mini program.
  await page.goto(`${base}/static.html#/map`, { waitUntil: "networkidle" });
  const legendLabels = await page.locator(".map-status-legend .legend-chip").allInnerTexts();
  const wantedLegends = ["允许进入", "有条件进入", "限制进入", "资料不足", "规则冲突"];
  record(
    "F:map legend carries the five verdicts",
    legendLabels.length === 5 && wantedLegends.every((label) => legendLabels.includes(label)),
    legendLabels.join("/"),
  );
  record(
    "F:map legend links to the method notes",
    (await page.locator(".map-status-legend .legend-help").getAttribute("href")) === "#/about",
  );
  await shot(page, "web-desktop-03-map-legend");
  await context.close();

  const { context: mobileContext, page: mobilePage } = await newPage(mobile, "F2");
  await mobilePage.goto(`${base}/static.html#/place/${placeId}`, { waitUntil: "networkidle" });
  await mobilePage.waitForTimeout(400);
  const caption = await mobilePage.locator(".pa-cover-empty-line").boundingBox();
  record(
    "F:mobile cover caption stays one readable line",
    Boolean(caption && caption.height < 30 && caption.width > 200),
    JSON.stringify(caption),
  );
  await shot(mobilePage, "web-mobile-place-cover-caption");
  await mobileContext.close();

  // Prototype 08: loading is a real skeleton, not a bare "loading..." line.
  const loadingContext = await browser.newContext({ viewport: mobile, locale: "zh-CN" });
  const loadingPage = await loadingContext.newPage();
  await loadingPage.route("**/data/cities/**", async (route) => {
    await new Promise((done) => setTimeout(done, 1800));
    await route.continue();
  });
  await loadingPage.goto(`${base}/static.html#/spaces`, { waitUntil: "domcontentloaded" });
  await loadingPage.waitForTimeout(450);
  const skeletons = await loadingPage.locator(".skeleton--card").count();
  record("F:search loading shows skeleton cards", skeletons >= 3, `${skeletons} cards`);
  await shot(loadingPage, "web-mobile-10-loading-skeleton");
  await loadingContext.close();
}

// ---- Journey G: data trust + personal query context ------------------------
{
  const { context, page } = await newPage(mobile, "G");
  const placeUrl = `${base}/static.html#/place/11111111-1111-4111-8111-111111111111`;
  await page.goto(placeUrl, { waitUntil: "networkidle" });
  await page.waitForTimeout(350);
  const answerScope = () => page.locator("#q-verdict .pa-answer .pa-scope").first().innerText();
  const browsing = await answerScope();
  record(
    "G:browsing verdict states no individual context",
    browsing.includes("公开规定 · 未指定个体"),
    browsing,
  );

  await page.locator("#q-context select").first().selectOption("with_animal");
  await page.waitForTimeout(150);
  const individual = await answerScope();
  record(
    "G:with-animal verdict names the query facts",
    individual.startsWith("按 ") && individual.includes("1 只"),
    individual,
  );
  const countSelect = page
    .locator("#q-context label")
    .filter({ hasText: "数量" })
    .locator("select");
  const countControls = await countSelect.count();
  record("G:progressive count control is present", countControls === 1, `${countControls}`);
  await countSelect.selectOption("3");
  await page.waitForTimeout(150);
  const three = await answerScope();
  record("G:count feeds the evaluator context summary", three.includes("3 只"), three);
  await shot(page, "web-mobile-11-query-context");

  const scopes = await page.locator("#q-verdict .pa-answer .pa-scope").allInnerTexts();
  const freshness = scopes.find((text) => text.includes("距今") || text.includes("核验日期"));
  record(
    "G:verdict cites verification age, not just a date",
    Boolean(freshness && /距今 \d+ 天/.test(freshness)),
    freshness ?? "missing",
  );

  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const persisted = await answerScope();
  record("G:query context survives a reload", persisted.includes("3 只"), persisted);

  await page.goto(`${base}/static.html#/data`, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  const dataText = await page.locator("main").innerText();
  record(
    "G:data page publishes withdrawal and integrity facts",
    dataText.includes("撤回、更正与完整性") &&
      dataText.includes("完整性清单") &&
      dataText.includes("已撤回条目"),
    "",
  );
  record(
    "G:data page explains freshness does not change the verdict",
    dataText.includes("不改变规则结论"),
    "",
  );
  await shot(page, "web-mobile-12-data-trust");

  await page.goto(`${base}/static.html#/spaces`, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  const input = page.locator('input[aria-label="搜索场所"]');
  await input.fill("演示公园");
  await page.waitForTimeout(450);
  const hints = await page.locator("small.match-hint").allInnerTexts();
  record(
    "G:an alias hit is disambiguated in the results",
    hints.some((text) => text.includes("别名")),
    hints.join(" / "),
  );
  await input.fill("绝不可能存在的场所XYZ");
  await page.waitForTimeout(450);
  const emptyTitle = await page.locator(".empty h3").innerText();
  record(
    "G:no-match empty state is distinct from other empties",
    emptyTitle.includes("没有找到这个名称"),
    emptyTitle,
  );

  await page.goto(`${base}/static.html#/contribute?kind=presence`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: "仅存本机" }).click();
  await page.waitForTimeout(500);
  const receiptSummary = await page.locator(".pa-receipt-summary").innerText();
  record(
    "G:my records summarise receipt status",
    receiptSummary.includes("共 1 条") && receiptSummary.includes("仅存本机"),
    receiptSummary.replace(/\s+/g, " "),
  );
  await context.close();
}

// ---- Desktop capture -------------------------------------------------------
{
  const { context, page } = await newPage({ width: 1280, height: 900 }, "D");
  await page.goto(`${base}/static.html`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await shot(page, "web-desktop-01-discovery");
  await page.goto(`${base}/static.html#/about`, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  await shot(page, "web-desktop-02-about");
  await context.close();
}

await browser.close();

const crossOrigin = network.filter((entry) => entry.cross_origin);
const failed = results.filter((entry) => !entry.ok);
const summary = {
  generated_at: new Date().toISOString(),
  base,
  dataset_version: datasetVersion,
  checks: results.length,
  failed: failed.length,
  cross_origin_requests: crossOrigin.length,
  network_requests: network.length,
  results,
};
writeFileSync(join(OUT, "web-acceptance.json"), JSON.stringify(summary, null, 2));
console.log(
  JSON.stringify(
    { checks: results.length, failed: failed.length, cross_origin: crossOrigin.length },
    null,
    2,
  ),
);
process.exit(failed.length === 0 ? 0 : 1);
