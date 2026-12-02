import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const targetUrl = searchParams.get('url');

  if (!targetUrl) {
    return new NextResponse('Missing url parameter', { status: 400 });
  }

  try {
    let cleanUrl = targetUrl.trim();
    if (!/^https?:\/\//i.test(cleanUrl)) {
      cleanUrl = `https://${cleanUrl}`;
    }

    const parsed = new URL(cleanUrl);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return new NextResponse('Invalid URL protocol', { status: 400 });
    }

    const response = await fetch(parsed.toString(), {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      redirect: 'follow',
    });

    let html = await response.text();
    const finalUrl = response.url || parsed.toString();
    const baseTag = `<base href="${finalUrl}">`;

    // Inject base tag into head so relative CSS, JS, fonts, and images load properly
    if (/<head\b[^>]*>/i.test(html)) {
      html = html.replace(/<head\b[^>]*>/i, (match) => `${match}\n  ${baseTag}`);
    } else {
      html = `${baseTag}\n${html}`;
    }

    // Neutralize standard frame-busting scripts that force redirect out of iframes
    html = html.replace(/top\.location\s*=\s*(self|window)\.location/gi, '/* frame-busting bypassed */');
    html = html.replace(/if\s*\(\s*(window\.)?top\s*!==?\s*(window\.)?self\s*\)/gi, 'if (false)');

    // Inject interactive link and navigation interceptor so clicking links stays inside the preview
    const navInterceptScript = `
      <script>
        (function() {
          try {
            window.parent.postMessage({ type: 'PROXY_PAGE_READY', url: ${JSON.stringify(finalUrl)}, title: document.title }, '*');
          } catch(e) {}

          document.addEventListener('click', function(e) {
            var target = e.target.closest('a');
            if (target && target.href) {
              var href = target.getAttribute('href') || '';
              if (href.startsWith('#') || href.startsWith('javascript:')) return;
              e.preventDefault();
              try {
                var resolved = new URL(href, ${JSON.stringify(finalUrl)}).toString();
                window.location.href = '/api/proxy-preview?url=' + encodeURIComponent(resolved);
              } catch(err) {
                window.location.href = '/api/proxy-preview?url=' + encodeURIComponent(target.href);
              }
            }
          }, true);

          document.addEventListener('submit', function(e) {
            var form = e.target;
            if (form && (!form.method || form.method.toLowerCase() === 'get')) {
              e.preventDefault();
              try {
                var action = form.action || ${JSON.stringify(finalUrl)};
                var data = new URLSearchParams(new FormData(form)).toString();
                var dest = action + (action.indexOf('?') >= 0 ? '&' : '?') + data;
                window.location.href = '/api/proxy-preview?url=' + encodeURIComponent(dest);
              } catch(err) {}
            }
          }, true);
        })();
      </script>
    `;

    if (/<\/body>/i.test(html)) {
      html = html.replace(/<\/body>/i, `${navInterceptScript}\n</body>`);
    } else {
      html += navInterceptScript;
    }

    return new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (err: any) {
    return new NextResponse(
      `<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px;text-align:center;color:#64748b;">
        <p style="font-weight:600;color:#0f172a;">Live Interactive Preview Unavailable</p>
        <p style="font-size:12px;">${err?.message || 'Failed to connect to target URL'}. Please use the Real Screenshot mode.</p>
      </body></html>`,
      {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      }
    );
  }
}
