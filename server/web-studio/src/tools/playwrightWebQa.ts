import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import type { QaReport } from '../types/schemas.js';

function detectBrowserExecutable(): string | undefined {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean) as string[];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

export async function runPlaywrightWebQa(params: {
  url: string;
  versionDir: string;
  iteration: number;
}): Promise<QaReport> {
  const { url, versionDir, iteration } = params;
  const qaDir = path.join(versionDir, 'qa');
  fs.mkdirSync(qaDir, { recursive: true });

  const executablePath = detectBrowserExecutable();
  const browserEngine = executablePath ? path.basename(executablePath) : 'playwright-chromium';
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];
  const screenshots: string[] = [];
  const interactiveTested: string[] = [];
  const bugs: QaReport['bugs'] = [];

  let loadTimeMs = 0;
  let desktopOverflow = false;
  let mobileOverflow = false;
  let headingCount = 0;

  let browser: Awaited<ReturnType<typeof chromium.launch>> | null = null;
  try {
    browser = await chromium.launch({
      headless: true,
      executablePath,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });

    // Desktop 1280x800 audit
    const ctxDesk = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctxDesk.newPage();
    page.setDefaultTimeout(15000);

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const loc = msg.location()?.url ? ` @ ${msg.location().url}` : '';
        consoleErrors.push(`${msg.text()}${loc}`.slice(0, 300));
      }
    });
    page.on('pageerror', (err) => pageErrors.push(err.message.slice(0, 300)));
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon.ico')) {
        failedRequests.push(`${res.status()} ${res.url()}`);
      }
    });

    const t0 = Date.now();
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await page.waitForTimeout(450);
    loadTimeMs = Date.now() - t0;

    const deskMetrics = await page.evaluate(() => {
      const g = globalThis as unknown as {
        document: { documentElement: { scrollWidth: number; clientWidth: number }; querySelectorAll: (s: string) => { length: number } };
      };
      const overflow = g.document.documentElement.scrollWidth > g.document.documentElement.clientWidth + 2;
      const h1Count = g.document.querySelectorAll('h1').length;
      return { overflow, h1Count };
    });
    desktopOverflow = deskMetrics.overflow;
    headingCount = deskMetrics.h1Count;

    // Exercise interactive controls (billing toggle, filter buttons, contact modal)
    const billingBtn = page.locator('[data-qa="billing-toggle"]').first();
    if (await billingBtn.isVisible().catch(() => false)) {
      await billingBtn.click();
      interactiveTested.push('BillingToggle');
    }

    const filterBtn = page.locator('[data-qa="filter-btn"]').nth(1);
    if (await filterBtn.isVisible().catch(() => false)) {
      await filterBtn.click();
      interactiveTested.push('ServiceFilter');
    }

    // Exercise hero slider controls if present (e.g. Vị Việt hero slider)
    const nextSlideBtn = page.locator('#next, [data-qa="slide-next"]').first();
    if (await nextSlideBtn.isVisible().catch(() => false)) {
      await nextSlideBtn.click();
      await page.waitForTimeout(350);
      interactiveTested.push('SliderNext');
      const prevSlideBtn = page.locator('#prev, [data-qa="slide-prev"]').first();
      if (await prevSlideBtn.isVisible().catch(() => false)) {
        await prevSlideBtn.click();
        await page.waitForTimeout(300);
        interactiveTested.push('SliderPrev');
      }
    }

    const deskShot = path.join(qaDir, `qa_iter${iteration}_desktop.png`);
    await page.screenshot({ path: deskShot, fullPage: true });
    screenshots.push(`qa/qa_iter${iteration}_desktop.png`);

    const ctaBtn = page.locator('[data-qa="open-contact"], .btn.fill').first();
    if (await ctaBtn.isVisible().catch(() => false)) {
      await ctaBtn.click();
      await page.waitForTimeout(250);
      const modalVisible = await page.locator('[data-qa="contact-modal"]').isVisible().catch(() => false);
      const badgeVisible = await page.locator('.badge, [data-qa="cart-badge"]').first().isVisible().catch(() => false);
      if (modalVisible) {
        interactiveTested.push('ContactModalOpen');
        const closeBtn = page.locator('[data-qa="close-contact"]').first();
        if (await closeBtn.isVisible().catch(() => false)) await closeBtn.click();
      } else if (badgeVisible) {
        interactiveTested.push('CartFlyBadge');
      }
    }

    // Mobile 390x844 audit
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    const mobMetrics = await page.evaluate(() => {
      const g = globalThis as unknown as {
        document: { documentElement: { scrollWidth: number; clientWidth: number } };
      };
      return { overflow: g.document.documentElement.scrollWidth > g.document.documentElement.clientWidth + 2 };
    });
    mobileOverflow = mobMetrics.overflow;

    const mobShot = path.join(qaDir, `qa_iter${iteration}_mobile.png`);
    await page.screenshot({ path: mobShot });
    screenshots.push(`qa/qa_iter${iteration}_mobile.png`);

    await ctxDesk.close();
  } catch (err) {
    bugs.push({
      severity: 'critical',
      message: `Playwright QA runtime error: ${err instanceof Error ? err.message : String(err)}`,
      targetDepartment: '03-frontend-web3d',
    });
  } finally {
    if (browser) await browser.close().catch(() => undefined);
  }

  for (const e of consoleErrors) {
    bugs.push({ severity: 'high', message: `Console error: ${e}`, targetDepartment: '03-frontend-web3d' });
  }
  for (const e of pageErrors) {
    bugs.push({ severity: 'critical', message: `Page error: ${e}`, targetDepartment: '03-frontend-web3d' });
  }
  for (const r of failedRequests) {
    bugs.push({
      severity: 'high',
      message: `HTTP error: ${r}`,
      targetDepartment: r.includes('/brand/') ? '02-uiux-brand' : r.includes('/data/') ? '04-backend-db' : '03-frontend-web3d',
    });
  }
  if (desktopOverflow) {
    bugs.push({ severity: 'high', message: 'Tràn ngang màn hình Desktop (1280px).', targetDepartment: '03-frontend-web3d' });
  }
  if (mobileOverflow) {
    bugs.push({ severity: 'high', message: 'Tràn ngang màn hình Mobile (390px).', targetDepartment: '03-frontend-web3d' });
  }
  if (headingCount !== 1) {
    bugs.push({ severity: 'medium', message: `SEO warning: tìm thấy ${headingCount} thẻ <h1> (chuẩn là 1).`, targetDepartment: '07-production-growth' });
  }

  const report: QaReport = {
    iteration,
    passed: bugs.length === 0 && consoleErrors.length === 0 && pageErrors.length === 0 && failedRequests.length === 0 && !desktopOverflow && !mobileOverflow,
    browserEngine,
    urlTested: url,
    loadTimeMs,
    desktopOverflow,
    mobileOverflow,
    headingCount,
    interactiveTested,
    consoleErrors,
    pageErrors,
    failedRequests,
    screenshots,
    bugs,
    timestamp: new Date().toISOString(),
  };

  fs.writeFileSync(path.join(versionDir, 'qa_report.json'), JSON.stringify(report, null, 2), 'utf8');
  return report;
}
