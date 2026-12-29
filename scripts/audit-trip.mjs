import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { once } from "node:events";
import { join } from "node:path";
import { writeFileSync } from "node:fs";
import { auditLayout } from "../.github/skills/travel-journal/scripts/audit_layout.mjs";

const origin = "http://localhost:3000";
const widths = [1440, 900, 390, 320];

async function measure(target, surface, locale, width, { workspace, selection, document }) {
  const selector = `[data-trip-document="${document.slug}"]`;
  await target.locator(selector).waitFor({ state: "attached" });
  await target.evaluate(() => document.fonts.ready.then(() => undefined));
  const report = await target.evaluate(auditLayout, { selection, locale, imageAssets: document.images });
  if (report.viewportWidth !== width) report.errors.push(`Expected viewport width ${width}`);
  const layout = await target.locator(selector).getAttribute("data-photo-layout");
  if (document.metadata.style === "photo-story" && !layout) report.errors.push("Missing Photo Story layout");
  if (layout === "contained") {
    for (const [index, row] of report.measurements.entries()) {
      const count = selection.selectionRows[index].photoIds.length;
      const stack = (count === 3 && width <= 760) || (count === 2 && width <= 480);
      const columns = count === 4 ? 2 : stack ? 1 : count;
      if (row.columnsPerRow.some(n => n !== columns)) {
        report.errors.push(`${row.rowId}: expected ${columns} columns at ${width}px`);
      }
    }
  }
  const name = `layout-audit-${surface}-${locale}-${width}`;
  writeFileSync(join(workspace, name + ".json"), JSON.stringify(report, null, 2) + "\n");
  console.log(name, report.errors.length ? report.errors.join("\n") : "OK");
  return report.errors.length;
}

async function run(browser, options) {
  const { slug } = options.document;
  const page = await browser.newPage();
  page.setDefaultTimeout(60000);
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (["127.0.0.1", "localhost"].includes(url.hostname)) return route.continue();
    return route.abort();
  });
  let failures = 0;
  for (const locale of ["zh", "en"]) {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 960 });
      await page.goto(`${origin}/${locale}/trips/${slug}/`);
      failures += await measure(page, "reader", locale, width, options);
    }
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(origin + "/edit/");
  await page.getByText("本地预览 · 不写入仓库", { exact: true }).waitFor();
  await page.locator(".editor-trip-select select").selectOption(slug);
  await page.getByRole("button", { name: "预览并审批" }).click();
  const dialog = page.getByRole("dialog");
  for (const width of widths) {
    const preset = width === 1440 ? "桌面" : width === 900 ? "平板" : "手机";
    await dialog.getByRole("button", { name: preset, exact: true }).click();
    for (const locale of ["zh", "en"]) {
      const label = locale === "zh" ? "中文" : "English";
      const frame = dialog.locator(`iframe[title^="${label}"][title$="${Math.max(390, width)}px"]`);
      const handle = await frame.elementHandle();
      if (width === 320) await handle.evaluate(node => { node.style.width = "320px"; });
      const target = await handle.contentFrame();
      await target.waitForFunction(size => window.innerWidth === size, width);
      failures += await measure(target, "editor", locale, width, options);
    }
  }
  if (failures) throw Error(`${failures} layout errors. Inspect reports in ${options.workspace}`);
}

export async function audit(options) {
  const { root, workspace, images, document } = options;
  const { chromium } = createRequire(import.meta.url)("playwright");
  const children = [];
  let browser;
  function start(command, args, ready, config = {}) {
    console.log("Starting", args[0], "...");
    const child = spawn(command, args, { cwd: root, stdio: ["ignore", "pipe", "inherit"], ...config });
    children.push(child);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error(`Startup timed out: ${command}`)), 60000);
      const fail = error => { clearTimeout(timer); reject(error); };
      child.once("error", fail);
      child.once("exit", code => fail(Error(`${command} exited during startup (${code})`)));
      let output = "";
      child.stdout.on("data", data => {
        output = (output + data).slice(-4000);
        const match = ready.exec(output);
        if (match) { clearTimeout(timer); resolve(match[0]); }
      });
    });
  }
  const stop = () => { for (const child of children) child.kill(); };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  try {
    const imageOrigin = await start(images, [document.slug, workspace, "--serve"], /http:\/\/127\.0\.0\.1:\d+/);
    await start(process.execPath, ["scripts/editor-preview-server.mjs"], /Editor preview API ready/);
    await start(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--webpack", "-H", "127.0.0.1", "-p", "3000"],
      /Ready in/i, { cwd: join(root, "site"), env: {
        ...process.env, NEXT_PUBLIC_BASE_PATH: "", NEXT_PUBLIC_TRAVEL_LOG_EDITOR_PREVIEW: "1",
        NEXT_PUBLIC_TRAVEL_LOG_EDITOR_API_URL: "http://127.0.0.1:7072/editor",
        NEXT_PUBLIC_LOCAL_TRIP_SLUG: document.slug, NEXT_PUBLIC_LOCAL_TRIP_IMAGE_ORIGIN: imageOrigin,
      } });
    browser = await chromium.launch({ channel: process.env.TRIP_BROWSER_CHANNEL || undefined });
    await run(browser, options);
  } finally {
    stop();
    process.removeListener("SIGINT", stop);
    process.removeListener("SIGTERM", stop);
    await browser?.close();
    await Promise.all(children.filter(c => c.pid && c.exitCode === null && !c.signalCode).map(c => once(c, "exit")));
  }
}
