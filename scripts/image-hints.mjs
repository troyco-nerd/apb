// Astro integration: after the build, add width/height (prevents layout shift) to local <img> tags that lack them,
// and loading="lazy" decoding="async" to images after the first three on a page (the first few are
// header logo / hero candidates and stay eager so LCP is not delayed). Existing attributes are never overwritten.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Wraps the page content between the site header and the site footer in <main id="main"> (WCAG landmark + skip-link target).
// Pages that already contain <main> only get an id. Pages without the shared header/footer are left alone.
function addMainLandmark(html) {
  if (/<main\b/.test(html)) return html.replace(/<main\b(?![^>]*\bid=)/, '<main id="main"');
  const h = html.indexOf('</header>'); const f = html.lastIndexOf('<footer');
  if (h < 0 || f < 0 || f < h) return html;
  const afterHeader = h + '</header>'.length;
  return html.slice(0, afterHeader) + '<main id="main" tabindex="-1">' + html.slice(afterHeader, f) + '</main>' + html.slice(f);
}

export default function imageHints() {
  return {
    name: 'apb-image-hints',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        let sharp;
        try { sharp = (await import('sharp')).default; } catch { console.warn('[image-hints] sharp unavailable, skipped'); return; }
        const root = fileURLToPath(dir);
        const cache = new Map();
        const dims = async (src) => {
          const clean = decodeURI(src.split('?')[0].split('#')[0]);
          if (cache.has(clean)) return cache.get(clean);
          let r = null;
          const f = path.join(root, clean);
          if (fs.existsSync(f)) { try { const m = await sharp(f).metadata(); r = m.width && m.height ? [m.width, m.height] : null; } catch {} }
          cache.set(clean, r); return r;
        };
        const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []);
        let tagsTouched = 0;
        for (const file of walk(root)) {
          let html = fs.readFileSync(file, 'utf8');
          html = addMainLandmark(html);
          let n = 0; const parts = []; let last = 0; const re = /<img\b[^>]*>/g; let m;
          while ((m = re.exec(html))) {
            n++;
            let tag = m[0];
            const src = /\ssrc="(\/[^"]+)"/.exec(tag)?.[1];
            if (!src) continue;
            const add = [];
            if (!/\swidth=/.test(tag) && !/\sheight=/.test(tag)) { const d = await dims(src); if (d) add.push(`width="${d[0]}" height="${d[1]}"`); }
            if (n > 3 && !/\sloading=/.test(tag)) add.push('loading="lazy"');
            if (n > 3 && !/\sdecoding=/.test(tag)) add.push('decoding="async"');
            if (add.length) { tag = tag.replace(/<img\b/, `<img ${add.join(' ')}`); tagsTouched++; }
            parts.push(html.slice(last, m.index), tag); last = m.index + m[0].length;
          }
          if (parts.length) { parts.push(html.slice(last)); fs.writeFileSync(file, parts.join('')); }
        }
        console.log(`[image-hints] updated ${tagsTouched} <img> tags`);
      },
    },
  };
}
