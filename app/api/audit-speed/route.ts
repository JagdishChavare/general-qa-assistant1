import { NextRequest, NextResponse } from 'next/server';
import { launchHeadlessBrowser } from '@/lib/playwright-browser';

interface AuditSpeedRequest {
  url: string;
  device?: 'mobile' | 'desktop';
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as AuditSpeedRequest;
    let targetUrl = (body.url || '').trim();
    const device = body.device === 'mobile' ? 'mobile' : 'desktop';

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

    const userAgent =
      device === 'mobile'
        ? 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36'
        : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36';

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const startTime = performance.now();
    const response = await fetch(parsedUrl.toString(), {
      method: 'GET',
      headers: {
        'User-Agent': userAgent,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
      },
      redirect: 'follow',
      signal: controller.signal,
    });

    const ttfbMs = Math.round(performance.now() - startTime);
    const html = await response.text();
    const totalFetchMs = Math.round(performance.now() - startTime);
    clearTimeout(timeout);

    const htmlBytes = Buffer.byteLength(html, 'utf8');
    const htmlKb = Number((htmlBytes / 1024).toFixed(1));

    // Headers analysis
    const contentEncoding = response.headers.get('content-encoding') || 'none';
    const cacheControl = response.headers.get('cache-control') || 'none';
    const contentType = response.headers.get('content-type') || 'unknown';
    const serverHeader = response.headers.get('server') || 'unknown';
    const isHttps = response.url.startsWith('https://');
    const hasCompression = /gzip|br|deflate|zstd/i.test(contentEncoding);
    const hasCacheHeader = cacheControl !== 'none' && !/no-store/i.test(cacheControl);

    // Extract <head> section for render-blocking checks
    const headMatch = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
    const headContent = headMatch ? headMatch[1] : '';

