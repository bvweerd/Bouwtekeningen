// Visuele review en UI-test van een ontwerp in de echte configurator (Playwright + eigen webserver).
//
//   node tools/beeld.cjs dressoir                    3D (4 hoeken), werktekeningen, UI-test
//   node tools/beeld.cjs dressoir "kolommen=4"       zelfde met afwijkende instellingen (URL-parameters)
//   node tools/beeld.cjs dressoir --zonder-ui        alleen beelden
//
// Uitvoer in tools/out/<id>[-variant]/: 3d.png (2×2 montage), tekening-1.png …, en op de console
// de UI-bevindingen (meldingen per veld, console-fouten).
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const zonderUi = args.includes('--zonder-ui');
const [id, query = ''] = args.filter((a) => !a.startsWith('--'));
if (!id) { console.error('gebruik: node tools/beeld.cjs <ontwerp-id> ["param=waarde&…"]'); process.exit(2); }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.yaml': 'text/plain', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] ?? 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise((ok) => server.listen(0, ok));
  const basis = `http://localhost:${server.address().port}/configurator/`;
  const map = path.join(ROOT, 'tools', 'out', id + (query ? '-' + query.replace(/[^a-z0-9]+/gi, '_') : ''));
  fs.mkdirSync(map, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 860 } });
  const fouten = [];
  p.on('pageerror', (e) => fouten.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') fouten.push(m.text()); });
  const open = async () => {
    await p.goto(`${basis}#${id}${query ? '?' + query : ''}`, { waitUntil: 'load', timeout: 60000 });
    await p.reload({ waitUntil: 'load', timeout: 60000 });
    await p.waitForSelector('#viewer canvas', { timeout: 60000 }).catch(() => {});
    await p.waitForTimeout(1200);
  };

  // ---- 3D vanuit vier hoeken ----
  await open();
  const banner = await p.evaluate(() => document.querySelector('#viewer .afgekeurd')?.innerText ?? null);
  const v = await p.$('#viewer'), bb = await v.boundingBox();
  const cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2;
  const draai = async (dx, dy) => { await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx + dx, cy + dy, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(350); };
  const shots = [];
  shots.push(await v.screenshot());
  await draai(260, 0); shots.push(await v.screenshot());
  await draai(260, 0); shots.push(await v.screenshot());
  await draai(-260, -220); shots.push(await v.screenshot());
  // montage in de browser (geen extra afhankelijkheden)
  const m = await b.newPage({ viewport: { width: 1200, height: 900 } });
  await m.setContent(`<body style="margin:0;display:grid;grid-template-columns:1fr 1fr;background:#fff">${shots.map((s, i) => `<div style="position:relative"><img style="width:600px;height:450px;object-fit:cover" src="data:image/png;base64,${s.toString('base64')}"><span style="position:absolute;left:6px;top:4px;font:12px sans-serif;color:#c00">${['voor', 'opzij', 'achter', 'onder/boven'][i]}</span></div>`).join('')}</body>`);
  await m.screenshot({ path: path.join(map, '3d.png') });
  await m.close();

  // ---- werktekeningen ----
  await p.click('text=Werktekening'); await p.waitForTimeout(1300);
  const bladen = await p.$$('#bladen .blad');
  for (let i = 0; i < bladen.length; i++) await bladen[i].screenshot({ path: path.join(map, `tekening-${i + 1}.png`) });
  const maten = await p.$$eval('#bladen .blad', (els) => els.map((e) => { const r = e.getBoundingClientRect(), s = e.querySelector('svg')?.getBoundingClientRect(); return s && s.height < r.height * 0.5 ? 'samengedrukt' : 'ok'; }));

  // ---- UI-test: elke keuzelijst, uitersten van elk getal, elke vink ----
  const ui = [];
  if (!zonderUi) {
    await open();
    const velden = await p.$$eval('[id^="p_"]', (els) => els.map((e) => ({ id: e.id, tag: e.tagName, type: e.type, min: e.min, max: e.max, oud: e.type === 'checkbox' ? e.checked : e.value, opts: e.tagName === 'SELECT' ? [...e.options].map((o) => o.value) : [] })));
    for (const veld of velden) {
      const waarden = veld.tag === 'SELECT' ? veld.opts : veld.type === 'number' ? [veld.min, veld.max] : veld.type === 'checkbox' ? ['x'] : [];
      for (const w of waarden) {
        await p.$eval('#' + veld.id, (e, w) => {
          if (e.type === 'checkbox') { e.checked = !e.checked; e.dispatchEvent(new Event('change', { bubbles: true })); return; }
          e.value = w; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true }));
        }, w).catch(() => {});
        await p.waitForTimeout(140);
        const t = await p.evaluate(() => { const el = document.querySelector('#viewer .afgekeurd'); return el ? `${el.classList.contains('aangepast') ? 'geel' : 'ROOD'}: ${el.innerText.split('\n').slice(1).join(' ')}` : null; });
        const leeg = await p.evaluate(() => !document.querySelector('#viewer canvas'));
        if (t || leeg) ui.push(`${veld.id.slice(2)}=${w}: ${leeg ? 'PREVIEW LEEG ' : ''}${t ?? ''}`);
      }
      // veld terugzetten (sneller dan de pagina herladen)
      await p.$eval('#' + veld.id, (e, oud) => {
        if (e.type === 'checkbox') { if (e.checked !== oud) { e.checked = oud; e.dispatchEvent(new Event('change', { bubbles: true })); } return; }
        e.value = oud; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true }));
      }, veld.oud).catch(() => {});
      await p.waitForTimeout(100);
    }
  }
  await b.close(); server.close();

  console.log(`beelden: ${path.relative(ROOT, map)}/ (3d.png, ${bladen.length} tekening(en))`);
  if (banner) console.log(`melding bij deze instelling: ${banner.replace(/\n/g, ' ')}`);
  if (maten.some((x) => x !== 'ok')) console.log(`TEKENING: ${maten.filter((x) => x !== 'ok').length} blad(en) samengedrukt`);
  if (!zonderUi) console.log(ui.length ? `UI:\n  ${ui.join('\n  ')}` : 'UI: alle velden zonder melding');
  console.log(`console-fouten: ${fouten.length ? fouten.join(' | ') : 'geen'}`);
  process.exit(fouten.length || ui.some((x) => x.includes('LEEG')) ? 1 : 0);
})();
