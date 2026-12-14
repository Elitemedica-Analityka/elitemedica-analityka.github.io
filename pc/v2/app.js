/* Медтендери · Аналітика для комп’ютера (pc.html).
   Дані бере зі спільного core.js (той самий Google-скрипт, що й телефон); core.js не змінюється.
   Тут лише відбір для аналітики, фільтри й графіки. Мобільний додаток цей файл не завантажує. */
(function () {
  'use strict';
  var F = window.MT, app = document.getElementById('app');
  var PKEY = 'mt_pc_v1';
  var DAY = 864e5;

  // ---------- Категорії аналітичного центру (за описом кожної позиції, правила core.js) ----------
  // 8 перевірених кольорів (розрізняються й при порушеннях кольорового зору) — найбільшим категоріям; решта сірі й підписані назвою.
  var CATS = [
    ['dressing', 'Пов’язки', 2, ['dressing']], ['suture', 'Шовний матеріал', 1, ['suture']], ['endo', 'Ендо', 3, ['endo']],
    ['instr', 'Хірургічний інструмент', 4, ['instr']], ['plaster', 'Пластирі', 5, ['plaster']], ['hemo', 'Гемостатики', 6, ['hemo']],
    ['drape', 'Покриття та комплекти', 7, ['drape', 'kit']], ['usgen', 'УЗ-генератор', 8, ['usgen']],
    ['gown', 'Халати', 0, ['clothes']], ['mesh', 'Сітки', 0, ['mesh']], ['clip', 'Кліпси', 0, ['clip']],
    ['wax', 'Віск', 0, ['wax']], ['glue', 'Клей', 0, ['glue']], ['blake', 'Дренажі Блейка', 0, ['blake']],
    ['lap', 'Лапароскопічне обладнання', 0, ['lap']], ['retr', 'Ретрактори', 0, ['retr']], ['electro', 'Електрохірургія', 0, ['electro']]
  ].map(function (c) { return { id: c[0], name: c[1], slot: c[2], from: c[3] }; });
  // Лапароскопічне обладнання, ретрактори й електрохірургія додані на ваше прохання (лише в ПК-версії)
  var CAT = {}, FROM = {}; CATS.forEach(function (c) { CAT[c.id] = c; c.from.forEach(function (x) { FROM[x] = c.id; }); });
  var SHORT = { dressing: 'Пов’язки', suture: 'Шовний', endo: 'Ендо', instr: 'Інструмент', plaster: 'Пластирі', hemo: 'Гемостатики', drape: 'Покриття', usgen: 'УЗ-генератор', gown: 'Халати', mesh: 'Сітки', clip: 'Кліпси', wax: 'Віск', glue: 'Клей', blake: 'Блейк', lap: 'Лапароскопія', retr: 'Ретрактори', electro: 'Електрохірургія', other: 'Інші категорії' };
  function catColor(id) { var c = CAT[id]; return c && c.slot ? 'var(--s' + c.slot + ')' : 'var(--s0)'; }
  // Світильники й насоси не показуємо (у мобільному додатку правило інше, тому воно тут)
  var LIGHTPUMP = /світильн|светильн|(^|[^а-яіїєґ])(насос|помп)/;
  var DENTAL = /стоматолог\S*\s+(матеріал|материал)|(матеріал|материал)\S*\s+стоматолог/i;
  var MIN_SUM = 30000;

  var REG_ID = { 'м. Київ': 'kyiv-city', 'Вінницька обл.': 'vinnytsia', 'Волинська обл.': 'volyn', 'Дніпропетровська обл.': 'dnipropetrovsk', 'Донецька обл.': 'donetsk',
    'Житомирська обл.': 'zhytomyr', 'Закарпатська обл.': 'zakarpattia', 'Запорізька обл.': 'zaporizhia', 'Івано-Франківська обл.': 'ivano-frankivsk', 'Київська обл.': 'kyiv',
    'Кіровоградська обл.': 'kirovohrad', 'Луганська обл.': 'luhansk', 'Львівська обл.': 'lviv', 'Миколаївська обл.': 'mykolaiv', 'Одеська обл.': 'odessa',
    'Полтавська обл.': 'poltava', 'Рівненська обл.': 'rivne', 'Сумська обл.': 'sumy', 'Тернопільська обл.': 'ternopil', 'Харківська обл.': 'kharkiv',
    'Херсонська обл.': 'kherson', 'Хмельницька обл.': 'khmelnytskyi', 'Черкаська обл.': 'cherkasy', 'Чернівецька обл.': 'chernivtsi', 'Чернігівська обл.': 'chernihiv',
    'АР Крим': 'crimea', 'м. Севастополь': 'crimea' };
  var REG_NAME = {}; Object.keys(REG_ID).forEach(function (n) { if (!REG_NAME[REG_ID[n]]) REG_NAME[REG_ID[n]] = n; });

  var GROUPS = [['open', 'Подання пропозицій'], ['review', 'Розгляд'], ['done', 'Завершені'], ['fail', 'Не відбулися']];
  var PERIODS = [['yday', 'Вчора'], ['7', '7 днів'], ['30', '30 днів'], ['90', '90 днів'], ['365', 'Рік'], ['all', 'Увесь час']];
  var MINS = [[30000, 'від 30 тис.'], [100000, 'від 100 тис.'], [500000, 'від 500 тис.'], [1000000, 'від 1 млн'], [5000000, 'від 5 млн']];

  // ---------- формати ----------
  var nf = new Intl.NumberFormat('uk-UA');
  function money(v) { return nf.format(Math.round(v)) + ' ₴'; }
  function short(v) {
    if (v >= 1e9) return (v / 1e9).toFixed(2).replace('.', ',') + ' млрд';
    if (v >= 1e6) return (v / 1e6).toFixed(1).replace('.', ',') + ' млн';
    if (v >= 1e3) return Math.round(v / 1e3) + ' тис.';
    return nf.format(Math.round(v));
  }
  function num(v) { return nf.format(Math.round(v)); }
  function plural(n, a, b, c) { n = Math.abs(n) % 100; var n1 = n % 10; if (n > 10 && n < 20) return c; if (n1 > 1 && n1 < 5) return b; if (n1 === 1) return a; return c; }
  function tn(n) { return n + ' ' + plural(n, 'тендер', 'тендери', 'тендерів'); }
  var MON = ['січ', 'лют', 'бер', 'квіт', 'трав', 'черв', 'лип', 'серп', 'вер', 'жовт', 'лист', 'груд'];
  function dshort(t) { var d = new Date(t); return d.getDate() + ' ' + MON[d.getMonth()]; }
  function dfull(t) { return new Date(t).toLocaleDateString('uk-UA'); }
  function ago(t) { var m = Math.round((Date.now() - t) / 6e4); if (m < 1) return 'щойно'; if (m < 60) return m + ' хв тому'; var h = Math.round(m / 60); if (h < 24) return h + ' год тому'; return Math.round(h / 24) + ' дн тому'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function sod(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function isoDay(t) { var d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parseDay(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : NaN; }
  function orgShort(s) {
    return String(s || '').replace(/["«»“”]/g, '').replace(/\s+/g, ' ').trim()
      .replace(/^комунальне некомерційне підприємство\s*/i, 'КНП ').replace(/^товариство з обмеженою відповідальністю\s*/i, 'ТОВ ')
      .replace(/^фізична особа\s*-?\s*підприємець\s*/i, 'ФОП ').replace(/^приватне підприємство\s*/i, 'ПП ')
      .replace(/^державне підприємство\s*/i, 'ДП ').replace(/^комунальне підприємство\s*/i, 'КП ');
  }
  function cut(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  // ---------- налаштування ПК-версії (окремо від налаштувань телефона) ----------
  var P = { theme: 'light', calm: false, sets: [], f: null, visit: null };
  try { Object.assign(P, JSON.parse(localStorage.getItem(PKEY) || '{}')); } catch (e) { /* порожньо */ }
  function saveP() { try { localStorage.setItem(PKEY, JSON.stringify(P)); } catch (e) { /* немає місця */ } }
  function defF() { return { period: '30', from: '', to: '', cats: [], region: '', status: '', min: MIN_SUM, q: '', org: '', orgName: '', sup: '', supName: '' }; }
  var FL = Object.assign(defF(), P.f || {}); FL.q = '';
  function applyTheme() {
    var r = document.documentElement;
    if (P.theme === 'dark') r.dataset.theme = 'dark'; else delete r.dataset.theme;
    r.classList.toggle('calm', !!P.calm);
  }
  applyTheme();
  function calm() { return P.calm || matchMedia('(prefers-reduced-motion: reduce)').matches; }

  // ---------- підготовка тендерів ----------
  var cache = {};
  function prep(t) {
    var c = cache[t.id]; if (c && c.mod === t.mod) return c.v;
    var v = null;
    if (!/^negotiation/.test(t.pmt || '') && !DENTAL.test(t.t || '') && (t.cur || 'UAH') === 'UAH' && t.val > MIN_SUM) {
      var i = F.info(t);
      if (!i.allExcl) {
        var cats = {}, hit = [];
        i.items.forEach(function (x) {
          if (LIGHTPUMP.test(F.norm(x.it.d))) return;
          var hc = []; x.cats.forEach(function (k) { var h = FROM[k]; if (h) { cats[h] = (cats[h] || 0) + 1; if (hc.indexOf(h) < 0) hc.push(h); } });
          if (hc.length) hit.push(x.it);
        });
        var cl = Object.keys(cats);
        if (cl.length) {
          var reg = F.regionName(t.reg), pub = F.pubMs(t), end = Date.parse(t.end || '');
          var wins = (t.win || []).filter(function (w) { return w && w.n; });
          var first = hit[0] ? String(hit[0].d || '').replace(/\s+/g, ' ').trim() : '';
          v = { t: t, id: t.id, val: t.val, pub: pub, end: end, reg: reg, rid: REG_ID[reg] || '', g: F.statusGroup(t.st), st: t.st,
            cats: cl, main: cl.slice().sort(function (a, b) { return cats[b] - cats[a]; })[0], hit: hit,
            what: first ? first.charAt(0).toUpperCase() + first.slice(1) + (hit.length > 1 ? ' · ще ' + (hit.length - 1) : '') : (t.t || ''),
            org: t.org || '', okey: t.edr || t.org || '', np: (t.ppl || []).length, wins: wins, hay: i.hay };
        }
      }
    }
    cache[t.id] = { mod: t.mod, v: v };
    return v;
  }
  var D = [];
  function rebuild() { D = F.all().map(prep).filter(Boolean); }

  // «З минулого візиту»: що з’явилося й де визначили переможця відтоді, як ви були тут понад 30 хвилин тому
  var VISIT = { prevAt: 0, prevIds: null, prevWin: null };
  function visitStart() {
    var v = P.visit, now = Date.now();
    if (v && now - v.at > 30 * 6e4) { v.prevAt = v.at; v.prevIds = v.ids || []; v.prevWin = v.win || []; v.at = now; }
    if (!v) v = P.visit = { at: now, prevAt: 0, prevIds: null, prevWin: null, ids: [], win: [] };
    VISIT.prevAt = v.prevAt || 0;
    VISIT.prevIds = v.prevIds ? set(v.prevIds) : null;
    VISIT.prevWin = v.prevWin ? set(v.prevWin) : null;
    saveP();
  }
  function set(a) { var o = {}; a.forEach(function (k) { o[k] = 1; }); return o; }
  function visitStore() {
    P.visit.ids = D.map(function (x) { return x.id.slice(0, 12); });
    P.visit.win = D.filter(function (x) { return x.wins.length; }).map(function (x) { return x.id.slice(0, 12); });
    saveP();
  }
  function isNew(x) { return VISIT.prevIds ? !VISIT.prevIds[x.id.slice(0, 12)] : false; }
  function isNewWin(x) { return x.wins.length && VISIT.prevWin ? !VISIT.prevWin[x.id.slice(0, 12)] : false; }

  // ---------- фільтри ----------
  function range() {
    var today = sod(Date.now());
    switch (FL.period) {
      case 'yday': return [today - DAY, today];
      case 'all': return [-Infinity, Infinity];
      case 'custom': { var a = parseDay(FL.from), b = parseDay(FL.to); return [isNaN(a) ? -Infinity : a, isNaN(b) ? Infinity : b + DAY]; }
      default: return [today - (Number(FL.period) - 1) * DAY, Infinity];
    }
  }
  function periodName() {
    if (FL.period === 'custom') { var r = range(); if (FL.from && FL.from === FL.to) return dshort(r[0]); return (FL.from ? dshort(r[0]) : '…') + ' – ' + (FL.to ? dshort(r[1] - DAY) : '…'); }
    var p = PERIODS.filter(function (x) { return x[0] === FL.period; })[0]; return p ? p[1] : '';
  }
  function supKey(w) { return w.e || w.n; }
  function pass(x, skip) {
    skip = skip || {};
    if (!skip.period) { var r = range(); if (!(x.pub >= r[0] && x.pub < r[1])) return false; }
    if (x.val < FL.min) return false;
    if (FL.cats.length && !x.cats.some(function (c) { return FL.cats.indexOf(c) >= 0; })) return false;
    if (FL.region && x.reg !== FL.region) return false;
    if (FL.status && x.g !== FL.status) return false;
    if (FL.org && x.okey !== FL.org) return false;
    if (FL.sup && !x.wins.some(function (w) { return supKey(w) === FL.sup; })) return false;
    if (FL.q) { var q = F.norm(FL.q).trim().split(' '); for (var i = 0; i < q.length; i++) if (q[i] && x.hay.indexOf(q[i]) < 0) return false; }
    return true;
  }
  function list(skip) { return D.filter(function (x) { return pass(x, skip); }); }
  function changed() { P.f = Object.assign({}, FL, { q: '' }); saveP(); render(); }

  // ---------- агрегати ----------
  function agg(L) {
    var a = { count: L.length, sum: 0, reg: {}, cat: {}, open: 0, np: 0, npN: 0, single: [], fail: [], fresh: 0, freshWin: 0, day: 0 };
    var yday = Date.now() - DAY;
    L.forEach(function (x) {
      a.sum += x.val;
      if (x.rid) { var r = a.reg[x.rid] || (a.reg[x.rid] = { sum: 0, count: 0 }); r.sum += x.val; r.count++; }
      x.cats.forEach(function (c) { var k = a.cat[c] || (a.cat[c] = { sum: 0, count: 0 }); k.sum += x.val; k.count++; });
      if (x.g === 'open') a.open++;
      if ((x.g === 'done' || x.g === 'review') && x.np > 0) { a.np += x.np; a.npN++; }
      if (x.np === 1 && x.st === 'complete') a.single.push(x);
      if (x.st === 'cancelled' || x.st === 'unsuccessful') a.fail.push(x);
      if (isNew(x)) a.fresh++;
      if (isNewWin(x)) a.freshWin++;
      if (x.pub >= yday) a.day++;
    });
    a.avg = a.npN ? a.np / a.npN : 0;
    a.single.sort(function (p, q) { return q.val - p.val; }); a.fail.sort(function (p, q) { return q.pub - p.pub; });
    return a;
  }
  function suppliers(L) {
    var m = {};
    L.forEach(function (x) { x.wins.forEach(function (w) { var k = supKey(w), s = m[k] || (m[k] = { key: k, name: w.n, sum: 0, wins: 0, cats: {}, regs: {} }); s.sum += w.a || 0; s.wins++; s.cats[x.main] = (s.cats[x.main] || 0) + 1; if (x.rid) s.regs[x.rid] = 1; }); });
    return Object.keys(m).map(function (k) { var s = m[k]; s.main = Object.keys(s.cats).sort(function (a, b) { return s.cats[b] - s.cats[a]; })[0]; return s; }).sort(function (a, b) { return b.sum - a.sum; });
  }
  function customers(L) {
    var m = {};
    L.forEach(function (x) { var s = m[x.okey] || (m[x.okey] = { key: x.okey, name: x.org, sum: 0, count: 0 }); s.sum += x.val; s.count++; });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.sum - a.sum; });
  }

  // ---------- підказка ----------
  var tip = document.createElement('div'); tip.className = 'tip'; document.body.appendChild(tip);
  function showTip(html, ev) {
    if (!html) { tip.classList.remove('on'); return; }
    tip.innerHTML = html; tip.classList.add('on');
    var x = ev.clientX + 16, y = ev.clientY + 16, w = tip.offsetWidth, h = tip.offsetHeight;
    if (x + w > innerWidth - 8) x = ev.clientX - w - 16; if (y + h > innerHeight - 8) y = ev.clientY - h - 16;
    tip.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  }
  function hideTip() { showTip(null); }

  // ---------- «набігання» чисел ----------
  var lastVal = {};
  function countUp(el, key, to, fmt) {
    var from = lastVal[key] || 0; lastVal[key] = to;
    if (calm() || from === to) { el.textContent = fmt(to); return; }
    var t0 = performance.now(), dur = 900;
    (function f(now) { var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4); el.textContent = fmt(from + (to - from) * e); if (p < 1 && el.isConnected) requestAnimationFrame(f); })(t0);
  }

  // ---------- графіки ----------
  function spark(vals, w, h) {
    var max = Math.max.apply(null, vals.concat([1])), n = Math.max(2, vals.length);
    var pts = vals.map(function (v, i) { return [i * (w / (n - 1)), h - 2 - (v / max) * (h - 4)]; });
    var d = 'M' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join('L');
    return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true"><path class="a" d="' + d + 'L' + w + ',' + h + 'L0,' + h + 'Z"/><path class="l" d="' + d + '"/></svg>';
  }
  function series(L) {   // суми по днях (до 60 точок; довший період — по тижнях)
    var r = range(), lo = isFinite(r[0]) ? r[0] : (L.length ? sod(Math.min.apply(null, L.map(function (x) { return x.pub; }))) : sod(Date.now())), hi = isFinite(r[1]) ? Math.min(r[1], sod(Date.now()) + DAY) : sod(Date.now()) + DAY;
    var days = Math.max(1, Math.round((hi - lo) / DAY)), step = days > 60 ? 7 : 1, n = Math.max(2, Math.ceil(days / step)), out = [];
    for (var i = 0; i < n; i++) out.push(0);
    L.forEach(function (x) { var k = Math.floor((x.pub - lo) / DAY / step); if (k >= 0 && k < n) out[k] += x.val; });
    return out;
  }

  var MAP = null;
  function mountMap(host) {
    var M = window.UA_MAP, vb = M.viewBox.split(' ').map(Number);
    var svg = d3.select(host).append('svg').attr('viewBox', M.viewBox).attr('class', 'uamap').attr('role', 'img').attr('aria-label', 'Карта України: сума тендерів за областями');
    function zk(b) { return Math.min(5, 0.55 / Math.max(b.width / vb[2], b.height / vb[3])); }
    var g = svg.append('g'), lab = g.append('g').attr('class', 'labels'), values = {}, cur = null;
    var paths = g.insert('g', '.labels').selectAll('path').data(M.locations).enter().append('path').attr('class', 'reg').attr('d', function (d) { return d.path; })
      .on('mousemove', function (ev, d) { var v = values[d.id]; showTip('<b>' + esc(REG_NAME[d.id]) + '</b>' + (v ? '<span>' + money(v.sum) + '</span><span class="m">' + tn(v.count) + '</span>' : '<span class="m">Тендерів немає</span>') + '<span class="h">' + (cur === d.id ? 'Клік — показати всю Україну' : 'Клік — показати лише цю область') + '</span>', ev); })
      .on('mouseleave', hideTip)
      .on('click', function (ev, d) { hideTip(); var name = REG_NAME[d.id]; FL.region = FL.region === name ? '' : (d.id === 'crimea' ? 'АР Крим' : name); changed(); });
    function zoom(id) {
      paths.classed('dim', function (d) { return id && d.id !== id; }).classed('sel', function (d) { return d.id === id; });
      var tr = 'translate(0,0) scale(1)';
      if (id) { var b = paths.filter(function (d) { return d.id === id; }).node().getBBox(); var k = zk(b); tr = 'translate(' + (vb[2] / 2 - k * (b.x + b.width / 2)) + ',' + (vb[3] / 2 - k * (b.y + b.height / 2)) + ') scale(' + k + ')'; }
      if (id === cur) return; cur = id;
      (calm() ? g : g.transition().duration(800).ease(d3.easeCubicInOut)).attr('transform', tr);
    }
    function update(vals, selName) {
      values = vals;
      var max = 0; Object.keys(vals).forEach(function (k) { if (vals[k].sum > max) max = vals[k].sum; });
      paths.style('fill', function (d) { var v = vals[d.id]; if (!v || !v.sum) return 'var(--q0)'; return 'var(--q' + Math.min(6, 1 + Math.floor(Math.sqrt(v.sum / max) * 6)) + ')'; });
      var id = selName ? REG_ID[selName] : null;
      lab.selectAll('*').remove();
      var top = id ? [id] : Object.keys(vals).filter(function (k) { return k !== 'crimea'; }).sort(function (a, b) { return vals[b].sum - vals[a].sum; }).slice(0, 4);
      top.forEach(function (rid) {
        var p = paths.filter(function (d) { return d.id === rid; }).node(); if (!p || !vals[rid]) return; var b = p.getBBox();
        var cx = b.x + b.width / 2, cy = b.y + b.height / 2; if (rid === 'kyiv-city' && !id) { cx += 40; cy -= 26; }
        var t = lab.append('g').attr('transform', 'translate(' + cx + ',' + cy + ')' + (id ? ' scale(' + (1.5 / zk(b)) + ')' : ''));
        t.append('text').attr('class', 'l1').attr('text-anchor', 'middle').attr('dy', -6).text(short(vals[rid].sum));
        t.append('text').attr('class', 'l2').attr('text-anchor', 'middle').attr('dy', 18).text(REG_NAME[rid].replace(' обл.', '').replace('м. ', ''));
      });
      zoom(id);
    }
    return { update: update, node: svg.node() };
  }

  function heat(host, L, w) {
    var weeks = 26, today = sod(Date.now()), start = today - (weeks * 7 - 1) * DAY, days = [];
    for (var t = start; t <= today; t += DAY) days.push({ t: sod(t + 3 * 3600e3), count: 0, sum: 0 });
    L.forEach(function (x) { var k = Math.round((sod(x.pub) - days[0].t) / DAY); if (k >= 0 && k < days.length) { days[k].count++; days[k].sum += x.val; } });
    var max = d3.max(days, function (d) { return d.count; }) || 1, r = range();
    var off = (new Date(days[0].t).getDay() + 6) % 7, cols = Math.ceil((days.length + off) / 7);
    var gap = 3, cell = Math.max(8, Math.min(16, Math.floor((w - 24) / cols) - gap));
    var svg = d3.select(host).append('svg').attr('class', 'heat').attr('viewBox', '0 0 ' + (24 + cols * (cell + gap)) + ' ' + (16 + 7 * (cell + gap))).style('max-width', (24 + cols * (cell + gap)) + 'px');
    ['Пн', '', 'Ср', '', 'Пт', '', 'Нд'].forEach(function (s, i) { svg.append('text').attr('x', 0).attr('y', 16 + i * (cell + gap) + cell * 0.75).attr('class', 'ax').text(s); });
    var lastX = -99;
    days.forEach(function (d, i) {
      var k = i + off, x = 24 + Math.floor(k / 7) * (cell + gap), y = 16 + (k % 7) * (cell + gap);
      var lv = d.count ? 1 + Math.min(5, Math.floor(Math.sqrt(d.count / max) * 5.999)) : 0;
      svg.append('rect').attr('x', x).attr('y', y).attr('width', cell).attr('height', cell).attr('rx', 3).attr('class', 'hc' + (d.t >= r[0] && d.t < r[1] && FL.period !== 'all' ? ' cur' : '')).style('fill', 'var(--q' + lv + ')')
        .on('mousemove', function (ev) { showTip('<b>' + dfull(d.t) + '</b><span>' + tn(d.count) + '</span><span class="m">' + money(d.sum) + '</span><span class="h">Клік — показати цей день</span>', ev); })
        .on('mouseleave', hideTip)
        .on('click', function () { hideTip(); FL.period = 'custom'; FL.from = FL.to = isoDay(d.t); changed(); });
      if ((new Date(d.t).getDate() <= 7 && k % 7 === 0 || i === 0) && x - lastX > 3 * (cell + gap)) { svg.append('text').attr('x', x).attr('y', 10).attr('class', 'ax').text(MON[new Date(d.t).getMonth()]); lastX = x; }
    });
  }

  function sankey(host, L, w, h) {
    var withWin = L.filter(function (x) { return x.wins.some(function (wn) { return wn.a; }); });
    if (!withWin.length) { host.innerHTML = '<div class="nodata">У вибірці ще немає визначених переможців</div>'; return; }
    var orgs = customers(withWin).slice(0, 6).map(function (o) { return o.key; });
    var sups = suppliers(withWin).slice(0, 6).map(function (s) { return s.key; });
    var cs = {}; withWin.forEach(function (x) { x.wins.forEach(function (wn) { cs[x.main] = (cs[x.main] || 0) + (wn.a || 0); }); });
    var topC = Object.keys(cs).sort(function (a, b) { return cs[b] - cs[a]; }).slice(0, 6);
    var nodes = [], idx = {}, links = {};
    function node(k, name, kind, key) { if (idx[k] == null) { idx[k] = nodes.length; nodes.push({ name: name, kind: kind, key: key }); } return idx[k]; }
    function link(a, b, v) { var k = a + '>' + b; links[k] = (links[k] || 0) + v; }
    withWin.forEach(function (x) {
      var o = orgs.indexOf(x.okey) >= 0 ? node('o:' + x.okey, x.org, 'o', x.okey) : node('o:*', 'Інші замовники', 'o', '');
      var ck = topC.indexOf(x.main) >= 0 ? x.main : 'other', c = node('c:' + ck, SHORT[ck], 'c', ck === 'other' ? '' : ck);
      x.wins.forEach(function (wn) { if (!wn.a) return; var sk = supKey(wn), s = sups.indexOf(sk) >= 0 ? node('s:' + sk, wn.n, 's', sk) : node('s:*', 'Інші постачальники', 's', ''); link(o, c, wn.a); link(c, s, wn.a); });
    });
    var Ls = Object.keys(links).map(function (k) { var p = k.split('>'); return { source: +p[0], target: +p[1], value: links[k] }; });
    var LM = Math.round(w * 0.27), RM = Math.round(w * 0.26);
    var G = d3.sankey().nodeWidth(8).nodePadding(10).nodeSort(null).extent([[LM, 4], [w - RM, h - 4]])({ nodes: nodes, links: Ls });
    var svg = d3.select(host).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).attr('class', 'sankey');
    function col(n) { return n.kind === 'c' ? (n.key ? catColor(n.key) : 'var(--s0)') : 'var(--ink3)'; }
    function pick(n) { if (!n.key) return; hideTip(); if (n.kind === 'o') { FL.org = FL.org === n.key ? '' : n.key; FL.orgName = n.name; } else if (n.kind === 's') { FL.sup = FL.sup === n.key ? '' : n.key; FL.supName = n.name; } else { FL.cats = FL.cats.length === 1 && FL.cats[0] === n.key ? [] : [n.key]; } changed(); }
    svg.append('g').selectAll('path').data(G.links).enter().append('path').attr('class', 'lk').attr('d', d3.sankeyLinkHorizontal())
      .style('stroke', function (d) { return col(d.source.kind === 'c' ? d.source : d.target); }).attr('stroke-width', function (d) { return Math.max(1.5, d.width); })
      .on('mousemove', function (ev, d) { showTip('<b>' + esc(cut(orgShort(d.source.name), 60)) + '</b><span class="m">→ ' + esc(cut(orgShort(d.target.name), 60)) + '</span><span>' + money(d.value) + '</span>', ev); })
      .on('mouseleave', hideTip);
    svg.append('g').selectAll('rect').data(G.nodes).enter().append('rect').attr('x', function (d) { return d.x0; }).attr('y', function (d) { return d.y0; })
      .attr('width', function (d) { return d.x1 - d.x0; }).attr('height', function (d) { return Math.max(2, d.y1 - d.y0); }).attr('rx', 3).style('fill', col)
      .on('mousemove', function (ev, d) { showTip('<b>' + esc(cut(orgShort(d.name), 70)) + '</b><span>' + money(d.value) + '</span>' + (d.key ? '<span class="h">Клік — фільтр</span>' : ''), ev); })
      .on('mouseleave', hideTip).on('click', function (ev, d) { pick(d); });
    svg.append('g').selectAll('text').data(G.nodes).enter().append('text').attr('class', function (d) { return 'nl' + (d.kind === 'c' ? ' mid' : ''); })
      .attr('x', function (d) { return d.kind === 'o' ? d.x0 - 8 : d.x1 + 8; }).attr('y', function (d) { return (d.y0 + d.y1) / 2; }).attr('dy', '0.35em')
      .attr('text-anchor', function (d) { return d.kind === 'o' ? 'end' : 'start'; })
      .text(function (d) { var m = d.kind === 'o' ? Math.floor(LM / 7.4) : d.kind === 's' ? Math.floor(RM / 7.4) : 30; return cut(orgShort(d.name), m); })
      .on('click', function (ev, d) { pick(d); });
  }

  function bubbles(host, L, w, h) {
    var sup = suppliers(L).filter(function (s) { return s.sum > 0; }).slice(0, 24);
    if (!sup.length) { host.innerHTML = '<div class="nodata">Переможців у вибірці ще немає</div>'; return; }
    var root = d3.hierarchy({ children: sup }).sum(function (d) { return d.sum; });
    d3.pack().size([w, h]).padding(4)(root);
    var svg = d3.select(host).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).attr('class', 'bub');
    var g = svg.selectAll('g').data(root.leaves()).enter().append('g').attr('transform', function (d) { return 'translate(' + d.x + ',' + d.y + ')'; })
      .on('mousemove', function (ev, d) { var s = d.data; showTip('<b>' + esc(cut(orgShort(s.name), 60)) + '</b><span>' + money(s.sum) + '</span><span class="m">' + s.wins + ' ' + plural(s.wins, 'перемога', 'перемоги', 'перемог') + ' · ' + Object.keys(s.regs).length + ' обл. · ' + esc(CAT[s.main].name) + '</span><span class="h">Клік — лише цей постачальник</span>', ev); })
      .on('mouseleave', hideTip)
      .on('click', function (ev, d) { hideTip(); FL.sup = FL.sup === d.data.key ? '' : d.data.key; FL.supName = d.data.name; changed(); });
    g.append('circle').attr('r', calm() ? function (d) { return d.r; } : 0).style('fill', function (d) { return catColor(d.data.main); })
      .call(function (c) { if (!calm()) c.transition().duration(700).delay(function (d, i) { return i * 18; }).ease(d3.easeBackOut.overshoot(1.2)).attr('r', function (d) { return d.r; }); });
    g.filter(function (d) { return d.r > 28; }).append('text').attr('text-anchor', 'middle').attr('dy', '0.35em').attr('class', 'bl')
      .text(function (d) { var s = orgShort(d.data.name).replace(/^(ТОВ|ФОП|ПП|ДП)\s+/, ''); return cut(s, Math.floor(d.r / 4.2)); });
  }

  // ---------- інтерфейс ----------
  var ICON = {
    over: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2" width="5" height="5" rx="1.5"/><rect x="9" y="2" width="5" height="5" rx="1.5"/><rect x="2" y="9" width="5" height="5" rx="1.5"/><rect x="9" y="9" width="5" height="5" rx="1.5"/></svg>',
    list: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 4h10M3 8h10M3 12h6"/></svg>',
    org: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 14V6l6-4 6 4v8M6 14v-4h4v4"/></svg>',
    comp: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="6" cy="6" r="3"/><circle cx="11" cy="10" r="3"/></svg>',
    price: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 12l4-4 3 3 5-6"/></svg>',
    sig: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 2l6 11H2L8 2zM8 7v3"/></svg>',
    fc: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 8a6 6 0 1 0 2-4.5M2 2v3h3"/></svg>',
    down: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m3 4.5 3 3 3-3"/></svg>',
    sync: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M13.5 8A5.5 5.5 0 1 1 11.6 3.8M13.5 2v3h-3"/></svg>',
    moon: '<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M16 12.5A6.5 6.5 0 0 1 7.5 4a6.5 6.5 0 1 0 8.5 8.5Z"/></svg>',
    sun: '<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="10" cy="10" r="3.5"/><path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4"/></svg>',
    wave: '<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 10c2-4 4-4 7 0s5 4 7 0"/></svg>',
    line: '<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 10h14"/></svg>',
    find: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="7" cy="7" r="5"/><path d="m11 11 3 3"/></svg>'
  };
  var UI = { view: 'over', pop: '', busy: false, err: '', sort: 'pub', page: 0, lastRender: 0 };

  function sidebar() {
    var a = agg(list());
    var nav = [['over', 'Огляд', ICON.over], ['list', 'Тендери', ICON.list, num(a.count)]].map(function (n) {
      return '<button class="nav' + (UI.view === n[0] ? ' on' : '') + '" data-view="' + n[0] + '">' + n[2] + n[1] + (n[3] ? '<span class="n">' + n[3] + '</span>' : '') + '</button>';
    }).join('') + [['Замовники', ICON.org], ['Конкуренти', ICON.comp], ['Ціни', ICON.price], ['Сигнали', ICON.sig], ['Прогноз', ICON.fc]].map(function (n) {
      return '<button class="nav" disabled title="Буде в наступних етапах">' + n[1] + n[0] + '<span class="soon">скоро</span></button>';
    }).join('');
    var sets = P.sets.length ? P.sets.map(function (s, i) {
      var c = s.f.cats && s.f.cats.length === 1 ? catColor(s.f.cats[0]) : 'var(--accent)';
      return '<div class="set"><button class="nav" data-set="' + i + '"><span class="dot" style="--c:' + c + '"></span><span>' + esc(s.name) + '</span></button><button class="x" data-delset="' + i + '" title="Видалити набір">✕</button></div>';
    }).join('') : '<div class="empty-sets">Налаштуйте фільтри й натисніть «+», щоб зберегти набір</div>';
    var S = F.S;
    var foot = (S.lastSync ? 'Оновлено ' + esc(ago(S.lastSync)) : 'Ще не оновлювалося') + ' · у базі ' + num(D.length) + ' ' + plural(D.length, 'тендер', 'тендери', 'тендерів') +
      (UI.err ? '<span style="color:var(--crit)">' + esc(UI.err) + '</span>' : '');
    return '<div class="brand"><div class="mark"><svg viewBox="0 0 16 16" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M2 9h3l2-5 2 8 2-3h3"/></svg></div><div>Медтендери<small>Аналітика ProZorro</small></div></div>' +
      nav + '<div class="sect">Збережені набори<button data-act="saveset" title="Зберегти поточні фільтри">+</button></div>' + sets +
      '<div class="foot"><span>' + foot + '</span><button data-act="sync"' + (UI.busy ? ' disabled' : '') + '><span class="' + (UI.busy ? 'spin' : '') + '" style="display:inline-flex">' + ICON.sync + '</span>' + (UI.busy ? 'Оновлюю…' : 'Оновити') + '</button>' +
      '<span>Дані: ProZorro, коди ДК 3314 і 3316, понад 30 000 ₴. Карта: @svg-maps/ukraine (CC BY 4.0).</span></div>';
  }

  function chip(id, label, val, on) { return '<span class="fw"><button class="f' + (on ? ' on' : '') + '" data-pop="' + id + '" aria-expanded="' + (UI.pop === id) + '">' + label + (val ? ': <b>' + esc(val) + '</b>' : '') + ICON.down + '</button>' + (UI.pop === id ? popover(id) : '') + '</span>'; }
  function popover(id) {
    var h = '';
    if (id === 'period') {
      h = PERIODS.map(function (p) { return '<span class="opt' + (FL.period === p[0] ? ' on' : '') + '" data-period="' + p[0] + '">' + p[1] + '</span>'; }).join('') +
        '<hr><div class="row2">Свій період</div><div class="row2"><input type="date" id="pfrom" value="' + esc(FL.from) + '"> — <input type="date" id="pto" value="' + esc(FL.to) + '"></div><button class="apply" data-act="custom">Застосувати</button>';
    } else if (id === 'cats') {
      var a = agg(list({ cats: 1 }));
      h = '<span class="opt" data-cat="">Усі категорії</span><hr>' + CATS.map(function (c) {
        var on = FL.cats.indexOf(c.id) >= 0;
        return '<span class="opt' + (on ? ' on' : '') + '" data-cat="' + c.id + '"><span class="ck">' + (on ? '✓' : '') + '</span><span class="dot" style="--c:' + catColor(c.id) + '"></span>' + esc(c.name) + '<span class="c">' + (a.cat[c.id] ? a.cat[c.id].count : 0) + '</span></span>';
      }).join('');
    } else if (id === 'region') {
      var r = agg(list({ region: 1 })), names = Object.keys(REG_ID).filter(function (n) { return n !== 'м. Севастополь'; });
      h = '<span class="opt" data-region="">Уся Україна</span><hr>' + names.map(function (n) { var v = r.reg[REG_ID[n]]; return '<span class="opt' + (FL.region === n ? ' on' : '') + '" data-region="' + esc(n) + '">' + esc(n) + '<span class="c">' + (v ? short(v.sum) : '—') + '</span></span>'; }).join('');
    } else if (id === 'status') {
      h = '<span class="opt' + (!FL.status ? ' on' : '') + '" data-status="">Усі статуси</span><hr>' + GROUPS.map(function (g) { return '<span class="opt' + (FL.status === g[0] ? ' on' : '') + '" data-status="' + g[0] + '">' + g[1] + '</span>'; }).join('');
    } else if (id === 'min') {
      h = MINS.map(function (m) { return '<span class="opt' + (FL.min === m[0] ? ' on' : '') + '" data-min="' + m[0] + '">' + m[1] + ' ₴</span>'; }).join('');
    }
    return '<div class="pop" data-stop>' + h + '</div>';
  }
  function topbar(title) {
    var cn = !FL.cats.length ? 'усі' : FL.cats.length === 1 ? CAT[FL.cats[0]].name : FL.cats.length + ' ' + plural(FL.cats.length, 'категорія', 'категорії', 'категорій');
    var stn = FL.status ? GROUPS.filter(function (g) { return g[0] === FL.status; })[0][1] : 'усі';
    var mn = MINS.filter(function (m) { return m[0] === FL.min; })[0];
    return '<div class="bar"><h1>' + title + '</h1>' +
      chip('period', periodName(), '', true) + chip('cats', 'Категорії', cn, FL.cats.length) + chip('region', 'Регіон', FL.region ? FL.region.replace(' обл.', '') : 'уся Україна', FL.region) +
      chip('status', 'Статус', stn, FL.status) + chip('min', 'Сума', mn ? mn[1] : '', FL.min !== MIN_SUM) +
      '<span class="grow"></span><label class="search">' + ICON.find + '<input id="q" placeholder="Товар, замовник, ЄДРПОУ…" value="' + esc(FL.q) + '" autocomplete="off"><span class="kbd">Ctrl K</span></label>' +
      '<button class="f ib" data-act="calm" title="' + (P.calm ? 'Увімкнути анімації' : 'Вимкнути анімації') + '">' + (P.calm ? ICON.line : ICON.wave) + '</button>' +
      '<button class="f ib" data-act="theme" title="' + (P.theme === 'dark' ? 'Світла тема' : 'Темна тема') + '">' + (P.theme === 'dark' ? ICON.sun : ICON.moon) + '</button></div>' + picks();
  }
  function picks() {
    var p = [];
    if (FL.org) p.push(['org', 'Замовник: ' + cut(orgShort(FL.orgName), 40)]);
    if (FL.sup) p.push(['sup', 'Переможець: ' + cut(orgShort(FL.supName), 40)]);
    if (FL.region) p.push(['region', FL.region]);
    FL.cats.forEach(function (c) { p.push(['cat:' + c, CAT[c].name]); });
    if (FL.status) p.push(['status', GROUPS.filter(function (g) { return g[0] === FL.status; })[0][1]]);
    if (FL.q) p.push(['q', '«' + cut(FL.q, 30) + '»']);
    if (!p.length) return '<div class="picks"></div>';
    return '<div class="picks">' + p.map(function (x) { return '<span class="pk">' + esc(x[1]) + '<button data-unpick="' + esc(x[0]) + '" title="Прибрати">✕</button></span>'; }).join('') +
      (p.length > 1 ? '<button class="pk clear" data-unpick="all">Скинути все</button>' : '') + '</div>';
  }

  function overview() {
    var L = list(), A = agg(L), cats = Object.keys(A.cat).sort(function (a, b) { return A.cat[b].sum - A.cat[a].sum; });
    var since = VISIT.prevIds ? 'з минулого візиту' : 'за добу', fresh = VISIT.prevIds ? A.fresh : A.day;
    var h = topbar('Огляд') +
      '<section class="kpis">' +
      '<div class="card kpi main rise"><div class="k">Сума тендерів · ' + esc(periodName().toLowerCase()) + '</div><div class="v num" id="k0"></div><div id="sp0"></div></div>' +
      '<div class="card kpi rise" style="animation-delay:.04s"><div class="k">Тендерів</div><div class="v num" id="k1"></div><div class="d"><b>+' + num(fresh) + '</b> ' + since + '</div></div>' +
      '<div class="card kpi rise" style="animation-delay:.08s"><div class="k">Приймають пропозиції</div><div class="v num" id="k2"></div><div class="d">' + (A.open ? 'подання ще відкрите' : 'відкритих немає') + '</div></div>' +
      '<div class="card kpi rise" style="animation-delay:.12s"><div class="k">Учасників на тендер</div><div class="v num" id="k3"></div><div class="d">' + (A.npN ? '<b>' + A.single.length + '</b> ' + plural(A.single.length, 'завершений', 'завершені', 'завершених') + ' з одним учасником' : 'пропозицій ще немає') + '</div></div></section>';
    if (!L.length) return h + '<div class="card nodata" style="height:320px">За цими умовами тендерів немає. Змініть період або приберіть фільтр.</div>';
    var total = cats.reduce(function (s, c) { return s + A.cat[c].sum; }, 0);
    h += '<section class="card mix rise" style="animation-delay:.1s"><div class="hd"><h3>Категорії</h3><span>сума тендерів, що містять категорію · клік фільтрує</span></div><div class="mixbar">' +
      cats.map(function (c) { return '<button style="--c:' + catColor(c) + ';flex-grow:' + (A.cat[c].sum / total * 1000).toFixed(1) + '" data-cat1="' + c + '" data-tip="' + esc(CAT[c].name) + '|' + money(A.cat[c].sum) + '|' + tn(A.cat[c].count) + '"></button>'; }).join('') +
      '</div><div class="mixleg">' + cats.map(function (c) { return '<button data-cat1="' + c + '" class="' + (FL.cats.indexOf(c) >= 0 ? 'on' : '') + '"><span class="dot" style="--c:' + catColor(c) + '"></span>' + esc(CAT[c].name) + ' <b>' + short(A.cat[c].sum) + '</b></button>'; }).join('') + '</div></section>';
    h += '<section class="grid"><div class="card ch rise" style="animation-delay:.14s"><h3>Регіони<span class="r">' + (FL.region ? 'клік по області — назад до всієї України' : 'клік по області фільтрує все') + '</span></h3><div class="hint">Насиченість кольору = сума тендерів</div><div class="mapw" id="map"><div class="legend">менше<i style="background:var(--q1)"></i><i style="background:var(--q2)"></i><i style="background:var(--q3)"></i><i style="background:var(--q4)"></i><i style="background:var(--q5)"></i><i style="background:var(--q6)"></i>більше</div></div></div>' +
      '<div class="card ch rise" style="animation-delay:.18s"><h3>Гроші: замовник → категорія → переможець<span class="r">за сумами перемог</span></h3><div class="hint">Найбільші потоки у вибірці · клік по вузлу фільтрує</div><div id="sankey" style="height:300px"></div></div></section>' +
      '<section class="row3"><div class="card ch rise" style="animation-delay:.22s"><h3>Публікації по днях<span class="r">26 тижнів</span></h3><div class="hint">Усі фільтри, крім періоду · обраний період обведено</div><div id="heat"></div></div>' +
      '<div class="card ch rise" style="animation-delay:.25s"><h3>Постачальники-переможці</h3><div class="hint">Розмір = сума перемог, колір = основна категорія</div><div id="bub" style="height:236px"></div></div>' +
      '<div class="card ch rise" style="animation-delay:.28s"><h3>Сигнали<span class="r">' + (A.single.length + A.fail.length) + '</span></h3><div class="hint">Один учасник у завершеній закупівлі · відмінені</div><div class="sigs">' + signals(A) + '</div></div></section>';
    return h;
  }
  function signals(A) {
    var s = A.single.slice(0, 12).map(function (x) { return [x.pub, '<a class="sig" href="' + esc(F.prozorroUrl(x.t)) + '" target="_blank" rel="noopener"><span class="ic w">1</span><div><b>Один учасник</b> · ' + short(x.val) + ' ₴<div class="m">' + esc(x.what) + '</div></div></a>']; })
      .concat(A.fail.slice(0, 12).map(function (x) { return [x.pub, '<a class="sig" href="' + esc(F.prozorroUrl(x.t)) + '" target="_blank" rel="noopener"><span class="ic c">✕</span><div><b>' + (x.st === 'cancelled' ? 'Відмінено' : 'Не відбулася') + '</b> · ' + short(x.val) + ' ₴<div class="m">' + esc(orgShort(x.org)) + '</div></div></a>']; }));
    s.sort(function (a, b) { return b[0] - a[0]; });
    return s.map(function (x) { return x[1]; }).join('') || '<div class="nodata">Сигналів немає</div>';
  }
  function drawOverview() {
    var L = list(), A = agg(L);
    var k0 = document.getElementById('k0'); if (!k0) return;
    countUp(k0, 'sum', A.sum, function (v) { return short(v) + ' ₴'; });
    countUp(document.getElementById('k1'), 'count', A.count, num);
    countUp(document.getElementById('k2'), 'open', A.open, num);
    if (A.npN) countUp(document.getElementById('k3'), 'avg', A.avg, function (v) { return v.toFixed(1).replace('.', ','); }); else { document.getElementById('k3').textContent = '—'; lastVal.avg = 0; }
    document.getElementById('sp0').innerHTML = spark(series(L), 300, 34);
    var mapHost = document.getElementById('map'); if (!mapHost) return;
    if (!MAP || !mapHost.contains(MAP.node)) { MAP = mountMap(mapHost); }
    MAP.update(FL.region ? agg(list({ region: 1 })).reg : A.reg, FL.region);
    var sk = document.getElementById('sankey'); sankey(sk, L, sk.clientWidth, 300);
    var hh = document.getElementById('heat'); heat(hh, list({ period: 1 }), hh.clientWidth);
    var b = document.getElementById('bub'); bubbles(b, L, b.clientWidth, 236);
  }

  // список тендерів
  var STATUS_DOT = { open: 'var(--s1)', review: 'var(--s4)', done: 'var(--good)', fail: 'var(--crit)' };
  function tenders() {
    var L = list(), by = UI.sort;
    L.sort(function (a, b) { return by === 'val' ? b.val - a.val : by === 'end' ? (a.end || 9e15) - (b.end || 9e15) : b.pub - a.pub; });
    var size = 50, pages = Math.max(1, Math.ceil(L.length / size)); UI.page = Math.min(UI.page, pages - 1);
    var th = function (k, n) { return '<button data-sort="' + k + '" class="' + (by === k ? 'on' : '') + '">' + n + (by === k ? ' ↓' : '') + '</button>'; };
    var rows = L.slice(UI.page * size, UI.page * size + size).map(function (x) {
      var w = x.wins.map(function (wn) { return orgShort(wn.n); }).join(', ');
      return '<tr><td class="sm num">' + dfull(x.pub) + (isNew(x) ? '<br><span style="color:var(--accent-ink)">нове</span>' : '') + '</td>' +
        '<td class="w"><b>' + esc(x.what) + '</b><span class="sm"><a href="' + esc(F.prozorroUrl(x.t)) + '" target="_blank" rel="noopener">' + esc(x.t.tid) + '</a></span></td>' +
        '<td class="sm">' + x.cats.map(function (c) { return '<span class="st"><span class="dot" style="--c:' + catColor(c) + '"></span>' + esc(CAT[c].name) + '</span>'; }).join('<br>') + '</td>' +
        '<td class="sm">' + esc(cut(orgShort(x.org), 70)) + '<br><span class="faint">' + esc(x.reg) + '</span></td>' +
        '<td class="n num">' + money(x.val) + '</td>' +
        '<td><span class="st"><span class="dot" style="--c:' + STATUS_DOT[x.g] + '"></span>' + esc(F.statusName(x.st)) + '</span>' + (x.end && x.g === 'open' ? '<br><span class="sm">до ' + dfull(x.end) + '</span>' : '') + '</td>' +
        '<td class="sm">' + esc(cut(w, 60)) + '</td></tr>';
    }).join('');
    return topbar('Тендери') + '<section class="card tbl rise"><div class="pager" style="border-bottom:1px solid var(--line)"><span><b>' + tn(L.length) + '</b> на ' + money(L.reduce(function (s, x) { return s + x.val; }, 0)) + '</span><div><button class="f" data-act="csv">Завантажити CSV</button></div></div>' +
      (L.length ? '<div style="overflow:auto"><table><thead><tr><th>' + th('pub', 'Опубліковано') + '</th><th>Що купують</th><th>Категорії</th><th>Замовник</th><th style="text-align:right">' + th('val', 'Сума') + '</th><th>' + th('end', 'Статус · строк') + '</th><th>Переможець</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="pager"><span>Сторінка ' + (UI.page + 1) + ' з ' + pages + '</span><div><button class="f" data-page="-1"' + (UI.page ? '' : ' disabled') + '>← Назад</button><button class="f" data-page="1"' + (UI.page < pages - 1 ? '' : ' disabled') + '>Далі →</button></div></div>'
        : '<div class="nodata" style="height:240px">За цими умовами тендерів немає</div>') + '</section>';
  }
  function csv() {
    var head = ['Опубліковано', 'Номер', 'Посилання', 'Що купують', 'Категорії', 'Замовник', 'ЄДРПОУ', 'Регіон', 'Сума, грн', 'Статус', 'Кінець подання', 'Учасників', 'Переможець'];
    var cell = function (v) { v = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    var rows = list().sort(function (a, b) { return b.pub - a.pub; }).map(function (x) {
      return [dfull(x.pub), x.t.tid, F.prozorroUrl(x.t), x.what, x.cats.map(function (c) { return CAT[c].name; }).join(', '), x.org, x.t.edr || '', x.reg, String(x.val).replace('.', ','), F.statusName(x.st), x.end ? dfull(x.end) : '', x.np || '', x.wins.map(function (w) { return w.n; }).join('; ')];
    });
    var text = '﻿' + [head].concat(rows).map(function (r) { return r.map(cell).join(';'); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })); a.download = 'medtenders-' + isoDay(Date.now()) + '.csv';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
  }

  function connect() {
    return '<div class="connect card rise"><div class="brand" style="padding:0 0 18px"><div class="mark"><svg viewBox="0 0 16 16" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M2 9h3l2-5 2 8 2-3h3"/></svg></div><div>Медтендери<small>Аналітика ProZorro</small></div></div>' +
      '<h2>Підключіть ваш Google-скрипт</h2><p>Та сама адреса веб-додатка, що вказана в «Медтендерах» на телефоні (починається з https://script.google.com/ і закінчується на /exec).</p>' +
      '<form id="cf"><input id="url" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" spellcheck="false"><button type="submit"' + (UI.busy ? ' disabled' : '') + '>' + (UI.busy ? 'Підключаю…' : 'Підключити') + '</button></form>' +
      (UI.err ? '<div class="err">' + esc(UI.err) + '</div>' : '') + '</div>';
  }

  var mainEl, sideEl;
  function render() {
    hideTip();
    if (!F.S.url && !D.length) { app.className = ''; app.innerHTML = connect(); MAP = null; return; }
    if (!mainEl || !app.contains(mainEl)) {
      app.className = 'app'; app.innerHTML = '<aside class="side" id="side"></aside><main id="main"></main>';
      sideEl = document.getElementById('side'); mainEl = document.getElementById('main'); MAP = null;
    }
    sideEl.innerHTML = sidebar();
    var focus = document.activeElement && document.activeElement.id === 'q' ? document.getElementById('q').selectionStart : -1;
    if (UI.view === 'over') {
      // карта лишається на місці, щоб наближення й зміна кольорів були плавними
      var keep = MAP && MAP.node.isConnected ? MAP.node : null;
      if (keep) keep.remove();
      mainEl.innerHTML = overview();
      var host = document.getElementById('map');
      if (keep && host) host.insertBefore(keep, host.firstChild); else MAP = null;
      if (!calm() && Date.now() - UI.lastRender < 1500) mainEl.querySelectorAll('.rise').forEach(function (e) { e.classList.remove('rise'); });
      drawOverview();
    } else { MAP = null; mainEl.innerHTML = tenders(); }
    UI.lastRender = Date.now();
    if (focus >= 0) { var q = document.getElementById('q'); q.focus(); q.setSelectionRange(focus, focus); }
  }

  function toast(msg) { var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600); }
  function sync(url) {
    if (UI.busy) return; UI.busy = true; UI.err = ''; if (sideEl) sideEl.innerHTML = sidebar(); else render();
    F.sync(url ? { url: url } : {}).then(function (r) {
      UI.busy = false; rebuild(); visitStore(); render();
      if (r && r.added) toast('Нових або змінених тендерів: ' + r.added);
    }, function (e) { UI.busy = false; UI.err = F.errText(e); render(); });
  }

  // ---------- події ----------
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-pop],[data-period],[data-cat],[data-cat1],[data-region],[data-status],[data-min],[data-act],[data-view],[data-unpick],[data-set],[data-delset],[data-sort],[data-page]');
    if (!el) { if (UI.pop && !e.target.closest('[data-stop]')) { UI.pop = ''; render(); } return; }
    var d = el.dataset;
    if (d.pop != null && !e.target.closest('[data-stop]')) { UI.pop = UI.pop === d.pop ? '' : d.pop; render(); return; }
    if (d.period != null) { FL.period = d.period; UI.pop = ''; return changed(); }
    if (d.cat != null) { if (!d.cat) FL.cats = []; else { var i = FL.cats.indexOf(d.cat); if (i >= 0) FL.cats.splice(i, 1); else FL.cats.push(d.cat); } return changed(); }
    if (d.cat1 != null) { hideTip(); FL.cats = FL.cats.length === 1 && FL.cats[0] === d.cat1 ? [] : [d.cat1]; return changed(); }
    if (d.region != null) { FL.region = d.region; UI.pop = ''; return changed(); }
    if (d.status != null) { FL.status = d.status; UI.pop = ''; return changed(); }
    if (d.min != null) { FL.min = Number(d.min); UI.pop = ''; return changed(); }
    if (d.view) { UI.view = d.view; UI.page = 0; UI.pop = ''; render(); window.scrollTo(0, 0); return; }
    if (d.sort) { UI.sort = d.sort; UI.page = 0; render(); return; }
    if (d.page) { UI.page = Math.max(0, UI.page + Number(d.page)); render(); window.scrollTo(0, 0); return; }
    if (d.unpick) {
      var u = d.unpick;
      if (u === 'all') { var keep = { period: FL.period, from: FL.from, to: FL.to, min: FL.min }; FL = Object.assign(defF(), keep); }
      else if (u.indexOf('cat:') === 0) FL.cats.splice(FL.cats.indexOf(u.slice(4)), 1);
      else if (u === 'org' || u === 'sup') { FL[u] = ''; FL[u + 'Name'] = ''; }
      else FL[u] = '';
      return changed();
    }
    if (d.set != null) { var s = P.sets[+d.set]; if (s) { FL = Object.assign(defF(), s.f); UI.view = 'over'; changed(); toast('Застосовано: ' + s.name); } return; }
    if (d.delset != null) { P.sets.splice(+d.delset, 1); saveP(); render(); return; }
    var act = d.act;
    if (act === 'theme') { P.theme = P.theme === 'dark' ? 'light' : 'dark'; saveP(); applyTheme(); render(); }
    else if (act === 'calm') { P.calm = !P.calm; saveP(); applyTheme(); render(); toast(P.calm ? 'Анімації вимкнено' : 'Анімації увімкнено'); }
    else if (act === 'sync') sync();
    else if (act === 'csv') csv();
    else if (act === 'custom') { FL.period = 'custom'; FL.from = document.getElementById('pfrom').value; FL.to = document.getElementById('pto').value; UI.pop = ''; changed(); }
    else if (act === 'saveset') {
      var parts = [];
      if (FL.cats.length) parts.push(FL.cats.length === 1 ? CAT[FL.cats[0]].name : FL.cats.length + ' категорії');
      if (FL.region) parts.push(FL.region.replace(' обл.', ''));
      if (FL.org) parts.push(cut(orgShort(FL.orgName), 20));
      if (FL.sup) parts.push(cut(orgShort(FL.supName), 20));
      if (FL.status) parts.push(GROUPS.filter(function (g) { return g[0] === FL.status; })[0][1].toLowerCase());
      if (FL.min !== MIN_SUM) parts.push(MINS.filter(function (m) { return m[0] === FL.min; })[0][1]);
      parts.push(periodName());
      P.sets.unshift({ name: parts.join(' · '), f: Object.assign({}, FL, { q: '' }) }); P.sets = P.sets.slice(0, 12); saveP(); render(); toast('Набір збережено');
    }
  });
  document.addEventListener('mousemove', function (e) {
    var b = e.target.closest && e.target.closest('[data-tip]');
    if (!b) return; var p = b.dataset.tip.split('|');
    showTip('<b>' + esc(p[0]) + '</b><span>' + esc(p[1]) + '</span><span class="m">' + esc(p[2]) + '</span><span class="h">Клік — лише ця категорія</span>', e);
  });
  document.addEventListener('mouseout', function (e) { if (e.target.closest && e.target.closest('[data-tip]')) hideTip(); });
  var qT;
  document.addEventListener('input', function (e) { if (e.target.id !== 'q') return; clearTimeout(qT); var v = e.target.value; qT = setTimeout(function () { FL.q = v; render(); }, 220); });
  document.addEventListener('submit', function (e) { if (e.target.id !== 'cf') return; e.preventDefault(); var u = document.getElementById('url').value; if (!F.validUrl(u)) { UI.err = 'Потрібна адреса, що починається з https://script.google.com/'; render(); return; } sync(u); });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K' || e.code === 'KeyK')) { e.preventDefault(); var q = document.getElementById('q'); if (q) { q.focus(); q.select(); } }
    else if (e.key === 'Escape') { if (UI.pop) { UI.pop = ''; render(); } else if (document.activeElement && document.activeElement.id === 'q' && FL.q) { FL.q = ''; render(); } }
  });
  var rT, lastW = 0;
  new ResizeObserver(function () { var w = innerWidth; if (Math.abs(w - lastW) < 8) return; lastW = w; clearTimeout(rT); rT = setTimeout(function () { if (UI.view === 'over' && mainEl) { MAP = null; render(); } }, 160); }).observe(document.body);

  F.init().then(function () {
    rebuild(); visitStart(); if (D.length) visitStore();
    render();
    if (F.S.url) sync();
  });
})();
