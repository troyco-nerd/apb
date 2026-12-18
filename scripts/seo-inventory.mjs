// Crawls the built site (dist/) and writes a machine-readable SEO inventory.
// Usage: node scripts/seo-inventory.mjs dist docs/bilingual/baseline-inventory.json <commit>
import fs from 'node:fs'; import path from 'node:path'; import * as cheerio from 'cheerio';
const dist = process.argv[2]; const out = process.argv[3];
const files = []; (function walk(d){ for (const f of fs.readdirSync(d)) { const p = path.join(d,f); if (fs.statSync(p).isDirectory()) { if (f!=='admin') walk(p);} else if (f.endsWith('.html')) files.push(p);} })(dist);
const sm = fs.readFileSync(path.join(dist,'sitemap-0.xml'),'utf8'); const smUrls = new Set([...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]));
const pages = []; const allPaths = new Set(); const broken = {};
const toPath = f => { let r = '/'+path.relative(dist,f).replace(/index\.html$/,'').replace(/\\/g,'/'); return r; };
for (const f of files) allPaths.add(toPath(f));
for (const f of files.sort()) {
  const $ = cheerio.load(fs.readFileSync(f,'utf8')); const p = toPath(f);
  const robots = $('meta[name=robots]').attr('content')||''; const title = $('title').text(); const desc = $('meta[name=description]').attr('content')||'';
  const ld = $('script[type="application/ld+json"]').map((i,e)=>{ try { return JSON.parse($(e).html())['@graph'].map(g=>[].concat(g['@type']).join('+')); } catch { return ['INVALID']; } }).get();
  const links = new Set($('a[href^="/"]').map((i,e)=>$(e).attr('href').split('#')[0].split('?')[0]).get());
  for (const l of links) { if (!l) continue; const norm = l.endsWith('/')||path.extname(l) ? l : l; if (path.extname(l)) { if (!fs.existsSync(path.join(dist,decodeURIComponent(l)))) (broken[l] ??= []).push(p); } else if (!allPaths.has(l.endsWith('/')?l:l+'/')) (broken[l] ??= []).push(p); else if (!l.endsWith('/')) (broken['NO-SLASH '+l] ??= []).push(p); }
  const type = p==='/'?'home':p.startsWith('/blog/')&&p!=='/blog/'?'blog-post':p==='/blog/'?'blog-index':p.startsWith('/sell-my-house-fast-')?'city':p.startsWith('/thank-you/')?'thank-you':p.startsWith('/author/')?'author':['/privacy/','/terms-and-conditions/'].includes(p)?'legal':['/404.html','/review/','/preview-homepage-x9k2/'].includes(p)?'utility':'core';
  pages.push({ path:p, type, indexable: !robots.includes('noindex'), robots, inSitemap: smUrls.has('https://arkansaspropertybuyers.com'+p), title, titleLen:title.length, descLen:desc.length, canonical:$('link[rel=canonical]').attr('href'), lang:$('html').attr('lang'), h1:$('h1').length, hreflang:$('link[rel=alternate][hreflang]').length, schema:[...new Set(ld.flat())], internalLinks:links.size, imgsNoAlt:$('img:not([alt])').length, imgsNoLazy:$('img:not([loading])').length, form: $('form#lead-capture-form input[name=source]').attr('value')||null });
}
fs.writeFileSync(out, JSON.stringify({ generated: new Date().toISOString().slice(0,10), commit: process.argv[4], totals:{ html: pages.length, indexable: pages.filter(p=>p.indexable).length, inSitemap: smUrls.size, byType: pages.reduce((a,p)=>(a[p.type]=(a[p.type]||0)+1,a),{}) }, brokenInternalLinks: broken, sitemapOnly:[...smUrls].filter(u=>!pages.find(p=>'https://arkansaspropertybuyers.com'+p.path===u)), pages }, null, 1));
const t = pages; console.log(JSON.stringify(JSON.parse(fs.readFileSync(out)).totals));
console.log('broken', Object.keys(broken).length, Object.entries(broken).slice(0,15).map(([k,v])=>k+' <- '+v.length+' pages e.g. '+v[0]).join('\n'));
console.log('titles>60', t.filter(p=>p.indexable&&p.titleLen>60).map(p=>p.path+' '+p.titleLen).join(', '));
console.log('desc>160 or <70', t.filter(p=>p.indexable&&(p.descLen>160||p.descLen<70)).map(p=>p.path+' '+p.descLen).join(', '));
console.log('h1!=1', t.filter(p=>p.h1!==1).map(p=>p.path+':'+p.h1).join(', '));
console.log('noalt', t.filter(p=>p.imgsNoAlt).map(p=>p.path+':'+p.imgsNoAlt).join(', '));
console.log('indexable not in sitemap', t.filter(p=>p.indexable&&!p.inSitemap).map(p=>p.path).join(', '));
console.log('canon mismatch', t.filter(p=>p.canonical!=='https://arkansaspropertybuyers.com'+p.path).map(p=>p.path+' -> '+p.canonical).join(', '));
console.log('forms', t.filter(p=>p.form).map(p=>p.path+'='+p.form).join(', '));
