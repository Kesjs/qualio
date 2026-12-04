import { NextRequest } from 'next/server'

export function GET(request: NextRequest) {
  const showcaseBase = JSON.stringify(new URL('/api/public/showcase', request.url).toString())
  const siteHome = JSON.stringify(new URL('/', request.url).toString())

  const script = `(() => {
  const API_BASE = ${showcaseBase};
  const SITE_HOME = ${siteHome};
  const cache = new Map();

  const escapeHtml = (str) => String(str || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c);

  const loadData = (key) => {
    if (!cache.has(key)) {
      cache.set(
        key,
        fetch(API_BASE + '?key=' + encodeURIComponent(key))
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      );
    }
    return cache.get(key);
  };

  const starSvg = (filled, color, size) =>
    '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="' + (filled ? color : 'none') + '" stroke="' + (filled ? color : '#d4d4d8') + '" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

  const starsRow = (rating, color, size) => {
    const r = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
    let out = '<span class="q-stars" aria-label="' + r + ' sur 5">';
    for (let i = 1; i <= 5; i++) out += starSvg(i <= r, color, size);
    return out + '</span>';
  };

  const formatDate = (iso) => {
    try { return new Intl.DateTimeFormat('fr-FR', { month: 'short', year: 'numeric' }).format(new Date(iso)); }
    catch { return ''; }
  };

  const renderBadge = (el, data) => {
    if (!data || !data.count || data.average == null) return;
    if (el.dataset.qualioRendered === '1') return;
    el.dataset.qualioRendered = '1';
    const accent = el.getAttribute('data-accent') || data.accentColor || '#c2410c';
    const shadow = el.shadowRoot || el.attachShadow({ mode: 'open' });
    const avgLabel = String(data.average).replace('.', ',');
    const countLabel = data.count + ' avis';
    const brandHtml = data.hideBranding
      ? ''
      : '<a class="q-brand" href="' + SITE_HOME + '" target="_blank" rel="noopener noreferrer">Qualio</a>';

    shadow.innerHTML = \`
      <style>
        :host { display: inline-block; font-family: system-ui, -apple-system, sans-serif; }
        .q-badge { display: inline-flex; align-items: center; gap: 10px; padding: 8px 14px; border: 1px solid #e6e6ea; border-radius: 10px; background: #fff; color: #0b0b0c; font-size: 13px; line-height: 1.2; box-shadow: 0 1px 2px rgba(11,11,12,0.04); }
        .q-stars { display: inline-flex; align-items: center; gap: 2px; }
        .q-score { font-weight: 700; font-variant-numeric: tabular-nums; }
        .q-count { color: #52525b; font-size: 12px; }
        .q-sep { color: #d4d4d8; }
        .q-brand { color: #71717a; font-size: 11px; font-weight: 600; text-decoration: none; }
        .q-brand:hover { color: #0b0b0c; text-decoration: underline; }
      </style>
      <div class="q-badge">
        \${starsRow(data.average, accent, 14)}
        <span class="q-score">\${escapeHtml(avgLabel)}/5</span>
        <span class="q-sep">·</span>
        <span class="q-count">\${escapeHtml(countLabel)}</span>
        \${brandHtml ? '<span class="q-sep">·</span>' + brandHtml : ''}
      </div>
    \`;
  };

  const renderWall = (el, data) => {
    if (!data || !Array.isArray(data.reviews) || data.reviews.length === 0) return;
    if (el.dataset.qualioRendered === '1') return;
    el.dataset.qualioRendered = '1';
    const accent = el.getAttribute('data-accent') || data.accentColor || '#c2410c';
    const shadow = el.shadowRoot || el.attachShadow({ mode: 'open' });
    const avgText = data.count && data.average != null ? ' · ★ ' + String(data.average).replace('.', ',') + '/5 (' + data.count + ' avis)' : '';

    const cards = data.reviews.map((rev) => \`
      <article class="q-card">
        <div class="q-card-top">
          \${rev.rating ? starsRow(rev.rating, accent, 14) : '<span></span>'}
          <span class="q-date">\${escapeHtml(formatDate(rev.createdAt))}</span>
        </div>
        <p class="q-quote">« \${escapeHtml(rev.content)} »</p>
        <p class="q-author">\${escapeHtml(rev.authorName)}</p>
      </article>
    \`).join('');

    const footerHtml = data.hideBranding
      ? ''
      : '<p class="q-footer">Avis collectés avec <a href="' + SITE_HOME + '" target="_blank" rel="noopener noreferrer">Qualio</a></p>';

    shadow.innerHTML = \`
      <style>
        :host { display: block; font-family: system-ui, -apple-system, sans-serif; color: #0b0b0c; }
        *, *::before, *::after { box-sizing: border-box; }
        .q-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 14px; }
        .q-title { margin: 0; font-size: 16px; font-weight: 600; letter-spacing: -0.02em; }
        .q-meta { margin: 0; font-size: 12px; color: #52525b; }
        .q-grid { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }
        .q-card { display: flex; flex-direction: column; justify-content: space-between; gap: 10px; padding: 16px; border: 1px solid #e6e6ea; border-radius: 12px; background: #fff; }
        .q-card-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        .q-stars { display: inline-flex; align-items: center; gap: 2px; }
        .q-date { font-size: 11px; color: #71717a; }
        .q-quote { margin: 0; font-size: 13.5px; line-height: 1.55; color: #18181b; }
        .q-author { margin: 0; font-size: 12px; font-weight: 600; color: #52525b; }
        .q-footer { margin: 12px 0 0; font-size: 11px; color: #71717a; text-align: right; }
        .q-footer a { color: #0b0b0c; font-weight: 600; text-decoration: none; }
        .q-footer a:hover { text-decoration: underline; }
      </style>
      <section class="q-wrap">
        <div class="q-head">
          <h3 class="q-title">Avis sélectionnés</h3>
          <p class="q-meta">\${escapeHtml(data.name + avgText)}</p>
        </div>
        <div class="q-grid">\${cards}</div>
        \${footerHtml}
      </section>
    \`;
  };

  const mountAll = () => {
    document.querySelectorAll('[data-qualio-badge]').forEach((el) => {
      const key = el.getAttribute('data-key');
      if (key) loadData(key).then((data) => renderBadge(el, data));
    });
    document.querySelectorAll('[data-qualio-wall]').forEach((el) => {
      const key = el.getAttribute('data-key');
      if (key) loadData(key).then((data) => renderWall(el, data));
    });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountAll, { once: true });
  else mountAll();
})();`

  return new Response(script, {
    headers: {
      'content-type': 'application/javascript; charset=utf-8',
      'cache-control': 'public, max-age=300',
    },
  })
}
