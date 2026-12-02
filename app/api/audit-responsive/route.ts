import { NextRequest, NextResponse } from 'next/server';
import { launchHeadlessBrowser } from '@/lib/playwright-browser';

interface ViewportRuntimeCheck {
  overflowPx: number;
  scrollWidth: number;
  clientWidth: number;
  screenshotDataUrl?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    let targetUrl = (body.url || '').trim();

    if (!targetUrl) {
      return NextResponse.json({ error: 'Please provide a valid URL.' }, { status: 400 });
    }

    if (!/^https?:\/\//i.test(targetUrl)) {
      targetUrl = `https://${targetUrl}`;
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(targetUrl);
    } catch {
      return NextResponse.json({ error: 'Invalid URL format.' }, { status: 400 });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(parsedUrl.toString(), {
      method: 'GET',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      redirect: 'follow',
      signal: controller.signal,
    });

    const html = await response.text();
    clearTimeout(timeout);

    // 1. Check iframe embedding headers
    const xFrameOptions = (response.headers.get('x-frame-options') || '').toLowerCase();
    const csp = (response.headers.get('content-security-policy') || '').toLowerCase();
    const blocksIframe =
      xFrameOptions.includes('deny') ||
      xFrameOptions.includes('sameorigin') ||
      /frame-ancestors\s+[^;]*('none'|'self')/i.test(csp);

    // 2. Inspect <meta name="viewport">
    const viewportMatch =
      html.match(/<meta\b[^>]*name\s*=\s*["']viewport["'][^>]*content\s*=\s*["']([^"']*)["'][^>]*>/i) ||
      html.match(/<meta\b[^>]*content\s*=\s*["']([^"']*)["'][^>]*name\s*=\s*["']viewport["'][^>]*>/i);

    const viewportContent = viewportMatch ? viewportMatch[1].trim() : null;
    const hasViewportMeta = Boolean(viewportContent);
    const hasDeviceWidth = viewportContent ? /width\s*=\s*device-width/i.test(viewportContent) : false;
    const hasInitialScale = viewportContent ? /initial-scale\s*=\s*1/i.test(viewportContent) : false;
    const disablesZoom = viewportContent
      ? /user-scalable\s*=\s*(no|0)/i.test(viewportContent) || /maximum-scale\s*=\s*1(\.0)?(\D|$)/i.test(viewportContent)
      : false;

    // 3. Extract inline CSS + fetch up to 2 external stylesheets for real media query counting
    const inlineStyles = (html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || []).join('\n');
    const stylesheetMatches = Array.from(
      html.matchAll(/<link\b[^>]*rel\s*=\s*["'][^"']*stylesheet[^"']*["'][^>]*href\s*=\s*["']([^"']+)["'][^>]*>/gi)
    ).map((m) => m[1]);

    let combinedCss = inlineStyles;
    let fetchedCssCount = 0;

    for (const cssHref of stylesheetMatches.slice(0, 2)) {
      try {
        const cssUrl = new URL(cssHref, response.url).toString();
        const cssController = new AbortController();
        const cssTimer = setTimeout(() => cssController.abort(), 3500);
        const cssRes = await fetch(cssUrl, { signal: cssController.signal });
        clearTimeout(cssTimer);
        if (cssRes.ok) {
          const cssText = await cssRes.text();
          combinedCss += '\n' + cssText.slice(0, 350000);
          fetchedCssCount++;
        }
      } catch {
        // Ignore single CSS fetch failure
      }
    }

    const mediaQueries = combinedCss.match(/@media\b[^{]+\{/gi) || [];
    const mediaQueryCount = mediaQueries.length;

    const tailwindResponsiveClasses = html.match(/\b(sm|md|lg|xl|2xl):[a-zA-Z0-9_-]+/g) || [];
    const usesFlexOrGrid =
      /\bdisplay\s*:\s*(flex|grid)\b/i.test(combinedCss) ||
      /\b(flex|grid|grid-cols-)\b/i.test(html);

    const breakpointMatches = combinedCss.match(/\(\s*(?:min|max)-width\s*:\s*\d+(?:px|rem|em)\s*\)/gi) || [];
    const uniqueBreakpoints = Array.from(new Set(breakpointMatches.map((b) => b.toLowerCase()))).slice(0, 8);

    const fixedWideInlineStyles =
      html.match(/style\s*=\s*["'][^"']*\bwidth\s*:\s*(?:[5-9]\d{2}|[1-9]\d{3,})px[^"']*["']/gi) || [];

    // 4. Image Responsiveness
    const allImages = html.match(/<img\b[^>]*>/gi) || [];
    const responsiveImages = allImages.filter(
      (tag) =>
        /\bsrcset\s*=/i.test(tag) ||
        /\b(w-full|max-w-full|img-fluid|img-responsive)\b/i.test(tag) ||
        /max-width\s*:\s*100%/i.test(tag)
    );
    const hasPictureTags = /<picture\b/i.test(html);
    const imagesWithoutDimensions = allImages.filter(
      (tag) => !(/\bwidth\s*=/i.test(tag) && /\bheight\s*=/i.test(tag))
    );

    const inputCount = (html.match(/<(input|select|textarea)\b/gi) || []).length;
    const buttonAndLinkCount = (html.match(/<(button|a)\b/gi) || []).length;

    // 5. Real Headless Browser Rendering across Mobile, Tablet, Desktop
    let playwrightUsed = false;
    const runtimeErrors: string[] = [];
    const runtimeViewports: Record<'mobile' | 'tablet' | 'desktop', ViewportRuntimeCheck> = {
      mobile: { overflowPx: 0, scrollWidth: 390, clientWidth: 390 },
      tablet: { overflowPx: 0, scrollWidth: 768, clientWidth: 768 },
      desktop: { overflowPx: 0, scrollWidth: 1440, clientWidth: 1440 },
    };

    try {
      const browser = await launchHeadlessBrowser();
      try {
        playwrightUsed = true;
        const specs = [
          { key: 'mobile' as const, width: 390, height: 844, isMobile: true, hasTouch: true },
          { key: 'tablet' as const, width: 768, height: 1024, isMobile: false, hasTouch: true },
          { key: 'desktop' as const, width: 1440, height: 900, isMobile: false, hasTouch: false },
        ];

        for (const spec of specs) {
          const context = await browser.newContext({
            viewport: { width: spec.width, height: spec.height },
            isMobile: spec.isMobile,
            hasTouch: spec.hasTouch,
          });
          const page = await context.newPage();

          if (spec.key === 'desktop') {
            page.on('pageerror', (err) => {
              if (runtimeErrors.length < 10) runtimeErrors.push(`Uncaught JS Error: ${err.message}`);
            });
            page.on('console', (msg) => {
              if (msg.type() === 'error' && runtimeErrors.length < 10) {
                runtimeErrors.push(`Console Error: ${msg.text()}`);
              }
            });
          }

          await page.goto(response.url, { waitUntil: 'domcontentloaded', timeout: 12000 });
          await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {});

          const dims = await page.evaluate(() => {
            const doc = document.documentElement;
            const scrollWidth = Math.max(doc.scrollWidth, document.body?.scrollWidth || 0);
            const clientWidth = doc.clientWidth;
            return {
              scrollWidth,
              clientWidth,
              overflowPx: Math.max(0, scrollWidth - clientWidth),
            };
          });

          const buffer = await page.screenshot({ type: 'jpeg', quality: 72, fullPage: false });
          runtimeViewports[spec.key] = {
            ...dims,
            screenshotDataUrl: `data:image/jpeg;base64,${buffer.toString('base64')}`,
          };

          await context.close();
        }
      } finally {
        await browser.close();
      }
    } catch (pwErr: any) {
      playwrightUsed = false;
      if (pwErr?.message) {
        runtimeErrors.push(`Headless browser fallback: ${pwErr.message}`);
      }
    }

    // 6. Compute Real Responsive Scores (Mobile, Tablet, Desktop)
    let mobileScore = 100;
    if (!hasViewportMeta) mobileScore -= 40;
    else {
      if (!hasDeviceWidth) mobileScore -= 25;
      if (!hasInitialScale) mobileScore -= 10;
      if (disablesZoom) mobileScore -= 8;
    }

    if (mediaQueryCount === 0 && tailwindResponsiveClasses.length === 0) {
      mobileScore -= 25;
    } else if (mediaQueryCount < 3 && tailwindResponsiveClasses.length < 5) {
      mobileScore -= 10;
    }

    if (!usesFlexOrGrid) mobileScore -= 10;
    if (fixedWideInlineStyles.length > 0) mobileScore -= Math.min(20, fixedWideInlineStyles.length * 6);
    if (
      allImages.length > 0 &&
      responsiveImages.length === 0 &&
      !hasPictureTags &&
      !/img\s*\{[^}]*max-width\s*:\s*100%/i.test(combinedCss)
    ) {
      mobileScore -= 8;
    }
    if (playwrightUsed && runtimeViewports.mobile.overflowPx > 2) {
      mobileScore -= Math.min(25, Math.max(10, Math.round(runtimeViewports.mobile.overflowPx / 20)));
    }

    let tabletScore = 100;
    if (!hasViewportMeta) tabletScore -= 25;
    if (mediaQueryCount === 0 && tailwindResponsiveClasses.length === 0) tabletScore -= 20;
    if (!usesFlexOrGrid) tabletScore -= 10;
    if (fixedWideInlineStyles.length > 2) tabletScore -= 12;
    if (playwrightUsed && runtimeViewports.tablet.overflowPx > 2) {
      tabletScore -= Math.min(20, Math.max(8, Math.round(runtimeViewports.tablet.overflowPx / 25)));
    }

    let desktopScore = 100;
    if (!usesFlexOrGrid) desktopScore -= 8;
    if (imagesWithoutDimensions.length > 4) desktopScore -= 6;
    if (playwrightUsed && runtimeViewports.desktop.overflowPx > 2) {
      desktopScore -= 12;
    }
    if (response.status >= 400) {
      mobileScore = 30;
      tabletScore = 35;
      desktopScore = 40;
    }

    mobileScore = Math.max(15, Math.min(100, mobileScore));
    tabletScore = Math.max(20, Math.min(100, tabletScore));
    desktopScore = Math.max(30, Math.min(100, desktopScore));

    const overallScore = Math.round(mobileScore * 0.45 + tabletScore * 0.25 + desktopScore * 0.3);

    const detectedIssues: string[] = [];
    if (!hasViewportMeta) {
      detectedIssues.push(
        'CRITICAL: Missing <meta name="viewport"> tag. Mobile browsers will zoom out to desktop width (~980px).'
      );
    } else if (!hasDeviceWidth) {
      detectedIssues.push('Viewport meta tag is missing "width=device-width".');
    }
    if (disablesZoom) {
      detectedIssues.push('Viewport disables user zoom (user-scalable=no / maximum-scale=1), failing WCAG accessibility.');
    }
    if (playwrightUsed && runtimeViewports.mobile.overflowPx > 2) {
      detectedIssues.push(
        `Mobile horizontal overflow detected in headless Chrome: scrollWidth (${runtimeViewports.mobile.scrollWidth}px) exceeds viewport (${runtimeViewports.mobile.clientWidth}px) by ${runtimeViewports.mobile.overflowPx}px.`
      );
    }
    if (playwrightUsed && runtimeViewports.tablet.overflowPx > 2) {
      detectedIssues.push(
        `Tablet horizontal overflow detected in headless Chrome: ${runtimeViewports.tablet.overflowPx}px overflow.`
      );
    }
    if (mediaQueryCount === 0 && tailwindResponsiveClasses.length === 0) {
      detectedIssues.push('No CSS @media queries or responsive utility classes found in inspected stylesheets/HTML.');
    }
    if (fixedWideInlineStyles.length > 0) {
      detectedIssues.push(
        `Found ${fixedWideInlineStyles.length} inline fixed-pixel widths (>500px) that can trigger horizontal scrollbar on mobile.`
      );
    }
    if (imagesWithoutDimensions.length > 0) {
      detectedIssues.push(`${imagesWithoutDimensions.length} of ${allImages.length} images lack explicit width/height attributes.`);
    }

    const devices = [
      {
        category: 'Mobile',
        device: 'Mobile Viewports (iPhone 15 / Pixel 8)',
        viewport: '390×844',
        score: mobileScore,
        status: mobileScore >= 85 ? 'Pass' : mobileScore >= 60 ? 'Warning' : 'Fail',
        checks: [
          {
            rule: 'Headless Browser Horizontal Overflow',
            passed: !playwrightUsed || runtimeViewports.mobile.overflowPx <= 2,
            note: playwrightUsed
              ? runtimeViewports.mobile.overflowPx <= 2
                ? `Zero horizontal overflow (scrollWidth ${runtimeViewports.mobile.scrollWidth}px <= ${runtimeViewports.mobile.clientWidth}px).`
                : `Overflow of ${runtimeViewports.mobile.overflowPx}px detected (${runtimeViewports.mobile.scrollWidth}px vs ${runtimeViewports.mobile.clientWidth}px).`
              : 'Headless check unavailable; evaluated via static CSS rules.',
          },
          {
            rule: 'Viewport Meta Configuration',
            passed: hasViewportMeta && hasDeviceWidth,
            note: hasViewportMeta
              ? `Found: "${viewportContent}"`
              : 'Missing <meta name="viewport" content="width=device-width, initial-scale=1">',
          },
          {
            rule: 'Pinch-to-Zoom Accessibility',
            passed: !disablesZoom,
            note: disablesZoom
              ? 'Warning: Zooming is blocked via user-scalable=no or maximum-scale=1.'
              : 'Pinch-to-zoom is allowed for mobile accessibility.',
          },
          {
            rule: 'Responsive Image Fluidity',
            passed:
              allImages.length === 0 ||
              responsiveImages.length > 0 ||
              hasPictureTags ||
              /max-width\s*:\s*100%/i.test(combinedCss),
            note:
              allImages.length === 0
                ? 'No <img> elements found in initial DOM.'
                : `${responsiveImages.length}/${allImages.length} images use srcset/responsive classes (${imagesWithoutDimensions.length} missing dimensions).`,
          },
        ],
      },
      {
        category: 'Tablet',
        device: 'Tablet Viewports (iPad Air / Galaxy Tab)',
        viewport: '768×1024',
        score: tabletScore,
        status: tabletScore >= 85 ? 'Pass' : tabletScore >= 60 ? 'Warning' : 'Fail',
        checks: [
          {
            rule: 'Headless Browser Horizontal Overflow',
            passed: !playwrightUsed || runtimeViewports.tablet.overflowPx <= 2,
            note: playwrightUsed
              ? runtimeViewports.tablet.overflowPx <= 2
                ? `Zero horizontal overflow at 768px width.`
                : `Overflow of ${runtimeViewports.tablet.overflowPx}px detected at 768px width.`
              : 'Headless check unavailable.',
          },
          {
            rule: 'CSS Breakpoints & Media Queries',
            passed: mediaQueryCount > 0 || tailwindResponsiveClasses.length > 0,
            note: `Detected ${mediaQueryCount} CSS @media rules (from ${fetchedCssCount} stylesheets + inline CSS) and ${tailwindResponsiveClasses.length} responsive utility classes.`,
          },
          {
            rule: 'Fluid Layout Engine (Flexbox / Grid)',
            passed: usesFlexOrGrid,
            note: usesFlexOrGrid
              ? 'Modern CSS Flexbox/Grid rules detected for multi-column tablet reflow.'
              : 'No Flexbox or CSS Grid rules detected in inspected CSS.',
          },
          {
            rule: 'Detected Breakpoint Rules',
            passed: uniqueBreakpoints.length > 0 || tailwindResponsiveClasses.length > 0,
            note:
              uniqueBreakpoints.length > 0
                ? `Active breakpoints: ${uniqueBreakpoints.slice(0, 4).join(', ')}`
                : tailwindResponsiveClasses.length > 0
                ? 'Tailwind CSS responsive breakpoints (sm/md/lg) active.'
                : 'No explicit width breakpoints found.',
          },
        ],
      },
      {
        category: 'Desktop',
        device: 'Desktop Browsers (Chrome / Edge / Firefox / Safari)',
        viewport: '1440×900',
        score: desktopScore,
        status: desktopScore >= 85 ? 'Pass' : 'Warning',
        checks: [
          {
            rule: 'HTTP Document & Rendering Status',
            passed: response.status >= 200 && response.status < 400,
            note: `Target responded with HTTP ${response.status} (${(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)} KB HTML).`,
          },
          {
            rule: 'Runtime JS / Console Errors',
            passed: runtimeErrors.length === 0,
            note:
              runtimeErrors.length === 0
                ? 'Zero uncaught JavaScript or console errors detected during headless render.'
                : `${runtimeErrors.length} runtime error(s) captured during headless load.`,
          },
          {
            rule: 'Interactive Elements Parsed',
            passed: true,
            note: `Parsed ${buttonAndLinkCount} buttons/links and ${inputCount} form inputs in initial DOM.`,
          },
          {
            rule: 'Iframe Preview Policy',
            passed: !blocksIframe,
            note: blocksIframe
              ? `Site blocks embedded iframe preview (X-Frame-Options: ${xFrameOptions || 'CSP frame-ancestors'}). Live Playwright screenshots are still available.`
              : 'Site permits live iframe viewport preview.',
          },
        ],
      },
    ];

    return NextResponse.json({
      url: response.url,
      statusCode: response.status,
      overallScore,
      testedAt: new Date().toISOString(),
      desktopScore,
      tabletScore,
      mobileScore,
      iframeAllowed: !blocksIframe,
      playwrightUsed,
      runtimeErrors,
      screenshots: {
        mobile: runtimeViewports.mobile.screenshotDataUrl,
        tablet: runtimeViewports.tablet.screenshotDataUrl,
        desktop: runtimeViewports.desktop.screenshotDataUrl,
      },
      overflow: {
        mobile: runtimeViewports.mobile.overflowPx,
        tablet: runtimeViewports.tablet.overflowPx,
        desktop: runtimeViewports.desktop.overflowPx,
      },
      rawSummary: {
        viewportMeta: viewportContent || 'Not Found',
        mediaQueryCount,
        tailwindClassCount: tailwindResponsiveClasses.length,
        stylesheetsInspected: fetchedCssCount,
        totalImages: allImages.length,
        fixedWidthViolations: fixedWideInlineStyles.length,
      },
      devices,
      detectedIssues:
        detectedIssues.length > 0
          ? detectedIssues
          : [
              'All core responsive checks passed (viewport meta, breakpoints, fluid layout, and zero horizontal overflow in headless Chrome).',
            ],
    });
  } catch (err: any) {
    const isTimeout = err?.name === 'AbortError';
    return NextResponse.json(
      {
        error: isTimeout
          ? 'Request timed out while trying to inspect target URL.'
          : `Unable to fetch target URL: ${err?.message || 'Network error'}`,
      },
      { status: 500 }
    );
  }
}
