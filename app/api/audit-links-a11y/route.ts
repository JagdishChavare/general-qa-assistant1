import { NextRequest, NextResponse } from 'next/server';
import { launchHeadlessBrowser, normalizeAuditUrl } from '@/lib/playwright-browser';

interface ExtractedResource {
  url: string;
  label: string;
  kind: 'link' | 'image';
}

interface CheckedResource extends ExtractedResource {
  status: number;
  ok: boolean;
  latencyMs: number;
  error?: string;
}

interface A11yIssue {
  rule: string;
  severity: 'Critical' | 'Warning';
  count: number;
  detail: string;
  samples: string[];
}

interface SeoCheck {
  rule: string;
  passed: boolean;
  value: string;
}

async function checkResourceStatus(item: ExtractedResource): Promise<CheckedResource> {
  const start = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    let res = await fetch(item.url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'GeneralQA-LinkScanner/1.0' },
    });

    if (res.status === 405 || res.status === 403 || res.status === 501) {
      res = await fetch(item.url, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: { 'User-Agent': 'GeneralQA-LinkScanner/1.0' },
      });
    }

    clearTimeout(timer);
    return {
      ...item,
      status: res.status,
      ok: res.status >= 200 && res.status < 400,
      latencyMs: Math.round(performance.now() - start),
    };
  } catch (err: any) {
    clearTimeout(timer);
    return {
      ...item,
      status: 0,
      ok: false,
      latencyMs: Math.round(performance.now() - start),
      error: err?.name === 'AbortError' ? 'Timeout (>5s)' : err?.message || 'Network error',
    };
  }
}

