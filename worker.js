const lockMeProfileLink = '<div class="lockme-profile-link" style="margin-top:.85rem;text-align:right"><a href="https://lock.me/pl/poland/slaskie/swietochlowice/escape-room/tajemnica-garazu/14685-starzik" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:.45rem;padding:.2rem 0;color:var(--cream2);font-family:var(--fd);font-size:.72rem;font-weight:600;letter-spacing:.08em;text-transform:uppercase;text-decoration:none;border-bottom:1px solid var(--border3);transition:color .2s,border-color .2s">Zobacz Starzika na LockMe <span aria-hidden="true">↗</span></a></div>';
const lockMeSocialButton = '<a href="https://lock.me/pl/poland/slaskie/swietochlowice/escape-room/tajemnica-garazu/14685-starzik" target="_blank" rel="noopener noreferrer" class="soc-btn" aria-label="LockMe"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.07.07l2-2a5 5 0 0 0-7.07-7.07l-1.15 1.15"/><path d="M14 11a5 5 0 0 0-7.07-.07l-2 2A5 5 0 0 0 12 20l1.15-1.15"/></svg>Lockme</a>';
const oldGroupInfo = 'Grupy szkolne i firmowe – <strong style="color:var(--cream)">specjalne warunki.</strong>';
const newGroupInfo = 'Urodziny, szkoły i małe zespoły – <strong style="color:var(--cream)"><a href="/dla-szkol-i-firm/" style="color:inherit;text-decoration:underline;text-underline-offset:3px">sprawdź zasady dla grup</a>.</strong>';

export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const contentType = response.headers.get('content-type') || '';

    if (!response.ok || !contentType.includes('text/html')) {
      return response;
    }

    const pathname = new URL(request.url).pathname;
    const isBookingPage = pathname === '/' || pathname === '/starzik' || pathname.startsWith('/starzik/');
    const useContentRuntime = pathname === '/' || /^\/(?:starzik|cennik|voucher|dla-szkol-i-firm|pierwszy-escape-room|gry-online)(?:\/|$)/.test(pathname);
    const headers = new Headers(response.headers);
    headers.delete('content-length');
    headers.delete('content-encoding');
    headers.delete('etag');

    let html = await response.text();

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
            body.append('<script src="/site-content-runtime.js?v=4" defer></script>', { html: true });
          }
        }
      })
      .transform(normalizedResponse);
  }
};
