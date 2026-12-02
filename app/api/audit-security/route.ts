import { NextRequest, NextResponse } from 'next/server';
import { normalizeAuditUrl } from '@/lib/playwright-browser';

export interface SecurityHeaderCheck {
  header: string;
  name: string;
  present: boolean;
  value: string | null;
  severity: 'Critical' | 'High' | 'Medium' | 'Low' | 'Info';
  status: 'Pass' | 'Warning' | 'Fail';
  recommendation: string;
  description: string;
}

export interface CookieCheck {
  name: string;
  secure: boolean;
  httpOnly: boolean;
  sameSite: string;
  hasIssues: boolean;
  raw: string;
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

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const startTime = performance.now();
    let response: Response;
    try {
      response = await fetch(parsedUrl.toString(), {
        method: 'GET',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
        redirect: 'follow',
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    const latencyMs = Math.round(performance.now() - startTime);
    const html = await response.text();
    const headers = response.headers;

    const isHttps = response.url.startsWith('https://');

    // 1. Strict-Transport-Security (HSTS)
    const hsts = headers.get('strict-transport-security');
    const hstsPass = Boolean(hsts && /max-age=\d+/i.test(hsts));
    const hstsSubdomains = Boolean(hsts && /includesubdomains/i.test(hsts));
    const hstsPreload = Boolean(hsts && /preload/i.test(hsts));

    // 2. Content-Security-Policy (CSP)
    const csp = headers.get('content-security-policy');
    const hasCsp = Boolean(csp);
    const cspUnsafeInline = Boolean(csp && /'unsafe-inline'/i.test(csp));
    const cspUnsafeEval = Boolean(csp && /'unsafe-eval'/i.test(csp));

    // 3. X-Frame-Options
    const xfo = headers.get('x-frame-options');
    const xfoPass = Boolean(xfo && /deny|sameorigin/i.test(xfo));

    // 4. X-Content-Type-Options
    const xcto = headers.get('x-content-type-options');
    const xctoPass = Boolean(xcto && /nosniff/i.test(xcto));

    // 5. Referrer-Policy
    const referrer = headers.get('referrer-policy');
    const referrerPass = Boolean(
      referrer && /strict-origin|no-referrer|strict-origin-when-cross-origin/i.test(referrer)
    );

    // 6. Permissions-Policy
    const permissions = headers.get('permissions-policy');
    const permissionsPass = Boolean(permissions);

    // 7. Server / Powered-By Header Leak
    const serverHeader = headers.get('server');
    const xPoweredBy = headers.get('x-powered-by');
    const leaksServerVersion = Boolean(
      (serverHeader && /\d+\.\d+/.test(serverHeader)) || xPoweredBy
    );

    // 8. Cookies analysis
    // Note: Node fetch exposes set-cookie via getSetCookie() if available or raw header
    const rawSetCookies: string[] = [];
    if (typeof (headers as any).getSetCookie === 'function') {
      rawSetCookies.push(...(headers as any).getSetCookie());
    } else {
      const single = headers.get('set-cookie');
      if (single) rawSetCookies.push(single);
    }

    const cookieChecks: CookieCheck[] = rawSetCookies.map((raw) => {
      const parts = raw.split(';').map((p) => p.trim());
      const name = parts[0]?.split('=')[0] || 'Unknown';
      const secure = parts.some((p) => p.toLowerCase() === 'secure');
      const httpOnly = parts.some((p) => p.toLowerCase() === 'httponly');
      const sameSiteMatch = parts.find((p) => p.toLowerCase().startsWith('samesite='));
      const sameSite = sameSiteMatch ? sameSiteMatch.split('=')[1] : 'None';
      const hasIssues = !secure || !httpOnly || sameSite.toLowerCase() === 'none';

      return {
        name,
        secure,
        httpOnly,
        sameSite,
        hasIssues,
        raw,
      };
    });

    // 9. Mixed content check in HTML
    const httpAssets = (html.match(/src\s*=\s*["']http:\/\/[^"']+["']/gi) || []).slice(0, 10);
    const hasMixedContent = isHttps && httpAssets.length > 0;

    // Header Checklist Data
    const headerChecks: SecurityHeaderCheck[] = [
      {
        header: 'Strict-Transport-Security',
        name: 'HSTS (HTTP Strict Transport Security)',
        present: Boolean(hsts),
        value: hsts,
        severity: 'Critical',
        status: hstsPass ? (hstsSubdomains && hstsPreload ? 'Pass' : 'Warning') : 'Fail',
        recommendation: hstsPass
          ? 'HSTS is active. Consider adding includeSubDomains and preload for maximum protection.'
          : 'Enable HSTS with max-age >= 31536000 (1 year) to force browsers to always connect via HTTPS.',
        description:
          'Protects against protocol downgrade attacks (SSL stripping) and cookie hijacking.',
      },
      {
        header: 'Content-Security-Policy',
        name: 'CSP (Content Security Policy)',
        present: hasCsp,
        value: csp ? csp.slice(0, 160) + (csp.length > 160 ? '...' : '') : null,
        severity: 'Critical',
        status: hasCsp ? (cspUnsafeInline || cspUnsafeEval ? 'Warning' : 'Pass') : 'Fail',
        recommendation: hasCsp
          ? cspUnsafeInline || cspUnsafeEval
            ? 'CSP contains "unsafe-inline" or "unsafe-eval". Migrate to nonces or hashes.'
            : 'Strong CSP policy enforced.'
          : 'Define a Content-Security-Policy to restrict origins of scripts, images, and network requests to prevent XSS.',
        description: 'Restricts script execution to trusted domains, mitigating Cross-Site Scripting (XSS).',
      },
      {
        header: 'X-Frame-Options',
        name: 'Clickjacking Protection (X-Frame-Options)',
        present: Boolean(xfo),
        value: xfo,
        severity: 'High',
        status: xfoPass ? 'Pass' : 'Fail',
        recommendation: xfoPass
          ? 'Clickjacking defense active.'
          : 'Set X-Frame-Options: DENY or SAMEORIGIN (or CSP frame-ancestors) to prevent framing inside malicious sites.',
        description:
          'Stops adversaries from embedding your page in a transparent iframe to steal clicks (clickjacking).',
      },
      {
        header: 'X-Content-Type-Options',
        name: 'MIME-Sniffing Prevention',
        present: Boolean(xcto),
        value: xcto,
        severity: 'Medium',
        status: xctoPass ? 'Pass' : 'Fail',
        recommendation: xctoPass
          ? 'MIME-sniffing protection enabled.'
          : 'Set X-Content-Type-Options: nosniff to prevent browsers from interpreting non-script files as JavaScript.',
        description:
          'Forces the browser to strictly respect declared Content-Type headers rather than guessing MIME types.',
      },
      {
        header: 'Referrer-Policy',
        name: 'Referrer Information Leakage Guard',
        present: Boolean(referrer),
        value: referrer,
        severity: 'Medium',
        status: referrerPass ? 'Pass' : 'Fail',
        recommendation: referrerPass
          ? 'Referrer policy prevents sensitive URL token leakage.'
          : 'Set Referrer-Policy: strict-origin-when-cross-origin to avoid leaking query parameters across domains.',
        description:
          'Controls how much referrer information (paths, session parameters) is sent when navigating to external links.',
      },
      {
        header: 'Permissions-Policy',
        name: 'Permissions & Feature Policy',
        present: Boolean(permissions),
        value: permissions ? permissions.slice(0, 120) : null,
        severity: 'Low',
        status: permissionsPass ? 'Pass' : 'Warning',
        recommendation: permissionsPass
          ? 'Hardware permissions policy configured.'
          : 'Configure Permissions-Policy (e.g. camera=(), microphone=(), geolocation=()) to disable unused browser APIs.',
        description:
          'Restricts access to device sensors, camera, microphone, and payment APIs in browser contexts.',
      },
    ];

    // Compute Overall Security Score
    let score = 100;
    if (!isHttps) score -= 35;
    if (!hstsPass) score -= 20;
    if (!hasCsp) score -= 20;
    else if (cspUnsafeInline || cspUnsafeEval) score -= 8;
    if (!xfoPass) score -= 15;
    if (!xctoPass) score -= 10;
    if (!referrerPass) score -= 8;
    if (!permissionsPass) score -= 5;
    if (leaksServerVersion) score -= 5;
    if (hasMixedContent) score -= 15;
    if (cookieChecks.some((c) => c.hasIssues)) score -= 10;

    const overallScore = Math.max(10, Math.min(100, score));

    const detectedVulnerabilities: string[] = [];
    if (!isHttps) {
      detectedVulnerabilities.push('CRITICAL: Site served over unencrypted HTTP. Data in transit is vulnerable to interception.');
    }
    if (!hstsPass) {
      detectedVulnerabilities.push('Missing HTTP Strict Transport Security (HSTS) header.');
    }
    if (!hasCsp) {
      detectedVulnerabilities.push('No Content-Security-Policy (CSP) header detected; site is exposed to XSS exploitation.');
    } else if (cspUnsafeInline || cspUnsafeEval) {
      detectedVulnerabilities.push('CSP allows "unsafe-inline" or "unsafe-eval" script execution.');
    }
    if (!xfoPass) {
      detectedVulnerabilities.push('Missing X-Frame-Options or frame-ancestors; vulnerable to Clickjacking attacks.');
    }
    if (!xctoPass) {
      detectedVulnerabilities.push('Missing X-Content-Type-Options: nosniff header.');
    }
    if (hasMixedContent) {
      detectedVulnerabilities.push(`Mixed Content: Found ${httpAssets.length} insecure http:// resources on an https:// page.`);
    }
    if (leaksServerVersion) {
      detectedVulnerabilities.push(`Information Disclosure: Server header (${serverHeader || xPoweredBy}) discloses backend software/version.`);
    }
    if (cookieChecks.some((c) => !c.secure)) {
      detectedVulnerabilities.push('Insecure Cookies: One or more cookies lack the "Secure" flag.');
    }
    if (cookieChecks.some((c) => !c.httpOnly)) {
      detectedVulnerabilities.push('Insecure Cookies: One or more cookies lack the "HttpOnly" flag (accessible to document.cookie XSS).');
    }

    return NextResponse.json({
      url: response.url,
      statusCode: response.status,
      testedAt: new Date().toISOString(),
      latencyMs,
      isHttps,
      overallScore,
      rating:
        overallScore >= 85 ? 'Grade A - Secure' : overallScore >= 65 ? 'Grade B - Adequate' : overallScore >= 45 ? 'Grade C - Vulnerable' : 'Grade F - Critical Risk',
      serverHeader: serverHeader || 'Not disclosed',
      headerChecks,
      cookieChecks,
      mixedContentAssets: httpAssets,
      detectedVulnerabilities,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: `Security audit failed: ${err?.message || 'Network error'}` },
      { status: 500 }
    );
  }
}