    // Script analysis
    const allScripts = html.match(/<script\b[^>]*>/gi) || [];
    const externalScripts = html.match(/<script\b[^>]*\bsrc\s*=\s*["'][^"']+["'][^>]*>/gi) || [];
    const headScripts = headContent.match(/<script\b[^>]*\bsrc\s*=\s*["'][^"']+["'][^>]*>/gi) || [];
    const renderBlockingScripts = headScripts.filter(
      (tag) => !/\b(async|defer|type\s*=\s*["']module["'])\b/i.test(tag)
    );

    // Stylesheet analysis
    const stylesheets = html.match(/<link\b[^>]*rel\s*=\s*["'][^"']*stylesheet[^"']*["'][^>]*>/gi) || [];

    // Image analysis
    const allImages = html.match(/<img\b[^>]*>/gi) || [];
    const imagesWithoutLazy = allImages.filter((tag) => !/\bloading\s*=\s*["']lazy["']/i.test(tag));
    const imagesWithoutDimensions = allImages.filter(
      (tag) => !(/\bwidth\s*=/i.test(tag) && /\bheight\s*=/i.test(tag))
    );
    const modernFormatImages = allImages.filter((tag) => /\.(webp|avif)\b/i.test(tag));

    // Title check
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const pageTitle = titleMatch ? titleMatch[1].trim() : parsedUrl.hostname;

    const totalAssetRequests = externalScripts.length + stylesheets.length + allImages.length + 1;

    // Viewport check for mobile
    const hasViewport = /<meta\b[^>]*name\s*=\s*["']viewport["']/i.test(html);
    const hasDeviceWidth = /width\s*=\s*device-width/i.test(html);

    // Real Scoring Model based on measured metrics & DOM findings
    let score = 100;

    // TTFB penalty
    if (ttfbMs > 800) score -= 20;
    else if (ttfbMs > 400) score -= 10;
    else if (ttfbMs > 200) score -= 4;

    // HTML size penalty (stricter on mobile due to cell network bandwidth)
    if (device === 'mobile') {
      if (htmlKb > 200) score -= 20;
      else if (htmlKb > 80) score -= 12;
      else if (htmlKb > 40) score -= 5;
    } else {
      if (htmlKb > 250) score -= 15;
      else if (htmlKb > 100) score -= 8;
    }

    // Render blocking scripts penalty (higher on mobile CPU)
    if (renderBlockingScripts.length > 0) {
      const penaltyPerScript = device === 'mobile' ? 6 : 4;
      score -= Math.min(25, renderBlockingScripts.length * penaltyPerScript);
    }

    // Too many HTTP requests penalty
    const requestLimit = device === 'mobile' ? 30 : 50;
    if (totalAssetRequests > requestLimit) {
      score -= Math.min(18, Math.round((totalAssetRequests - requestLimit) / 3));
    }

    // Images without dimensions (CLS risk - mobile layout shifts are more disruptive)
    if (imagesWithoutDimensions.length > 0) {
      const clsPenalty = device === 'mobile' ? 12 : 8;
      score -= Math.min(clsPenalty, imagesWithoutDimensions.length * (device === 'mobile' ? 3 : 2));
    }

    // Images without lazy loading on mobile (wastes cellular data)
    if (device === 'mobile' && imagesWithoutLazy.length > 2) {
      score -= Math.min(10, imagesWithoutLazy.length * 2);
    }

    // Mobile Viewport Meta check
    if (device === 'mobile') {
      if (!hasViewport) score -= 25;
      else if (!hasDeviceWidth) score -= 10;
    }

    // Compression check
    if (!hasCompression && htmlKb > 10) score -= 8;

    const overallScore = Math.max(15, Math.min(100, score));

    // Derived Web Vitals estimates grounded in real measured TTFB, DOM weight, and blocking scripts
    const mobileFactor = device === 'mobile' ? 1.35 : 1.0;
    const estimatedLcpSec = Number(
      (((ttfbMs + totalFetchMs * 0.6 + renderBlockingScripts.length * 180 + stylesheets.length * 90) * mobileFactor) / 1000).toFixed(2)
    );
    const estimatedInpMs = Math.round((40 + allScripts.length * 6 + renderBlockingScripts.length * 18) * mobileFactor);
    const estimatedCls = Number(Math.min(0.45, imagesWithoutDimensions.length * 0.025).toFixed(3));

    // Real Playwright Runtime Telemetry (FCP, LCP, CLS, Load Timings, Console/Network Errors)
    let playwrightUsed = false;
    let liveLcpSec: number | null = null;
    let liveFcpSec: number | null = null;
    let liveCls: number | null = null;
    let domContentLoadedMs: number | null = null;
    let loadEventMs: number | null = null;
    let liveResourceCount: number | null = null;
    const runtimeErrors: string[] = [];
    const failedRequests: { url: string; status: string }[] = [];

    try {
      const browser = await launchHeadlessBrowser();
      try {
        playwrightUsed = true;
        const context = await browser.newContext({
          userAgent,
          viewport: device === 'mobile' ? { width: 390, height: 844 } : { width: 1440, height: 900 },
          isMobile: device === 'mobile',
          hasTouch: device === 'mobile',
          deviceScaleFactor: device === 'mobile' ? 3 : 1,
        });
        const page = await context.newPage();

        page.on('pageerror', (err) => {
          if (runtimeErrors.length < 15) runtimeErrors.push(`JS Exception: ${err.message}`);
        });
        page.on('console', (msg) => {
          if (msg.type() === 'error' && runtimeErrors.length < 15) {
            runtimeErrors.push(`Console Error: ${msg.text()}`);
          }
        });
        page.on('response', (res) => {
          if (res.status() >= 400 && failedRequests.length < 15) {
            failedRequests.push({ url: res.url(), status: `HTTP ${res.status()}` });
          }
        });
        page.on('requestfailed', (reqObj) => {
          if (failedRequests.length < 15) {
            failedRequests.push({
              url: reqObj.url(),
              status: reqObj.failure()?.errorText || 'Request Failed',
            });
          }
        });

        await page.addInitScript(() => {
          (window as any).__qaVitals = { lcp: 0, cls: 0 };
          try {
            new PerformanceObserver((list) => {
              const entries = list.getEntries();
              const last = entries[entries.length - 1];
              if (last) (window as any).__qaVitals.lcp = last.startTime;
            }).observe({ type: 'largest-contentful-paint', buffered: true });
          } catch {}
          try {
            new PerformanceObserver((list) => {
              for (const entry of list.getEntries() as any[]) {
                if (!entry.hadRecentInput) {
                  (window as any).__qaVitals.cls += entry.value || 0;
                }
              }
            }).observe({ type: 'layout-shift', buffered: true });
          } catch {}
        });

        await page.goto(response.url, { waitUntil: 'load', timeout: 14000 });
        await page.waitForTimeout(400);

        const perf = await page.evaluate(() => {
          const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
          const paintEntries = performance.getEntriesByType('paint');
          const fcpEntry = paintEntries.find((e) => e.name === 'first-contentful-paint');
          const resources = performance.getEntriesByType('resource');
          const qaVitals = (window as any).__qaVitals || { lcp: 0, cls: 0 };

          return {
            domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
            loadEventMs: nav ? Math.round(nav.loadEventEnd) : null,
            fcpMs: fcpEntry ? Math.round(fcpEntry.startTime) : null,
            lcpMs: qaVitals.lcp > 0 ? Math.round(qaVitals.lcp) : null,
            cls: Number((qaVitals.cls || 0).toFixed(3)),
            resourceCount: resources.length,
          };
        });

        domContentLoadedMs = perf.domContentLoadedMs;
        loadEventMs = perf.loadEventMs;
        liveFcpSec = perf.fcpMs !== null ? Number((perf.fcpMs / 1000).toFixed(2)) : null;
        liveLcpSec = perf.lcpMs !== null ? Number((perf.lcpMs / 1000).toFixed(2)) : null;
        liveCls = perf.cls;
        liveResourceCount = perf.resourceCount;

        await context.close();
      } finally {
        await browser.close();
      }
    } catch {
      playwrightUsed = false;
    }

    const finalLcpSec = liveLcpSec ?? estimatedLcpSec;
    const finalCls = liveCls ?? estimatedCls;
    const adjustedScore =
      playwrightUsed && (runtimeErrors.length > 0 || failedRequests.length > 0)
        ? Math.max(15, overallScore - Math.min(20, runtimeErrors.length * 4 + failedRequests.length * 4))
        : overallScore;

    const vitals = [
      {
        name: 'Time to First Byte (Measured Live)',
        acronym: 'TTFB',
        value: `${ttfbMs}ms`,
        status: ttfbMs <= 200 ? 'Good' : ttfbMs <= 600 ? 'Needs Improvement' : 'Poor',
        target: '< 200ms',
        description: `Actual server response latency measured from request start to first byte (${response.status} HTTP).`,
      },
      {
        name: liveLcpSec !== null ? 'Largest Contentful Paint (Playwright Live)' : 'Estimated Largest Contentful Paint',
        acronym: liveLcpSec !== null ? 'LCP' : 'LCP (Est.)',
        value: `${finalLcpSec}s`,
        status: finalLcpSec <= 2.5 ? 'Good' : finalLcpSec <= 4.0 ? 'Needs Improvement' : 'Poor',
        target: '< 2.5s',
        description:
          liveLcpSec !== null
            ? `Measured live inside headless Chrome (${liveFcpSec !== null ? `FCP ${liveFcpSec}s, ` : ''}Load ${loadEventMs ?? '-'}ms).`
            : `Derived from live TTFB (${ttfbMs}ms), HTML download (${totalFetchMs}ms), and ${renderBlockingScripts.length} blocking scripts.`,
      },
      {
        name: 'Estimated Interaction Delay',
        acronym: 'INP (Est.)',
        value: `${estimatedInpMs}ms`,
        status: estimatedInpMs <= 200 ? 'Good' : estimatedInpMs <= 500 ? 'Needs Improvement' : 'Poor',
        target: '< 200ms',
        description: `Estimated main-thread responsiveness across ${allScripts.length} parsed <script> tags.`,
      },
      {
        name: liveCls !== null ? 'Cumulative Layout Shift (Playwright Live)' : 'Layout Shift Risk Score',
        acronym: liveCls !== null ? 'CLS' : 'CLS (Est.)',
        value: String(finalCls),
        status: finalCls <= 0.1 ? 'Good' : finalCls <= 0.25 ? 'Needs Improvement' : 'Poor',
        target: '< 0.1',
        description:
          liveCls !== null
            ? `Measured live via LayoutShift PerformanceObserver in headless Chrome.`
            : `Based on ${imagesWithoutDimensions.length} of ${allImages.length} <img> tags missing explicit width/height attributes.`,
      },
    ];

    const diagnostics = [
      {
        type: runtimeErrors.length === 0 && failedRequests.length === 0 ? 'pass' : 'fail',
        title:
          runtimeErrors.length === 0 && failedRequests.length === 0
            ? 'Zero Runtime JS or Failed Network Requests'
            : `${runtimeErrors.length} Console/JS Errors & ${failedRequests.length} Failed Assets`,
        detail: playwrightUsed
          ? runtimeErrors.length === 0 && failedRequests.length === 0
            ? `Headless Chrome loaded ${liveResourceCount ?? totalAssetRequests} resources cleanly (DOMContentLoaded ${domContentLoadedMs ?? '-'}ms).`
            : `Captured ${runtimeErrors.length} JS/console errors and ${failedRequests.length} HTTP 4xx/5xx or failed resource requests.`
          : 'Headless browser check unavailable; HTTP/DOM audit ran directly.',
      },
      {
        type: renderBlockingScripts.length === 0 ? 'pass' : 'fail',
        title:
          renderBlockingScripts.length === 0
            ? 'Zero Render-Blocking Scripts in <head>'
            : `${renderBlockingScripts.length} Render-Blocking Scripts Found in <head>`,
        detail:
          renderBlockingScripts.length === 0
            ? `All ${headScripts.length} head scripts use async, defer, or module loading.`
            : `Found ${renderBlockingScripts.length} synchronous <script src="..."> tags in <head> blocking initial HTML paint.`,
      },
      {
        type: hasCompression ? 'pass' : 'warn',
        title: hasCompression
          ? `Compression Enabled (${contentEncoding})`
          : 'No HTTP Compression Header Detected',
        detail: hasCompression
          ? `Server returned Content-Encoding: ${contentEncoding} on ${htmlKb} KB HTML payload.`
          : `Response header lacked gzip/br Content-Encoding (raw HTML size: ${htmlKb} KB).`,
      },
      {
        type: imagesWithoutDimensions.length === 0 ? 'pass' : 'warn',
        title:
          imagesWithoutDimensions.length === 0
            ? 'All Images Have Explicit Dimensions'
            : `${imagesWithoutDimensions.length} Images Missing Width/Height Attributes`,
        detail:
          allImages.length === 0
            ? 'No <img> tags detected in initial server HTML.'
            : `Out of ${allImages.length} <img> tags, ${imagesWithoutLazy.length} lack loading="lazy" and ${modernFormatImages.length} use WebP/AVIF.`,
      },
      {
        type: hasCacheHeader ? 'pass' : 'warn',
        title: hasCacheHeader ? 'Cache-Control Policy Present' : 'Weak or Missing Cache-Control Header',
        detail: `Server returned Cache-Control: ${cacheControl}`,
      },
      {
        type: isHttps ? 'pass' : 'warn',
        title: isHttps ? 'HTTPS / TLS Active' : 'Insecure HTTP Connection',
        detail: isHttps
          ? `Connected securely over HTTPS (Server: ${serverHeader}).`
          : 'Target URL served over unencrypted HTTP.',
      },
    ];

    return NextResponse.json({
      url: response.url,
      pageTitle,
      statusCode: response.status,
      device,
      overallScore: adjustedScore,
      testedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      playwrightUsed,
      runtimeErrors,
      failedRequests,
      browserTimings: {
        fcpSec: liveFcpSec,
        lcpSec: liveLcpSec,
        cls: liveCls,
        domContentLoadedMs,
        loadEventMs,
        liveResourceCount,
      },
      measuredMetrics: {
        ttfbMs,
        totalFetchMs,
        htmlKb,
        contentType,
        contentEncoding,
        cacheControl,
        serverHeader,
        totalAssetRequests,
        scriptCount: allScripts.length,
        externalScriptCount: externalScripts.length,
        renderBlockingCount: renderBlockingScripts.length,
        stylesheetCount: stylesheets.length,
        imageCount: allImages.length,
        imagesWithoutLazyCount: imagesWithoutLazy.length,
        imagesWithoutDimensionsCount: imagesWithoutDimensions.length,
      },
      vitals,
      diagnostics,
    });
  } catch (err: any) {
    const isTimeout = err?.name === 'AbortError';
    return NextResponse.json(
      {
        error: isTimeout
          ? 'Request timed out after 10 seconds while trying to reach the target URL.'
          : `Unable to fetch target URL: ${err?.message || 'Network error'}`,
      },
      { status: 500 }
    );
  }
}