async function checkInBatches(items: ExtractedResource[], batchSize = 6): Promise<CheckedResource[]> {
  const results: CheckedResource[] = [];
  for (let i = 0; i < items.length; i += batchSize) {
    const slice = items.slice(i, i + batchSize);
    const batchResults = await Promise.all(slice.map(checkResourceStatus));
    results.push(...batchResults);
  }
  return results;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    let parsedUrl: URL;
    try {
      parsedUrl = normalizeAuditUrl(body.url || '');
    } catch (e: any) {
      return NextResponse.json({ error: e?.message || 'Invalid URL format.' }, { status: 400 });
    }

    const browser = await launchHeadlessBrowser();
    let finalUrl = parsedUrl.toString();
    let pageStatus = 200;
    let domAudit: {
      title: string;
      htmlLang: string;
      metaDescription: string;
      canonicalUrl: string;
      ogTitle: string;
      ogDescription: string;
      h1Count: number;
      skippedHeadings: string[];
      missingAltSamples: string[];
      missingAltCount: number;
      unlabeledInputSamples: string[];
      unlabeledInputCount: number;
      emptyInteractiveSamples: string[];
      emptyInteractiveCount: number;
      links: ExtractedResource[];
      images: ExtractedResource[];
    };

    try {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await context.newPage();

      const navRes = await page.goto(parsedUrl.toString(), { waitUntil: 'domcontentloaded', timeout: 14000 });
      await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {});

      finalUrl = page.url();
      pageStatus = navRes?.status() || 200;

      domAudit = await page.evaluate(() => {
        const htmlLang = (document.documentElement.getAttribute('lang') || '').trim();
        const title = (document.title || '').trim();
        const metaDescription = (
          document.querySelector('meta[name="description"]')?.getAttribute('content') || ''
        ).trim();
        const canonicalUrl = (
          document.querySelector('link[rel="canonical"]')?.getAttribute('href') || ''
        ).trim();
        const ogTitle = (
          document.querySelector('meta[property="og:title"]')?.getAttribute('content') || ''
        ).trim();
        const ogDescription = (
          document.querySelector('meta[property="og:description"]')?.getAttribute('content') || ''
        ).trim();

        // Headings hierarchy
        const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'));
        const h1Count = headings.filter((h) => h.tagName === 'H1').length;
        const skippedHeadings: string[] = [];
        let prevLevel = 0;
        for (const h of headings) {
          const level = Number(h.tagName.slice(1));
          if (prevLevel > 0 && level > prevLevel + 1) {
            skippedHeadings.push(`H${prevLevel} -> H${level} ("${(h.textContent || '').trim().slice(0, 35)}")`);
          }
          prevLevel = level;
        }

        // Images missing alt
        const imgs = Array.from(document.querySelectorAll('img'));
        const missingAltImgs = imgs.filter((img) => {
          const decorative =
            img.getAttribute('aria-hidden') === 'true' || img.getAttribute('role') === 'presentation';
          return !decorative && !img.hasAttribute('alt');
        });
        const missingAltSamples = missingAltImgs
          .slice(0, 5)
          .map((img) => img.getAttribute('src') || img.outerHTML.slice(0, 80));

        // Form inputs missing labels
        const controls = Array.from(document.querySelectorAll('input, select, textarea')).filter((el) => {
          const type = (el.getAttribute('type') || '').toLowerCase();
          return !['hidden', 'submit', 'button', 'reset', 'image'].includes(type);
        });
        const unlabeledControls = controls.filter((el) => {
          const id = el.getAttribute('id');
          const hasForLabel = id ? Boolean(document.querySelector(`label[for="${CSS.escape(id)}"]`)) : false;
          const hasParentLabel = Boolean(el.closest('label'));
          const hasAria =
            Boolean((el.getAttribute('aria-label') || '').trim()) ||
            Boolean((el.getAttribute('aria-labelledby') || '').trim());
          return !hasForLabel && !hasParentLabel && !hasAria;
        });
        const unlabeledInputSamples = unlabeledControls
          .slice(0, 5)
          .map((el) => `<${el.tagName.toLowerCase()} name="${el.getAttribute('name') || el.getAttribute('id') || 'unnamed'}">`);

        // Empty buttons/links
        const interactives = Array.from(document.querySelectorAll('a[href], button'));
        const emptyInteractives = interactives.filter((el) => {
          const text = (el.textContent || '').trim();
          const aria = (el.getAttribute('aria-label') || '').trim();
          const titleAttr = (el.getAttribute('title') || '').trim();
          const imgAlt = (el.querySelector('img[alt]')?.getAttribute('alt') || '').trim();
          return !text && !aria && !titleAttr && !imgAlt;
        });
        const emptyInteractiveSamples = emptyInteractives
          .slice(0, 5)
          .map((el) => el.outerHTML.replace(/\s+/g, ' ').slice(0, 90));

        // Unique HTTP(s) links & images
        const seenLinks = new Set<string>();
        const links: { url: string; label: string; kind: 'link' }[] = [];
        for (const a of Array.from(document.querySelectorAll('a[href]'))) {
          const rawHref = (a.getAttribute('href') || '').trim();
          if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:') || rawHref.startsWith('javascript:')) {
            continue;
          }
          try {
            const abs = new URL(rawHref, window.location.href).toString();
            if (/^https?:\/\//i.test(abs) && !seenLinks.has(abs)) {
              seenLinks.add(abs);
              links.push({
                url: abs,
                label: (a.textContent || a.getAttribute('aria-label') || abs).trim().slice(0, 60),
                kind: 'link',
              });
            }
          } catch {}
          if (links.length >= 25) break;
        }

        const seenImgs = new Set<string>();
        const images: { url: string; label: string; kind: 'image' }[] = [];
        for (const img of imgs) {
          const src = (img.getAttribute('src') || '').trim();
          if (!src || src.startsWith('data:')) continue;
          try {
            const abs = new URL(src, window.location.href).toString();
            if (/^https?:\/\//i.test(abs) && !seenImgs.has(abs)) {
              seenImgs.add(abs);
              images.push({
                url: abs,
                label: (img.getAttribute('alt') || 'Image asset').trim().slice(0, 60),
                kind: 'image',
              });
            }
          } catch {}
          if (images.length >= 15) break;
        }

        return {
          title,
          htmlLang,
          metaDescription,
          canonicalUrl,
          ogTitle,
          ogDescription,
          h1Count,
          skippedHeadings: skippedHeadings.slice(0, 6),
          missingAltSamples,
          missingAltCount: missingAltImgs.length,
          unlabeledInputSamples,
          unlabeledInputCount: unlabeledControls.length,
          emptyInteractiveSamples,
          emptyInteractiveCount: emptyInteractives.length,
          links,
          images,
        };
      });

      await context.close();
    } finally {
      await browser.close();
    }

    // Check extracted links & images in concurrent batches
    const checkedLinks = await checkInBatches(domAudit.links, 6);
    const checkedImages = await checkInBatches(domAudit.images, 6);
    const allChecked = [...checkedLinks, ...checkedImages];
    const brokenResources = allChecked.filter((r) => !r.ok);

    // Build A11y issues list
    const a11yIssues: A11yIssue[] = [];
    if (!domAudit.htmlLang) {
      a11yIssues.push({
        rule: 'Missing <html lang> Attribute (WCAG 3.1.1)',
        severity: 'Critical',
        count: 1,
        detail: 'Screen readers rely on the lang attribute on <html> for correct pronunciation.',
        samples: ['<html> without lang="..."'],
      });
    }
    if (domAudit.missingAltCount > 0) {
      a11yIssues.push({
        rule: 'Images Missing alt Attribute (WCAG 1.1.1)',
        severity: 'Critical',
        count: domAudit.missingAltCount,
        detail: `${domAudit.missingAltCount} <img> element(s) lack an alt attribute.`,
        samples: domAudit.missingAltSamples,
      });
    }
    if (domAudit.unlabeledInputCount > 0) {
      a11yIssues.push({
        rule: 'Form Inputs Missing Accessible Labels (WCAG 1.3.1 / 4.1.2)',
        severity: 'Critical',
        count: domAudit.unlabeledInputCount,
        detail: `${domAudit.unlabeledInputCount} form control(s) lack a <label>, aria-label, or aria-labelledby.`,
        samples: domAudit.unlabeledInputSamples,
      });
    }
    if (domAudit.emptyInteractiveCount > 0) {
      a11yIssues.push({
        rule: 'Links or Buttons Without Accessible Text (WCAG 2.4.4 / 4.1.2)',
        severity: 'Warning',
        count: domAudit.emptyInteractiveCount,
        detail: `${domAudit.emptyInteractiveCount} link(s)/button(s) have no visible text or aria-label.`,
        samples: domAudit.emptyInteractiveSamples,
      });
    }
    if (domAudit.h1Count === 0 || domAudit.h1Count > 1) {
      a11yIssues.push({
        rule: 'Primary H1 Heading Structure',
        severity: 'Warning',
        count: 1,
        detail:
          domAudit.h1Count === 0
            ? 'Page has no <h1> heading.'
            : `Page has ${domAudit.h1Count} <h1> headings (best practice is 1 main <h1>).`,
        samples: [`Found ${domAudit.h1Count} <h1> tag(s)`],
      });
    }
    if (domAudit.skippedHeadings.length > 0) {
      a11yIssues.push({
        rule: 'Skipped Heading Levels (WCAG 1.3.1)',
        severity: 'Warning',
        count: domAudit.skippedHeadings.length,
        detail: 'Heading hierarchy jumps levels (e.g. H1 directly to H3).',
        samples: domAudit.skippedHeadings,
      });
    }

    const seoChecks: SeoCheck[] = [
      {
        rule: 'Page <title> Present',
        passed: domAudit.title.length > 0,
        value: domAudit.title || 'Missing',
      },
      {
        rule: 'Meta Description Present',
        passed: domAudit.metaDescription.length > 0,
        value: domAudit.metaDescription ? `${domAudit.metaDescription.slice(0, 90)}${domAudit.metaDescription.length > 90 ? '...' : ''}` : 'Missing',
      },
      {
        rule: 'Canonical Link Tag',
        passed: domAudit.canonicalUrl.length > 0,
        value: domAudit.canonicalUrl || 'Not specified',
      },
      {
        rule: 'OpenGraph (og:title & og:description)',
        passed: domAudit.ogTitle.length > 0 && domAudit.ogDescription.length > 0,
        value: domAudit.ogTitle ? `og:title="${domAudit.ogTitle.slice(0, 50)}"` : 'Missing OpenGraph tags',
      },
    ];

    // Scoring
    const linkHealthScore =
      allChecked.length === 0
        ? 100
        : Math.max(15, Math.round(((allChecked.length - brokenResources.length) / allChecked.length) * 100));

    let a11yScore = 100;
    for (const issue of a11yIssues) {
      a11yScore -= issue.severity === 'Critical' ? Math.min(25, 10 + issue.count * 3) : Math.min(12, 5 + issue.count * 2);
    }
    a11yScore = Math.max(15, Math.min(100, a11yScore));

    const passedSeo = seoChecks.filter((c) => c.passed).length;
    const seoScore = Math.round((passedSeo / seoChecks.length) * 100);
    const overallScore = Math.round(linkHealthScore * 0.4 + a11yScore * 0.4 + seoScore * 0.2);

    const detectedIssues: string[] = [];
    if (brokenResources.length > 0) {
      detectedIssues.push(
        `${brokenResources.length} broken link(s)/image(s) returned 4xx/5xx or failed (${brokenResources
          .slice(0, 3)
          .map((b) => `${b.status || b.error} on ${b.url}`)
          .join(', ')}).`
      );
    }
    for (const issue of a11yIssues) {
      detectedIssues.push(`${issue.rule}: ${issue.detail}`);
    }
    for (const seo of seoChecks.filter((s) => !s.passed)) {
      detectedIssues.push(`SEO: ${seo.rule} failed (${seo.value}).`);
    }

    return NextResponse.json({
      url: finalUrl,
      statusCode: pageStatus,
      testedAt: new Date().toISOString(),
      overallScore,
      linkHealthScore,
      a11yScore,
      seoScore,
      summary: {
        linksChecked: checkedLinks.length,
        imagesChecked: checkedImages.length,
        brokenCount: brokenResources.length,
        a11yIssueCount: a11yIssues.length,
        seoPassedCount: passedSeo,
        seoTotalCount: seoChecks.length,
      },
      resources: allChecked,
      a11yIssues,
      seoChecks,
      detectedIssues,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: `Unable to scan target URL: ${err?.message || 'Unexpected error'}` },
      { status: 500 }
    );
  }
}

