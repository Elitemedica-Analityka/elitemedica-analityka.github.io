#!/usr/bin/env node
// Знімок сторінки сайту з вигаданими даними: піднімає локальний сервер, підміняє Apps Script,
// «входить», відкриває вкладку, робить знімок і друкує помилки сторінки.
//
//   node shot.js --view my --out /tmp/tb/my.png [--dark] [--email olena@firma.ua] [--width 1440] [--height 900]
//                [--data /tmp/tb/data.json] [--full 0] [--page pc.html] [--eval "await p.click('.ctile')"]
//
// --view   вкладка (over, list, org, sup, comp, em, sleep, sigs, my, price, fc); без неї — те, що відкривається першим
// --email  пошта входу. Менеджери в підміненій команді: olena@firma.ua (5 клінік), ivan@firma.ua (2 клініки);
//          будь-яка інша пошта — «не менеджер» (керівник)
// --eval   довільні кроки Playwright після відкриття вкладки (змінна p — сторінка); виконується до знімка,
//          тож можна клікати й друкувати стан: --eval "await p.click('[data-act=zcp]'); console.log(await p.innerText('h1'))"
// --page   index.html для мобільної версії (тоді краще --width 390 --height 844)
// Без --data дані генеруються mkdata.js у тимчасову теку.
// Обране (12 тендерів), 2 нотатки й 3 стеження додаються в localStorage, щоб «Моє» не було порожнім.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), cp = require('child_process');
const A = {}; for (let i = 2; i < process.argv.length; i++) { const k = process.argv[i].replace(/^--/, ''), v = process.argv[i + 1]; if (v === undefined || v.startsWith('--')) A[k] = true; else { A[k] = v; i++; } }
const ROOT = path.resolve(__dirname, '../../../..');
const out = A.out || path.join(os.tmpdir(), 'tb-shot.png'), email = A.email || 'olena@firma.ua';
let dataFile = A.data;
if (!dataFile) { dataFile = path.join(os.tmpdir(), 'tb-data.json'); cp.execFileSync('node', [path.join(__dirname, 'mkdata.js'), dataFile], { stdio: 'ignore' }); }
const DATA = JSON.parse(fs.readFileSync(dataFile, 'utf8')), BODY = JSON.stringify(DATA), now = Date.now();

const srv = http.createServer((q, s) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
  const ext = path.extname(f), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
  s.writeHead(200, { 'Content-Type': (T[ext] || 'application/octet-stream') + '; charset=utf-8' }); fs.createReadStream(f).pipe(s);
}).listen(0);

(async () => {
  const port = srv.address().port, b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +A.width || 1440, height: +A.height || 900 }, deviceScaleFactor: A.scale ? +A.scale : 2 });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  const ts = DATA.tenders, orgs = [...new Set(ts.map(t => t.edr))].slice(0, 7);
  const team = { managers: [{ name: 'Іванова Олена Петрівна', email: 'olena@firma.ua' }, { name: 'Петров Іван Іванович', email: 'ivan@firma.ua' }], assign: {} };
  orgs.forEach((e, i) => team.assign['e:' + e] = { m: i < 5 ? 'olena@firma.ua' : 'ivan@firma.ua', n: 'x', at: now - i * 864e5 });
  await p.route(/script\.google/, r => {
    const u = new URL(r.request().url()), a = u.searchParams.get('action') || (() => { try { return JSON.parse(r.request().postData() || '{}').action; } catch (e) { return ''; } })();
    const j = o => r.fulfill({ contentType: 'application/json', body: JSON.stringify(Object.assign({ ok: true, app: 'medtender', action: a }, o)) });
    if (a === 'team') return j(team);
    if (a === 'saveTeam') { const k = u.searchParams.get('org'), m = u.searchParams.get('m'); if (m) team.assign[k] = { m, n: u.searchParams.get('name') || '', at: Date.now() }; else delete team.assign[k]; return j(team); }
    if (a === 'groups') return j({ v: 1, data: { my: [{ k: 'e:39999999', n: 'ТОВ НАША КОМПАНІЯ' }], groups: [] } });
    if (a === 'saveGroups') return j({ v: 2 });
    r.fulfill({ contentType: 'application/json', body: BODY });
  });
  const fav = {}; ts.slice(0, 12).forEach(t => fav[t.id] = 1);
  const notes = { ['t:' + ts[3].id]: { t: 'Подзвонити в понеділок, уточнити терміни поставки', at: now - 5 * 36e5, name: ts[3].t }, ['org:e:' + ts[5].edr]: { t: 'Головна медсестра — Ольга. Цікавляться сітками.', at: now - 2 * 864e5, name: ts[5].org } };
  const watch = [{ k: 'org', key: 'e:' + ts[1].edr, name: ts[1].org, seen: now - 30 * 864e5, at: now - 40 * 864e5 }, { k: 'sup', key: 'e:30001111', name: 'ТОВ ПОСТАЧАЛЬНИК БЕТА 3', seen: now - 10 * 864e5, at: now - 40 * 864e5 }, { k: 'org', key: 'e:' + ts[9].edr, name: ts[9].org, seen: now, at: now - 3 * 864e5 }];
  await p.addInitScript(([fav, notes, watch, dark]) => { if (!localStorage.getItem('mt_pc_v1')) localStorage.setItem('mt_pc_v1', JSON.stringify({ my: [{ k: 'e:39999999', n: 'ТОВ НАША КОМПАНІЯ' }], fav, notes, watch, theme: dark ? 'dark' : 'light', recent: [] })); }, [fav, notes, watch, !!A.dark]);
  await p.goto(`http://localhost:${port}/${A.page || 'pc.html'}`); await p.waitForTimeout(400);
  await p.evaluate(e => { MT.S.authEmail = e; MT.save(); }, email);
  const mob = (A.page || 'pc.html') !== 'pc.html';
  if (mob) { const sk = await p.$('[data-act="skip-install"]'); if (sk) { await sk.click(); await p.waitForTimeout(300); } }   // крок «встановіть додаток»
  if (await p.$('#url')) { await p.fill('#url', 'https://script.google.com/macros/s/TEST/exec'); await p.click(mob ? '[data-form="url"] button' : '#cf button'); }
  await p.waitForTimeout(2500);
  if (A.view) { await p.click(`[data-view="${A.view}"]`); await p.waitForTimeout(1200); }
  if (A.eval) await (new Function('p', 'return (async () => {' + A.eval + '})()'))(p);
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  await p.screenshot({ path: out, fullPage: A.full !== '0' });
  console.log('знімок', out, '· висота', await p.evaluate(() => document.body.scrollHeight), '· errs', JSON.stringify(errs));
  await b.close(); srv.close();
})().catch(e => { console.error(e); srv.close(); process.exit(1); });
