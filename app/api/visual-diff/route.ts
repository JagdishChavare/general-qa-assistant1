import { NextRequest, NextResponse } from 'next/server';
import { launchHeadlessBrowser, normalizeAuditUrl } from '@/lib/playwright-browser';

interface PageSnapshot {
  url: string;
  title: string;
  scrollWidth: number;
  scrollHeight: number;
  imageCount: number;
  interactiveCount: number;
  screenshotDataUrl: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    let baseUrl: URL;
    let compareUrl: URL;

    try {
      baseUrl = normalizeAuditUrl(body.base || '');
      compareUrl = normalizeAuditUrl(body.compare || '');
    } catch (e: any) {
      return NextResponse.json({ error: e?.message || 'Please provide valid URLs for both Base and Compare.' }, { status: 400 });
    }

    const viewportMode = body.viewport === 'mobile' ? 'mobile' : 'desktop';
    const viewport =
      viewportMode === 'mobile'
        ? { width: 390, height: 844, isMobile: true, hasTouch: true }
        : { width: 1440, height: 900, isMobile: false, hasTouch: false };

    const browser = await launchHeadlessBrowser();
    let baseSnapshot: PageSnapshot;
    let compareSnapshot: PageSnapshot;

    try {
      // Capture Base
      const baseContext = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        isMobile: viewport.isMobile,
        hasTouch: viewport.hasTouch,
      });
      const basePage = await baseContext.newPage();
      await basePage.goto(baseUrl.toString(), { waitUntil: 'domcontentloaded', timeout: 14000 });
      await basePage.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {});

      const baseMetrics = await basePage.evaluate(() => {
        const doc = document.documentElement;
        return {
          title: document.title || '',
          scrollWidth: Math.max(doc.scrollWidth, document.body?.scrollWidth || 0),
          scrollHeight: Math.max(doc.scrollHeight, document.body?.scrollHeight || 0),
          imageCount: document.querySelectorAll('img').length,
          interactiveCount: document.querySelectorAll('button, a[href], input').length,
        };
      });

      const baseBuffer = await basePage.screenshot({ type: 'jpeg', quality: 75, fullPage: false });
      baseSnapshot = {
        url: baseUrl.toString(),
        ...baseMetrics,
        screenshotDataUrl: `data:image/jpeg;base64,${baseBuffer.toString('base64')}`,
      };
      await baseContext.close();

      // Capture Compare
      const compareContext = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        isMobile: viewport.isMobile,
        hasTouch: viewport.hasTouch,
      });
      const comparePage = await compareContext.newPage();
      await comparePage.goto(compareUrl.toString(), { waitUntil: 'domcontentloaded', timeout: 14000 });
      await comparePage.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {});

      const compareMetrics = await comparePage.evaluate(() => {
        const doc = document.documentElement;
        return {
          title: document.title || '',
          scrollWidth: Math.max(doc.scrollWidth, document.body?.scrollWidth || 0),
          scrollHeight: Math.max(doc.scrollHeight, document.body?.scrollHeight || 0),
          imageCount: document.querySelectorAll('img').length,
          interactiveCount: document.querySelectorAll('button, a[href], input').length,
        };
      });

      const compareBuffer = await comparePage.screenshot({ type: 'jpeg', quality: 75, fullPage: false });
      compareSnapshot = {
        url: compareUrl.toString(),
        ...compareMetrics,
        screenshotDataUrl: `data:image/jpeg;base64,${compareBuffer.toString('base64')}`,
      };
      await compareContext.close();
    } finally {
      await browser.close();
    }

    // Discrepancy analysis
    const discrepancies: { type: 'critical' | 'warn' | 'info'; title: string; detail: string }[] = [];
    let matchScore = 100;

    // Height comparison
    const heightDiff = Math.abs(baseSnapshot.scrollHeight - compareSnapshot.scrollHeight);
    if (heightDiff > 300) {
      matchScore -= 20;
      discrepancies.push({
        type: 'critical',
        title: 'Significant Layout Height Shift',
        detail: `Page height differs by ${heightDiff}px (Base: ${baseSnapshot.scrollHeight}px vs Compare: ${compareSnapshot.scrollHeight}px). Possible content truncation or footer push.`,
      });
    } else if (heightDiff > 50) {
      matchScore -= 8;
      discrepancies.push({
        type: 'warn',
        title: 'Minor Height Discrepancy',
        detail: `Vertical height difference of ${heightDiff}px detected between builds.`,
      });
    }

    // Title comparison
    if (baseSnapshot.title !== compareSnapshot.title) {
      matchScore -= 10;
      discrepancies.push({
        type: 'warn',
        title: 'Page Title Discrepancy',
        detail: `Base title is "${baseSnapshot.title}" but Compare title is "${compareSnapshot.title}".`,
      });
    }

    // Image counts
    const imgDiff = Math.abs(baseSnapshot.imageCount - compareSnapshot.imageCount);
    if (imgDiff > 0) {
      matchScore -= Math.min(15, imgDiff * 5);
      discrepancies.push({
        type: imgDiff > 3 ? 'critical' : 'warn',
        title: 'Image Count Variance',
        detail: `Base has ${baseSnapshot.imageCount} image(s) while Compare has ${compareSnapshot.imageCount} image(s) (${imgDiff} difference). Check for broken image renders or missing banners.`,
      });
    }

    // Interactive controls
    const ctrlDiff = Math.abs(baseSnapshot.interactiveCount - compareSnapshot.interactiveCount);
    if (ctrlDiff > 2) {
      matchScore -= Math.min(15, ctrlDiff * 3);
      discrepancies.push({
        type: 'warn',
        title: 'Interactive Elements Difference',
        detail: `Base has ${baseSnapshot.interactiveCount} buttons/links vs ${compareSnapshot.interactiveCount} in Compare.`,
      });
    }

    // Check for exact identical URL comparison
    if (baseSnapshot.url === compareSnapshot.url && discrepancies.length === 0) {
      matchScore = 100;
    }

    const visualMatchScore = Math.max(10, Math.min(100, matchScore));

    return NextResponse.json({
      base: baseSnapshot,
      compare: compareSnapshot,
      viewport: viewportMode,
      visualMatchScore,
      status: visualMatchScore >= 90 ? 'Pass - Match' : visualMatchScore >= 70 ? 'Warning - Variations Detected' : 'Fail - Major Regression',
      discrepancies,
      testedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: `Visual comparison failed: ${err?.message || 'Error executing headless browser comparison.'}` },
      { status: 500 }
    );
  }
}

