import { derivePricing, renderPricingHtml } from './site-pricing.mjs';

const lockMeProfileLink = '<div class="lockme-profile-link" style="margin-top:.85rem;text-align:right"><a href="https://lock.me/pl/poland/slaskie/swietochlowice/escape-room/tajemnica-garazu/14685-starzik" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:.45rem;padding:.2rem 0;color:var(--cream2);font-family:var(--fd);font-size:.72rem;font-weight:600;letter-spacing:.08em;text-transform:uppercase;text-decoration:none;border-bottom:1px solid var(--border3);transition:color .2s,border-color .2s">Zobacz Starzika na LockMe <span aria-hidden="true">↗</span></a></div>';
const lockMeSocialButton = '<a href="https://lock.me/pl/poland/slaskie/swietochlowice/escape-room/tajemnica-garazu/14685-starzik" target="_blank" rel="noopener noreferrer" class="soc-btn" aria-label="LockMe"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.07.07l2-2a5 5 0 0 0-7.07-7.07l-1.15 1.15"/><path d="M14 11a5 5 0 0 0-7.07-.07l-2 2A5 5 0 0 0 12 20l1.15-1.15"/></svg>Lockme</a>';
const oldGroupInfo = 'Grupy szkolne i firmowe – <strong style="color:var(--cream)">specjalne warunki.</strong>';
const newGroupInfo = 'Urodziny, szkoły i małe zespoły – <strong style="color:var(--cream)"><a href="/dla-szkol-i-firm/" style="color:inherit;text-decoration:underline;text-underline-offset:3px">sprawdź zasady dla grup</a>.</strong>';

// Security headers for HTML responses. CSP starts in report-only mode so it
// cannot block LockMe, analytics, the content manager, maps or Advent QR scanning.
const reportOnlyCsp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "script-src 'self' 'unsafe-inline' https://*.googletagmanager.com https://*.google.com https://*.gstatic.com https://widget.lock.me https://bzrcdn.openai.com https://*.supabase.co",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://widget.lock.me",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "frame-src 'self' https://widget.lock.me https://*.lock.me https://www.google.com https://*.googletagmanager.com",
  "connect-src 'self' https: wss:",
  "worker-src 'self' blob:",
  "media-src 'self' blob: https:",
  "form-action 'self' https:"
].join('; ');

function secureHtmlHeaders(headers, request) {
  if (new URL(request.url).protocol === 'https:') {
    // Start with a short HSTS lifetime; no includeSubDomains or preload.
    headers.set('Strict-Transport-Security', 'max-age=86400');
  }
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  // Advent uses the device camera for QR codes. Keep it available on this origin.
  headers.set('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(self)');
  headers.set('Content-Security-Policy-Report-Only', reportOnlyCsp);
}

export default {
  async fetch(request, env) {
    const incoming = new URL(request.url);
    const target = new URL(incoming.href);
    // Canonical hostname: retain the path and all query parameters (UTM/gclid).
    if (target.hostname === 'www.familock.pl') {
      target.hostname = 'familock.pl';
      target.protocol = 'https:';
      target.port = '';
    }
    // Old public legal URLs remain functional with a permanent redirect.
    if (target.hostname === 'familock.pl') {
      if (target.pathname === '/regulamin.html') target.pathname = '/regulamin';
      if (target.pathname === '/polityka.html') target.pathname = '/polityka';
    }
    if (target.href !== incoming.href) {
      const status = request.method === 'GET' || request.method === 'HEAD' ? 301 : 308;
      return new Response(null, {status, headers: {
        Location: target.href,
        'Strict-Transport-Security': 'max-age=86400'
      }});
    }
    const response = await env.ASSETS.fetch(request);
    const contentType = response.headers.get('content-type') || '';

    if (!response.ok || !contentType.includes('text/html')) {
      return response;
    }

    const pathname = new URL(request.url).pathname;
    const isBookingPage = pathname === '/' || pathname === '/starzik' || pathname.startsWith('/starzik/');
    const useContentRuntime = pathname === '/' || /^\/(?:starzik|cennik|voucher|dla-szkol-i-firm|pierwszy-escape-room|gry-online)(?:\/|$)/.test(pathname);
    const headers = new Headers(response.headers);
    secureHtmlHeaders(headers, request);
    headers.delete('content-length');
    headers.delete('content-encoding');
    headers.delete('etag');

    let html = await response.text();

    // Render current CMS prices directly into HTML for crawlers and visitors.
    // If the local content asset cannot be read, keep the static fallback intact.
    if (useContentRuntime) {
      try {
        const contentUrl = new URL('/site-content.json', request.url);
        const contentResponse = await env.ASSETS.fetch(new Request(contentUrl));
        if (contentResponse.ok) {
          const pricing = derivePricing(await contentResponse.json());
          html = renderPricingHtml(html, pricing);
        }
      } catch (error) {
        console.warn('Familock pricing fallback', error);
      }
    }

    if (pathname === '/') {
      html = html
        .replace(oldGroupInfo, newGroupInfo)
        .replace('<a href="/dla-szkol-i-firm/">Szkoły i firmy</a>', '<a href="/dla-szkol-i-firm/">Grupy i okazje</a>');
    }

    const normalizedResponse = new Response(html, {
      status: response.status,
      statusText: response.statusText,
      headers
    });

    return new HTMLRewriter()
      .on('.booking-widget-wrap', {
        element(bookingWidget) {
          if (isBookingPage) {
            bookingWidget.after(lockMeProfileLink, { html: true });
          }
        }
      })
      .on('.booking-wrap', {
        element(bookingWidget) {
          if (isBookingPage) {
            bookingWidget.after(lockMeProfileLink, { html: true });
          }
        }
      })
      .on('#kontakt .socials', {
        element(socials) {
          if (pathname === '/') {
            socials.append(lockMeSocialButton, { html: true });
          }
        }
      })
      .on('body', {
        element(body) {
          body.append('<script src="/analytics-events.js" defer></script>', { html: true });
          if (useContentRuntime) {
            body.append('<script src="/site-content-runtime.js?v=5" defer></script>', { html: true });
          }
        }
      })
      .transform(normalizedResponse);
  }
};
