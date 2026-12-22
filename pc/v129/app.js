/* Медтендери · Аналітика для комп’ютера (pc.html).
   Дані бере зі спільного core.js (той самий Google-скрипт, що й телефон); core.js не змінюється.
   Тут лише відбір для аналітики, фільтри й графіки. Мобільний додаток цей файл не завантажує. */
(function () {
  'use strict';
  var F = window.MT, app = document.getElementById('app');
  var PKEY = 'mt_pc_v1';
  var DAY = 864e5;

  // ---------- Категорії аналітичного центру (за описом кожної позиції, правила core.js) ----------
  // Кольори категорій: 8 основних — найбільшим категоріям; решта — відтінки кольорів компанії (синій, лайм, маджента, бірюзовий), без сірих.
  var CATS = [
    ['dressing', 'Пов’язки', 2, ['dressing']], ['suture', 'Шовний матеріал', 1, ['suture']], ['endo', 'Ендо', 3, ['endo']],
    ['instr', 'Хірургічний інструмент', 4, ['instr']], ['plaster', 'Пластирі', 5, ['plaster']], ['hemo', 'Гемостатики', 6, ['hemo']],
    ['drape', 'Покриття та комплекти', 7, ['drape', 'kit']], ['usgen', 'УЗ-генератор', 8, ['usgen']],
    ['gown', 'Халати', 9, ['clothes']], ['mesh', 'Сітки', 10, ['mesh']], ['clip', 'Кліпси', 11, ['clip']],
    ['wax', 'Віск', 12, ['wax']], ['glue', 'Клей', 13, ['glue']], ['blake', 'Дренажі Блейка', 14, ['blake']],
    ['lap', 'Лапароскопічне обладнання', 15, ['lap']], ['retr', 'Ретрактори', 16, ['retr']], ['electro', 'Електрохірургія', 17, ['electro']]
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
    if (v >= 999500) return (v / 1e6).toFixed(1).replace('.', ',') + ' млн';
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
  var P = { theme: 'light', calm: false, sets: [], f: null, visit: null, fav: {}, notes: {}, watch: [], recent: [] };
  try { Object.assign(P, JSON.parse(localStorage.getItem(PKEY) || '{}')); } catch (e) { /* порожньо */ }
  function saveP() { try { localStorage.setItem(PKEY, JSON.stringify(P)); } catch (e) { /* немає місця */ } }
  function defF() { return { period: '30', from: '', to: '', cats: [], region: '', status: '', pmt: '', min: MIN_SUM, q: '', org: '', orgName: '', sup: '', supName: '', pt: '', ptm: 'part' }; }
  var FL = Object.assign(defF(), P.f || {}); FL.q = ''; delete P.zopen;
  function applyTheme() {
    var r = document.documentElement;
    if (P.theme === 'dark') r.dataset.theme = 'dark'; else delete r.dataset.theme;
    r.classList.toggle('calm', !!P.calm);
  }
  applyTheme();
  function calm() { return FORCE_CALM || P.calm || matchMedia('(prefers-reduced-motion: reduce)').matches; }

  // ---------- підготовка тендерів ----------
  var cache = {};
  function prep(t) {
    var c = cache[t.id]; if (c && c.mod === t.mod) return c.v;
    var v = null;
    if (!/^negotiation/.test(t.pmt || '') && !DENTAL.test(t.t || '') && (t.cur || 'UAH') === 'UAH' && t.val > MIN_SUM) {
      var i = F.info(t);
      if (!i.allExcl) {
        var cats = {}, hit = [];
        var all = i.items.map(function (x) {
          var hc = [];
          if (!LIGHTPUMP.test(F.norm(x.it.d))) x.cats.forEach(function (k) { var h = FROM[k]; if (h) { cats[h] = (cats[h] || 0) + 1; if (hc.indexOf(h) < 0) hc.push(h); } });
          if (hc.length) hit.push(x.it);
          return { it: x.it, cats: hc };
        });
        var cl = Object.keys(cats);
        if (cl.length) {
          var reg = F.regionName(t.reg), pub = F.pubMs(t), end = Date.parse(t.end || '');
          var lots = {}; (t.lots || []).forEach(function (l) { if (l && l.id) lots[l.id] = l; });
          var wl = (t.win || []).filter(function (w) { return w && w.n; });
          // В аналіз ідуть лише переможці з підписаним договором: тендер чи лот у статусі «complete».
          // Переможець, з яким договір ще не підписано, — у pend (лише для картки тендера).
          var signed = function (l) { return t.st === 'complete' || !!(l && lots[l] && lots[l].st === 'complete') || (!l && !(t.lots || []).length && !!t.sg && t.st !== 'unsuccessful' && t.st !== 'cancelled'); };
          var wa = wl.map(function (w) {
            var base = w.lot && lots[w.lot] && lots[w.lot].val ? lots[w.lot].val : wl.length === 1 ? t.val : 0;
            if (!(w.a > 0) || !base || w.a > base * 1.5) base = 0;   // без порівнянної бази зниження не рахуємо
            return { n: w.n, e: w.e || '', a: w.a || 0, lot: w.lot || '', k: F.winnerKey(w), base: base };
          });
          var wins = wa.filter(function (w) { return signed(w.lot); }), pend = wa.filter(function (w) { return !signed(w.lot); });
          // Сума з підписаним договором (для підсумків огляду): лоти з договором, а без лотів — увесь тендер
          var sv = 0;
          if ((t.lots || []).length) { (t.lots || []).forEach(function (l) { if (l && l.st === 'complete') sv += Number(l.val) || 0; }); if (!sv && t.st === 'complete') sv = t.val; }
          else if (signed('')) sv = t.val;
          sv = Math.min(sv, t.val);
          var first = hit[0] ? String(hit[0].d || '').replace(/\s+/g, ' ').trim() : '';
          v = { t: t, id: t.id, val: t.val, sv: sv, pub: pub, end: end, reg: reg, rid: REG_ID[reg] || '', g: F.statusGroup(t.st), st: t.st,
            cats: cl, main: cl.slice().sort(function (a, b) { return cats[b] - cats[a]; })[0], hit: hit,
            what: first ? first.charAt(0).toUpperCase() + first.slice(1) + (hit.length > 1 ? ' · ще ' + (hit.length - 1) : '') : (t.t || ''),
            org: t.org || '', okey: F.orgKey(t), np: (t.ppl || []).length, ppl: (t.ppl || []).filter(Boolean), pk: [], wins: wins, pend: pend, items: all, lots: lots, hay: i.hay };
        }
      }
    }
    cache[t.id] = { mod: t.mod, v: v };
    return v;
  }
  var D = [];
  var BYID = {}, NAMES = {};
  function rebuild() {
    D = F.all().map(prep).filter(Boolean);
    // Учасники в даних — лише назви; зводимо їх із переможцями (у переможців є ЄДРПОУ), щоб рахувати участь і суперників
    BYID = {}; NAMES = {}; var byName = {};
    D.forEach(function (x) { BYID[x.id] = x; x.wins.forEach(function (w) { if (!NAMES[w.k]) NAMES[w.k] = w.n; byName[F.winnerKey({ n: w.n })] = w.k; }); });
    // назви учасників без ЄДРПОУ: ще й «вільне» порівняння (ТОВ/ТОВАРИСТВО…, ФОП, і/и) та ваші контрагенти за назвою
    var loose = {}, pref = [];
    Object.keys(byName).forEach(function (nk) { var v = byName[nk]; if (v.indexOf('e:') === 0) { var l = looseName(nk.slice(2)); if (l && !loose[l]) loose[l] = v; } });
    (P.my || []).forEach(function (m) { var l = looseName(m.n); if (l && !loose[l]) loose[l] = m.k; if (l.split(' ').length === 2 && /^e:\d{10}$/.test(m.k)) pref.push([l + ' ', m.k]); });
    function byLoose(p) { var l = looseName(p); if (loose[l]) return loose[l]; for (var i = 0; i < pref.length; i++) if (l.indexOf(pref[i][0]) === 0) return pref[i][1]; return ''; }
    D.forEach(function (x) {
      var seen = {};
      x.pk = x.ppl.map(function (p) { var nk = F.winnerKey({ n: p }), k = byName[nk] || byLoose(p) || nk; if (!NAMES[k]) NAMES[k] = p; return k; })
        .concat(x.wins.map(function (w) { return w.k; })).filter(function (k) { if (seen[k]) return false; seen[k] = 1; return true; });
    });
    (P.my || []).forEach(function (m) { if (!NAMES[m.k]) NAMES[m.k] = m.n; });
    if (typeof buildIndex === 'function') buildIndex();
  }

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
  function range(f) {
    var today = sod(Date.now()), g = f || FL;
    switch (g.period) {
      case 'yday': return [today - DAY, today];
      case 'all': return [-Infinity, Infinity];
      case 'custom': { var a = parseDay(g.from), b = parseDay(g.to); return [isNaN(a) ? -Infinity : a, isNaN(b) ? Infinity : b + DAY]; }
      default: return [today - (Number(g.period) - 1) * DAY, Infinity];
    }
  }
  function periodName() {
    if (FL.period === 'custom') { var r = range(); if (FL.from && FL.from === FL.to) return dshort(r[0]); return (FL.from ? dshort(r[0]) : '…') + ' – ' + (FL.to ? dshort(r[1] - DAY) : '…'); }
    var p = PERIODS.filter(function (x) { return x[0] === FL.period; })[0]; return p ? p[1] : '';
  }
  function supKey(w) { return w.k; }
  function pass(x, skip) { return passF(x, FL, skip); }
  function passF(x, FL, skip) {
    skip = skip || {};
    if (!skip.period) { var r = range(FL); if (!(x.pub >= r[0] && x.pub < r[1])) return false; }
    if ((x.zcp ? x.zv : x.val) < FL.min) return false;
    if (!skip.cats && FL.cats.length && !x.cats.some(function (c) { return FL.cats.indexOf(c) >= 0; })) return false;
    if (FL.region && x.reg !== FL.region) return false;
    if (FL.status && x.g !== FL.status) return false;
    if (!skip.pmt && FL.pmt && (x.t.pmt || '') !== FL.pmt) return false;
    if (FL.org && x.okey !== FL.org) return false;
    if (!skip.sup && FL.sup && !x.wins.some(function (w) { return supKey(w) === FL.sup; })) return false;
    if (!skip.pt && FL.pt) { var ptk = ptCached(FL.pt); if (FL.ptm === 'win' ? !x.wins.some(function (w) { return ptk[w.k]; }) : !x.pk.some(function (k) { return ptk[k]; })) return false; }
    if (FL.q) { var q = F.norm(FL.q).trim().split(' '); for (var i = 0; i < q.length; i++) if (q[i] && x.hay.indexOf(q[i]) < 0 && !F.byCode(x.t, q[i])) return false; }
    return true;
  }
  function list(skip) {
    if (!zOn()) return D.filter(function (x) { return pass(x, skip); });
    var L = zcpD().filter(function (x) { return pass(x, skip); });
    if (!FL.cats.length || (skip && skip.cats)) return L;
    // вибрані категорії: сума — лише їхні позиції
    return L.map(function (x) {
      var v = FL.cats.reduce(function (a, c) { return a + (x.cs[c] || 0); }, 0), k = x.val ? v / x.val : 0;
      return v === x.val ? x : Object.assign({}, x, { val: v, wins: x.wins.map(function (w) { return Object.assign({}, w, { a: w.a * k }); }) });
    });
  }
  function changed() { P.f = Object.assign({}, FL, { q: '' }); saveP(); render(); }

  // ---------- агрегати ----------
  // Сума тендеру в підсумках огляду: лише підписане (у режимі ЗЦП — сума за цінами переможців, як і раніше)
  function sval(x) { return x.zcp ? x.val : x.sv || 0; }
  function agg(L) {
    var a = { count: L.length, sum: 0, all: 0, unsigned: 0, reg: {}, cat: {}, open: 0, np: 0, npN: 0, single: [], fail: [], fresh: 0, freshWin: 0, day: 0 };
    var yday = Date.now() - DAY;
    L.forEach(function (x) {
      var v = sval(x); a.sum += v; a.all += x.val; if (!x.zcp && !v) a.unsigned++;
      if (x.rid) { var r = a.reg[x.rid] || (a.reg[x.rid] = { sum: 0, count: 0 }); r.sum += v; r.count++; }
      x.cats.forEach(function (c) { var k = a.cat[c] || (a.cat[c] = { sum: 0, count: 0 }); k.sum += x.cs ? x.cs[c] || 0 : v; k.count++; });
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
    L.forEach(function (x) { x.wins.forEach(function (w) { var k = supKey(w), s = m[k] || (m[k] = { key: k, name: w.n, sum: 0, wins: 0, cats: {}, cs: {}, regs: {} }); s.sum += w.a || 0; s.wins++; s.cats[x.main] = (s.cats[x.main] || 0) + 1; s.cs[x.main] = (s.cs[x.main] || 0) + (w.a || 0); if (x.rid) s.regs[x.rid] = 1; }); });
    return Object.keys(m).map(function (k) { var s = m[k]; s.main = Object.keys(s.cats).sort(function (a, b) { return (s.cs[b] - s.cs[a]) || (s.cats[b] - s.cats[a]); })[0]; return s; }).sort(function (a, b) { return b.sum - a.sum; });
  }
  // Код ЄДРПОУ постачальника в пошуку → у блоках постачальників показуємо лише його (а не всіх переможців знайдених тендерів)
  function qSup() {
    if (!FL.q) return null;
    var o = null; FL.q.split(/\s+/).forEach(function (t) { t = t.replace(/\D/g, ''); if (/^\d{8,10}$/.test(t) && NAMES['e:' + t]) (o = o || {})['e:' + t] = 1; });
    return o;
  }
  function customers(L) {
    var m = {};
    L.forEach(function (x) { var s = m[x.okey] || (m[x.okey] = { key: x.okey, name: x.org, sum: 0, count: 0 }); s.sum += x.val; s.count++; });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.sum - a.sum; });
  }


  // ---------- Елітмедіка: мої контрагенти й групи (основний + пов’язані) ----------
  // Зберігаються на цьому комп’ютері (mt_pc_v1) і в Google-таблиці (спільні для всіх, див. «спільні групи»)
  // Список «ЕМ» не зберігається в коді: він приходить зі спільної Google-таблиці (аркуш «Групи») через скрипт
  if (!P.my) P.my = [];
  if (!P.groups) P.groups = [];
  if (!P.gnames) P.gnames = {};
  if (!P.emPick) P.emPick = [];
  var GV = 1;   // версія складу груп: змінюється після кожного редагування
  function myKeys() { var o = {}; P.my.forEach(function (m) { o[m.k] = 1; }); return o; }
  function isMy(k) { return P.my.some(function (m) { return m.k === k; }); }
  // Мої контрагенти позначаються як група «ЕМ» (у групі з такою назвою мітку не повторюємо)
  var MYL = 'ЕМ';
  function myTag(k) { if (!isMy(k)) return ''; var g = grpOf(k); return g && g.name.trim().toUpperCase() === MYL ? '' : '<span class="gtag my" title="У списку «' + MYL + '» (мої контрагенти)">' + MYL + '</span>'; }
  function grpOf(k) { for (var i = 0; i < P.groups.length; i++) if (P.groups[i].members.indexOf(k) >= 0) return P.groups[i]; return null; }
  function grpById(id) { return P.groups.filter(function (g) { return g.id === id; })[0] || null; }
  function kName(k) { return NAMES[k] || P.gnames[k] || (P.my.filter(function (m) { return m.k === k; })[0] || {}).n || k.replace(/^[en]:/, ''); }
  function edr(k) { return k.indexOf('e:') === 0 ? k.slice(2) : ''; }
  // фільтр «Учасник»: 'my' — усі мої, 'g:<id>' — група, інакше — один контрагент
  function ptKeys(spec) {
    var o = {};
    if (!spec) return o;
    if (spec === 'my') P.my.forEach(function (m) { o[m.k] = 1; });
    else if (spec.indexOf('g:') === 0) { var g = grpById(spec.slice(2)); if (g) g.members.forEach(function (k) { o[k] = 1; }); }
    else o[spec] = 1;
    return o;
  }
  var PTC = { s: null, v: 0, k: {} };
  function ptCached(spec) { if (PTC.s !== spec || PTC.v !== GV) PTC = { s: spec, v: GV, k: ptKeys(spec) }; return PTC.k; }
  function ptName(spec) {
    if (spec === 'my') return MYL + ' (усі мої)';
    if (spec.indexOf('g:') === 0) { var g = grpById(spec.slice(2)); return g ? g.name : 'група'; }
    return orgShort(kName(spec));
  }
  // Назви учасників у ProZorro пишуть по-різному: «ТОВ …» і «ТОВАРИСТВО З ОБМЕЖЕНОЮ ВІДПОВІДАЛЬНІСТЮ …», ФОП без «ФОП», «і» чи «и»
  function looseName(s) {
    var t = F.norm(s).replace(/товариство з обмеженою відповідальністю|фізична особа\s*-?\s*підприємець|приватне підприємство/g, ' ')
      .replace(/[^a-z0-9а-яіїєґ]+/g, ' ').replace(/[іїй]/g, 'и').replace(/є/g, 'е').replace(/ґ/g, 'г');
    return t.split(' ').filter(function (w) { return w && !{ 'тов': 1, 'фоп': 1, 'пп': 1, 'тзов': 1, 'дп': 1 }[w]; }).join(' ');
  }
  function groupsChanged() { GV++; P.gdirty = 1; saveP(); clearTimeout(gsT); gsT = setTimeout(gsPush, 700); }

  // ---------- спільні групи: одна версія для всіх співробітників ----------
  // Список «моїх» і групи зберігаються в Google-таблиці через той самий скрипт (аркуш «Групи»).
  // P.gsv — версія з таблиці, від якої пішли зміни на цьому комп’ютері; P.gdirty — є зміни, ще не збережені в таблиці.
  // Якщо скрипт старий або таблиця недоступна, групи працюють лише на цьому комп’ютері, як раніше.
  var GS = { st: '', busy: false, t: 0 }, gsT = null;   // st: '' — ще не перевіряли, ok, old — старий скрипт, err — не відповідає
  function gsUrl() { var u = F.S.url ? F.normUrl(F.S.url) : ''; return u && F.validUrl(u) ? u : ''; }
  function gsData() {
    var names = {};
    P.my.forEach(function (m) { names[m.k] = m.n || kName(m.k); });
    P.groups.forEach(function (g) { g.members.forEach(function (k) { if (!names[k]) names[k] = kName(k); }); });
    return { my: P.my, groups: P.groups, names: names };
  }
  // Додати до наявних групи й контрагентів з іншого набору, нічого не стираючи (відновлення з копії, перше підключення)
  function mergeGroupsFrom(d) {
    (d.my || []).forEach(function (m) { if (m && m.k && !isMy(m.k)) P.my.push({ k: m.k, n: m.n || '' }); });
    (d.groups || []).forEach(function (g) {
      if (!g || !g.id || grpById(g.id)) return;
      var ng = { id: g.id, name: g.name || 'Група', main: '', members: [] }; P.groups.push(ng);
      (g.members || []).forEach(function (k) { if (k && !grpOf(k)) ng.members.push(k); });
      ng.main = ng.members.indexOf(g.main) >= 0 ? g.main : ng.members[0] || '';
    });
    if (d.names) Object.keys(d.names).forEach(function (k) { if (!P.gnames[k]) P.gnames[k] = d.names[k]; });
  }
  function gsAdopt(j, merge) {
    var d = j.data || {}, mine = merge ? { my: P.my, groups: P.groups, names: P.gnames } : null;
    P.my = (d.my || []).filter(function (m) { return m && m.k; }).map(function (m) { return { k: m.k, n: m.n || '' }; });
    P.groups = (d.groups || []).filter(function (g) { return g && g.id; }).map(function (g) { return { id: g.id, name: g.name || 'Група', main: g.main || '', members: (g.members || []).slice() }; });
    P.gnames = Object.assign({}, d.names || {});
    P.gsv = j.v || 0; P.gdirty = 0;
    if (mine) { var n0 = JSON.stringify([P.my, P.groups]); mergeGroupsFrom(mine); if (JSON.stringify([P.my, P.groups]) !== n0) P.gdirty = 1; }
    P.emPick = P.emPick.filter(function (k) { return isMy(k) || grpOf(k); });
    if (P.emG && !grpById(P.emG)) P.emG = '';
    if (FL.pt && FL.pt.indexOf('g:') === 0 && !grpById(FL.pt.slice(2))) FL.pt = '';
    GV++; saveP(); rebuild(); render(); if (UI.stack && UI.stack.length) renderDrawer();
    if (P.gdirty) gsPush();
  }
  function gsJson(r) { return r.json(); }
  function gsPull() {
    var u = gsUrl(); if (!u || GS.busy || GS.st === 'old') return;
    GS.busy = true;
    F.fetch(u + '?action=groups' + F.authQ(), { redirect: 'follow', cache: 'no-store' }).then(gsJson).then(function (j) {
      GS.busy = false;
      if (!j || j.app !== 'medtender') throw new Error('x');
      if (/^AUTH_/.test(j.error || '')) { GS.st = 'err'; gsShow(); return; }   // вхід покаже основне оновлення
      if (j.action !== 'groups') { GS.st = 'old'; gsShow(); return; }   // скрипт ще без спільних груп
      GS.st = 'ok'; GS.t = Date.now();
      if (P.gsv == null) {                       // цей комп’ютер підключається вперше: його групи додаються до спільних
        if (!j.v) { P.gsv = 0; P.gdirty = 1; saveP(); gsPush(); } else gsAdopt(j, true);
        return;
      }
      if ((j.v || 0) !== P.gsv) {
        var lost = P.gdirty; gsAdopt(j);
        if (lost) toast('Групи щойно змінив інший співробітник — показано його версію. Повторіть, будь ласка, свою останню зміну.');
        return;
      }
      if (P.gdirty) gsPush(); else gsShow();
    }).catch(function () { GS.busy = false; GS.st = 'err'; gsShow(); });
  }
  function gsPush() {
    var u = gsUrl(); if (!u || GS.st === 'old') { gsShow(); return; }
    if (GS.busy) { clearTimeout(gsT); gsT = setTimeout(gsPush, 1500); return; }
    if (P.gsv == null) { gsPull(); return; }    // спершу дізнатися, що вже є в таблиці
    GS.busy = true; GS.saving = true; gsShow();
    F.fetch(u, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'saveGroups', base: P.gsv || 0, data: gsData(), idt: F.authTok() }) })
      .then(gsJson).then(function (j) {
        GS.busy = false; GS.saving = false;
        if (j && j.ok && j.v) { P.gsv = j.v; P.gdirty = 0; GS.st = 'ok'; GS.t = Date.now(); saveP(); gsShow(); return; }
        if (j && j.error === 'CONFLICT') { gsAdopt(j); toast('Групи щойно змінив інший співробітник — показано його версію. Повторіть, будь ласка, свою останню зміну.'); return; }
        throw new Error('x');
      }).catch(function () { GS.busy = false; GS.saving = false; GS.st = 'err'; gsShow(); });
  }
  function gsMaybe() { if (Date.now() - GS.t > 60000) gsPull(); teamPull(); }
  function gsBadge() {
    var t, c;
    if (!gsUrl()) { t = 'Лише на цьому комп’ютері'; c = 'loc'; }
    else if (GS.saving) { t = 'Зберігаю в Google-таблицю…'; c = 'busy'; }
    else if (GS.st === 'old') { t = TEAM.admin ? 'Лише на цьому комп’ютері: оновіть код Google-скрипта, щоб групи бачили всі' : 'Лише на цьому комп’ютері'; c = 'loc'; }
    else if (GS.st === 'err') { t = P.gdirty ? 'Немає зв’язку з Google-таблицею — зміни збережуться пізніше' : 'Немає зв’язку з Google-таблицею'; c = 'err'; }
    else if (GS.st === 'ok') { t = P.gdirty ? 'Зберігаю…' : 'Спільні для всіх співробітників · оновлено ' + new Date(GS.t).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' }); c = P.gdirty ? 'busy' : 'ok'; }
    else { t = 'Перевіряю Google-таблицю…'; c = 'busy'; }
    return '<span class="gsb ' + c + '" id="gsb" title="Групи й список «' + MYL + '» зберігаються в Google-таблиці (аркуш «Групи»), тож у всіх співробітників однакові">' + esc(t) + '</span>';
  }
  function gsShow() { var el = document.getElementById('gsb'); if (el) el.outerHTML = gsBadge(); }

  // ---------- менеджери клінік: хто відповідальний за замовника (спільне, аркуші «Менеджери» й «Закріплення клінік») ----------
  var TEAM = { st: '', managers: [], assign: {}, t: 0, busy: false };   // st: '' — ще не питали, ok, old — скрипт без цієї функції, err
  // Права (Адмін / План) запам'ятовуємо для цієї пошти, щоб вкладки з'являлись одразу, а не після відповіді скрипта.
  // Це лише показ вкладок: дані все одно віддає тільки скрипт і лише тим, кому дозволено; відповідь скрипта оновлює права.
  var RKEY = 'medtender-rights';
  function rightsMail() { try { return String(F.authState().email || '').toLowerCase(); } catch (e) { return ''; } }
  try { var rr = JSON.parse(localStorage.getItem(RKEY) || '{}'); if (rr.e === rightsMail()) { TEAM.admin = !!rr.a; TEAM.plan = !!rr.p; } } catch (e) { /* порожньо */ }
  function teamPull(force) {
    var u = gsUrl(); if (!u || TEAM.busy || TEAM.st === 'old') return;
    if (!force && Date.now() - TEAM.t < 60000) return;
    TEAM.busy = true;
    F.fetch(u + '?action=team&limit=1' + F.authQ(), { redirect: 'follow', cache: 'no-store' }).then(gsJson).then(function (j) {
      TEAM.busy = false;
      if (!j || j.app !== 'medtender') throw new Error('x');
      if (/^AUTH_/.test(j.error || '')) { TEAM.st = 'err'; return; }
      if (j.action !== 'team') { TEAM.st = 'old'; teamShow(); return; }
      teamAdopt(j);
    }).catch(function () { TEAM.busy = false; if (TEAM.st !== 'ok') TEAM.st = 'err'; teamShow(); });
  }
  function teamAdopt(j) { var wasA = TEAM.admin; TEAM.st = 'ok'; TEAM.t = Date.now(); TEAM.managers = j.managers || []; TEAM.assign = j.assign || {}; TEAM.admin = !!j.admin; TEAM.plan = !!j.plan; TEAM.role = j.role || ''; TEAM.name = j.name || ''; TEAM.pos = j.pos || ''; TEAM.staff = j.staff || []; try { localStorage.setItem(RKEY, JSON.stringify({ e: rightsMail(), a: TEAM.admin, p: TEAM.plan })); } catch (e) { /* немає місця */ } if (!TEAM.admin && UI.view === 'admin') UI.view = 'over'; if (!TEAM.plan && UI.view === 'plan') UI.view = 'over'; if (!TEAM.admin && UI.view === 'proj') UI.view = 'over'; if (!TEAM.admin && UI.view === 'pmk') UI.view = 'over'; var rmCh = Array.isArray(j.rm) && JSON.stringify(j.rm) !== JSON.stringify(F.S.rm || []); if (rmCh) F.setRm(j.rm); teamShow(); if (rmCh) render(); if (TEAM.admin && !wasA && UI.view === 'admin') render(); }
  // ---------- Адмін: хто користується сайтом (лише для пошт з AUTH_ADMINS у скрипті) ----------
  var ADM = { st: '', users: [], journal: [], domains: [], t: 0, busy: false, err: '' };   // st: '' — ще не питали, ok, no — не адмін, old — старий скрипт, err
  function admPull(force) {
    var u = gsUrl(); if (!u || ADM.busy || !TEAM.admin) return;
    if (!force && Date.now() - ADM.t < 60000) return;
    ADM.busy = true; ADM.err = '';
    F.authReady().then(function () { return F.fetch(u + '?action=users&limit=1' + F.authQ(), { redirect: 'follow', cache: 'no-store' }); }).then(gsJson).then(function (j) {
      ADM.busy = false; admAdopt(j);
    }).catch(function () { ADM.busy = false; ADM.st = ADM.st === 'ok' ? 'ok' : 'err'; ADM.err = 'Не вдалося отримати дані. Перевірте інтернет і спробуйте ще раз.'; if (UI.view === 'admin') render(); });
  }
  function admAdopt(j) {
    if (!j || j.app !== 'medtender') throw new Error('x');
    if (/^AUTH_/.test(j.error || '')) { ADM.st = 'err'; ADM.err = j.message || 'Потрібно увійти ще раз.'; F.authOut && j.error === 'AUTH_REQUIRED' && render(); }
    else if (j.error === 'NOT_ADMIN') { ADM.st = 'no'; TEAM.admin = false; teamShow(); }
    else if (j.error) { ADM.err = j.message || j.error; toast(ADM.err); }
    else if (j.action !== 'users') ADM.st = 'old';
    else { ADM.st = 'ok'; ADM.t = Date.now(); ADM.users = j.users || []; ADM.journal = j.journal || []; ADM.domains = j.domains || []; ADM.me = j.me || ''; }
    if (UI.view === 'admin') render();
  }
  function admAccess(email, on, act) {
    var u = gsUrl(); if (!u || ADM.busy) return;
    ADM.busy = true; if (UI.view === 'admin') render();
    F.authReady().then(function () { return F.fetch(u + '?action=' + (act || 'access') + '&limit=1&email=' + encodeURIComponent(email) + '&on=' + (on ? 1 : 0) + F.authQ(), { redirect: 'follow', cache: 'no-store' }); }).then(gsJson).then(function (j) {
      ADM.busy = false;
      if (j && j.ok) toast(act ? (on ? 'План відкрито для ' + email + '. Людина побачить вкладку після оновлення сторінки.' : 'План закрито для ' + email + '.') : on ? 'Доступ надано: ' + email + '. Людина може увійти через Google.' : 'Доступ прибрано: ' + email + '.');
      admAdopt(j);
    }).catch(function () { ADM.busy = false; toast('Не вдалося змінити доступ. Спробуйте ще раз.'); if (UI.view === 'admin') render(); });
  }
  function admWhen(t) { if (!t) return '—'; var d = new Date(t); return d.toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' }); }
  function admName(u) { return u.name || mgrName(u.email) !== u.email && mgrName(u.email) || ''; }
  // «Відхилити» в списку спроб без доступу: пам'ятаємо кількість спроб; нова спроба знову показує людину
  function admDenied(u) { return !u.allowed && u.denied > ((P.admHide || {})[u.email] || 0); }
  function adminView() {
    var h = '<div class="bar"><h1>Адмін</h1><span class="faint" style="font-size:12.5px">Хто користується сайтом. Цю вкладку бачать лише адміністратори.</span><span class="grow"></span>' +
      (TEAM.admin && F.S.url ? '<button class="f" data-act="invite" title="Посилання для версії на комп’ютері: адреса скрипта підставляється сама. Надішліть його співробітнику, якому дали доступ">Посилання: комп’ютер</button>' +
        '<button class="f" data-act="invite" data-mob="1" title="Посилання для додатка на телефоні: адреса скрипта підставляється сама">Посилання: телефон</button>' : '') +
      '<button class="f" data-act="admrefresh"' + (ADM.busy ? ' disabled' : '') + '>' + (ADM.busy ? 'Оновлюю…' : 'Оновити') + '</button></div>';
    if (!TEAM.admin) return h + '<section class="card mb"><p class="empty">Ця вкладка доступна лише адміністратору.</p></section>';
    if (ADM.st === 'old') return h + '<section class="card mb"><p class="empty">Скрипт на сервері ще старий. Оновіть файл auth у Apps Script і зробіть нове розгортання.</p></section>';
    if (ADM.st !== 'ok') { admPull(); return h + '<section class="card mb"><p class="empty">' + (ADM.err ? esc(ADM.err) : 'Завантажую список користувачів…') + '</p></section>'; }
    var now = Date.now(), t0 = sod(now), U = ADM.users, J = ADM.journal;
    var act = function (d) { return U.filter(function (u) { return u.allowed && u.last >= d; }).length; };
    var allowed = U.filter(function (u) { return u.allowed; }), denied = U.filter(admDenied);
    var never = allowed.filter(function (u) { return !u.last; }).length;
    // активність по днях: скільки різних людей заходило
    var days = []; for (var i = 29; i >= 0; i--) days.push({ t: t0 - i * DAY, who: {} });
    J.forEach(function (j) { if (j.ev === 'відмова') return; var k = Math.floor((j.at - (t0 - 29 * DAY)) / DAY); if (k >= 0 && k < 30) days[k].who[j.email] = 1; });
    var mx = Math.max.apply(null, days.map(function (d) { return Object.keys(d.who).length; }).concat([1]));
    h += '<div class="adk rise">' +
      '<div class="card adt"><span class="l">Мають доступ</span><b class="num">' + allowed.length + '</b><span class="s">' + (ADM.domains.length ? 'і весь домен ' + esc(ADM.domains.join(', ')) : never ? never + ' ще не входили' : 'усі вже входили') + '</span></div>' +
      '<div class="card adt"><span class="l">Сьогодні</span><b class="num">' + act(t0) + '</b><span class="s">' + plural(act(t0), 'людина заходила', 'людини заходили', 'людей заходило') + '</span></div>' +
      '<div class="card adt"><span class="l">За 7 днів</span><b class="num">' + act(t0 - 6 * DAY) + '</b><span class="s">активних користувачів</span></div>' +
      '<div class="card adt"><span class="l">За 30 днів</span><b class="num">' + act(t0 - 29 * DAY) + '</b><span class="s">активних користувачів</span></div>' +
      '<div class="card adt' + (denied.length ? ' warn' : '') + '"><span class="l">Без доступу</span><b class="num">' + denied.length + '</b><span class="s">намагались увійти</span></div></div>';
    h += '<section class="card mb rise" style="animation-delay:.04s"><div class="mb-h"><h2>Активність · 30 днів</h2><span class="faint sm">скільки різних людей заходило щодня</span></div><div class="adbars">' +
      days.map(function (d, i) { var n = Object.keys(d.who).length, dt = new Date(d.t), we = dt.getDay() === 0 || dt.getDay() === 6;
        return '<span class="adb' + (we ? ' we' : '') + (i === 29 ? ' td' : '') + '" title="' + esc(dt.toLocaleDateString('uk-UA', { weekday: 'short', day: 'numeric', month: 'long' }) + ': ' + n + ' ' + plural(n, 'людина', 'людини', 'людей')) + '"><i style="height:' + (n ? Math.max(6, n / mx * 100) : 2).toFixed(0) + '%"></i>' + (i % 7 === 2 || i === 29 ? '<small>' + dt.getDate() + '.' + String(dt.getMonth() + 1).padStart(2, '0') + '</small>' : '') + '</span>';
      }).join('') + '</div></section>';
    // користувачі
    var sel = UI.admU || '';
    allowed.sort(function (a, b) { return (b.last || 0) - (a.last || 0) || a.email.localeCompare(b.email); });
    function row(u) {
      var nm = admName(u), role = (u.admin ? '<span class="tag adm">адмін</span>' : '') + (u.role ? '<span class="tag">' + esc(u.role) + '</span>' : '') + (TEAM.managers.some(function (m) { return m.email === u.email; }) ? '<span class="tag">менеджер</span>' : '');
      var fresh = u.last && now - u.last < 15 * 60000;
      var acc = u.allowed ? (u.exact ? '<span class="ok">✓ є</span>' : '<span class="ok" title="Доступ дає домен, а не окрема пошта">✓ через домен</span>') : '<span class="no">✕ немає</span>';
      var btn = u.admin ? '' : u.allowed ? (u.exact ? '<button class="f sm" data-adm-off="' + esc(u.email) + '">Прибрати доступ</button>' : '') : '<button class="f sm on" data-adm-on="' + esc(u.email) + '">Дозволити</button>';
      return '<tr class="' + (sel === u.email ? 'on' : '') + '"><td><button class="adu" data-adm-u="' + esc(u.email) + '" title="Показати журнал цієї людини"><span class="av' + (fresh ? ' live' : '') + '">' + esc((nm || u.email).split(/[\s.@]+/).filter(Boolean).slice(0, 2).map(function (s) { return s.charAt(0).toUpperCase(); }).join('')) + '</span><span><b>' + esc(nm || u.email) + '</b>' + (nm ? '<small>' + esc(u.email) + '</small>' : '') + '</span></button></td>' +
        '<td>' + role + '</td><td>' + (u.last ? '<b>' + esc(fresh ? 'зараз на сайті' : ago(u.last)) + '</b><small>' + esc(admWhen(u.last)) + '</small>' : '<span class="faint">ще не входили</span>') + '</td>' +
        '<td class="num">' + (u.visits || '—') + '</td><td>' + esc(u.dev || '—') + '</td><td>' + (u.first ? esc(dfull(u.first)) : '—') + '</td><td>' + acc + '</td><td>' + (u.admin ? '<span class="ok" title="Адміністратори бачать План завжди">✓ адмін</span>' : u.allowed ? '<button class="f sm' + (u.plan ? ' on' : '') + '" data-adm-plan="' + esc(u.email) + '" data-plon="' + (u.plan ? 0 : 1) + '" title="' + (u.plan ? 'Закрити вкладку «План»' : 'Відкрити вкладку «План»') + '">' + (u.plan ? '✓ відкрито' : 'Відкрити') + '</button>' : '') + '</td><td class="r">' + btn + '</td></tr>';
    }
    var th = '<thead><tr><th>Користувач</th><th>Роль</th><th>Останній візит</th><th>Візитів</th><th>Пристрій</th><th>Перший вхід</th><th>Доступ</th><th title="Вкладка «План»: звіт продажів">План</th><th></th></tr></thead>';
    h += '<section class="card mb rise" style="animation-delay:.08s"><div class="mb-h"><h2>Користувачі<span>' + allowed.length + '</span></h2>' +
      '<form class="adadd" data-adm-form><input id="admmail" type="email" placeholder="пошта@приклад.com або @домен.ua" autocomplete="off" aria-label="Пошта для доступу"><button class="f on" type="submit"' + (ADM.busy ? ' disabled' : '') + '>Надати доступ</button></form></div>' +
      '<div style="overflow:auto"><table class="adtbl">' + th + '<tbody>' + allowed.map(row).join('') + '</tbody></table></div>' +
      '<p class="note">Візит — це вхід або повернення на сайт після перерви понад 30 хвилин. Доступ через домен (наприклад, @firma.ua) прибирається лише в налаштуваннях скрипта.</p></section>';
    if (denied.length) h += '<section class="card mb rise" style="animation-delay:.1s"><div class="mb-h"><h2>Намагались увійти без доступу<span>' + denied.length + '</span></h2><span class="faint sm">якщо це ваш співробітник — «Дозволити», якщо ні — «Відхилити»</span></div>' +
      '<div style="overflow:auto"><table class="adtbl"><thead><tr><th>Пошта</th><th>Остання спроба</th><th>Спроб</th><th></th></tr></thead><tbody>' +
      denied.sort(function (a, b) { return (b.first || 0) - (a.first || 0); }).map(function (u) {
        var lj = J.filter(function (j) { return j.email === u.email; })[0];
        return '<tr><td><b>' + esc(u.email) + '</b></td><td>' + esc(lj ? admWhen(lj.at) : u.first ? dfull(u.first) : '—') + '</td><td class="num">' + u.denied + '</td><td class="r"><button class="f sm on" data-adm-on="' + esc(u.email) + '">Дозволити</button> <button class="f sm" data-adm-hide="' + esc(u.email) + '" title="Не давати доступ і прибрати зі списку. Якщо людина спробує увійти знову, вона з’явиться тут ще раз">Відхилити</button></td></tr>';
      }).join('') + '</tbody></table></div></section>';
    // журнал
    var JL = sel ? J.filter(function (j) { return j.email === sel; }) : J, names = {};
    U.forEach(function (u) { names[u.email] = admName(u); });
    h += '<section class="card mb rise" style="animation-delay:.12s"><div class="mb-h"><h2>Журнал' + (sel ? ' · ' + esc(names[sel] || sel) : '') + '<span>' + JL.length + '</span></h2>' + (sel ? '<button class="lnk sm" data-adm-u="">Показати всіх</button>' : '<span class="faint sm">натисніть на людину в таблиці, щоб побачити лише її</span>') + '</div>' +
      (JL.length ? '<div class="adj">' + JL.slice(0, 150).map(function (j) {
        return '<div class="adj-i"><span class="adj-t">' + esc(admWhen(j.at)) + '</span><span class="adj-e e-' + (j.ev === 'вхід' ? 'in' : j.ev === 'відмова' ? 'no' : 'v') + '">' + esc(j.ev) + '</span><span class="adj-w">' + esc(names[j.email] || j.email) + (names[j.email] ? ' <small>' + esc(j.email) + '</small>' : '') + '</span><span class="adj-d">' + esc(j.dev || '') + '</span></div>';
      }).join('') + (JL.length > 150 ? '<p class="note">Показано останні 150. Увесь журнал — в аркуші «Журнал відвідувань» Google-таблиці.</p>' : '') + '</div>' : '<p class="empty">Подій поки немає.</p>') + '</section>';
    return h;
  }

  function teamShow() {
    if (sideEl && mainEl && app.contains(sideEl)) sideEl.innerHTML = sidebar();
    if ((UI.view === 'my' || UI.view === 'sleep') && mainEl && !document.querySelector('.mgrsel:focus')) render();
    var top = UI.stack[UI.stack.length - 1]; if (top && (top.k === 'org' || top.k === 't')) renderDrawer();
  }
  function teamSet(key, name, email) {
    var u = gsUrl(); if (!u) return;
    var was = TEAM.assign[key];
    if (email) TEAM.assign[key] = { m: email, n: name, at: Date.now(), by: F.authState().email || '' }; else delete TEAM.assign[key];
    teamShow();
    function undo() { if (was) TEAM.assign[key] = was; else delete TEAM.assign[key]; teamShow(); }
    function post() {   // для скрипта, який ще не вміє зберігати через GET
      return F.fetch(u + '?action=saveTeam' + F.authQ(), { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'saveTeam', org: key, name: name, m: email, idt: F.authTok() }) }).then(gsJson)
        .then(function (j) { if (j && /^AUTH/.test(j.error || '') && F.authTok()) throw new Error('у Google-скрипті старий файл auth — оновіть його з репозиторію (server/auth.gs) і розгорніть нову версію'); return j; });
    }
    // спершу оновлюємо вхід (годинний токен Google міг минути), потім зберігаємо звичайним GET-запитом:
    // POST до Google-скрипта може загубити вміст, коли в браузері кілька Google-акаунтів
    (F.authReady ? F.authReady() : Promise.resolve()).then(function () {
      if (F.authState().need && !F.authTok()) { var er = new Error('AUTH'); er.auth = 'AUTH'; throw er; }
      return F.fetch(u + '?action=saveTeam&limit=1&org=' + encodeURIComponent(key) + '&name=' + encodeURIComponent(String(name || '').slice(0, 200)) + '&m=' + encodeURIComponent(email || '') + F.authQ(), { redirect: 'follow', cache: 'no-store' }).then(gsJson)
        .then(function (j) { return j && j.app === 'medtender' && !j.error && j.action !== 'team' ? post() : j; });
    }).then(function (j) {
      if (j && /^AUTH/.test(j.error || '')) { var er = new Error(j.message || ''); er.auth = j.error; throw er; }
      if (!j || !j.ok || j.action !== 'team') throw new Error(j && j.message || '');
      teamAdopt(j); toast(email ? 'Закріплено за: ' + mgrName(email) : 'Менеджера знято');
    }).catch(function (e) {
      undo();
      if (e && e.auth) { UI.auth = e.auth === 'AUTH_DENIED' ? 'AUTH_DENIED' : 'AUTH'; UI.err = e.message && e.message !== 'AUTH' ? e.message : 'Вхід застарів — увійдіть через Google ще раз, і зміна збережеться наступного разу.'; render(); return; }
      toast('Не вдалося зберегти менеджера' + (e && e.message ? ': ' + e.message : '. Перевірте зв’язок і спробуйте ще раз.'));
    });
  }
  function mgrName(email) { var m = TEAM.managers.filter(function (x) { return x.email === email; })[0]; return m ? m.name : email; }
  function meMgr() { var e = String(F.authState().email || '').toLowerCase(); return e ? TEAM.managers.filter(function (m) { return m.email === e; })[0] || null : null; }
  // Поле «Менеджер» у досьє замовника
  function teamRow(key, name) {
    if (!gsUrl()) return '';
    var lab = '<span class="faint">Менеджер:</span>';
    if (TEAM.st === 'old') return '<div class="ds-grp ds-mgr">' + lab + '<span class="faint sm">' + (TEAM.admin ? 'щоб призначати менеджерів, оновіть файл auth у Google-скрипті' : 'поки недоступно') + '</span></div>';
    if (TEAM.st !== 'ok') return '<div class="ds-grp ds-mgr">' + lab + '<span class="faint sm">' + (TEAM.st === 'err' ? 'немає зв’язку з Google-таблицею' : 'завантажую…') + '</span></div>';
    var a = TEAM.assign[key], cur = a ? a.m : '', opts = TEAM.managers.slice();
    if (!opts.length) return '<div class="ds-grp ds-mgr">' + lab + '<span class="faint sm">список порожній — впишіть менеджерів в аркуш «Менеджери» таблиці «Медтендери»</span></div>';
    if (cur && !opts.some(function (m) { return m.email === cur; })) opts.push({ email: cur, name: cur });
    return '<div class="ds-grp ds-mgr">' + lab + '<select class="f mgrsel' + (cur ? ' on' : '') + '" data-mgr="' + esc(key) + '" data-mgrn="' + esc(name) + '"><option value="">— не призначено —</option>' +
      opts.map(function (m) { return '<option value="' + esc(m.email) + '"' + (m.email === cur ? ' selected' : '') + '>' + esc(m.name) + '</option>'; }).join('') + '</select>' +
      (a && a.at ? '<span class="faint sm">призначено ' + dfull(a.at) + '</span>' : '') + '</div>';
  }
  function newGid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  function addToGroup(id, k) {
    var g = grpById(id); if (!g || !k) return;
    var old = grpOf(k); if (old === g) return;
    if (old) removeFromGroup(old.id, k);
    g.members.push(k); if (!g.main) g.main = k; groupsChanged();
  }
  function removeFromGroup(id, k) {
    var g = grpById(id); if (!g) return;
    g.members = g.members.filter(function (m) { return m !== k; });
    if (g.main === k) g.main = g.members[0] || ''; groupsChanged();
  }
  // пошук контрагента в базі за назвою або ЄДРПОУ (для груп і фільтра)
  var PCNT = null;
  function partCounts() {
    if (PCNT && PCNT.d === D) return PCNT.c;
    var c = {}; D.forEach(function (x) { x.pk.forEach(function (k) { c[k] = (c[k] || 0) + 1; }); }); PCNT = { d: D, c: c }; return c;
  }
  function findK(q, n) {
    q = F.norm(q || '').trim(); if (q.length < 2) return [];
    var digits = q.replace(/\D/g, ''), c = partCounts(), lq = looseName(q), out = [];
    Object.keys(NAMES).forEach(function (k) {
      var nm = NAMES[k];
      if ((digits.length >= 4 && edr(k).indexOf(digits) >= 0) || F.norm(nm).indexOf(q) >= 0 || (lq && looseName(nm).indexOf(lq) >= 0)) out.push(k);
    });
    return out.sort(function (a, b) { return (c[b] || 0) - (c[a] || 0); }).slice(0, n || 8);
  }
  // статистика групи як одного учасника: кожен тендер рахується один раз
  function groupStat(g, L) {
    var m = {}; g.members.forEach(function (k) { m[k] = 1; });
    var s = { key: 'g:' + g.id, g: g, name: g.name, sum: 0, wins: 0, won: 0, part: 0, partK: 0, winK: 0, cats: {}, regs: {}, orgs: {}, w: [] };
    L.forEach(function (x) {
      var inP = x.pk.some(function (k) { return m[k]; }); if (!inP) return;
      var ws = x.wins.filter(function (w) { return m[w.k]; });
      s.part++; if (ws.length) s.won++;
      if (x.ppl.length && x.g === 'done') { s.partK++; if (ws.length) s.winK++; }
      ws.forEach(function (w) { s.sum += w.a; s.wins++; s.w.push(w); s.cats[x.main] = (s.cats[x.main] || 0) + (w.a || 1); if (x.rid) s.regs[x.rid] = 1; s.orgs[x.okey] = 1; });
    });
    return s;
  }
  function gtag(k) { var g = grpOf(k); return g ? '<span class="gtag' + (g.main === k ? ' main' : '') + '" title="' + (g.main === k ? 'Основний у групі' : 'Пов’язаний у групі') + ' «' + esc(g.name) + '»">' + (g.main === k ? '★ ' : '') + esc(cut(g.name, 22)) + '</span>' : ''; }
  // довільний перелік тендерів у боковій панелі
  var TLS = {}, TLN = 0;
  function openTL(title, ids, a, b) { var id = 'tl' + (++TLN); TLS[id] = { title: title, ids: ids, a: a || null, b: b || null }; openD('tl', id); }
  function tlCard(id) {
    var T = TLS[id]; if (!T) return '<div class="nodata">Перелік уже недоступний</div>';
    var L = T.ids.map(function (i) { return BYID[i]; }).filter(Boolean).sort(function (a, b) { return b.pub - a.pub; });
    var mk = T.a || {};
    return '<div class="ds-h"><div><h2>' + esc(T.title) + '</h2><div class="m">' + tn(L.length) + ' · за поточними фільтрами сторінки</div></div></div>' + sec('Тендери', L.length) + mrows(L, function (o) {
      var our = o.wins.filter(function (w) { return mk[w.k]; })[0];
      if (our) return '<span class="tag win">' + esc(cut(orgShort(our.n), 22)) + '</span>';
      if (o.wins.length) return '<span class="tag">→ ' + esc(cut(orgShort(o.wins[0].n), 22)) + '</span>';
      return '<span class="tag">' + esc(F.statusName(o.st)) + '</span>';
    });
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
    L.forEach(function (x) { var k = Math.floor((x.pub - lo) / DAY / step); if (k >= 0 && k < n) out[k] += sval(x); });
    return out;
  }

  var MAP = null;
  // opt (необов’язково): val(v) — число для кольору, lab(v) — підпис на карті, tip(v) — рядки підказки
  function mountMap(host, opt) {
    opt = opt || {};
    var VAL = opt.val || function (v) { return v.sum; }, LAB = opt.lab || function (v) { return short(v.sum); };
    var TIP = opt.tip || function (v) { return '<span>' + money(v.sum) + '</span><span class="m">' + tn(v.count) + '</span>'; };
    var M = window.UA_MAP, vb = M.viewBox.split(' ').map(Number);
    var svg = d3.select(host).append('svg').attr('viewBox', M.viewBox).attr('class', 'uamap').attr('role', 'img').attr('aria-label', 'Карта України: сума тендерів за областями');
    function zk(b) { return Math.min(5, 0.55 / Math.max(b.width / vb[2], b.height / vb[3])); }
    var g = svg.append('g'), lab = g.append('g').attr('class', 'labels'), values = {}, cur = null;
    var paths = g.insert('g', '.labels').selectAll('path').data(M.locations).enter().append('path').attr('class', 'reg').attr('d', function (d) { return d.path; })
      .on('mousemove', function (ev, d) { var v = values[d.id]; showTip('<b>' + esc(REG_NAME[d.id]) + '</b>' + (v && VAL(v) ? TIP(v) : '<span class="m">Тендерів немає</span>') + '<span class="h">' + (cur === d.id ? 'Клік — показати всю Україну' : 'Клік — показати лише цю область') + '</span>', ev); })
      .on('mouseleave', hideTip)
      .on('click', function (ev, d) { hideTip(); var name = REG_NAME[d.id]; if (opt.click) { opt.click(d.id === 'crimea' ? 'АР Крим' : name); return; } FL.region = FL.region === name ? '' : (d.id === 'crimea' ? 'АР Крим' : name); changed(); });
    function zoom(id) {
      paths.classed('dim', function (d) { return id && d.id !== id; }).classed('sel', function (d) { return d.id === id; });
      var tr = 'translate(0,0) scale(1)';
      if (id) { var b = paths.filter(function (d) { return d.id === id; }).node().getBBox(); var k = zk(b); tr = 'translate(' + (vb[2] / 2 - k * (b.x + b.width / 2)) + ',' + (vb[3] / 2 - k * (b.y + b.height / 2)) + ') scale(' + k + ')'; }
      if (id === cur) return; cur = id;
      (calm() ? g : g.transition().duration(800).ease(d3.easeCubicInOut)).attr('transform', tr);
    }
    function update(vals, selName) {
      values = vals;
      var max = 0; Object.keys(vals).forEach(function (k) { if (VAL(vals[k]) > max) max = VAL(vals[k]); });
      paths.style('fill', function (d) { var v = vals[d.id]; if (!v || !VAL(v)) return 'var(--q0)'; return 'var(--q' + Math.min(6, 1 + Math.floor(Math.sqrt(VAL(v) / max) * 6)) + ')'; });
      var id = selName ? REG_ID[selName] : null;
      lab.selectAll('*').remove();
      var top = id ? [id] : Object.keys(vals).filter(function (k) { return k !== 'crimea'; }).sort(function (a, b) { return VAL(vals[b]) - VAL(vals[a]); }).slice(0, 4);
      top.forEach(function (rid) {
        var p = paths.filter(function (d) { return d.id === rid; }).node(); if (!p || !vals[rid]) return; var b = p.getBBox();
        var cx = b.x + b.width / 2, cy = b.y + b.height / 2, both = !id && top.indexOf('kyiv') >= 0 && top.indexOf('kyiv-city') >= 0;
        // Київ лежить усередині Київської області: коли підписані обидва, розводимо підписи вгору й униз, щоб не налазили
        if (rid === 'kyiv-city' && !id) { if (both) { cx += 20; cy -= 58; } else { cx += 40; cy -= 26; } }
        if (rid === 'kyiv' && both) cy += 46;
        var t = lab.append('g').attr('transform', 'translate(' + cx + ',' + cy + ')' + (id ? ' scale(' + (1.5 / zk(b)) + ')' : ''));
        t.append('text').attr('class', 'l1').attr('text-anchor', 'middle').attr('dy', -6).text(LAB(vals[rid]));
        t.append('text').attr('class', 'l2').attr('text-anchor', 'middle').attr('dy', 18).text(REG_NAME[rid].replace(' обл.', '').replace('м. ', ''));
      });
      zoom(id);
    }
    return { update: update, node: svg.node() };
  }

  // Топ співпраць: найбільші пари замовник → переможець (замість діаграми потоків)
  function sankey(host, L, w, h) {
    var m = {}, tot = 0, QS = !FL.sup && qSup();
    L.forEach(function (x) { x.wins.forEach(function (wn) { if (!wn.a) return; tot += wn.a; if (QS && !QS[supKey(wn)]) return;
      var k = x.okey + '|' + supKey(wn), p = m[k] || (m[k] = { org: x.org, okey: x.okey, sup: wn.n, skey: supKey(wn), sum: 0, ids: {}, cats: {} });
      p.sum += wn.a; p.ids[x.id] = 1; p.cats[x.main] = (p.cats[x.main] || 0) + wn.a; }); });
    var P2 = Object.keys(m).map(function (k) { var p = m[k]; p.n = Object.keys(p.ids).length; p.cat = Object.keys(p.cats).sort(function (a, b) { return p.cats[b] - p.cats[a]; })[0]; return p; }).sort(function (a, b) { return b.sum - a.sum; });
    if (!P2.length) { host.innerHTML = '<div class="nodata">У вибірці ще немає визначених переможців</div>'; return; }
    var big = !!host.closest('.pres-root'), wide = !!host.closest('.bigm'), top = P2.slice(0, wide ? 100 : 10), mx = top[0].sum;   // у розгорнутому вікні — до 100 пар з прокруткою
    host.innerHTML = '<div class="flows' + (big ? ' big' : '') + '">' + top.map(function (p) {
      var c = catColor(p.cat);
      return '<div class="fr2"><button class="o" data-open-org="' + esc(p.okey) + '" title="' + esc(p.org) + ' — досьє замовника">' + esc(orgShort(p.org)) + '</button>' +
        '<div class="v">' + short(p.sum) + ' ₴</div>' +
        '<div class="sl"><span class="ar">→</span><button class="s" data-open-sup="' + esc(p.skey) + '" title="' + esc(p.sup) + ' — досьє постачальника">' + esc(orgShort(p.sup)) + '</button></div>' +
        '<div class="mt"><span class="dot" style="--c:' + c + '"></span>' + esc(CAT[p.cat] ? CAT[p.cat].name : '') + ' · ' + tn(p.n) + '</div>' +
        '<div class="bar"><i style="width:' + Math.max(1.5, p.sum / mx * 100).toFixed(1) + '%;background:' + c + '"></i></div></div>';
    }).join('') + '<div class="ft"></div></div>';
    // лишаємо стільки рядків, скільки реально вміщається
    var fl = host.firstChild, ft = fl.querySelector('.ft'), rows = fl.querySelectorAll('.fr2'), k = rows.length;
    function foot() { var sh = top.slice(0, k).reduce(function (a, p) { return a + p.sum; }, 0); ft.textContent = (P2.length > k ? 'Ще ' + num(P2.length - k) + ' ' + plural(P2.length - k, 'пара', 'пари', 'пар') + ' · ' : '') + 'показані пари — ' + pct(sh / tot) + ' суми перемог'; }
    foot();
    if (!wide) while (k > 2 && fl.scrollHeight > host.clientHeight + 1) { rows[--k].remove(); foot(); }
  }


  // Бульбашки постачальників: нерухоме пакування (разом або за категоріями), наведення лише підсвічує
  var BUBN = 0;
  // суми перемог постачальника по категоріях (кожен тендер — за основною категорією)
  function catSplit(s) {
    var ks = Object.keys(s.cs || {}).filter(function (k) { return s.cs[k] > 0; }).sort(function (a, b) { return s.cs[b] - s.cs[a]; });
    if (!ks.length) return '';
    var rows = ks.slice(0, 6).map(function (k) { return '<span class="cs"><i style="--c:' + catColor(k) + '"></i>' + esc(CAT[k] ? CAT[k].name : k) + '<b>' + short(s.cs[k]) + ' ₴</b></span>'; }).join('');
    if (ks.length > 6) { var rest = ks.slice(6).reduce(function (a, k) { return a + s.cs[k]; }, 0); rows += '<span class="cs"><i></i>Ще ' + (ks.length - 6) + ' кат.<b>' + short(rest) + ' ₴</b></span>'; }
    return '<span class="csw">' + rows + '</span>';
  }
  // у великому вікні кола заповнюють увесь прямокутник, а не лише коло: нерухомо, розрахунок одразу
  function spreadFill(N, w, h) {
    var cx = w / 2, cy = h / 2, pad = 3.5, k = Math.sqrt(0.6 * w * h / (Math.PI * d3.sum(N, function (d) { return d.value; })));
    var R = d3.max(N, function (d) { return Math.hypot(d.x - cx, d.y - cy) + d.r; }) || 1;
    N.forEach(function (d) { d.x = cx + (d.x - cx) / R * (w / 2 - 8); d.y = cy + (d.y - cy) / R * (h / 2 - 8); d.r = Math.sqrt(d.value) * k; });
    var sim = d3.forceSimulation(N).stop().velocityDecay(.5)
      .force('x', d3.forceX(cx).strength(.012)).force('y', d3.forceY(cy).strength(.012 * w / h))
      .force('c', d3.forceCollide(function (d) { return d.r + pad; }).strength(1).iterations(4));
    for (var i = 0; i < 420; i++) { sim.tick(); N.forEach(function (d) { d.x = Math.max(d.r + 6, Math.min(w - d.r - 6, d.x)); d.y = Math.max(d.r + 6, Math.min(h - d.r - 10, d.y)); }); }
    N.forEach(function (d) { delete d.vx; delete d.vy; });
  }
  function bubbles(host, L, w, h) {
    w = Math.max(240, w || 0); h = Math.max(200, h || 0);   // у вузькому вікні d3.pack не вміщає відступи й падає
    d3.select(host).selectAll('svg,.nodata').remove();
    var QS = !FL.sup && qSup(), sup = suppliers(L).filter(function (s) { return s.sum > 0 && (!QS || QS[s.key]); }).slice(0, host.id === 'bub2' ? 110 : w > 500 ? 36 : 24);
    if (!sup.length) { host.insertAdjacentHTML('beforeend', '<div class="nodata">' + (QS ? 'У знайдених тендерах цей постачальник не перемагав' : 'Переможців у вибірці ще немає') + '</div>'); return; }
    var pres = !!host.closest('.pres-root'), grouped = !pres && !!P.bubGroup, tot = d3.sum(sup, function (s) { return s.sum; });
    var root = grouped
      ? d3.hierarchy({ children: d3.groups(sup, function (s) { return s.main; }).map(function (g) { return { c: g[0], children: g[1].map(function (s) { return { s: s }; }) }; }) })
      : d3.hierarchy({ children: sup.map(function (s) { return { s: s }; }) });
    root.sum(function (d) { return d.s ? d.s.sum : 0; }).sort(function (a, b) { return b.value - a.value; });
    d3.pack().size([w, h]).padding(function (d) { return grouped && d.depth === 1 ? 16 : grouped ? 12 : 6; })(root);
    if (host.id === 'bub2' && !grouped) spreadFill(root.leaves(), w, h);
    if (QS) {   // лише постачальник із пошуку: коло за його часткою, а не на весь блок
      var allS = d3.sum(suppliers(L), function (s) { return s.sum; }) || tot, f = Math.min(.42, Math.max(.2, Math.sqrt(tot / allS) * .42));
      root.descendants().forEach(function (d) { d.x = w / 2 + (d.x - w / 2) * f; d.y = h / 2 + (d.y - h / 2) * f; d.r *= f; });
    }
    var svg = d3.select(host).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).attr('class', 'bub st-drop' + (FL.sup && !pres ? ' has-sel' : ''));
    if (!calm()) svg.style('opacity', 0).transition().duration(350).style('opacity', 1);
    // краплі: прозоріша середина, насичений край, відблиск і м'яка тінь
    var uid = 'bb' + (++BUBN), defs = svg.append('defs'), GR = {};
    root.leaves().forEach(function (d) { var c = catColor(d.data.s.main); if (GR[c]) return; var id = uid + 'g' + Object.keys(GR).length; GR[c] = 'url(#' + id + ')';
      var gr = defs.append('radialGradient').attr('id', id).attr('cx', '50%').attr('cy', '58%').attr('r', '62%').attr('fx', '50%').attr('fy', '66%');
      [[0, 'color-mix(in srgb,' + c + ' 26%,#fff)'], [.55, 'color-mix(in srgb,' + c + ' 52%,#fff)'], [.86, c], [1, 'color-mix(in srgb,' + c + ' 78%,#000)']].forEach(function (x) { gr.append('stop').attr('offset', x[0]).style('stop-color', x[1]); }); });
    var hg = defs.append('linearGradient').attr('id', uid + 'hl').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1);
    hg.append('stop').attr('offset', 0).style('stop-color', '#fff').style('stop-opacity', .95); hg.append('stop').attr('offset', 1).style('stop-color', '#fff').style('stop-opacity', 0);
    defs.append('filter').attr('id', uid + 'sh').attr('x', '-100%').attr('y', '-100%').attr('width', '300%').attr('height', '320%')
      .append('feDropShadow').attr('dx', 0).attr('dy', 5).attr('stdDeviation', 7).attr('class', 'bsh');
    if (grouped) {
      var cg = root.children;
      svg.selectAll('circle.bgr').data(cg).enter().append('circle').attr('class', 'bgr').attr('cx', function (d) { return d.x; }).attr('cy', function (d) { return d.y; }).attr('r', function (d) { return d.r; }).style('--c', function (d) { return catColor(d.data.c); });
    }
    var g = svg.selectAll('g.bn').data(root.leaves()).enter().append('g').attr('class', function (d) { return 'bn' + (FL.sup === d.data.s.key ? ' sel' : ''); })
      .attr('transform', function (d) { return 'translate(' + d.x + ',' + d.y + ')'; }).style('--c', function (d) { return catColor(d.data.s.main); });
    g.append('circle').attr('class', 'ring').attr('r', function (d) { return d.r + 5; });
    g.append('circle').attr('class', 'ball').attr('r', function (d) { return d.r; }).attr('fill', function (d) { return GR[catColor(d.data.s.main)]; }).attr('filter', 'url(#' + uid + 'sh)');
    g.append('circle').attr('class', 'rim').attr('r', function (d) { return Math.max(0, d.r - 1); });
    {   // краплі: відблиск зверху й світла смужка знизу
      g.append('ellipse').attr('class', 'dhl').attr('cx', function (d) { return -d.r * .22; }).attr('cy', function (d) { return -d.r * .5; })
        .attr('rx', function (d) { return d.r * .46; }).attr('ry', function (d) { return d.r * .25; }).attr('transform', 'rotate(-18)').attr('fill', 'url(#' + uid + 'hl)');
      g.append('path').attr('class', 'dcs').attr('d', function (d) { var r = d.r; return 'M' + (-r * .55) + ',' + (r * .52) + ' Q0,' + (r * .9) + ' ' + (r * .55) + ',' + (r * .52) + ' Q0,' + (r * .74) + ' ' + (-r * .55) + ',' + (r * .52) + 'Z'; });
    }
    var nm = function (d) { return orgShort(d.data.s.name).replace(/^(ТОВ|ФОП|ПП|ДП)\s+/, ''); };
    g.filter(function (d) { return d.r > 23; }).each(function (d) {
      var fs = Math.max(9.5, Math.min(host.id === 'bub2' ? 21 : 15, d.r / 4.6)), two = d.r > 27, t = d3.select(this).append('text').attr('class', 'bl').attr('text-anchor', 'middle');
      t.append('tspan').attr('x', 0).attr('dy', two ? '-0.15em' : '0.35em').style('font-size', fs + 'px').text(cut(nm(d), Math.max(4, Math.floor(d.r * 1.55 / (fs * 0.62)))));
      if (two) t.append('tspan').attr('class', 'bs').attr('x', 0).attr('dy', '1.3em').style('font-size', (fs * 0.86) + 'px').text(short(d.data.s.sum) + ' ₴');
    });
    if (grouped) svg.selectAll('text.bgt').data(root.children.filter(function (d) { return d.r > 38; })).enter().append('text').attr('class', 'bgt').attr('text-anchor', 'middle')
      .attr('x', function (d) { return d.x; }).attr('y', function (d) { return d.y - d.r + 11; }).text(function (d) { return cut(CAT[d.data.c].name, Math.floor(d.r / 3.6)); });
    var card = host.closest('.card');
    function hl(key) {
      svg.classed('dim', !!key); g.classed('hot', function (d) { return d.data.s.key === key; });
      if (card) card.querySelectorAll('.sr').forEach(function (r) { r.classList.toggle('hl', !!key && r.dataset.openSup === key); });
    }
    g.on('mouseenter', function (ev, d) { hl(d.data.s.key); })
      .on('mousemove', function (ev, d) { var s = d.data.s; showTip('<b>' + esc(cut(orgShort(s.name), 60)) + '</b><span>' + money(s.sum) + ' · ' + pct(s.sum / tot) + ' суми</span><span class="m">' + s.wins + ' ' + plural(s.wins, 'перемога', 'перемоги', 'перемог') + ' · ' + Object.keys(s.regs).length + ' обл.</span>' + (grpOf(s.key) ? '<span class="m">Група «' + esc(grpOf(s.key).name) + '»' + (grpOf(s.key).main === s.key ? ' · основний' : '') + '</span>' : '') + catSplit(s) + '<span class="h">Клік — лише цей постачальник · Shift+клік — досьє</span>', ev); })
      .on('mouseleave', function () { hideTip(); hl(null); })
      .on('click', function (ev, d) { hideTip(); if (ev.shiftKey) return openD('sup', d.data.s.key); FL.sup = FL.sup === d.data.s.key ? '' : d.data.s.key; FL.supName = d.data.s.name; changed(); });
    host._bub = { regroup: function () { bubbles(host, L, w, h); } };
    if (!pres && card) card.querySelectorAll('.sr').forEach(function (r) { r.onmouseenter = function () { hl(r.dataset.openSup); }; r.onmouseleave = function () { hl(null); }; });
  }



  // ---------- інтерфейс ----------
  var ICON = {
    em: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2" width="12" height="12" rx="3.5"/><path d="M8 5v6M5 8h6" stroke-width="1.9"/></svg>',
    expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>',
    over: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2" width="5" height="5" rx="1.5"/><rect x="9" y="2" width="5" height="5" rx="1.5"/><rect x="2" y="9" width="5" height="5" rx="1.5"/><rect x="9" y="9" width="5" height="5" rx="1.5"/></svg>',
    cat: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M2 4.5A1.5 1.5 0 0 1 3.5 3h3l1.5 1.5h4.5A1.5 1.5 0 0 1 14 6v5.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.5z"/></svg>',
    list: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 4h10M3 8h10M3 12h6"/></svg>',
    star: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z"/></svg>',
    bell: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 11V7a4 4 0 0 1 8 0v4l1.2 1.5H2.8zM6.5 14a1.6 1.6 0 0 0 3 0"/></svg>',
    map: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 14s5-4.2 5-8A5 5 0 0 0 3 6c0 3.8 5 8 5 8z"/><circle cx="8" cy="6" r="1.6"/></svg>',
    x: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m4 4 8 8M12 4l-8 8"/></svg>',
    sup: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M1.5 5h8v6h-8zM9.5 7h3l2 2v2h-5"/><circle cx="4.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/></svg>',
    org: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 14V6l6-4 6 4v8M6 14v-4h4v4"/></svg>',
    comp: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="6" cy="6" r="3"/><circle cx="11" cy="10" r="3"/></svg>',
    price: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 12l4-4 3 3 5-6"/></svg>',
    sig: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 2l6 11H2L8 2zM8 7v3"/></svg>',
    proj: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="12" height="10.5" rx="1.5"/><path d="M5.5 3V1.8h5V3M2 7.5h12M6.5 7.5v1.5h3V7.5"/></svg>',
    pmk: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6.2 3.2 2.5h9.6L14 6.2M2 6.2h12M2 6.2a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0M3 8.3v5.2h10V8.3M6.5 13.5v-3h3v3"/></svg>',
    plan: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2.5 13.5h11M4 11V8M7 11V5M10 11V7M13 11V3"/></svg>',
    fc: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 8a6 6 0 1 0 2-4.5M2 2v3h3"/></svg>',
    down: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m3 4.5 3 3 3-3"/></svg>',
    sync: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M13.5 8A5.5 5.5 0 1 1 11.6 3.8M13.5 2v3h-3"/></svg>',
    moon: '<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M16 12.5A6.5 6.5 0 0 1 7.5 4a6.5 6.5 0 1 0 8.5 8.5Z"/></svg>',
    sun: '<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="10" cy="10" r="3.5"/><path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4"/></svg>',
    adm: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 1.8 2.8 3.8v4c0 3.2 2.2 5.4 5.2 6.4 3-1 5.2-3.2 5.2-6.4v-4z"/><circle cx="8" cy="6.8" r="1.6"/><path d="M5.4 11c.6-1.3 1.5-2 2.6-2s2 .7 2.6 2"/></svg>',
    zz: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 2.5h5l-5 5h5M2.5 8.5h4l-4 4.5h4"/></svg>',
    wave: '<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 10c2-4 4-4 7 0s5 4 7 0"/></svg>',
    line: '<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 10h14"/></svg>',
    find: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="7" cy="7" r="5"/><path d="m11 11 3 3"/></svg>',
    dl: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.5v8M4.8 7.5 8 10.7l3.2-3.2M3 13.5h10"/></svg>',
    play: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="1.8" y="2.5" width="12.4" height="8.5" rx="1.5"/><path d="M6.8 5v3.5L9.6 6.75z" fill="currentColor"/><path d="M5.5 14h5M8 11v3"/></svg>',
    print: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M4.5 6V2h7v4M4.5 11.5H2.5v-5h11v5h-2M4.5 9.5h7V14h-7z"/></svg>'
  };
  var UI = { view: 'over', pop: '', busy: false, err: '', sorts: { list: 'pub', org: 'sum', sup: 'sum' }, page: 0, lastRender: 0, stack: [], dscope: 'all' };

  function sidebar() {
    NOZ = true; var a = agg(list()); NOZ = false;
    // Порядок меню. «Каталог» розкривається на місці: Тендери, Замовники, Постачальники (розкритий сам, коли відкрито один із них)
    var CATV = ['list', 'org', 'sup'], catIn = CATV.indexOf(UI.view) >= 0, catOpen = catIn ? !UI.catShut : !!P.catOpen;
    var navBtn = function (n, sub) { return '<button class="nav' + (sub ? ' sub' : '') + (UI.view === n[0] ? ' on' : '') + '" data-view="' + n[0] + '" style="--nc:var(--v-' + n[0] + ')">' + n[2] + n[1] + (n[3] ? '<span class="n">' + n[3] + '</span>' : '') + '</button>'; };
    var cat = [['list', 'Тендери', ICON.list, num(a.count)], ['org', 'Замовники', ICON.org], ['sup', 'Постачальники', ICON.sup]];
    var nav = navBtn(['over', 'Головна', ICON.over]) +
      '<button class="nav grp' + (catIn ? ' in' : '') + '" data-act="catalog" aria-expanded="' + catOpen + '" style="--nc:var(--v-list)">' + ICON.cat + 'Каталог<span class="n chev' + (catOpen ? ' open' : '') + '">' + ICON.down + '</span></button>' +
      (catOpen ? '<div class="navsub">' + cat.map(function (n) { return navBtn(n, 1); }).join('') + '</div>' : '') +
      [['em', 'Контрагенти', ICON.em, P.my.length], ['comp', 'Конкуренти', ICON.comp], ['sleep', 'Сплячі клієнти', ICON.zz, sleepNavN()], ['fc', 'Прогноз', ICON.fc]].concat(TEAM.plan ? [['plan', 'План', ICON.plan]] : []).concat([['price', 'Ціни', ICON.price]].concat(TEAM.admin ? [['pmk', 'Прозоро-маркет', ICON.pmk]] : [], [
        ['sigs', 'Сигнали', ICON.sig, UI.sigN != null ? num(UI.sigN) : ''], ['my', 'Моє', ICON.star, UI.unseen ? '<b class="nb">' + UI.unseen + '</b>' : '']]))
      .concat(TEAM.admin ? [['proj', 'Проєкти', ICON.proj]] : []).concat(TEAM.admin ? [['admin', 'Адмін', ICON.adm, ADM.st === 'ok' && ADM.users.some(admDenied) ? '<b class="nb">!</b>' : '']] : [])
      .map(function (n) { return navBtn(n); }).join('');
    var sets = P.sets.length ? P.sets.map(function (s, i) {
      var c = s.f.cats && s.f.cats.length === 1 ? catColor(s.f.cats[0]) : 'var(--accent)';
      var wt = !!watchOf('set', s.name);
      return '<div class="set"><button class="nav" data-set="' + i + '"><span class="dot" style="--c:' + c + '"></span><span>' + esc(s.name) + '</span></button><button class="x bell' + (wt ? ' on' : '') + '" data-setwatch="' + i + '" title="' + (wt ? 'Не стежити' : 'Стежити: нові тендери за цим набором з’являтимуться в «Моє»') + '">' + ICON.bell + '</button><button class="x" data-delset="' + i + '" title="Видалити набір">✕</button></div>';
    }).join('') : '<div class="empty-sets">Налаштуйте фільтри й натисніть «+», щоб зберегти набір</div>';
    var S = F.S;
    var got = F.all().length, tot = Number(S.total) || 0, part = tot > 0 && got < tot * 0.9;
    var foot = (S.lastSync ? 'Оновлено ' + esc(ago(S.lastSync)) : 'Ще не оновлювалося') + ' · у базі <span title="Ваших категорій, понад 30 000 ₴: ' + num(D.length) + '. Усього завантажено з сервера: ' + num(got) + (tot ? ' з ' + num(tot) : '') + '.">' + num(D.length) + ' ' + plural(D.length, 'тендер', 'тендери', 'тендерів') + '</span>' +
      (part ? '<span style="color:var(--crit)">Завантажено лише ' + num(got) + ' з ' + num(tot) + ' — натисніть «Оновити»</span>' : '') +
      (UI.err && !UI.auth ? '<span style="color:var(--crit)">' + esc(UI.err) + '</span>' : '') +
      (F.authState().need && F.authState().email && !UI.auth ? '<span class="who"' + (F.authState().until ? ' title="Вхід дійсний до ' + new Date(F.authState().until).toLocaleDateString('uk-UA') + '"' : '') + '><span class="wl">Ви увійшли як</span><span class="wr"><b title="' + esc(F.authState().email) + '">' + esc(F.authState().email) + '</b><button class="lnk" data-act="authout">Вийти</button></span></span>' : '');
    return '<div class="brand"><div class="mark"><svg viewBox="0 0 16 16"><path d="M8 2.5v11M2.5 8h11" stroke="#C4D600" stroke-width="3.2" stroke-linecap="square"/></svg></div><div>Державні закупівлі<small>Аналітика ProZorro</small></div><span class="tb">TenderBase</span></div>' +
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
    } else if (id === 'pmt') {
      var tc = {}; list({ pmt: 1 }).forEach(function (x) { var k = x.t.pmt || ''; tc[k] = (tc[k] || 0) + 1; });
      h = '<span class="opt' + (!FL.pmt ? ' on' : '') + '" data-pmt="">Усі види</span><hr>' + F.typeList(tc).filter(function (k) { return tc[k] || FL.pmt === k; }).map(function (k) {
        return '<span class="opt' + (FL.pmt === k ? ' on' : '') + '" data-pmt="' + esc(k) + '">' + esc(F.typeName(k)) + '<span class="c">' + num(tc[k] || 0) + '</span></span>'; }).join('');
    } else if (id === 'status') {
      h = '<span class="opt' + (!FL.status ? ' on' : '') + '" data-status="">Усі статуси</span><hr>' + GROUPS.map(function (g) { return '<span class="opt' + (FL.status === g[0] ? ' on' : '') + '" data-status="' + g[0] + '">' + g[1] + '</span>'; }).join('');
    } else if (id === 'exp') {
      var n = list().length;
      h = '<div class="exh">Експорт · ' + tn(n) + ' за поточними фільтрами</div>' +
        '<button class="opt ex" data-exp="xlsx"><span class="exi e1">XLSX</span><span><b>Excel</b><small>9 аркушів: тендери, позиції, ціни, замовники, постачальники, категорії, регіони, помісячно, про файл</small></span></button>' +
        '<button class="opt ex" data-exp="csv"><span class="exi e2">CSV</span><span><b>CSV</b><small>Список тендерів для будь-якої програми</small></span></button>' +
        '<button class="opt ex" data-exp="pdf"><span class="exi e3">PDF</span><span><b>PDF-звіт</b><small>Підсумки, графіки й найбільші тендери. У вікні друку оберіть «Зберегти як PDF»</small></span></button><hr>' +
        '<button class="opt ex" data-act="pres"><span class="exi e4">' + ICON.play + '</span><span><b>Презентація</b><small>На весь екран за поточними фільтрами · ← → гортати, Esc — вийти</small></span></button>';
      return '<div class="pop r" data-stop>' + h + '</div>';
    } else if (id === 'pt') {
      var pq = UI.ptq || '', fk = pq ? findK(pq, 10) : [];
      h = '<div class="seg ptm"><button data-ptm="part" class="' + (FL.ptm !== 'win' ? 'on' : '') + '">Брали участь</button><button data-ptm="win" class="' + (FL.ptm === 'win' ? 'on' : '') + '">Перемогли</button></div>' +
        '<span class="opt' + (!FL.pt ? ' on' : '') + '" data-pt="">Усі учасники</span><hr>' +
        '<span class="opt' + (FL.pt === 'my' ? ' on' : '') + '" data-pt="my"><span class="emk"></span><b>' + MYL + '</b> — усі мої<span class="c">' + P.my.length + '</span></span>' +
        (P.groups.length ? '<div class="row2 sm faint">Групи</div>' + P.groups.map(function (g) { return '<span class="opt' + (FL.pt === 'g:' + g.id ? ' on' : '') + '" data-pt="g:' + esc(g.id) + '">' + esc(g.name) + '<span class="c">' + g.members.length + '</span></span>'; }).join('') : '') +
        '<hr><label class="search" style="margin:2px 0 4px">' + ICON.find + '<input id="ptq" placeholder="Контрагент: назва або ЄДРПОУ" value="' + esc(pq) + '" autocomplete="off"></label>' +
        (pq ? (fk.length ? fk.map(function (k) { return '<span class="opt' + (FL.pt === k ? ' on' : '') + '" data-pt="' + esc(k) + '">' + esc(cut(orgShort(kName(k)), 46)) + (isMy(k) ? ' ' + myTag(k) : '') + '<span class="c">' + esc(edr(k)) + '</span></span>'; }).join('') : '<div class="row2 sm faint">Не знайдено</div>')
          : '<div class="row2 sm faint">Мої контрагенти</div>' + P.my.map(function (m) { return '<span class="opt' + (FL.pt === m.k ? ' on' : '') + '" data-pt="' + esc(m.k) + '">' + esc(cut(orgShort(kName(m.k)), 46)) + '</span>'; }).join(''));
      return '<div class="pop ptp" data-stop>' + h + '</div>';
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
      chip('status', 'Статус', stn, FL.status) + chip('pmt', 'Вид торгів', FL.pmt ? cut(F.typeName(FL.pmt), 26) : 'усі', FL.pmt) + chip('min', 'Сума', mn ? mn[1] : '', FL.min !== MIN_SUM) + chip('pt', FL.ptm === 'win' ? 'Переможець' : 'Учасник', FL.pt ? cut(ptName(FL.pt), 26) : 'усі', FL.pt) +
      '<span class="grow"></span><label class="search">' + ICON.find + '<input id="q" placeholder="Товар, замовник, ЄДРПОУ…" value="' + esc(FL.q) + '" autocomplete="off"><button class="kbd" data-act="pal" title="Швидкий пошук по всьому">Ctrl K</button></label>' +
      '<span class="fw"><button class="f ib' + (UI.pop === 'exp' ? ' on' : '') + '" data-pop="exp" title="Експорт (Excel, CSV, PDF) і презентація">' + ICON.dl + '</button>' + (UI.pop === 'exp' ? popover('exp') : '') + '</span>' +
      '<button class="f ib" data-act="theme" title="' + (P.theme === 'dark' ? 'Світла тема' : 'Темна тема') + '">' + (P.theme === 'dark' ? ICON.sun : ICON.moon) + '</button></div>' + picks();
  }
  // Пошук за кодом ЄДРПОУ/ІПН: хто це (постачальник чи замовник), щоб не гортати до таблиць
  var qWhoC = { q: '', n: -1, r: null };
  function qWho(q) {
    var code = String(q).trim();
    if (!/^\d{8,10}$/.test(code)) return null;
    if (qWhoC.q === code && qWhoC.n === D.length) return qWhoC.r;
    var r = null;
    for (var i = 0; i < D.length && !r; i++) {
      var w = D[i].wins.filter(function (w) { return String(w.e).replace(/\D/g, '') === code; })[0];
      if (w) r = { role: 'постачальник', name: w.n, attr: 'data-open-sup="' + esc(w.k) + '"' };
    }
    for (var j = 0; j < D.length && !r; j++) if (String(D[j].t.edr || '').replace(/\D/g, '') === code) r = { role: 'замовник', name: D[j].org, attr: 'data-open-org="' + esc(D[j].okey) + '"' };
    qWhoC = { q: code, n: D.length, r: r };
    return r;
  }
  function picks() {
    var p = [];
    if (FL.org) p.push(['org', 'Замовник: ' + cut(orgShort(FL.orgName), 40), 'data-open-org="' + esc(FL.org) + '"']);
    if (FL.sup) p.push(['sup', 'Переможець: ' + cut(orgShort(FL.supName), 40), 'data-open-sup="' + esc(FL.sup) + '"']);
    if (FL.pt) p.push(['pt', (FL.ptm === 'win' ? 'Переміг: ' : 'Учасник: ') + cut(ptName(FL.pt), 40)]);
    if (FL.region) p.push(['region', FL.region]);
    FL.cats.forEach(function (c) { p.push(['cat:' + c, CAT[c].name]); });
    if (FL.status) p.push(['status', GROUPS.filter(function (g) { return g[0] === FL.status; })[0][1]]);
    if (FL.pmt) p.push(['pmt', F.typeName(FL.pmt)]);
    if (FL.q) { var qw = qWho(FL.q); p.push(['q', '«' + cut(FL.q, 30) + '»' + (qw ? ' · ' + qw.role + ' ' + cut(orgShort(qw.name), 44) : ''), qw ? qw.attr : '']); }
    var zb = UI.view === 'over' ? '<button class="f zcpb' + (P.zcp ? ' on' : '') + '" data-act="zcp" title="Закупівлі «Запит ціни пропозицій»: суми по ваших категоріях за цінами переможців">' + ICON.list + 'ЗЦП по категоріях</button>' + (p.length ? '<span class="zsep"></span>' : '') : '';
    if (!p.length) return '<div class="picks">' + zb + '</div>';
    return '<div class="picks">' + zb + p.map(function (x) { return '<span class="pk">' + (x[2] ? '<button class="pkl" ' + x[2] + ' title="Відкрити досьє">' + esc(x[1]) + '</button>' : esc(x[1])) + '<button data-unpick="' + esc(x[0]) + '" title="Прибрати">✕</button></span>'; }).join('') +
      (p.length > 1 ? '<button class="pk clear" data-unpick="all">Скинути все</button>' : '') + '</div>';
  }

  // ---------- Режим «ЗЦП по категоріях» на огляді: уся сторінка — лише «Запит ціни пропозицій» (priceQuotation),
  // сума кожної закупівлі = ціна за одиницю з пропозиції переможця × кількість, лише позиції ваших категорій ----------
  var NOZ = false, ZC = { src: null, arr: [] };
  function zOn() { return !!P.zcp && UI.view === 'over' && !NOZ; }
  function zcpD() {
    if (ZC.src === D) return ZC.arr;
    ZC.src = D; ZC.arr = D.filter(function (x) { return x.t.pmt === 'priceQuotation'; }).map(function (x) {
      var cs = {}, wa = {}, sum = 0, pn = 0, un = 0;
      x.items.forEach(function (r) {
        var c = r.cats[0]; if (!c) return;
        var it = r.it, q = Number(it.q), up = Number(it.up);
        if (cs[c] == null) cs[c] = 0;
        var w = x.wins.filter(function (w) { return !w.lot || !it.lot || w.lot === it.lot; })[0];
        if (!(up > 0) || !(q > 0) || !w) { un++; return; }
        var v = up * q;
        sum += v; cs[c] += v; pn++;
        if (w) { var k = w.k + '|' + (w.lot || ''); wa[k] = (wa[k] || 0) + v; }
      });
      var cl = Object.keys(cs); if (!cl.length) return null;
      return Object.assign({}, x, { zcp: true, zv: x.val, val: sum, cs: cs, pn: pn, un: un, cats: cl,
        main: cl.slice().sort(function (a, b) { return cs[b] - cs[a]; })[0],
        wins: x.wins.map(function (w) { return Object.assign({}, w, { a: wa[w.k + '|' + (w.lot || '')] || 0, base: 0 }); }) });
    }).filter(Boolean);
    return ZC.arr;
  }
  function zcpBanner(L) {
    var pr = L.filter(function (x) { return x.val > 0; }).length, np = L.length - pr;
    return '<section class="card zban rise"><span class="zx">Лише закупівлі «Запит ціни пропозицій». Суми — <b>ціна за одиницю з пропозиції переможця × кількість</b>, тільки позиції ваших категорій' +
      (np ? ' · ' + np + ' ' + plural(np, 'закупівля', 'закупівлі', 'закупівель') + ' ще без ціни переможця (сума 0)' : '') + '</span><button class="f" data-act="zcp">Показати всі закупівлі</button></section>';
  }
  function overview() {
    var L = list(), A = agg(L), cats = Object.keys(A.cat).sort(function (a, b) { return A.cat[b].sum - A.cat[a].sum; });
    var since = VISIT.prevIds ? 'з минулого візиту' : 'за добу', fresh = VISIT.prevIds ? A.fresh : A.day;
    var h = topbar('Головна') + (zOn() ? zcpBanner(L) : '') +
      '<section class="kpis">' +
      '<div class="card kpi main rise"><div class="k">' + (zOn() ? 'Сума ЗЦП за цінами переможців · ' : 'Сума з підписаним договором · ') + esc(periodName().toLowerCase()) + '</div><div class="v num" id="k0"></div><div id="sp0"></div>' + (!zOn() && A.unsigned ? '<div class="d" title="Тендери без підписаного договору лишаються в кількості, списках і картках, але не додаються до сум огляду">ще <b>' + num(A.unsigned) + '</b> без договору — не в сумі</div>' : '') + '</div>' +
      '<div class="card kpi rise" style="animation-delay:.04s"><div class="k">Тендерів</div><div class="v num" id="k1"></div><div class="d"><b>+' + num(fresh) + '</b> ' + since + '</div></div>' +
      '<div class="card kpi rise" style="animation-delay:.08s"><div class="k">Приймають пропозиції</div><div class="v num" id="k2"></div><div class="d">' + (A.open ? 'подання ще відкрите' : 'відкритих немає') + '</div></div>' +
      '<div class="card kpi rise" style="animation-delay:.12s"><div class="k">Учасників на тендер</div><div class="v num" id="k3"></div><div class="d">' + (A.npN ? '<b>' + A.single.length + '</b> ' + plural(A.single.length, 'завершений', 'завершені', 'завершених') + ' з одним учасником' : 'пропозицій ще немає') + '</div></div></section>';
    if (!L.length) return h + '<div class="card nodata" style="height:320px">За цими умовами тендерів немає. Змініть період або приберіть фільтр.</div>';
    var MA = FL.cats.length ? agg(list({ cats: 1 })) : A, mcats = Object.keys(MA.cat).sort(function (a, b) { return MA.cat[b].sum - MA.cat[a].sum; });
    var total = mcats.reduce(function (s, c) { return s + MA.cat[c].sum; }, 0);
    h += '<section class="card mix rise" style="animation-delay:.1s"><div class="hd"><h3>Категорії</h3><span>' + (FL.cats.length ? 'вибрано: ' + esc(FL.cats.map(function (k) { return CAT[k] ? CAT[k].name : k; }).join(', ')) + ' · повторний клік — усі' : 'сума тендерів з договором, що містять категорію · клік фільтрує') + '</span>' + (FL.cats.length ? '<button class="allb" data-unpick="cats">✕ Усі категорії</button>' : '') + '</div><div class="mixbar' + (FL.cats.length ? ' has-sel' : '') + '">' +
      mcats.map(function (c) { return '<button class="' + (FL.cats.indexOf(c) >= 0 ? 'on' : '') + '" style="--c:' + catColor(c) + ';flex-grow:' + (MA.cat[c].sum / total * 1000).toFixed(1) + '" data-cat1="' + c + '" data-tip="' + esc(CAT[c].name) + '|' + money(MA.cat[c].sum) + '|' + tn(MA.cat[c].count) + '"></button>'; }).join('') +
      '</div><div class="mixleg' + (FL.cats.length ? ' has-sel' : '') + '">' + mcats.map(function (c) { return '<button data-cat1="' + c + '" style="--c:' + catColor(c) + '" class="' + (FL.cats.indexOf(c) >= 0 ? 'on' : '') + '"><span class="dot" style="--c:' + catColor(c) + '"></span>' + esc(CAT[c].name) + ' <b>' + short(MA.cat[c].sum) + '</b></button>'; }).join('') + '</div></section>';
    h += '<section class="grid"><div class="card ch rise" style="animation-delay:.14s"><h3>Регіони<span class="r">' + (FL.region ? 'клік по області — назад до всієї України' : 'клік по області фільтрує все') + '</span></h3><div class="hint">Насиченість кольору = сума тендерів з підписаним договором</div><div class="mapw" id="map"><div class="legend">менше<i style="background:var(--q1)"></i><i style="background:var(--q2)"></i><i style="background:var(--q3)"></i><i style="background:var(--q4)"></i><i style="background:var(--q5)"></i><i style="background:var(--q6)"></i>більше</div></div></div>' +
      '<div class="card ch rise" style="animation-delay:.18s"><h3>Топ співпраць<span class="r">за сумами перемог</span></h3><div class="hint">Найбільші пари замовник → переможець у вибірці · клік по назві — досьє</div><div id="sankey" style="height:318px"></div></div></section>';
    h += '<section class="row2s">' + supCard(list({ sup: 1 })) +
      topCard(L) + '</section>';
    h += '<section class="grid g2"><div class="card ch rise" style="animation-delay:.2s"><h3>Структура: категорія → найбільші замовники<span class="r">клік — фільтр · Shift+клік — досьє</span></h3><div class="hint">Площа = сума тендерів з підписаним договором; кожен тендер — за основною категорією</div><div id="tree" style="height:300px"></div></div>' +
      '<div class="card ch rise" style="animation-delay:.22s"><h3>Рух категорій за місяцями<span class="r seg"><button data-flow="0" class="' + (P.flowShare ? '' : 'on') + '">Суми</button><button data-flow="1" class="' + (P.flowShare ? 'on' : '') + '">Частки</button></span></h3><div class="hint">Останні 12 місяців · сума з підписаним договором · усі фільтри, крім періоду · кожен тендер — за основною категорією</div><div id="flow" style="height:300px"></div></div></section>';
    return h;
  }
  // Постачальники-переможці: бульбашки + рейтинг найбільших
  function supCard(L, big) {
    var sp = suppliers(L).filter(function (s) { return s.sum > 0; }), tot = sp.reduce(function (a, s) { return a + s.sum; }, 0);
    var selS = FL.sup ? sp.filter(function (s) { return s.key === FL.sup; })[0] : null;
    var tn = big ? 60 : 8, top = sp.slice(0, tn); if (selS && top.indexOf(selS) < 0) top = sp.slice(0, tn - 1).concat([selS]);
    var QS = !FL.sup && qSup(); if (QS) top = sp.filter(function (s) { return QS[s.key]; });
    var mx = top.length ? top[0].sum : 1, t5 = sp.slice(0, 5).reduce(function (a, s) { return a + s.sum; }, 0);
    var lead = selS ? 'Вибрано: <b>' + esc(cut(orgShort(selS.name), 50)) + '</b> — ' + short(selS.sum) + ' ₴, ' + pct(selS.sum / tot) + ' суми перемог, місце ' + (sp.indexOf(selS) + 1) + ' з ' + sp.length + ' · фільтр діє на весь сайт' : sp.length ? num(sp.length) + ' ' + plural(sp.length, 'переможець', 'переможці', 'переможців') + ' · п’ять найбільших взяли <b>' + pct(t5 / tot) + '</b> суми перемог' : 'Переможців у вибірці ще немає';
    if (QS) lead = top.length ? top.map(function (s) { return 'За кодом із пошуку: <b>' + esc(cut(orgShort(s.name), 50)) + '</b> — ' + short(s.sum) + ' ₴, ' + pct(s.sum / tot) + ' суми перемог у знайдених тендерах, місце ' + (sp.indexOf(s) + 1) + ' з ' + sp.length; }).join(' · ') :
      'За кодом із пошуку: <b>' + esc(cut(orgShort(kName(Object.keys(QS)[0])), 50)) + '</b> — у знайдених тендерах лише брав участь, перемог немає';
    var XB = big ? '<button class="bigx" data-act="supclose" title="Закрити (Esc)" aria-label="Закрити">' + ICON.x + '</button>' : '<button class="xpb" data-act="supbig" title="Розгорнути ширше" aria-label="Розгорнути">' + ICON.expand + '</button>';
    return '<div class="card ch sup2' + (big ? ' supm" role="dialog" aria-modal="true" aria-label="Постачальники-переможці">' : ' rise" style="animation-delay:.22s">') + '<h3>Постачальники-переможці<span class="r"><span class="seg"><button data-bg="0" class="' + (P.bubGroup ? '' : 'on') + '">Разом</button><button data-bg="1" class="' + (P.bubGroup ? 'on' : '') + '">За категоріями</button></span>' + (FL.sup ? '<button class="allb" data-unpick="sup">✕ Показати всіх</button>' : '') + (big ? '' : '<button class="lnk" data-view="sup">усі →</button>') + XB + '</span></h3>' +
      '<div class="hint">' + lead + (QS ? ' · щоб побачити всіх переможців, очистіть пошук' : selS ? ' · щоб повернутися до всіх — «Показати всіх» або ще раз клік по колу' : ' · розмір кола = сума перемог, колір = основна категорія · клік — фільтр, Shift+клік — досьє') + '</div>' +
      '<div class="supw"><div id="' + (big ? 'bub2' : 'bub') + '"></div><div class="stop">' + top.map(function (s) { var i = sp.indexOf(s);
        return '<button class="sr' + (FL.sup === s.key ? ' on' : '') + '" data-open-sup="' + esc(s.key) + '" title="' + esc(s.name) + ' — відкрити досьє"><span class="n">' + (i + 1) + '</span><div class="m"><b>' + esc(cut(orgShort(s.name), 48)) + '</b>' +
          '<div class="b"><i style="width:' + (s.sum / mx * 100).toFixed(1) + '%;--c:' + catColor(s.main) + '"></i></div>' +
          '<div class="s"><span class="dot" style="--c:' + catColor(s.main) + '"></span><span class="cn">' + esc(CAT[s.main].name) + '</span><span class="wcn">· ' + s.wins + ' ' + plural(s.wins, 'перемога', 'перемоги', 'перемог') + '</span></div></div>' +
          '<div class="v"><b>' + short(s.sum) + ' ₴</b><span>' + pct(s.sum / tot) + '</span></div></button>';
      }).join('') + '</div></div></div>';
  }
  // «Список тендерів» на огляді: усі фільтри, від найбільшої суми; назва → картка тендера, ↗ → ProZorro
  function topCard(L) {
    var T = L.slice().sort(function (a, b) { return b.val - a.val; }), N = 60;
    return '<div class="card ch rise" style="animation-delay:.28s"><h3>Список тендерів<span class="r"><button class="lnk" data-view="list" data-vsort="val">усі ' + num(T.length) + ' →</button></span></h3><div class="hint">За вибраними фільтрами · від найбільшої суми · клік по назві — деталі, ↗ — ProZorro</div>' +
      (T.length ? '<div class="sigs tops" data-navset>' + T.slice(0, N).map(function (x, i) {
        return '<div class="top"><span class="tn num">' + (i + 1) + '</span><button class="tw" data-open-t="' + esc(x.id) + '" title="' + esc(x.what) + '">' + esc(x.what) + '</button>' +
          '<span class="tv num">' + (x.zcp && !x.val ? '<span class="faint">без ціни</span>' : short(x.val) + ' ₴') + '</span><a class="tl" href="' + esc(F.prozorroUrl(x.t)) + '" target="_blank" rel="noopener" title="Відкрити на ProZorro: ' + esc(x.t.tid || '') + '">↗</a></div>';
      }).join('') + (T.length > N ? '<button class="lnk more" data-view="list" data-vsort="val">Ще ' + num(T.length - N) + ' — у розділі «Тендери» →</button>' : '') + '</div>' : '<div class="nodata">За цими фільтрами тендерів немає</div>') + '</div>';
  }
  function signals() {
    var S = signalsOf(list()).filter(function (x) { return !(P.sigOff || {})[x.k]; }).slice(0, 20);
    return S.map(function (x) {
      var t = SIG[x.k];
      return '<button class="sig" data-open-t="' + esc(x.x.id) + '"><span class="ic ' + t.cls + '">' + t.ic + '</span><div><b>' + t.name + '</b> · ' + short(x.x.val) + ' ₴<div class="m">' + esc(x.txt ? x.txt + ' · ' : '') + esc(x.x.what) + '</div></div></button>';
    }).join('') || '<div class="nodata">Сигналів немає</div>';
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
    var sk = document.getElementById('sankey'); sankey(sk, L, sk.clientWidth, sk.clientHeight);
    var b = document.getElementById('bub'); if (b) bubbles(b, list({ sup: 1 }), b.clientWidth, b.clientHeight || 400);
    var tr = document.getElementById('tree'); if (tr) treemap(tr, L, tr.clientWidth, 300);
    var fl = document.getElementById('flow'); if (fl) flow(fl, list({ period: 1 }), fl.clientWidth, 300);
  }

  // список тендерів
  var STATUS_DOT = { open: 'var(--s1)', review: 'var(--s4)', done: 'var(--good)', fail: 'var(--crit)' };
  function tenders() {
    var L = list(), by = UI.sorts.list;
    L.sort(function (a, b) { return by === 'val' ? b.val - a.val : by === 'end' ? (a.end || 9e15) - (b.end || 9e15) : b.pub - a.pub; });
    var size = 50, pages = Math.max(1, Math.ceil(L.length / size)); UI.page = Math.min(UI.page, pages - 1);
    var th = function (k, n) { return '<button data-sort="' + k + '" class="' + (by === k ? 'on' : '') + '">' + n + (by === k ? ' ↓' : '') + '</button>'; };
    var rows = L.slice(UI.page * size, UI.page * size + size).map(function (x) {
      var w = x.wins.map(function (wn) { return orgShort(wn.n); }).join(', ');
      return '<tr data-open-t="' + esc(x.id) + '"><td class="sm num">' + (favOn(x.id) ? '<span class="fav" title="В обраному">★</span> ' : '') + ((P.notes || {})['t:' + x.id] ? '<span class="ntm" title="Є нотатка">✎</span> ' : '') + dfull(x.pub) + (isNew(x) ? '<br><span style="color:var(--accent-ink)">нове</span>' : '') + '</td>' +
        '<td class="w"><b>' + esc(x.what) + '</b><span class="sm"><a href="' + esc(F.prozorroUrl(x.t)) + '" target="_blank" rel="noopener">' + esc(x.t.tid) + '</a></span></td>' +
        '<td class="sm">' + x.cats.map(function (c) { return '<span class="st"><span class="dot" style="--c:' + catColor(c) + '"></span>' + esc(CAT[c].name) + '</span>'; }).join('<br>') + '</td>' +
        '<td class="sm">' + esc(cut(orgShort(x.org), 70)) + '<br><span class="faint">' + esc(x.reg) + '</span></td>' +
        '<td class="n num">' + money(x.val) + '</td>' +
        '<td><span class="st"><span class="dot" style="--c:' + STATUS_DOT[x.g] + '"></span>' + esc(F.statusName(x.st)) + '</span>' + (x.end && x.g === 'open' ? '<br><span class="sm">до ' + dfull(x.end) + '</span>' : '') + '</td>' +
        '<td class="sm">' + esc(cut(w, 60)) + '</td></tr>';
    }).join('');
    return topbar('Тендери') + '<section class="card tbl rise"><div class="pager" style="border-bottom:1px solid var(--line)"><span><b>' + tn(L.length) + '</b> на ' + money(L.reduce(function (s, x) { return s + x.val; }, 0)) + '</span><div><button class="f" data-act="xlsx">' + ICON.dl + 'Excel</button><button class="f" data-act="csv">CSV</button></div></div>' +
      (L.length ? '<div style="overflow:auto"><table><thead><tr><th>' + th('pub', 'Опубліковано') + '</th><th>Що купують</th><th>Категорії</th><th>Замовник</th><th style="text-align:right">' + th('val', 'Сума') + '</th><th>' + th('end', 'Статус · строк') + '</th><th>Переможець</th></tr></thead><tbody data-navset>' + rows + '</tbody></table></div>' +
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
    return '<div class="connect card rise"><div class="brand" style="padding:0 0 18px"><div class="mark"><svg viewBox="0 0 16 16"><path d="M8 2.5v11M2.5 8h11" stroke="#C4D600" stroke-width="3.2" stroke-linecap="square"/></svg></div><div>Державні закупівлі<small>Аналітика ProZorro</small></div><span class="tb">TenderBase</span></div>' +
      '<h2>Вхід до TenderBase</h2><p>Відкрийте <b>посилання для входу</b>, яке вам надіслав адміністратор. Після цього сайт відкриватиметься звичайною адресою.</p>' +
      (!ADMF ? '' : '<div class="cf-adm"><p class="cf-hint" style="margin:0 0 10px">Адміністратор: адреса скрипта</p>' +
      '<form id="cf"><input id="url" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" spellcheck="false"><button type="submit"' + (UI.busy ? ' disabled' : '') + '>' + (UI.busy ? 'Підключаю…' : 'Підключити') + '</button></form>' +
      '<p class="cf-hint">Адреса веб-додатка з «Керування розгортаннями»: починається з https://script.google.com/ і закінчується на /exec.</p></div>') +
      (UI.err ? '<div class="err">' + esc(UI.err) + '</div>' : '') + '</div>';
  }

  var mainEl, sideEl;
  function render() {
    hideTip();
    // Потрібен вхід (ніхто не увійшов, минув місяць, доступ відкликано): завжди лише екран входу, збережені тендери не показуємо
    var lk = locked(); if (lk && (!UI.auth || lk === 'AUTH_DENIED')) { UI.auth = lk; if (lk === 'AUTH_DENIED') UI.err = F.errText({ code: lk, detail: F.authState().denied }); }
    if (UI.auth) { app.className = 'gate'; app.innerHTML = gateHero() + '<div class="gs">' + authView() + '</div>'; MAP = null; mainEl = null; gbtns(); return; }
    if (!F.S.url && !D.length) { app.className = 'gate'; app.innerHTML = gateHero() + '<div class="gs">' + connect() + '</div>'; MAP = null; return; }
    if (!mainEl || !app.contains(mainEl)) {
      app.className = 'app'; app.innerHTML = '<aside class="side" id="side"></aside><main id="main"></main>';
      sideEl = document.getElementById('side'); mainEl = document.getElementById('main'); MAP = null;
    }
    NOZ = true; UI.sigN = signalsOf(list()).length; UI.unseen = unseen(); NOZ = false;
    sideEl.innerHTML = sidebar();
    document.body.setAttribute('data-v', UI.view);
    var fid = document.activeElement && /^(q|pq|myq|ptq|plq|pjq|pmkq|pmkgq|gq-.+)$/.test(document.activeElement.id) ? document.activeElement.id : '', focus = fid ? document.activeElement.selectionStart : -1;
    if (UI.view === 'over') {
      // карта лишається на місці, щоб наближення й зміна кольорів були плавними
      var keep = MAP && MAP.node.isConnected ? MAP.node : null;
      if (keep) keep.remove();
      dropCBig();
      mainEl.innerHTML = overview();
      var host = document.getElementById('map');
      if (keep && host) host.insertBefore(keep, host.firstChild); else MAP = null;
      if (!calm() && Date.now() - UI.lastRender < 1500) mainEl.querySelectorAll('.rise').forEach(function (e) { e.classList.remove('rise'); });
      drawOverview();
    } else { MAP = null; dropCBig(); mainEl.innerHTML = UI.view === 'plan' ? planView() : UI.view === 'proj' ? projView() : UI.view === 'pmk' ? pmkView() : UI.view === 'price' ? priceView() : UI.view === 'fc' ? fcView() : UI.view === 'admin' ? adminView() : UI.view === 'my' ? myView() : UI.view === 'sleep' ? sleepView() : UI.view === 'em' ? emView() : UI.view === 'org' ? orgTable() : UI.view === 'sup' ? supTable() : UI.view === 'sigs' ? sigView() : UI.view === 'comp' ? compView() : tenders();
      if (UI.view === 'comp') { var sc = document.getElementById('scat'); if (sc) scatter(sc, list(), sc.clientWidth, 330); }
      if (UI.view === 'price') { var ps = document.getElementById('pstrip'); if (ps) strip(ps, UI.pR || [], UI.pM, ps.clientWidth, 300); }
      if (UI.view === 'plan') planDraw();
      if (UI.view === 'proj') projDraw();
      if (UI.view === 'fc') { var fv = document.getElementById('fcv'); if (fv) fcChart(fv, UI.fcV, fv.clientWidth, 280); }
      if (UI.view === 'em') { var em = document.getElementById('emmap'); if (em) mountMap(em, EMMAP).update(UI.emRG || {}, FL.region); var ep = document.getElementById('empie'); if (ep) emPie(ep, ep.clientWidth, ep.clientHeight); } }
    addExpand(); reCBig();
    if (BIG) { if (UI.view === 'over') drawBig(); else closeBig(); }
    UI.lastRender = Date.now();
    if (focus >= 0) { var q = document.getElementById(fid); if (q) { q.focus(); q.setSelectionRange(focus, focus); } }
  }

  function toast(msg) { var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600); }
  function sync(url) {
    if (UI.busy) return; UI.busy = true; UI.err = ''; if (sideEl) sideEl.innerHTML = sidebar(); else render();
    F.sync(url ? { url: url } : {}).then(function (r) {
      var before = UI.unseen || 0;
      UI.busy = false; rebuild(); visitStore(); render(); if (UI.stack.length) renderDrawer(); gsMaybe();
      if (F.S.lastSync && before >= 0) notifyWatch(before);
      if (r && r.added) toast('Нових або змінених тендерів: ' + r.added);
    }, function (e) { UI.busy = false; UI.auth = /^AUTH/.test(e && e.code || '') ? e.code : ''; UI.err = F.errText(e); render(); });
  }
  // ---------- вхід через Google (коли скрипт захищено) ----------
  F.onAuth = function () { UI.auth = ''; UI.err = ''; var a = F.authState(); sync(!F.S.url && a.url ? a.url : ''); };
  F.onWipe = function () { rebuild(); render(); };
  function locked() { return F.authState().lock || ''; }
  function gbtns() { document.querySelectorAll('.gbtn').forEach(function (el) { if (!el.dataset.on) { el.dataset.on = '1'; F.authButton(el, +el.dataset.w || 260); } }); }
  // Екрани входу й підключення: ліворуч темна вітрина (сяйво фірмових кольорів, сітка, скляні віджети), праворуч форма
  function gateHero() {
    var spark = 'M0 46 C 18 44, 26 30, 44 33 S 70 18, 88 24 S 116 40, 134 26 S 162 6, 180 12 S 206 22, 220 8';
    var ring = [[0.34, 'var(--s1)'], [0.22, 'var(--lime)'], [0.18, 'var(--s6)'], [0.14, 'var(--s3)'], [0.12, 'var(--s4)']], acc = 0, C = 2 * Math.PI * 26;
    var arcs = ring.map(function (r) { var d = '<circle r="26" cx="34" cy="34" fill="none" stroke="' + r[1] + '" stroke-width="8" stroke-dasharray="' + (r[0] * C - 3).toFixed(1) + ' ' + C.toFixed(1) + '" stroke-dashoffset="' + (-acc * C).toFixed(1) + '" transform="rotate(-90 34 34)" stroke-linecap="round"/>'; acc += r[0]; return d; }).join('');
    var bars = [38, 56, 44, 72, 60, 88, 70].map(function (h, i) { return '<i style="height:' + h + '%;animation-delay:' + (0.6 + i * 0.07).toFixed(2) + 's"></i>'; }).join('');
    return '<div class="gh">' +
      '<div class="gh-aur"><b class="a1"></b><b class="a2"></b><b class="a3"></b><b class="a4"></b></div><div class="gh-grid"></div><div class="gh-grain"></div>' +
      '<div class="gh-top"><div class="mark"><svg viewBox="0 0 16 16"><path d="M8 2.5v11M2.5 8h11" stroke="#C4D600" stroke-width="3.2" stroke-linecap="square"/></svg></div><span>TenderBase</span><em>EM</em></div>' +
      '<div class="gh-copy">' +
      '<h1>Ринок медичних<br>закупівель&nbsp;—<br><span>на одному екрані</span></h1>' +
      '<p>Тендери, замовники, конкуренти й ціни переможців. Сигнали про нові закупівлі та прогноз — для вашої команди.</p></div>' +
      '<div class="gh-cards">' +
        '<div class="gw w1"><div class="gw-h"><span class="gw-dot" style="--c:var(--s1)"></span>Сума тендерів<em>30 днів</em></div><div class="gw-sk"></div>' +
          '<svg class="gw-sp" viewBox="0 0 220 56" preserveAspectRatio="none"><defs><linearGradient id="ghg" x1="0" x2="1"><stop offset="0" stop-color="#1A9AD6"/><stop offset=".6" stop-color="#00A39A"/><stop offset="1" stop-color="#C4D600"/></linearGradient><linearGradient id="ghf" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1A9AD6" stop-opacity=".35"/><stop offset="1" stop-color="#1A9AD6" stop-opacity="0"/></linearGradient></defs>' +
          '<path d="' + spark + ' L220 56 L0 56Z" fill="url(#ghf)"/><path class="ln" d="' + spark + '" fill="none" stroke="url(#ghg)" stroke-width="2.6" stroke-linecap="round"/></svg></div>' +
        '<div class="gw w2"><svg viewBox="0 0 68 68" class="gw-ring">' + arcs + '</svg><div><div class="gw-h"><span class="gw-dot" style="--c:var(--lime)"></span>Категорії</div><div class="gw-sk s2"></div><div class="gw-sk s3"></div></div></div>' +
        '<div class="gw w3"><div class="gw-h"><span class="gw-dot" style="--c:var(--s3)"></span>Переможці</div><div class="gw-bars">' + bars + '</div></div>' +
        '<div class="gw w4"><span class="gw-pulse"></span>Новий тендер<em>щойно</em></div>' +
      '</div>' +
      '<div class="gh-foot">Дані — лише для працівників зі списку доступу</div></div>';
  }
  function authView() {
    var a = F.authState();
    return '<div class="connect card rise"><div class="brand" style="padding:0 0 18px"><div class="mark"><svg viewBox="0 0 16 16"><path d="M8 2.5v11M2.5 8h11" stroke="#C4D600" stroke-width="3.2" stroke-linecap="square"/></svg></div><div>Державні закупівлі<small>Аналітика ProZorro</small></div><span class="tb">TenderBase</span></div>' +
      '<h2>Увійдіть, щоб побачити дані</h2><p>Доступ мають лише працівники зі списку. Увійдіть своїм Google-акаунтом — доступ відкриється, якщо ваша пошта є у списку.</p>' +
      '<div class="gbtn" data-w="300"></div>' + (UI.busy ? '<p class="faint" style="margin-top:12px">Завантажую дані…</p>' : '') +
      (UI.err && UI.auth !== 'AUTH' ? '<div class="err">' + esc(UI.err) + '</div>' : '') +
      (a.url && !F.S.url && ADMF ? '<p style="margin-top:14px"><button class="lnk" data-act="authurl">Інша адреса скрипта</button></p>' : '') + '</div>';
  }

  // ---------- таблиці «Замовники» й «Постачальники» (з урахуванням усіх фільтрів) ----------
  function pct(v, d) { return (v * 100).toFixed(d == null ? 0 : d).replace('.', ',') + '%'; }
  function saving(wins) { var a = 0, b = 0; wins.forEach(function (w) { if (w.base) { a += w.a; b += w.base; } }); return b ? 1 - a / b : null; }
  function savingTxt(v) { return v == null ? '' : Math.abs(v) < 0.0005 ? '0%' : v >= 0 ? '−' + pct(v, 1) : '+' + pct(-v, 1); }
  function cbar(cats) {
    var ks = Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a]; }), tot = ks.reduce(function (s, k) { return s + cats[k]; }, 0) || 1;
    return '<span class="cbar" title="' + esc(ks.map(function (k) { return CAT[k].name + ' ' + pct(cats[k] / tot); }).join(' · ')) + '">' +
      ks.map(function (k) { return '<i style="flex-grow:' + (cats[k] / tot * 100).toFixed(1) + ';background:' + catColor(k) + '"></i>'; }).join('') + '</span>';
  }
  function orgStats(L) {
    var m = {};
    L.forEach(function (x) {
      var s = m[x.okey] || (m[x.okey] = { key: x.okey, name: x.org, reg: x.reg, sum: 0, count: 0, open: 0, np: 0, npN: 0, single: 0, done: 0, cats: {}, wins: [] });
      s.sum += x.val; s.count++; if (x.g === 'open') s.open++;
      if ((x.g === 'done' || x.g === 'review') && x.np) { s.np += x.np; s.npN++; }
      if (x.st === 'complete') { s.done++; if (x.np === 1) s.single++; }
      s.cats[x.main] = (s.cats[x.main] || 0) + x.val; s.wins = s.wins.concat(x.wins);
    });
    return Object.keys(m).map(function (k) { return m[k]; });
  }
  function supStats(L) {
    var m = {};
    function get(k) { return m[k] || (m[k] = { key: k, name: NAMES[k] || '', sum: 0, wins: 0, won: 0, part: 0, partK: 0, winK: 0, cats: {}, regs: {}, orgs: {}, w: [] }); }
    L.forEach(function (x) {
      var winners = {};
      x.wins.forEach(function (w) { var s = get(w.k); s.sum += w.a; s.wins++; s.w.push(w); s.cats[x.main] = (s.cats[x.main] || 0) + (w.a || 1); if (x.rid) s.regs[x.rid] = 1; s.orgs[x.okey] = 1; winners[w.k] = 1; });
      x.pk.forEach(function (k) { var s = get(k); s.part++; if (winners[k]) s.won++; if (x.ppl.length && x.g === 'done') { s.partK++; if (winners[k]) s.winK++; } });
    });
    return Object.keys(m).map(function (k) { return m[k]; });
  }
  function pagerHtml(n, pages) {
    return '<div class="pager"><span>Сторінка ' + (UI.page + 1) + ' з ' + pages + '</span><div><button class="f" data-page="-1"' + (UI.page ? '' : ' disabled') + '>← Назад</button><button class="f" data-page="1"' + (UI.page < pages - 1 ? '' : ' disabled') + '>Далі →</button></div></div>';
  }
  function thS(k, n, right) { var by = UI.sorts[UI.view]; return '<th' + (right ? ' style="text-align:right"' : '') + '><button data-sort="' + k + '" class="' + (by === k ? 'on' : '') + '">' + n + (by === k ? ' ↓' : '') + '</button></th>'; }
  function orgTable() {
    var R = orgStats(list()), by = UI.sorts.org;
    R.sort(function (a, b) { return (by === 'count' ? b.count - a.count : by === 'open' ? b.open - a.open : by === 'single' ? (b.done ? b.single / b.done : -1) - (a.done ? a.single / a.done : -1) : 0) || b.sum - a.sum; });
    var size = 50, pages = Math.max(1, Math.ceil(R.length / size)); UI.page = Math.min(UI.page, pages - 1);
    var rows = R.slice(UI.page * size, UI.page * size + size).map(function (s, i) {
      var sv = saving(s.wins);
      return '<tr data-open-org="' + esc(s.key) + '"><td class="sm faint num">' + (UI.page * size + i + 1) + '</td><td class="w"><b>' + esc(cut(orgShort(s.name), 90)) + '</b><span class="sm">' + esc(s.reg) + '</span></td>' +
        '<td>' + cbar(s.cats) + '</td><td class="n num">' + money(s.sum) + '</td><td class="n num">' + s.count + '</td><td class="n num">' + (s.open || '') + '</td>' +
        '<td class="n num">' + (s.npN ? (s.np / s.npN).toFixed(1).replace('.', ',') : '') + '</td>' +
        '<td class="n num' + (s.done >= 2 && s.single / s.done >= 0.5 ? ' hi' : '') + '">' + (s.done ? pct(s.single / s.done) : '') + '</td><td class="n num">' + savingTxt(sv) + '</td></tr>';
    }).join('');
    return topbar('Замовники') + '<section class="card tbl rise"><div class="pager" style="border-bottom:1px solid var(--line)"><span><b>' + num(R.length) + '</b> ' + plural(R.length, 'замовник', 'замовники', 'замовників') + ' · клік по рядку відкриває досьє</span></div>' +
      (R.length ? '<div style="overflow:auto"><table><thead><tr><th>#</th><th>Замовник</th><th>Категорії</th>' + thS('sum', 'Сума', 1) + thS('count', 'Тендерів', 1) + thS('open', 'Відкрито', 1) +
        '<th style="text-align:right">Учасників</th>' + thS('single', 'Один учасник', 1) + '<th style="text-align:right" title="Ціна переможців проти очікуваної вартості">Зниження</th></tr></thead><tbody>' + rows + '</tbody></table></div>' + pagerHtml(R.length, pages)
        : '<div class="nodata" style="height:240px">За цими умовами замовників немає</div>') + '</section>';
  }
  function supTable() {
    var LL = list(), R = supStats(LL), by = UI.sorts.sup, QS = qSup();
    if (QS) R = R.filter(function (s) { return QS[s.key]; });
    if (P.supGroups && P.groups.length) { var inG = {}; P.groups.forEach(function (g) { g.members.forEach(function (k) { inG[k] = 1; }); }); R = R.filter(function (s) { return !inG[s.key]; }).concat(P.groups.map(function (g) { return groupStat(g, LL); }).filter(function (s) { return s.part; })); }
    R.sort(function (a, b) { return (by === 'wins' ? b.wins - a.wins : by === 'part' ? b.part - a.part : by === 'rate' ? (b.partK ? b.winK / b.partK : -1) - (a.partK ? a.winK / a.partK : -1) : 0) || b.sum - a.sum || b.part - a.part; });
    var size = 50, pages = Math.max(1, Math.ceil(R.length / size)); UI.page = Math.min(UI.page, pages - 1);
    var rows = R.slice(UI.page * size, UI.page * size + size).map(function (s, i) {
      var isG = !!s.g;
      return '<tr ' + (isG ? 'class="gr" data-gflt="' + esc(s.g.id) + '" title="Клік — фільтр «Учасник» за групою"' : 'data-open-sup="' + esc(s.key) + '"') + '><td class="sm faint num">' + (UI.page * size + i + 1) + '</td><td class="w"><b>' + esc(cut(isG ? s.name : orgShort(s.name), 80)) + '</b>' + (isG ? '' : gtag(s.key) + myTag(s.key)) + (isG ? '<span class="sm">' + s.g.members.length + ' ' + plural(s.g.members.length, 'учасник', 'учасники', 'учасників') + ' · основний — ' + esc(orgShort(kName(s.g.main))) + '</span>' : s.key.indexOf('e:') === 0 ? '<span class="sm">ЄДРПОУ ' + esc(s.key.slice(2)) + '</span>' : '') + '</td>' +
        '<td>' + (s.wins ? cbar(s.cats) : '') + '</td><td class="n num">' + (s.sum ? money(s.sum) : '') + '</td><td class="n num">' + (s.wins || '') + '</td><td class="n num">' + s.part + '</td>' +
        '<td class="n num">' + (s.partK ? pct(s.winK / s.partK) : '') + '</td><td class="n num">' + savingTxt(saving(s.w)) + '</td><td class="n num">' + (Object.keys(s.regs).length || '') + '</td></tr>';
    }).join('');
    return topbar('Постачальники') + '<section class="card tbl rise"><div class="pager" style="border-bottom:1px solid var(--line)"><span><b>' + num(R.length) + '</b> ' + plural(R.length, 'постачальник', 'постачальники', 'постачальників') + (QS ? ' · лише за кодом із пошуку' : ' (переможці й учасники)') + ' · клік по рядку відкриває досьє</span>' + (P.groups.length ? '<button class="f' + (P.supGroups ? ' on' : '') + '" data-supgrp="1" title="Учасників груп показати одним рядком на групу">' + (P.supGroups ? '✓ ' : '') + 'Групами</button>' : '') + '</div>' +
      (R.length ? '<div style="overflow:auto"><table><thead><tr><th>#</th><th>Постачальник</th><th>Категорії перемог</th>' + thS('sum', 'Сума перемог', 1) + thS('wins', 'Перемог', 1) + thS('part', 'Участей', 1) +
        thS('rate', 'Частка перемог', 1) + '<th style="text-align:right" title="Ціна переможця проти очікуваної вартості">Зниження</th><th style="text-align:right">Регіонів</th></tr></thead><tbody>' + rows + '</tbody></table></div>' + pagerHtml(R.length, pages)
        : '<div class="nodata" style="height:240px">За цими умовами постачальників немає</div>') + '</section>';
  }

  // ---------- бокова панель: картка тендера й досьє ----------
  var drawer = document.createElement('div'); drawer.className = 'dw-root'; document.body.appendChild(drawer);
  function openD(k, key, nav) {
    hideTip(); UI.pop = '';
    if (k !== 'pair' && k !== 'tl') {
      var nm = k === 't' ? '' : k === 'org' ? ((ORGS.filter(function (o) { return o.key === key; })[0] || {}).name || '') : NAMES[key] || '';
      P.recent = [{ k: k, key: key, name: nm }].concat((P.recent || []).filter(function (r) { return !(r.k === k && r.key === key); })).slice(0, 8); saveP();
    }
    UI.stack.push({ k: k, key: key, nav: nav || null });
    try { history.pushState({ mt: UI.stack.length }, ''); } catch (e) { /* без історії */ }
    renderDrawer();
  }
  function closeD(all) { var n = all ? UI.stack.length : 1; if (!n) return; if (history.state && history.state.mt === UI.stack.length) history.go(-n); else { UI.stack.length -= n; renderDrawer(); } }
  window.addEventListener('popstate', function (e) { var n = (e.state && e.state.mt) || 0; if (n < UI.stack.length) { UI.stack.length = n; renderDrawer(); } });
  function step(dir) {
    var top = UI.stack[UI.stack.length - 1]; if (!top || top.k !== 't' || !top.nav) return;
    var i = top.nav.indexOf(top.key) + dir; if (i < 0 || i >= top.nav.length) return;
    top.key = top.nav[i]; renderDrawer();
  }
  var dwKey = '';
  function renderDrawer() {
    var top = UI.stack[UI.stack.length - 1];
    if (!top) {
      drawer.classList.remove('on'); document.body.classList.remove('dw-open'); dwKey = '';
      setTimeout(function () { if (!UI.stack.length) drawer.innerHTML = ''; }, 450); return;
    }
    var key = top.k + ':' + top.key, b0 = drawer.querySelector('.dw-b'), keep = b0 && key === dwKey ? b0.scrollTop : 0; dwKey = key;
    var body = top.k === 't' ? tenderCard(top.key) : top.k === 'org' ? orgDossier(top.key) : top.k === 'pair' ? pairCard(top.key) : top.k === 'tl' ? tlCard(top.key) : supDossier(top.key);
    var kind = { t: 'Тендер', org: 'Замовник', sup: 'Постачальник', pair: 'Особисті зустрічі', tl: 'Тендери' }[top.k], nav = '';
    if (top.k === 't' && top.nav && top.nav.length > 1) {
      var i = top.nav.indexOf(top.key);
      nav = '<span class="dw-nav"><button class="f ib" data-dw="prev" title="Попередній (←)"' + (i > 0 ? '' : ' disabled') + '>‹</button><span class="faint num">' + (i + 1) + ' з ' + top.nav.length + '</span><button class="f ib" data-dw="next" title="Наступний (→)"' + (i < top.nav.length - 1 ? '' : ' disabled') + '>›</button></span>';
    }
    var was = drawer.classList.contains('on');
    drawer.innerHTML = '<div class="scrim" data-dw="all"></div><aside class="dw' + (top.k !== 't' ? ' wide' : '') + '" role="dialog" aria-modal="true" aria-label="' + kind + '">' +
      '<div class="dw-h">' + (UI.stack.length > 1 ? '<button class="f ib" data-dw="back" title="Назад">←</button>' : '') + '<span class="kind">' + kind + '</span>' + nav +
      '<span class="grow"></span>' + (top.k === 't' ? '<button class="f ib star' + (favOn(top.key) ? ' on' : '') + '" data-fav="' + esc(top.key) + '" title="' + (favOn(top.key) ? 'Прибрати з обраного' : 'В обране') + '">' + (favOn(top.key) ? '★' : '☆') + '</button>' : '') +
      '<button class="f ib" data-act="printdw" title="Друк або PDF">' + ICON.print + '</button><button class="f ib" data-dw="all" title="Закрити (Esc)">✕</button></div><div class="dw-b">' + body + '</div></aside>';
    if (keep) drawer.querySelector('.dw-b').scrollTop = keep;
    document.body.classList.add('dw-open');
    if (!was) { void drawer.offsetWidth; drawer.classList.add('on'); }
    var mh = drawer.querySelector('#dsm'); if (mh) monthsChart(mh, top.k);
    var mm = drawer.querySelector('#dsmap'); if (mm) miniMap(mm, JSON.parse(mm.dataset.v || '{}'));
  }
  function fact(k, v) { return v ? '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>' : ''; }
  function dt(s) { return s ? esc(F.fmtDate(s, true)) : ''; }
  function sec(t, n) { return '<h3 class="dsec">' + t + (n != null ? '<span>' + n + '</span>' : '') + '</h3>'; }
  function mrows(L, tag) {
    return '<div class="mrows" data-navset>' + L.map(function (o) {
      var tg = tag ? tag(o) : '';
      return '<button class="mrow" data-open-t="' + esc(o.id) + '"><span class="dot" style="--c:' + catColor(o.main) + '"></span><span class="w"><span>' + esc(o.what) + '</span><small>' + dfull(o.pub) + ' · ' + esc(F.statusName(o.st)) + ' · ' + esc(cut(orgShort(o.org), 60)) + '</small></span>' + tg + '<b class="num">' + short(o.val) + ' ₴</b></button>';
    }).join('') + '</div>';
  }
  function tenderCard(id) {
    priceRecs();
    var x = BYID[id]; if (!x) return '<div class="nodata">Цього тендера вже немає в базі</div>';
    var t = x.t, dl = F.deadline(t);
    var h = '<div class="tc-st"><span class="st"><span class="dot" style="--c:' + STATUS_DOT[x.g] + '"></span>' + esc(F.statusName(t.st)) + '</span>' + (dl ? '<span class="dl l-' + dl.level + '">' + esc(dl.text) + '</span>' : '') +
      '<span class="grow"></span><span class="faint">' + esc(F.typeName(t.pmt)) + '</span></div>';
    h += '<h2 class="tc-t">' + esc(t.t || 'Без назви') + '</h2>';
    h += '<div class="tc-id"><button class="cp" data-copy="' + esc(t.tid) + '" title="Скопіювати номер">' + esc(t.tid) + ' <span class="faint">⧉</span></button><a href="' + esc(F.prozorroUrl(t)) + '" target="_blank" rel="noopener">Відкрити на ProZorro ↗</a></div>';
    var won = x.wins.reduce(function (s, w) { return s + w.a; }, 0), sv = saving(x.wins);
    h += '<div class="tc-sum"><div><div class="k">Очікувана вартість</div><div class="v num">' + money(x.val) + '</div><div class="m">' + (t.vat === true ? 'з ПДВ' : t.vat === false ? 'без ПДВ' : '&nbsp;') + '</div></div>' +
      (won ? '<div><div class="k">Ціна ' + (x.wins.length > 1 ? 'переможців' : 'переможця') + '</div><div class="v num">' + money(won) + '</div><div class="m' + (sv > 0 ? ' good' : '') + '">' + (sv != null ? savingTxt(sv) + ' від очікуваної' : '&nbsp;') + '</div></div>'
        : x.pend.length ? '<div class="ghost"><div class="k">Переможець визначено</div><div class="m">' + esc(cut(orgShort(x.pend[0].n), 60)) + (x.pend.length > 1 ? ' та ще ' + (x.pend.length - 1) : '') + (x.pend[0].a ? ' · ' + money(x.pend.reduce(function (s, w) { return s + w.a; }, 0)) : '') + '<br>договір ще не підписано — в аналіз не входить</div></div>'
        : '<div class="ghost"><div class="k">Переможець</div><div class="m">' + (x.g === 'open' || x.g === 'review' ? 'ще не визначений' : 'немає') + '</div></div>') + '</div>';
    h += '<dl class="facts">' +
      fact('Замовник', '<button class="lnk" data-open-org="' + esc(x.okey) + '">' + esc(orgShort(x.org)) + ' →</button>' + (t.edr ? '<small>ЄДРПОУ ' + esc(t.edr) + '</small>' : '') + (TEAM.assign[x.okey] ? '<small>Менеджер: ' + esc(mgrName(TEAM.assign[x.okey].m)) + '</small>' : '')) +
      fact('Регіон', esc(x.reg) + (t.loc ? '<small>' + esc(t.loc) + '</small>' : '')) +
      fact('Оголошено', dt(t.pub)) + fact('Питання до', dt(t.enq)) + fact('Подання пропозицій до', dt(t.end)) +
      fact('Учасників', x.ppl.length ? String(x.ppl.length) : '') + '</dl>';
    h += noteBox('t:' + x.id, x.what);
    h += '<div class="chips">' + x.cats.map(function (c) { return '<span class="tag"><span class="dot" style="--c:' + catColor(c) + '"></span>' + esc(CAT[c].name) + '</span>'; }).join('') + '</div>';
    var lotN = {}; Object.keys(x.lots).forEach(function (k, i) { lotN[k] = i + 1; });
    var multi = Object.keys(x.lots).length > 1;
    function items(arr) {
      return '<ol class="its">' + arr.map(function (y) {
        var it = y.it;
        var pr = y.pr, pp = pr ? '<div class="upr">' + (pr.exp != null ? '<span>Очікувана <b>' + uprice(pr.exp) + '</b> за ' + esc(pr.u) + '</span>' : '') + (pr.win != null ? '<span>Переможця <b>' + uprice(pr.win) + '</b> за ' + esc(pr.u) + '<small>' + (pr.src === 'bid' ? 'з пропозиції' : 'розрахунок') + (pr.vat ? '' : ' · без ПДВ') + '</small></span>' : '') + '</div>' : '';
        return '<li><div>' + esc(it.d) + '</div>' + pp + '<div class="m">' + (it.q != null ? '<b>' + esc(F.fmtQty(it.q)) + ' ' + esc(it.u || '') + '</b>' : '') + '<span>' + esc(it.c || '') + '</span>' +
          (multi && lotN[it.lot] ? '<span>лот ' + lotN[it.lot] + '</span>' : '') + y.cats.map(function (c) { return '<span class="tag"><span class="dot" style="--c:' + catColor(c) + '"></span>' + esc(CAT[c].name) + '</span>'; }).join('') + '</div></li>';
      }).join('') + '</ol>';
    }
    var mine = x.items.filter(function (y) { return y.cats.length; }), rest = x.items.filter(function (y) { return !y.cats.length; });
    var ih = sec('Позиції за вашими категоріями', mine.length) + items(mine);
    if (rest.length) ih += sec('Інші позиції 3314/3316', rest.length) + items(rest);
    if (t.more || t.other) ih += '<p class="note">' + (t.more ? 'Ще ' + t.more + ' ' + plural(t.more, 'позиція', 'позиції', 'позицій') + ' 3314/3316 не вмістилися. ' : '') +
      (t.other ? 'У тендері також ' + t.other + ' ' + plural(t.other, 'позиція', 'позиції', 'позицій') + ' з інших кодів ДК. ' : '') + 'Повний перелік — на ProZorro.</p>';
    if (multi) {
      h += sec('Лоти', Object.keys(x.lots).length) + '<div class="ppl">' + Object.keys(x.lots).map(function (k, i) {
        var l = x.lots[k], w = x.wins.filter(function (v) { return v.lot === k; })[0];
        return '<div class="pr"><span class="faint num">' + (i + 1) + '</span><span class="w">' + esc(l.t || '') + (w ? '<small>Переможець: <button class="lnk" data-open-sup="' + esc(w.k) + '">' + esc(orgShort(w.n)) + '</button>' + (w.base ? ' · ' + savingTxt(1 - w.a / w.base) : '') + '</small>' : '') + '</span><b class="num">' + (l.val ? money(l.val) : '') + '</b></div>';
      }).join('') + '</div>';
    }
    if (x.pk.length) {
      var wk = {}; x.wins.forEach(function (w) { wk[w.k] = (wk[w.k] || 0) + w.a; });
      h += sec('Учасники', x.pk.length) + '<div class="ppl">' + x.pk.slice().sort(function (a, b) { return (wk[b] != null) - (wk[a] != null); }).map(function (k) {
        return '<div class="pr"><span class="w"><button class="lnk" data-open-sup="' + esc(k) + '">' + esc(orgShort(NAMES[k])) + '</button></span>' + (wk[k] != null ? '<span class="tag win">переможець</span><b class="num">' + (wk[k] ? money(wk[k]) : '') + '</b>' : '') + '</div>';
      }).join('') + '</div>';
    }
    h += ih;   // позиції — після учасників, щоб переможця було видно одразу
    var same = D.filter(function (o) { return o.okey === x.okey && o.id !== x.id; }).sort(function (a, b) { return b.pub - a.pub; });
    if (same.length) h += sec('Інші тендери цього замовника', same.length) + mrows(same.slice(0, 6)) + (same.length > 6 ? '<button class="lnk more" data-open-org="' + esc(x.okey) + '">Усі ' + same.length + ' — у досьє замовника →</button>' : '');
    return h;
  }
  function scope() {
    var r = range();
    return D.filter(function (x) {
      if (x.val < FL.min) return false;
      if (FL.cats.length && !x.cats.some(function (c) { return FL.cats.indexOf(c) >= 0; })) return false;
      return UI.dscope !== 'period' || (x.pub >= r[0] && x.pub < r[1]);
    });
  }
  function scopeBar() {
    var mn = MINS.filter(function (m) { return m[0] === FL.min; })[0];
    return '<span class="seg"><button data-dscope="all" class="' + (UI.dscope !== 'period' ? 'on' : '') + '">Увесь час</button><button data-dscope="period" class="' + (UI.dscope === 'period' ? 'on' : '') + '">' + esc(periodName()) + '</button></span>' +
      '<span class="faint">' + (FL.cats.length ? FL.cats.map(function (c) { return CAT[c].name; }).join(', ') : 'усі категорії') + (mn && FL.min !== MIN_SUM ? ' · ' + mn[1] + ' ₴' : '') + '</span>';
  }
  function ava(name, cls) {
    var w = orgShort(name).replace(/^(КНП|ТОВ|ФОП|ПП|ДП|КП)\s+/, '').replace(/[^A-Za-zА-Яа-яІіЇїЄєҐґ0-9\s-]/g, ' ').split(/\s+/).filter(function (s) { return s.length > 1; });
    return '<div class="ava' + (cls ? ' ' + cls : '') + '">' + esc(((w[0] || '?')[0] + ((w[1] || '')[0] || '')).toUpperCase()) + '</div>';
  }
  function kpi(k, v, m) { return '<div><div class="k">' + k + '</div><div class="v num">' + v + '</div><div class="m">' + (m || '&nbsp;') + '</div></div>'; }
  function catBars(map) {
    var ks = Object.keys(map).sort(function (a, b) { return map[b] - map[a]; }), max = ks.length ? map[ks[0]] : 1;
    return '<div class="hb">' + ks.map(function (c) {
      return '<div class="hbr"><span class="l"><span class="dot" style="--c:' + catColor(c) + '"></span> ' + esc(CAT[c].name) + '</span><span class="bar"><i style="width:' + (map[c] / max * 100).toFixed(1) + '%;background:' + catColor(c) + '"></i></span><b class="num">' + short(map[c]) + '</b></div>';
    }).join('') + '</div>';
  }
  function listBars(rows, attr) {
    var max = rows.length ? rows[0].sum || 1 : 1;
    return '<div class="hb">' + rows.map(function (r) {
      return '<button class="hbr lk" ' + attr + '="' + esc(r.key) + '"><span class="l">' + esc(cut(orgShort(r.name), 46)) + ' <small>' + r.sub + '</small></span><span class="bar"><i style="width:' + (r.sum / max * 100).toFixed(1) + '%;background:var(--accent)"></i></span><b class="num">' + (r.sum ? short(r.sum) : '') + '</b></button>';
    }).join('') + '</div>';
  }
  var DS = null;   // дані для графіка помісячно у відкритому досьє
  function orgDossier(key) {
    var any = null; for (var i = 0; i < D.length; i++) if (D[i].okey === key) { any = D[i]; break; }
    if (!any) return '<div class="nodata">Цього замовника немає в базі</div>';
    var all = scope(), L = all.filter(function (x) { return x.okey === key; }).sort(function (a, b) { return b.pub - a.pub; });
    var h = '<div class="ds-h">' + ava(any.org) + '<div><h2>' + esc(orgShort(any.org)) + '</h2><div class="m">' + (any.t.edr ? 'ЄДРПОУ ' + esc(any.t.edr) + ' · ' : '') + esc(any.reg) + (any.t.loc ? ', ' + esc(any.t.loc) : '') + '</div></div></div>';
    h += teamRow(key, any.org);
    h += '<div class="ds-tools">' + scopeBar() + '<span class="grow"></span>' + watchBtn('org', key, any.org) + '<button class="f" data-filter-org="' + esc(key) + '">Показати на головній</button></div>' + noteBox('org:' + key, any.org);
    if (!L.length) return h + '<div class="nodata" style="height:200px">За обраними умовами тендерів цього замовника немає</div>';
    var A = agg(L), S = orgStats(L)[0], sups = supStats(L).filter(function (s) { return s.wins; }).sort(function (a, b) { return b.sum - a.sum; });
    var ranks = orgStats(all).sort(function (a, b) { return b.sum - a.sum; }), rank = ranks.findIndex(function (s) { return s.key === key; }) + 1;
    var wonSum = sups.reduce(function (s, x) { return s + x.sum; }, 0), sv = saving(S.wins);
    h += '<div class="dk">' +
      kpi('Сума закупівель', short(A.all) + ' ₴', tn(A.count)) +
      kpi('Зараз приймають пропозиції', String(A.open), A.open ? short(L.filter(function (x) { return x.g === 'open'; }).reduce(function (s, x) { return s + x.val; }, 0)) + ' ₴' : 'відкритих немає') +
      kpi('Місце серед замовників', '#' + rank, 'за сумою, з ' + num(ranks.length)) +
      kpi('Учасників у середньому', A.npN ? A.avg.toFixed(1).replace('.', ',') : '—', S.done ? S.single + ' з ' + S.done + ' завершених — з одним учасником' : '') +
      kpi('Зниження ціни', sv != null ? savingTxt(sv) : '—', sv != null ? 'ціна переможців проти очікуваної' : 'немає даних про переможців') +
      kpi('Постачальників-переможців', String(sups.length), sups.length && wonSum ? 'найбільший отримав ' + pct(sups[0].sum / wonSum) : '') + '</div>';
    DS = { L: L, val: function (x) { return x.val; } };
    h += '<div class="dbox"><h4>Закупівлі по місяцях<span>сума тендерів за датою оголошення, 12 місяців</span></h4><div id="dsm" class="mch"></div></div>';
    var cs = {}; L.forEach(function (x) { cs[x.main] = (cs[x.main] || 0) + x.val; });
    h += '<div class="d2"><div class="dbox"><h4>Категорії<span>за основною категорією тендера</span></h4>' + catBars(cs) + '</div>' +
      '<div class="dbox"><h4>Хто перемагає<span>сума перемог</span></h4>' + (sups.length ? listBars(sups.slice(0, 8).map(function (s) { return { key: s.key, name: s.name, sum: s.sum, sub: s.wins + ' ' + plural(s.wins, 'перемога', 'перемоги', 'перемог') }; }), 'data-open-sup') : '<div class="nodata">Переможців ще немає</div>') + '</div></div>';
    h += sec('Тендери', L.length) + mrows(L.slice(0, 60), function (o) { return o.wins.length ? '<span class="tag">' + esc(cut(orgShort(o.wins[0].name || o.wins[0].n), 22)) + (o.wins.length > 1 ? ' +' + (o.wins.length - 1) : '') + '</span>' : ''; }) + (L.length > 60 ? '<p class="note">Показано 60 найновіших. Решта — у розділі «Тендери» з фільтром за цим замовником.</p>' : '');
    return h;
  }
  function supDossier(key) {
    var all = scope(), P = all.filter(function (x) { return x.pk.indexOf(key) >= 0; }).sort(function (a, b) { return b.pub - a.pub; });
    var name = NAMES[key];
    if (!name) return '<div class="nodata">Цього постачальника немає в базі</div>';
    var h = '<div class="ds-h">' + ava(name, 'sup') + '<div><h2>' + esc(orgShort(name)) + '</h2><div class="m">' + (key.indexOf('e:') === 0 ? 'ЄДРПОУ ' + esc(key.slice(2)) : 'ЄДРПОУ невідомий — учасник, який ще не перемагав у базі') + '</div></div></div>';
    var gcur = grpOf(key);
    h += '<div class="ds-grp"><span class="faint">Група:</span><select class="f" data-gsel="' + esc(key) + '"><option value="">— без групи —</option>' + allGroups().map(function (g) { return '<option value="' + esc(g.id) + '"' + (gcur === g ? ' selected' : '') + '>' + esc(g.name) + (g.main === key ? ' (основний)' : '') + '</option>'; }).join('') + '<option value="+">+ Нова група з ним як основним…</option></select>' +
      (gcur && gcur.main !== key ? '<span class="faint sm">основний — ' + esc(orgShort(kName(gcur.main))) + '</span>' : '') + '<span class="grow"></span><button class="f' + (isMy(key) ? ' on' : '') + '" data-mytog="' + esc(key) + '">' + (isMy(key) ? '✓ У списку «' + MYL + '»' : '+ До списку «' + MYL + '»') + '</button></div>';
    h += '<div class="ds-tools">' + scopeBar() + '<span class="grow"></span>' + watchBtn('sup', key, name) + (NAMES[key] ? '<button class="f" data-filter-sup="' + esc(key) + '">Показати на головній</button>' : '') + '</div>' + noteBox('sup:' + key, name);
    if (!P.length) return h + '<div class="nodata" style="height:200px">За обраними умовами участі цього постачальника немає</div>';
    var S = supStats(P).filter(function (s) { return s.key === key; })[0];
    var W = P.filter(function (x) { return x.wins.some(function (w) { return w.k === key; }); });
    var ranks = supStats(all).filter(function (s) { return s.sum; }).sort(function (a, b) { return b.sum - a.sum; }), rank = ranks.findIndex(function (s) { return s.key === key; }) + 1;
    var sv = saving(S.w), orgsN = Object.keys(S.orgs).length, regsN = Object.keys(S.regs).length;
    h += '<div class="dk">' +
      kpi('Сума перемог', S.sum ? short(S.sum) + ' ₴' : '—', S.wins ? S.wins + ' ' + plural(S.wins, 'перемога', 'перемоги', 'перемог') + ' у ' + tn(W.length) : 'перемог немає') +
      kpi('Частка перемог', S.partK ? pct(S.winK / S.partK) : '—', S.partK ? 'виграв ' + S.winK + ' з ' + S.partK + ' завершених з відомими учасниками' : 'немає завершених з відомими учасниками') +
      kpi('Місце серед постачальників', rank ? '#' + rank : '—', rank ? 'за сумою перемог, з ' + num(ranks.length) : '') +
      kpi('Участей', String(S.part), tn(P.length) + ' у вибірці') +
      kpi('Зниження ціни', sv != null ? savingTxt(sv) : '—', sv != null ? 'його ціна проти очікуваної' : '') +
      kpi('Замовників', String(orgsN), regsN ? regsN + ' ' + plural(regsN, 'регіон', 'регіони', 'регіонів') : '') + '</div>';
    DS = { L: W, val: function (x) { return x.wins.reduce(function (s, w) { return s + (w.k === key ? w.a : 0); }, 0); } };
    var regV = {}; W.forEach(function (x) { if (!x.rid) return; var r = regV[x.rid] || (regV[x.rid] = { sum: 0, count: 0 }); r.sum += DS.val(x); r.count++; });
    h += '<div class="d2"><div class="dbox"><h4>Перемоги по місяцях<span>сума, 12 місяців</span></h4><div id="dsm" class="mch"></div></div>' +
      '<div class="dbox"><h4>Де перемагає<span>' + regsN + ' ' + plural(regsN, 'регіон', 'регіони', 'регіонів') + '</span></h4><div id="dsmap" class="minimap" data-v="' + esc(JSON.stringify(regV)) + '"></div></div></div>';
    // замовники й суперники
    var om = {}; W.forEach(function (x) { var o = om[x.okey] || (om[x.okey] = { key: x.okey, name: x.org, sum: 0, n: 0 }); o.sum += DS.val(x); o.n++; });
    var orgs = Object.keys(om).map(function (k) { return om[k]; }).sort(function (a, b) { return b.sum - a.sum; });
    var rv = {};
    P.forEach(function (x) {
      var winners = {}; x.wins.forEach(function (w) { winners[w.k] = 1; });
      x.pk.forEach(function (k) { if (k === key) return; var r = rv[k] || (rv[k] = { key: k, met: 0, we: 0, they: 0 }); r.met++; if (winners[key] && !winners[k]) r.we++; if (winners[k] && !winners[key]) r.they++; });
    });
    var rivals = Object.keys(rv).map(function (k) { return rv[k]; }).sort(function (a, b) { return b.met - a.met || b.they - a.they; }).slice(0, 8);
    var cs = {}; W.forEach(function (x) { cs[x.main] = (cs[x.main] || 0) + DS.val(x); });
    h += '<div class="d2"><div class="dbox"><h4>Головні замовники<span>сума перемог</span></h4>' + (orgs.length ? listBars(orgs.slice(0, 8).map(function (o) { return { key: o.key, name: o.name, sum: o.sum, sub: tn(o.n) }; }), 'data-open-org') : '<div class="nodata">Перемог ще немає</div>') + '</div>' +
      '<div class="dbox"><h4>Найчастіші суперники<span>зустрічі · хто виграв</span></h4>' + (rivals.length ? '<div class="hb">' + rivals.map(function (r) {
        return '<button class="hbr lk rv" data-open-sup="' + esc(r.key) + '"><span class="l">' + esc(cut(orgShort(NAMES[r.key]), 44)) + '</span><span class="faint num">' + r.met + ' ' + plural(r.met, 'раз', 'рази', 'разів') + '</span><b class="num"><span class="good">' + r.we + '</span> : <span class="bad">' + r.they + '</span></b></button>';
      }).join('') + '</div><p class="note">Зліва — скільки разів у спільних тендерах перемагав цей постачальник, справа — суперник.</p>' : '<div class="nodata">Даних про учасників немає</div>') + '</div></div>';
    if (Object.keys(cs).length) h += '<div class="dbox"><h4>Категорії перемог</h4>' + catBars(cs) + '</div>';
    h += sec('Тендери з участю', P.length) + mrows(P.slice(0, 60), function (o) {
      var me = o.wins.some(function (w) { return w.k === key; });
      return me ? '<span class="tag win">переміг</span>' : o.wins.length ? '<span class="tag">програв</span>' : '<span class="tag">' + esc(F.statusName(o.st)) + '</span>';
    }) + (P.length > 60 ? '<p class="note">Показано 60 найновіших.</p>' : '');
    return h;
  }
  function monthsChart(host) {
    if (!DS) return;
    var now = new Date(), M = [];
    for (var i = 11; i >= 0; i--) { var d = new Date(now.getFullYear(), now.getMonth() - i, 1); M.push({ y: d.getFullYear(), m: d.getMonth(), cats: {}, sum: 0, n: 0 }); }
    DS.L.forEach(function (x) {
      var d = new Date(x.pub), k = (d.getFullYear() - M[0].y) * 12 + d.getMonth() - M[0].m; if (k < 0 || k > 11) return;
      var v = DS.val(x); if (!v) return; M[k].sum += v; M[k].n++; M[k].cats[x.main] = (M[k].cats[x.main] || 0) + v;
    });
    var w = Math.max(240, host.clientWidth), h = 150, bot = 18, top = 16, bw = w / 12, max = d3.max(M, function (m) { return m.sum; }) || 1;
    var svg = d3.select(host).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).attr('class', 'mbars');
    var order = CATS.map(function (c) { return c.id; });
    M.forEach(function (m, i) {
      var y = h - bot, x0 = i * bw + bw * 0.2, ww = bw * 0.6;
      svg.append('rect').attr('x', i * bw + 1).attr('y', top).attr('width', bw - 2).attr('height', h - bot - top).attr('class', 'mhit')
        .on('mousemove', function (ev) {
          showTip('<b>' + MON[m.m] + ' ' + m.y + '</b>' + (m.sum ? '<span>' + money(m.sum) + '</span><span class="m">' + tn(m.n) + '</span>' + Object.keys(m.cats).sort(function (a, b) { return m.cats[b] - m.cats[a]; }).map(function (c) { return '<span class="m"><span class="dot" style="--c:' + catColor(c) + '"></span> ' + esc(CAT[c].name) + ' · ' + short(m.cats[c]) + '</span>'; }).join('') : '<span class="m">Немає</span>'), ev);
        }).on('mouseleave', hideTip);
      Object.keys(m.cats).sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); }).forEach(function (c) {
        var hh = m.cats[c] / max * (h - bot - top), r = svg.append('rect').attr('x', x0).attr('width', ww).attr('rx', 2).style('fill', catColor(c)).attr('class', 'mb');
        if (calm()) r.attr('y', y - hh).attr('height', Math.max(0, hh - 1));
        else r.attr('y', h - bot).attr('height', 0).transition().duration(650).delay(i * 35).ease(d3.easeCubicOut).attr('y', y - hh).attr('height', Math.max(0, hh - 1));
        y -= hh;
      });
      if (m.sum) svg.append('text').attr('x', x0 + ww / 2).attr('y', y - 4).attr('text-anchor', 'middle').attr('class', 'tv').text(short(m.sum));
      svg.append('text').attr('x', x0 + ww / 2).attr('y', h - 4).attr('text-anchor', 'middle').attr('class', 'ax').text(MON[m.m]);
    });
  }
  function miniMap(host, vals) {
    var M = window.UA_MAP, max = 0; Object.keys(vals).forEach(function (k) { if (vals[k].sum > max) max = vals[k].sum; });
    var svg = d3.select(host).append('svg').attr('viewBox', M.viewBox).attr('class', 'uamap mini');
    svg.selectAll('path').data(M.locations).enter().append('path').attr('class', 'reg').attr('d', function (d) { return d.path; })
      .style('fill', function (d) { var v = vals[d.id]; return v && v.sum ? 'var(--q' + Math.min(6, 1 + Math.floor(Math.sqrt(v.sum / max) * 6)) + ')' : 'var(--q0)'; })
      .on('mousemove', function (ev, d) { var v = vals[d.id]; showTip('<b>' + esc(REG_NAME[d.id]) + '</b>' + (v ? '<span>' + money(v.sum) + '</span><span class="m">' + v.count + ' ' + plural(v.count, 'перемога', 'перемоги', 'перемог') + '</span>' : '<span class="m">Перемог немає</span>'), ev); })
      .on('mouseleave', hideTip);
  }

  // ---------- сигнали: правила виявлення ----------
  // Кожен сигнал — подія в тендері, яка варта уваги. Дата події: для статусів і переможців — дата останньої зміни тендера
  // (точної дати рішення в даних немає), для нових тендерів — дата оголошення, для строків — кінець подання.
  var SIGT = [
    ['soon', 'Строк спливає', '⏱', 'c', 'Подання пропозицій закінчується протягом 48 годин'],
    ['retry', 'Повторна закупівля', '↻', 'a', 'Замовник знову оголосив закупівлю тієї ж категорії після відміни або невдалої'],
    ['single', 'Один учасник', '1', 'w', 'Завершена закупівля, в якій був лише один учасник'],
    ['fail', 'Відмінено / не відбулася', '✕', 'c', 'Закупівлю відмінено або визнано такою, що не відбулася'],
    ['deep', 'Велике зниження ціни', '%', 'g', 'Ціна переможця на 30% і більше нижча за очікувану'],
    ['flat', 'Без зниження ціни', '=', 'w', 'Кілька учасників, але ціна переможця майже дорівнює очікуваній (менше 0,5%)'],
    ['big', 'Великий тендер', '↑', 'a', 'Сума втричі більша за типову для цієї категорії (медіана) і понад 1 млн ₴'],
    ['newsup', 'Новий переможець', '★', 'g', 'Перша перемога постачальника в базі (база має щонайменше 60 днів історії до тендера)'],
    ['neworg', 'Новий замовник', '+', 'a', 'Перший тендер замовника в базі (база має щонайменше 60 днів історії до тендера)']
  ];
  var SIG = {}; SIGT.forEach(function (s, i) { SIG[s[0]] = { id: s[0], name: s[1], ic: s[2], cls: s[3], hint: s[4], i: i }; });
  var BASE = null;
  function baseStats() {
    if (BASE && BASE.n === D.length && BASE.d === D) return BASE;
    var med = {}, by = {}, firstWin = {}, firstOrg = {}, from = Infinity;
    D.forEach(function (x) {
      var mm = modMs(x); if (mm && mm < from) from = mm;   // база збирається за змінами, тож найраніша зміна ≈ початок збору
      (by[x.main] || (by[x.main] = [])).push(x.val);
      x.wins.forEach(function (w) { var f = firstWin[w.k]; if (!f || x.pub < f.pub) firstWin[w.k] = { pub: x.pub, id: x.id }; });
      var o = firstOrg[x.okey]; if (!o || x.pub < o.pub) firstOrg[x.okey] = { pub: x.pub, id: x.id };
    });
    Object.keys(by).forEach(function (c) { var a = by[c].sort(function (p, q) { return p - q; }); med[c] = a[Math.floor(a.length / 2)]; });
    var fails = {}; D.forEach(function (x) { if (x.st === 'cancelled' || x.st === 'unsuccessful') (fails[x.okey] || (fails[x.okey] = [])).push(x); });
    BASE = { n: D.length, d: D, med: med, firstWin: firstWin, firstOrg: firstOrg, from: from, fails: fails };
    return BASE;
  }
  function modMs(x) { var m = Date.parse(x.t.mod || ''); return isNaN(m) ? x.pub : m; }
  function signalsOf(L) {
    var B = baseStats(), now = Date.now(), out = [], hist = 60 * DAY;
    L.forEach(function (x) {
      var sv = saving(x.wins), at = modMs(x);
      if (x.g === 'open' && x.end > now && x.end - now <= 2 * DAY) out.push({ k: 'soon', x: x, at: x.end, txt: 'до ' + F.fmtDate(x.t.end, true) });
      if (x.np === 1 && x.st === 'complete') out.push({ k: 'single', x: x, at: at, txt: x.wins[0] ? 'переміг ' + orgShort(x.wins[0].n) : '' });
      if (x.st === 'cancelled' || x.st === 'unsuccessful') out.push({ k: 'fail', x: x, at: at, txt: x.st === 'cancelled' ? 'відмінено' : 'не відбулася' });
      if (sv != null && sv >= 0.3) out.push({ k: 'deep', x: x, at: at, txt: savingTxt(sv) + ' · ' + orgShort(x.wins[0].n) });
      if (sv != null && sv < 0.005 && x.np >= 2) out.push({ k: 'flat', x: x, at: at, txt: x.np + ' ' + plural(x.np, 'учасник', 'учасники', 'учасників') + ' · ' + savingTxt(sv) });
      var m = B.med[x.main]; if (m && x.val >= 3 * m && x.val >= 1e6) out.push({ k: 'big', x: x, at: x.pub, txt: 'у ' + (x.val / m).toFixed(1).replace('.', ',') + ' раза більше за типовий (' + short(m) + ' ₴)' });
      x.wins.forEach(function (w) { var f = B.firstWin[w.k]; if (f && f.id === x.id && x.pub - B.from >= hist) out.push({ k: 'newsup', x: x, at: at, txt: orgShort(w.n), key: w.k }); });
      var fo = B.firstOrg[x.okey]; if (fo && fo.id === x.id && x.pub - B.from >= hist) out.push({ k: 'neworg', x: x, at: x.pub, txt: 'перший тендер у базі' });
      if (x.st !== 'cancelled' && x.st !== 'unsuccessful') (B.fails[x.okey] || []).some(function (f) {
        if (f.pub < x.pub && x.pub - f.pub <= 45 * DAY && f.cats.some(function (c) { return x.cats.indexOf(c) >= 0; })) { out.push({ k: 'retry', x: x, at: x.pub, txt: 'після ' + (f.st === 'cancelled' ? 'відміни ' : 'невдалої ') + f.t.tid }); return true; }
        return false;
      });
    });
    return out.sort(function (a, b) { return a.k === 'soon' && b.k === 'soon' ? a.at - b.at : b.at - a.at || SIG[a.k].i - SIG[b.k].i; });
  }
  function sigCard(s) {
    var x = s.x, t = SIG[s.k];
    return '<button class="sgc" data-open-t="' + esc(x.id) + '"><span class="ic ' + t.cls + '">' + t.ic + '</span><span class="sb"><span class="t1"><b>' + t.name + '</b>' + (s.txt ? ' · ' + esc(s.txt) : '') + '</span>' +
      '<span class="t2">' + esc(x.what) + '</span><small>' + esc(cut(orgShort(x.org), 70)) + ' · ' + esc(x.reg) + '</small></span><span class="r"><b class="num">' + short(x.val) + ' ₴</b><small>' + (s.k === 'soon' ? esc(ago2(s.at)) : dshort(s.at)) + '</small></span></button>';
  }
  function ago2(t) { var h = Math.round((t - Date.now()) / 36e5); return h < 1 ? 'менше години' : 'через ' + h + ' год'; }
  function sigView() {
    var all = signalsOf(list()), cnt = {}; all.forEach(function (s) { cnt[s.k] = (cnt[s.k] || 0) + 1; });
    var off = P.sigOff || {}, S = all.filter(function (s) { return !off[s.k]; });
    var h = topbar('Сигнали') + '<div class="sgt">' + SIGT.map(function (r) {
      var t = SIG[r[0]]; return '<button class="sgf' + (off[t.id] ? '' : ' on') + '" data-sigt="' + t.id + '" title="' + esc(t.hint) + '"><span class="ic ' + t.cls + '">' + t.ic + '</span>' + t.name + '<b class="num">' + (cnt[t.id] || 0) + '</b></button>';
    }).join('') + '</div>';
    if (!S.length) return h + '<div class="card nodata" style="height:260px">За цими умовами сигналів немає</div>';
    var soon = S.filter(function (s) { return s.k === 'soon'; }), rest = S.filter(function (s) { return s.k !== 'soon'; }), lim = UI.sigLim || 120;
    var today = sod(Date.now()), groups = [], cur = null;
    rest.slice(0, lim).forEach(function (s) {
      var d = sod(s.at), name = d === today ? 'Сьогодні' : d === today - DAY ? 'Вчора' : new Date(d).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
      if (!cur || cur.name !== name) groups.push(cur = { name: name, items: [] }); cur.items.push(s);
    });
    h += '<div class="sgl" data-navset>';
    if (soon.length) h += '<section class="card sgg hot rise"><h3>Найближчі строки<span>' + soon.length + '</span></h3>' + soon.map(sigCard).join('') + '</section>';
    h += groups.map(function (g, i) { return '<section class="card sgg rise" style="animation-delay:' + Math.min(i * 0.04, 0.3) + 's"><h3>' + g.name + '<span>' + g.items.length + '</span></h3>' + g.items.map(sigCard).join('') + '</section>'; }).join('');
    h += '</div>';
    if (rest.length > lim) h += '<div style="text-align:center;margin-top:12px"><button class="f" data-act="sigmore">Показати ще (' + (rest.length - lim) + ')</button></div>';
    return h;
  }

  // ---------- конкуренти ----------

  // карта на вкладці «Контрагенти»: колір — кількість участей вибраних, у підказці — участі, перемоги, сума перемог, замовники
  var EMMAP = {
    val: function (v) { return v.n; },
    lab: function (v) { return v.n + ' ' + plural(v.n, 'участь', 'участі', 'участей'); },
    tip: function (v) { var o = Object.keys(v.orgs).length; return '<span>' + v.n + ' ' + plural(v.n, 'участь', 'участі', 'участей') + ' · ' + v.won + ' ' + plural(v.won, 'перемога', 'перемоги', 'перемог') + '</span>' + (v.sum ? '<span>' + money(v.sum) + ' — сума перемог</span>' : '') + '<span class="m">' + o + ' ' + plural(o, 'замовник', 'замовники', 'замовників') + '</span>'; }
  };
  // «Замовники за областями»: двоярусне коло (sunburst). Внутрішнє кільце — області, зовнішнє — замовники в них.
  // Клік по області розгортає її на все коло, клік у центр — назад; клік по замовнику — ці торги. Наведення показує деталі в центрі.
  function emPie(host, w, h) {
    var bySum = P.emPie === 'sum', CU = UI.emCU || {}, V = function (o) { return bySum ? o.sum : o.n; };
    var R = Object.keys(CU).map(function (k) { return CU[k]; }).filter(function (o) { return V(o) > 0; });
    host.innerHTML = '';
    if (!R.length) { host.innerHTML = '<div class="nodata">' + (bySum ? 'Перемог у вибірці немає' : 'Участей немає') + '</div>'; return; }
    var RG = {}; R.forEach(function (o) { var k = o.reg || 'Регіон не вказано'; (RG[k] || (RG[k] = [])).push(o); });
    var regs = Object.keys(RG).map(function (k) { var cs = RG[k].sort(function (a, b) { return V(b) - V(a); }); return { key: 'r:' + k, name: k, kids: cs, v: cs.reduce(function (a, o) { return a + V(o); }, 0), n: cs.reduce(function (a, o) { return a + o.n; }, 0), won: cs.reduce(function (a, o) { return a + o.won; }, 0), sum: cs.reduce(function (a, o) { return a + o.sum; }, 0) }; })
      .sort(function (a, b) { return b.v - a.v; });
    regs.forEach(function (r, i) { r.c = i < 8 ? 'var(--s' + (i + 1) + ')' : 'var(--s0)'; r.kids = r.kids.map(function (o, j) { return { key: 'o:' + o.k, o: o, name: orgShort(o.name), v: V(o), n: o.n, won: o.won, sum: o.sum, reg: r, c: 'color-mix(in srgb,' + r.c + ' ' + Math.max(38, 100 - j * 14) + '%,var(--surface))' }; }); });
    var tot = regs.reduce(function (a, r) { return a + r.v; }, 0);
    var fmt = function (v) { return bySum ? short(v) + ' ₴' : num(v); };
    var uN = function (v) { return plural(v, 'участь', 'участі', 'участей'); };
    var size = Math.max(180, Math.min(h, w * 0.5)), r = size / 2 - 8, rA = r * 0.47, rB = r * 0.7, rC = r * 0.74;
    var wrap = d3.select(host).append('div').attr('class', 'piew');
    var box = wrap.append('div').attr('class', 'pbox').style('width', size + 'px').style('height', size + 'px');
    var svg = box.append('svg').attr('width', size).attr('height', size).attr('viewBox', [-size / 2, -size / 2, size, size].join(' ')).attr('class', 'pie sb');
    var gIn = svg.append('g'), gOut = svg.append('g');
    var arcIn = d3.arc().innerRadius(rA).outerRadius(rB).cornerRadius(4).padAngle(0.012), arcOut = d3.arc().innerRadius(rC).outerRadius(r).cornerRadius(3).padAngle(0.008);
    var ctr = box.append('div').attr('class', 'pctr').style('width', (rA * 2 - 10) + 'px');
    var leg = wrap.append('div').attr('class', 'cleg');
    var focus = null, prev = {};
    function layout() {
      var A = {}, list = focus ? [focus] : regs, t = focus ? focus.v : tot, a = 0;
      list.forEach(function (rg) {
        var a0 = a, span = rg.v / t * 2 * Math.PI; A[rg.key] = [a0, a0 + span];
        var b = a0; rg.kids.forEach(function (o) { var s = o.v / rg.v * span; A[o.key] = [b, b + s]; b += s; });
        a += span;
      });
      if (focus) regs.forEach(function (rg) { if (rg === focus) return; var m = rg.key < focus.key ? 0 : 2 * Math.PI; A[rg.key] = [m, m]; rg.kids.forEach(function (o) { A[o.key] = [m, m]; }); });
      return A;
    }
    function tween(arc, P0, N0) { return function (d) { var p = P0[d.key] || [0, 0], n = N0[d.key], i0 = d3.interpolate(p[0], n[0]), i1 = d3.interpolate(p[1], n[1]); return function (t) { return arc({ startAngle: i0(t), endAngle: i1(t) }); }; }; }
    var kids = [].concat.apply([], regs.map(function (rg) { return rg.kids; })), CUR = {};
    var pIn = gIn.selectAll('path').data(regs).enter().append('path').attr('class', 'sbp ri').style('fill', function (d) { return d.c; });
    var pOut = gOut.selectAll('path').data(kids).enter().append('path').attr('class', 'sbp ro').style('fill', function (d) { return d.c; });
    function draw(anim) {
      CUR = layout();
      var tr = function (sel) { return anim && !calm() ? sel.transition().duration(650).ease(d3.easeCubicInOut) : sel; };
      if (anim && !calm()) { tr(pIn).attrTween('d', tween(arcIn, prev, CUR)); tr(pOut).attrTween('d', tween(arcOut, prev, CUR)); }
      else { pIn.attr('d', function (d) { var n = CUR[d.key]; return arcIn({ startAngle: n[0], endAngle: n[1] }); }); pOut.attr('d', function (d) { var n = CUR[d.key]; return arcOut({ startAngle: n[0], endAngle: n[1] }); }); }
      prev = CUR; center(null); legend(); hl(null);
    }
    function center(d) {
      var base = focus || null;
      if (!d && !base) { ctr.classed('on', false).html('<b class="num">' + fmt(tot) + '</b><span>' + (bySum ? 'сума перемог' : uN(tot)) + '</span><small>' + regs.length + ' обл. · ' + kids.length + ' ' + plural(kids.length, 'замовник', 'замовники', 'замовників') + '</small>'); return; }
      d = d || base;
      ctr.classed('on', true).html('<i class="cdot" style="--c:' + (d.reg ? d.reg.c : d.c) + '"></i><em>' + esc(cut(d.o ? d.name : d.name.replace(' обл.', ' область'), 54)) + '</em><b class="num">' + pct(d.v / (focus && d !== focus ? focus.v : tot)) + '</b>' +
        '<span>' + fmt(d.v) + (bySum ? '' : ' ' + uN(d.v)) + '</span><small>' + (d.o ? esc(d.reg.name) + ' · ' : d.kids.length + ' ' + plural(d.kids.length, 'замовник', 'замовники', 'замовників') + ' · ') + 'виграно ' + d.won + ' з ' + d.n + '</small>' );
    }
    function hl(d) {
      var on = function (x) { return !d || x === d || x.reg === d || (d.reg && x === d.reg); };
      pIn.classed('dim', function (x) { return !on(x); }); pOut.classed('dim', function (x) { return !on(x); });
      leg.selectAll('.clr').classed('dim', function (x) { return d && !on(x); }).classed('hot', function (x) { return x === d; });
      center(d);
    }
    function legend() {
      var items = focus ? focus.kids : regs, base = focus ? focus.v : tot, vmax = d3.max(items, function (x) { return x.v; });
      leg.html('');
      if (focus) leg.append('button').attr('class', 'clb').html('← Усі області').on('click', function () { focus = null; draw(true); });
      leg.selectAll('.clr').data(items).enter().append('button').attr('class', 'clr').attr('title', function (x) { return x.o ? x.o.name + ' — ці торги' : x.name + ' — показати замовників області'; })
        .html(function (x) {
          return '<span class="dot" style="--c:' + x.c + '"></span><span class="pn"><span>' + esc(x.o ? x.name : x.name) + '</span><small>' + (x.o ? '' : x.kids.length + ' ' + plural(x.kids.length, 'замовник', 'замовники', 'замовників') + ' · ') + 'виграно ' + x.won + ' з ' + x.n + '</small></span>' +
            '<span class="pv"><b class="num">' + fmt(x.v) + '</b><span class="pp num">' + pct(x.v / base) + '</span></span><span class="pb"><i style="width:' + (x.v / vmax * 100).toFixed(1) + '%;--c:' + x.c + '"></i></span>';
        })
        .on('mouseenter', function (ev, x) { hl(x); }).on('mouseleave', function () { hl(null); }).on('click', function (ev, x) { act(x); });
    }
    function act(x) {
      if (x.o) { hideTip(); openTL(orgShort(x.o.name) + ' · торги з участю: ' + UI.emLabel, x.o.ids, UI.emSelKeys); return; }
      focus = focus === x ? null : x; draw(true);
    }
    pIn.on('mouseenter', function (ev, x) { hl(x); }).on('click', function (ev, x) { act(x); });
    pOut.on('mouseenter', function (ev, x) { hl(x); }).on('click', function (ev, x) { act(x); });
    svg.on('mouseleave', function () { hl(null); });
    svg.append('circle').attr('r', rA - 3).attr('class', 'hole').append('title').text('Клік — усі області');
    svg.select('.hole').on('click', function () { if (focus) { focus = null; draw(true); } });
    // перша поява: кільця розкриваються від нуля
    regs.forEach(function (rg) { prev[rg.key] = [0, 0]; rg.kids.forEach(function (o) { prev[o.key] = [0, 0]; }); });
    draw(true);
  }
  // ---------- вкладка «Контрагенти» (мої контрагенти, список «ЕМ») ----------
  function allGroups() { return P.groups; }
  // кого аналізуємо: окремо вибрані → група → усі мої
  function emSel() {
    var pick = P.emPick.filter(function (k) { return isMy(k) || NAMES[k]; });
    if (pick.length) { var o = {}; pick.forEach(function (k) { o[k] = 1; }); return { keys: o, label: pick.length === 1 ? orgShort(kName(pick[0])) : pick.length + ' ' + plural(pick.length, 'контрагент', 'контрагенти', 'контрагентів'), kind: 'pick' }; }
    if (P.emG) { var g = grpById(P.emG); if (g) return { keys: ptKeys('g:' + g.id), label: g.name, kind: 'g' }; }
    return { keys: myKeys(), label: MYL, kind: 'all' };
  }
  function emView() {
    var MY = myKeys(), S = emSel(), sel = S.keys, L = list(), R = {};
    supStats(L).forEach(function (s) { R[s.key] = s; });
    var part = L.filter(function (x) { return x.pk.some(function (k) { return sel[k]; }); });
    var C = {}, OWN = {}, CU = {}, BEAT = {}, CT = {}, RG = {}, last = {}, wonT = 0, sumWon = 0, fin = 0, finW = 0, regs = {};
    var BG = P.emG ? grpById(P.emG) : null, GK = BG ? ptKeys('g:' + BG.id) : {};
    L.forEach(function (x) { x.pk.forEach(function (k) { if ((MY[k] || GK[k]) && (!last[k] || x.pub > last[k])) last[k] = x.pub; }); });
    part.forEach(function (x) {
      var ours = x.wins.filter(function (w) { return sel[w.k]; }), won = ours.length > 0, os = ours.reduce(function (a, w) { return a + w.a; }, 0);
      if (won) { wonT++; sumWon += os; }
      if (x.g === 'done' && x.ppl.length) { fin++; if (won) finW++; }
      if (x.rid) regs[x.rid] = 1;
      if (x.rid) { var rg = RG[x.rid] || (RG[x.rid] = { n: 0, won: 0, sum: 0, orgs: {} }); rg.n++; rg.orgs[x.okey] = 1; if (won) { rg.won++; rg.sum += os; } }
      var wk = {}; x.wins.forEach(function (w) { wk[w.k] = (wk[w.k] || 0) + w.a; });
      x.pk.forEach(function (k) {
        if (sel[k]) return;
        var c = C[k] || (C[k] = { k: k, n: 0, us: 0, them: 0, sum: 0, ids: [] });
        c.n++; c.ids.push(x.id); if (won) c.us++; if (wk[k] != null) { c.them++; c.sum += wk[k]; }
      });
      var mine = x.pk.filter(function (k) { return MY[k]; });
      for (var i = 0; i < mine.length; i++) for (var j = i + 1; j < mine.length; j++) {
        var a = mine[i], b = mine[j]; if (!sel[a] && !sel[b]) continue;
        var pk = a < b ? a + '|' + b : b + '|' + a, p = OWN[pk] || (OWN[pk] = { a: a < b ? a : b, b: a < b ? b : a, n: 0, ids: [] }); p.n++; p.ids.push(x.id);
      }
      var o = CU[x.okey] || (CU[x.okey] = { k: x.okey, name: x.org, n: 0, won: 0, sum: 0, ids: [], reg: x.reg });
      o.n++; o.ids.push(x.id); if (won) { o.won++; o.sum += os; }
      if (x.wins.length && !won) x.wins.forEach(function (w) { var b2 = BEAT[w.k] || (BEAT[w.k] = { k: w.k, n: 0, sum: 0, ids: [] }); if (b2.ids[b2.ids.length - 1] !== x.id) { b2.n++; b2.ids.push(x.id); } b2.sum += w.a; });
      var ct = CT[x.main] || (CT[x.main] = { c: x.main, n: 0, won: 0, sum: 0 }); ct.n++; if (won) { ct.won++; ct.sum += os; }
    });
    var comp = Object.keys(C).map(function (k) { return C[k]; }).sort(function (a, b) { return b.n - a.n || b.sum - a.sum; });
    var rivals = comp.filter(function (c) { return !MY[c.k]; });
    var cust = Object.keys(CU).map(function (k) { return CU[k]; }).sort(function (a, b) { return b.n - a.n || b.sum - a.sum; });
    var beat = Object.keys(BEAT).map(function (k) { return BEAT[k]; }).filter(function (b) { return !MY[b.k]; }).sort(function (a, b) { return b.n - a.n || b.sum - a.sum; });
    var own = Object.keys(OWN).map(function (k) { return OWN[k]; }).sort(function (a, b) { return b.n - a.n; });

    var h = topbar('Контрагенти');
    // хто вибраний
    var gb = allGroups().filter(function (g) { return g.members.some(function (k) { return MY[k]; }); });
    // база аналізу: «ЕМ» або група (випадний список); учасників бази можна відкрити банером і позначити окремих
    var baseN = BG ? BG.name : MYL, baseC = BG ? BG.members.length : P.my.length;
    h += '<section class="card emsel rise"><span class="lbl">Аналізуємо:</span>' +
      '<span class="fw"><button class="f emdd' + (S.kind !== 'pick' ? ' on' : '') + '" data-pop="emg" aria-expanded="' + (UI.pop === 'emg') + '" title="Вибрати групу">' + esc(baseN) + ' <b>' + baseC + '</b>' + ICON.down + '</button>' +
      (UI.pop === 'emg' ? '<div class="pop emgp" data-stop><div class="pt">Групи</div>' +
        '<button class="opt' + (!BG ? ' on' : '') + '" data-emsel="all"><span class="dot" style="--c:var(--s1)"></span>' + MYL + '<span class="c">' + P.my.length + '</span></button>' +
        allGroups().map(function (g, i) { return '<button class="opt' + (BG && BG.id === g.id ? ' on' : '') + '" data-emsel="g:' + esc(g.id) + '"><span class="dot" style="--c:var(--s' + ((i + 3) % 8 + 1) + ')"></span>' + esc(g.name) + '<span class="c">' + g.members.length + '</span></button>'; }).join('') +
        (allGroups().length ? '' : '<div class="faint sm" style="padding:6px 10px 8px">Інших груп ще немає. Створіть групу внизу сторінки.</div>') + '</div>' : '') + '</span>' +
      '<button class="f myl" data-act="emlist" title="Відкрити учасників «' + esc(baseN) + '» поверх сторінки й позначити, кого аналізувати">' + ICON.list + 'Учасники <b>' + baseC + '</b></button>' +
      (S.kind === 'pick' ? '<span class="pk">Вибрано: ' + esc(S.label) + '<button data-empick-clear="1" title="Прибрати вибір — аналізувати всю «' + esc(baseN) + '»">✕</button></span>' : '<span class="faint sm">усі учасники · щоб вибрати окремих, відкрийте «Учасники»</span>') +
      '<span class="grow"></span><button class="f" data-emflt="1" title="Застосувати цей вибір як фільтр «Учасник» на всіх сторінках">Фільтрувати весь сайт</button></section>';
    // показники
    var top1 = rivals[0];
    h += '<section class="kpis">' +
      '<div class="card kpi main rise"><div class="k">Торгів з участю · ' + esc(S.label) + '</div><div class="v num">' + num(part.length) + '</div><div class="d">' + num(cust.length) + ' ' + plural(cust.length, 'замовник', 'замовники', 'замовників') + ' · ' + Object.keys(regs).length + ' обл.</div></div>' +
      '<div class="card kpi rise" style="animation-delay:.04s"><div class="k">Перемог</div><div class="v num">' + num(wonT) + '</div><div class="d">' + (sumWon ? '<b>' + short(sumWon) + ' ₴</b> сума перемог' : 'сум перемог немає') + '</div></div>' +
      '<div class="card kpi rise" style="animation-delay:.08s"><div class="k">Частка перемог</div><div class="v num">' + (fin ? pct(finW / fin) : '—') + '</div><div class="d">' + (fin ? 'виграно ' + finW + ' з ' + fin + ' завершених' : 'завершених торгів з відомими учасниками немає') + '</div></div>' +
      '<div class="card kpi rise" style="animation-delay:.12s"><div class="k">Конкурентів</div><div class="v num">' + num(rivals.length) + '</div><div class="d">' + (top1 ? 'найчастіше — <b>' + esc(cut(orgShort(kName(top1.k)), 34)) + '</b> (' + top1.n + ')' : 'в обраних торгах суперників немає') + '</div></div></section>';
    // таблиця моїх контрагентів, згрупована
    var shown = {}, rowsH = '';
    function mrow(k, inG, noRm) {
      var s = R[k] || {}, on = P.emPick.indexOf(k) >= 0, g = grpOf(k), inBase = !!NAMES[k];
      return '<tr class="' + (inG ? 'gi' : '') + (on ? ' on' : '') + '"><td class="ckc"><button class="ck2' + (on ? ' on' : '') + '" data-empick="' + esc(k) + '" title="Додати до аналізу">' + (on ? '✓' : '') + '</button></td>' +
        '<td class="w">' + (inBase ? '<button class="lnk2" data-open-sup="' + esc(k) + '">' + esc(cut(orgShort(kName(k)), 70)) + '</button>' : '<span>' + esc(cut(orgShort(kName(k)), 70)) + '</span>') + (g && g.main === k ? ' <span class="gtag main">★ основний</span>' : '') +
        '<span class="sm">' + (edr(k) ? 'ЄДРПОУ ' + esc(edr(k)) : '') + (inBase ? '' : ' · у базі ще не трапляється') + '</span></td>' +
        '<td class="n num">' + (s.part || '<span class="faint">0</span>') + '</td><td class="n num">' + (s.wins || '') + '</td><td class="n num">' + (s.sum ? money(s.sum) : '') + '</td>' +
        '<td class="n num">' + (s.partK ? pct(s.winK / s.partK) : '') + '</td><td class="n num">' + (s.orgs ? Object.keys(s.orgs).length || '' : '') + '</td>' +
        '<td class="n sm">' + (last[k] ? dshort(last[k]) : '') + '</td><td class="ckc">' + (noRm ? '' : '<button class="rmx" data-myrem="' + esc(k) + '" title="Прибрати зі списку моїх">✕</button>') + '</td></tr>';
    }
    gb.forEach(function (g) {
      var gs = groupStat(g, L), ms = g.members.filter(function (k) { return MY[k]; }).sort(function (a, b) { return (a === g.main ? -1 : b === g.main ? 1 : 0) || ((R[b] || {}).part || 0) - ((R[a] || {}).part || 0); });
      rowsH += '<tr class="gh"><td class="ckc"><button class="ck2' + (S.kind === 'g' && P.emG === g.id ? ' on' : '') + '" data-emsel="g:' + esc(g.id) + '" title="Аналізувати всю групу">' + (S.kind === 'g' && P.emG === g.id ? '✓' : '') + '</button></td><td class="w"><b>' + esc(g.name) + '</b><span class="sm">' + g.members.length + ' ' + plural(g.members.length, 'учасник', 'учасники', 'учасників') + ' · основний — ' + esc(orgShort(kName(g.main))) + '</span></td>' +
        '<td class="n num">' + (gs.part || '') + '</td><td class="n num">' + (gs.wins || '') + '</td><td class="n num">' + (gs.sum ? money(gs.sum) : '') + '</td><td class="n num">' + (gs.partK ? pct(gs.winK / gs.partK) : '') + '</td><td class="n num">' + (Object.keys(gs.orgs).length || '') + '</td><td></td><td></td></tr>';
      ms.forEach(function (k) { shown[k] = 1; rowsH += mrow(k, true); });
    });
    var rest = P.my.map(function (m) { return m.k; }).filter(function (k) { return !shown[k]; }).sort(function (a, b) { return ((R[b] || {}).part || 0) - ((R[a] || {}).part || 0) || ((R[b] || {}).sum || 0) - ((R[a] || {}).sum || 0); });
    if (gb.length && rest.length) rowsH += '<tr class="gh"><td></td><td class="w" colspan="8"><b>Без групи</b></td></tr>';
    rest.forEach(function (k) { rowsH += mrow(k, false); });
    var myq = UI.myq || '', found = myq ? findK(myq, 8).filter(function (k) { return !MY[k]; }) : [];
    h += '<section class="card tbl emt xhide" data-xk="em|my" data-xt="' + MYL + '"><div class="pager" style="border-bottom:1px solid var(--line)"><span><b>' + MYL + '</b> · ' + P.my.length + ' · позначте ☐, щоб аналізувати одного чи кількох; клік по назві — досьє</span>' +
      '<label class="search sm2">' + ICON.find + '<input id="myq" placeholder="Додати контрагента: назва або ЄДРПОУ" value="' + esc(myq) + '" autocomplete="off"></label></div>' +
      (myq ? '<div class="addres">' + (found.length ? found.map(function (k) { return '<button class="f" data-myadd="' + esc(k) + '">+ ' + esc(cut(orgShort(kName(k)), 50)) + (edr(k) ? ' <span class="faint">' + esc(edr(k)) + '</span>' : '') + '</button>'; }).join('') : '<span class="faint sm">У базі не знайдено' + (myq.length < 2 ? ' — введіть щонайменше 2 символи' : '') + '</span>') + '</div>' : '') +
      '<div style="overflow:auto"><table><thead><tr><th></th><th>Контрагент</th><th style="text-align:right">Участей</th><th style="text-align:right">Перемог</th><th style="text-align:right">Сума перемог</th><th style="text-align:right" title="Виграно із завершених торгів з відомими учасниками">Частка перемог</th><th style="text-align:right">Замовників</th><th style="text-align:right">Остання участь</th><th></th></tr></thead><tbody>' + rowsH + '</tbody></table></div></section>';
    if (BG) {
      var gms = BG.members.slice().sort(function (a, b) { return (a === BG.main ? -1 : b === BG.main ? 1 : 0) || ((R[b] || {}).part || 0) - ((R[a] || {}).part || 0) || ((R[b] || {}).sum || 0) - ((R[a] || {}).sum || 0); });
      h += '<section class="card tbl emt xhide" data-xk="em|grp" data-xt="' + esc(BG.name) + '"><div class="pager" style="border-bottom:1px solid var(--line)"><span><b>' + esc(BG.name) + '</b> · ' + BG.members.length + ' ' + plural(BG.members.length, 'учасник', 'учасники', 'учасників') + ' · позначте ☐, щоб аналізувати одного чи кількох; клік по назві — досьє</span>' +
        (S.kind === 'pick' ? '<button class="f" data-empick-clear="1">Уся група</button>' : '') + '</div>' +
        '<div style="overflow:auto"><table><thead><tr><th></th><th>Учасник</th><th style="text-align:right">Участей</th><th style="text-align:right">Перемог</th><th style="text-align:right">Сума перемог</th><th style="text-align:right" title="Виграно із завершених торгів з відомими учасниками">Частка перемог</th><th style="text-align:right">Замовників</th><th style="text-align:right">Остання участь</th><th></th></tr></thead><tbody>' +
        gms.map(function (k) { return mrow(k, false, true); }).join('') + '</tbody></table></div></section>';
    }
    if (!part.length) return h + '<section class="card nodata rise" style="height:200px;margin-top:12px">За поточними фільтрами торгів з участю «' + esc(S.label) + '» немає. Спробуйте період «Увесь час».</section>' + groupsCard();
    // карта й діаграма по вибірці: де й у кого брали участь
    h += '<section class="grid emtop"><div class="card ch rise"><h3>Карта<span class="r">' + (FL.region ? 'клік по області — назад до всієї України' : Object.keys(RG).length + ' обл. · клік по області фільтрує все') + '</span></h3><div class="hint">Торги з участю «' + esc(S.label) + '» за областями · насиченість кольору = кількість участей</div>' +
      '<div class="mapw" id="emmap"><div class="legend">менше<i style="background:var(--q1)"></i><i style="background:var(--q2)"></i><i style="background:var(--q3)"></i><i style="background:var(--q4)"></i><i style="background:var(--q5)"></i><i style="background:var(--q6)"></i>більше</div></div></div>' +
      '<div class="card ch rise"><h3>Замовники за областями<span class="r seg"><button data-empie="n" class="' + (P.emPie === 'sum' ? '' : 'on') + '">Участі</button><button data-empie="sum" class="' + (P.emPie === 'sum' ? 'on' : '') + '">Сума перемог</button></span></h3><div class="hint">Внутрішнє кільце — області, зовнішнє — замовники (' + (P.emPie === 'sum' ? 'сума перемог' : 'участі') + ') · клік по області — розгорнути, по замовнику — ці торги</div><div id="empie" style="height:320px"></div></div></section>';
    // з ким заходили в торги / до кого ходили
    var mx = comp.length ? comp[0].n : 1;
    h += '<section class="grid g2 emg"><div class="card ch rise"><h3>З ким заходили в одні торги<span class="r">клік по числу — ці торги</span></h3><div class="hint">Рахунок — у скількох із цих торгів виграли ми : виграв він · <span class="gtag my">' + MYL + '</span> — ваш контрагент</div>' + (comp.length ? '' : '<div class="nodata">Інших учасників у цих торгах немає</div>') + '<div class="emr">' +
      comp.slice(0, 25).map(function (c) {
        return '<div class="er"><button class="nm" data-open-sup="' + esc(c.k) + '">' + esc(cut(orgShort(kName(c.k)), 44)) + '</button>' + gtag(c.k) + myTag(c.k) +
          '<span class="bar"><i style="width:' + (c.n / mx * 100).toFixed(1) + '%"></i></span><button class="cnt num" data-tlc="' + esc(c.k) + '" title="Спільні торги">' + c.n + '</button>' +
          '<span class="sc num"><b class="' + (c.us > c.them ? 'good' : '') + '">' + c.us + '</b>:<b class="' + (c.them > c.us ? 'bad' : '') + '">' + c.them + '</b></span></div>';
      }).join('') + (comp.length > 25 ? '<div class="faint sm" style="padding:6px 2px">Ще ' + (comp.length - 25) + ' учасників</div>' : '') + '</div></div>' +
      '<div class="card ch rise"><h3>Постачальники<span class="r">замовники, до яких ходили · клік по числу — ці торги</span></h3><div class="hint">Участей · перемог · сума перемог</div><div class="emr">' +
      cust.slice(0, 25).map(function (o) {
        return '<div class="er cu"><button class="nm" data-open-org="' + esc(o.k) + '">' + esc(cut(orgShort(o.name), 52)) + '<small>' + esc(o.reg || '') + '</small></button><button class="cnt num" data-tlo="' + esc(o.k) + '" title="Торги цього замовника з нашою участю">' + o.n + '</button>' +
          '<span class="num w2">' + (o.won ? '<b class="good">' + o.won + '</b>' : '<span class="faint">0</span>') + '</span><span class="num s2">' + (o.sum ? short(o.sum) + ' ₴' : '') + '</span></div>';
      }).join('') + (cust.length > 25 ? '<div class="faint sm" style="padding:6px 2px">Ще ' + (cust.length - 25) + ' замовників</div>' : '') + '</div></div></section>';
    // хто обходить / свої разом
    h += '<section class="grid g2 emg"><div class="card ch rise"><h3>Хто виграє, коли ми програємо<span class="r">клік по числу — ці торги</span></h3><div class="hint">Переможці торгів, де ми брали участь і не виграли</div>' +
      (beat.length ? '<div class="emr">' + beat.slice(0, 15).map(function (b) {
        return '<div class="er"><button class="nm" data-open-sup="' + esc(b.k) + '">' + esc(cut(orgShort(kName(b.k)), 44)) + '</button>' + gtag(b.k) + '<button class="cnt num" data-tlb="' + esc(b.k) + '">' + b.n + '</button><span class="num s2">' + (b.sum ? short(b.sum) + ' ₴' : '') + '</span></div>';
      }).join('') + '</div>' : '<div class="nodata">Програшів у вибірці немає</div>') + '</div>' +
      '<div class="card ch rise"><h3>Свої разом в одних торгах<span class="r">клік — ці торги</span></h3><div class="hint">Пари ваших контрагентів, що брали участь в одних і тих самих торгах</div>' +
      (own.length ? '<div class="emr">' + own.slice(0, 15).map(function (p, i) {
        return '<div class="er"><span class="nm2">' + esc(cut(orgShort(kName(p.a)), 30)) + ' <i>+</i> ' + esc(cut(orgShort(kName(p.b)), 30)) + '</span><button class="cnt num" data-tlp="' + i + '">' + p.n + '</button></div>';
      }).join('') + '</div>' : '<div class="nodata">Ваші контрагенти разом в одних торгах не траплялися</div>') + '</div></section>';
    UI.emRG = RG; UI.emOwn = own; UI.emC = C; UI.emCU = CU; UI.emB = BEAT; UI.emSelKeys = sel; UI.emLabel = S.label;
    // категорії й помісячно
    var cts = Object.keys(CT).map(function (c) { return CT[c]; }).sort(function (a, b) { return b.n - a.n; }), cmx = cts.length ? cts[0].n : 1;
    var now = new Date(), months = [], mk = {};
    for (var i = 11; i >= 0; i--) { var d = new Date(now.getFullYear(), now.getMonth() - i, 1), key = d.getFullYear() + '-' + d.getMonth(); mk[key] = months.length; months.push({ l: MON[d.getMonth()], y: d.getFullYear(), p: 0, w: 0 }); }
    list({ period: 1 }).forEach(function (x) { if (!x.pk.some(function (k) { return sel[k]; })) return; var d = new Date(x.pub), j = mk[d.getFullYear() + '-' + d.getMonth()]; if (j == null) return; months[j].p++; if (x.wins.some(function (w) { return sel[w.k]; })) months[j].w++; });
    var mmx = Math.max.apply(null, months.map(function (m) { return m.p; }).concat([1]));
    h += '<section class="grid g2 emg"><div class="card ch rise"><h3>Категорії<span class="r">участей · перемог</span></h3><div class="hint">Кожен тендер — за основною категорією</div><div class="emc">' +
      cts.map(function (c) {
        return '<div class="ec"><span class="dot" style="--c:' + catColor(c.c) + '"></span><span class="cn">' + esc(CAT[c.c] ? CAT[c.c].name : c.c) + '</span><span class="bar"><i style="width:' + (c.n / cmx * 100).toFixed(1) + '%;background:color-mix(in srgb,' + catColor(c.c) + ' 30%,transparent)"><u style="width:' + (c.n ? c.won / c.n * 100 : 0).toFixed(1) + '%;background:' + catColor(c.c) + '"></u></i></span><span class="num">' + c.n + ' · <b>' + c.won + '</b></span><span class="num s2">' + (c.sum ? short(c.sum) + ' ₴' : '') + '</span></div>';
      }).join('') + '</div></div>' +
      '<div class="card ch rise"><h3>Помісячно<span class="r">останні 12 місяців · усі фільтри, крім періоду</span></h3><div class="hint"><span class="lg p"></span>участей <span class="lg w"></span>перемог</div><div class="emm">' +
      months.map(function (m) { return '<div class="mc" title="' + m.l + ' ' + m.y + ': участей ' + m.p + ', перемог ' + m.w + '"><div class="bs"><i class="p" style="height:' + (m.p / mmx * 100).toFixed(1) + '%"><u style="height:' + (m.p ? m.w / m.p * 100 : 0).toFixed(1) + '%"></u></i></div><b class="num">' + (m.p || '') + '</b><span>' + m.l + '</span></div>'; }).join('') + '</div></div></section>';
    // останні торги
    var rec = part.slice().sort(function (a, b) { return b.pub - a.pub; }).slice(0, 40);
    h += '<section class="card ch rise" style="margin-top:12px"><h3>Останні торги з участю<span class="r">' + tn(part.length) + ' · показано ' + rec.length + '</span></h3>' + mrows(rec, function (o) {
      var our = o.wins.filter(function (w) { return sel[w.k]; })[0];
      if (our) return '<span class="tag win">' + esc(cut(orgShort(our.n), 22)) + '</span>';
      if (o.wins.length) return '<span class="tag">→ ' + esc(cut(orgShort(o.wins[0].n), 22)) + '</span>';
      return '<span class="tag">' + esc(F.statusName(o.st)) + '</span>';
    }) + '</section>';
    return h + groupsCard();
  }
  // редагування груп: основний + пов’язані
  function groupsCard() {
    var G = allGroups();
    var h = '<section class="card ch rise grc" style="margin-top:12px"><h3>Групи контрагентів<span class="r">' + gsBadge() + '<button class="f" data-gnew="1">+ Нова група</button></span></h3>' +
      '<div class="hint">На ринку контрагенти працюють групами: основний і пов’язані з ним. Групи можна складати з будь-яких учасників — ваших і конкурентів. Вони доступні у фільтрі «Учасник», у таблиці «Постачальники» (режим «Групами») і в досьє.</div>';
    if (!G.length) return h + '<div class="nodata" style="height:90px">Груп ще немає — натисніть «+ Нова група»</div></section>';
    return h + G.map(function (g) {
      var q = (UI.gq && UI.gq.id === g.id) ? UI.gq.q : '', found = q ? findK(q, 6).filter(function (k) { return g.members.indexOf(k) < 0; }) : [];
      return '<div class="grp"><div class="gh2"><b>' + esc(g.name) + '</b><span class="faint sm">' + g.members.length + ' ' + plural(g.members.length, 'учасник', 'учасники', 'учасників') + '</span><span class="grow"></span>' +
        '<button class="f" data-gflt="' + esc(g.id) + '" title="Фільтр «Учасник» за цією групою на всіх сторінках">Фільтр</button><button class="f" data-gren="' + esc(g.id) + '">Перейменувати</button><button class="f danger" data-gdel="' + esc(g.id) + '">Видалити</button></div>' +
        '<div class="gms">' + (g.members.length ? g.members.slice().sort(function (a, b) { return a === g.main ? -1 : b === g.main ? 1 : 0; }).map(function (k) {
          var m = k === g.main;
          return '<span class="gc' + (m ? ' main' : '') + '">' + (m ? '<span class="st" title="Основний">★</span>' : '<button class="st" data-gmain="' + esc(g.id + '|' + k) + '" title="Зробити основним">☆</button>') +
            '<button class="lnk2" data-open-sup="' + esc(k) + '">' + esc(cut(orgShort(kName(k)), 40)) + '</button>' + myTag(k) + '<button class="rm" data-grem="' + esc(g.id + '|' + k) + '" title="Прибрати з групи">✕</button></span>';
        }).join('') : '<span class="faint sm">Порожня — додайте учасників через пошук</span>') + '</div>' +
        '<label class="search sm2">' + ICON.find + '<input id="gq-' + esc(g.id) + '" data-gq="' + esc(g.id) + '" placeholder="Додати учасника: назва або ЄДРПОУ" value="' + esc(q) + '" autocomplete="off"></label>' +
        (q ? '<div class="addres">' + (found.length ? found.map(function (k) { var o = grpOf(k); return '<button class="f" data-gadd="' + esc(g.id + '|' + k) + '">+ ' + esc(cut(orgShort(kName(k)), 50)) + (edr(k) ? ' <span class="faint">' + esc(edr(k)) + '</span>' : '') + (o ? ' <span class="faint">(зараз у «' + esc(o.name) + '»)</span>' : '') + '</button>'; }).join('') : '<span class="faint sm">У базі не знайдено</span>') + '</div>' : '') + '</div>';
    }).join('') + '</section>';
  }

  function compView() {
    var L = list(), R = supStats(L), W = R.filter(function (s) { return s.wins; }).sort(function (a, b) { return b.sum - a.sum; });
    var tot = W.reduce(function (s, r) { return s + r.sum; }, 0), A = agg(L);
    var hhi = tot ? W.reduce(function (s, r) { var q = r.sum / tot * 100; return s + q * q; }, 0) : 0;
    var top5 = tot ? W.slice(0, 5).reduce(function (s, r) { return s + r.sum; }, 0) / tot : 0;
    var allW = []; L.forEach(function (x) { allW = allW.concat(x.wins); }); var sv = saving(allW);
    var B = baseStats(), r0 = range(), fresh = W.filter(function (s) { var f = B.firstWin[s.key]; return f && f.pub >= r0[0] && f.pub < r0[1] && f.pub - B.from >= 60 * DAY; });
    var h = topbar('Конкуренти');
    h += '<section class="kpis">' +
      '<div class="card kpi main rise"><div class="k">Постачальників-переможців</div><div class="v num">' + num(W.length) + '</div><div class="d">' + num(R.length) + ' ' + plural(R.length, 'учасник', 'учасники', 'учасників') + ' загалом' + (fresh.length ? ' · <b>' + fresh.length + '</b> ' + plural(fresh.length, 'новий', 'нові', 'нових') : '') + '</div></div>' +
      '<div class="card kpi rise" style="animation-delay:.04s"><div class="k">Частка п’ятірки лідерів</div><div class="v num">' + (tot ? pct(top5) : '—') + '</div><div class="d">' + (tot ? (hhi >= 2500 ? 'ринок <b>дуже концентрований</b>' : hhi >= 1500 ? 'ринок <b>помірно концентрований</b>' : 'ринок <b>конкурентний</b>') + ' · HHI ' + num(hhi) : 'перемог ще немає') + '</div></div>' +
      '<div class="card kpi rise" style="animation-delay:.08s"><div class="k">Учасників на тендер</div><div class="v num">' + (A.npN ? A.avg.toFixed(1).replace('.', ',') : '—') + '</div><div class="d">' + (A.npN ? '<b>' + A.single.length + '</b> ' + plural(A.single.length, 'завершений', 'завершені', 'завершених') + ' з одним учасником' : '') + '</div></div>' +
      '<div class="card kpi rise" style="animation-delay:.12s"><div class="k">Середнє зниження ціни</div><div class="v num">' + (sv != null ? savingTxt(sv) : '—') + '</div><div class="d">ціна переможців проти очікуваної</div></div></section>';
    if (!W.length && !R.length) return h + '<div class="card nodata" style="height:300px">За цими умовами учасників немає</div>';
    h += '<section class="grid"><div class="card ch rise" style="animation-delay:.14s"><h3>Участь і перемоги<span class="r">клік — досьє</span></h3><div class="hint">Праворуч — частіше беруть участь, вище — частіше виграють; розмір = сума перемог. Лише ті, хто брав участь у 2+ завершених тендерах з відомими учасниками</div><div id="scat" style="height:330px"></div></div>' +
      '<div class="card ch rise" style="animation-delay:.18s"><h3>Лідери категорій<span class="r">частка суми перемог</span></h3><div class="hint">Три найбільші переможці в кожній категорії · клік — досьє</div><div class="lead">' + leaders(L) + '</div></div></section>';
    h += '<section class="card ch rise" style="margin-top:12px;animation-delay:.22s"><h3>Особисті зустрічі<span class="r">рахунок у спільних тендерах · клік по клітинці — ці тендери</span></h3><div class="hint">Рядок проти стовпця: скільки разів переміг постачальник рядка : скільки — суперник. Темніше — частіше зустрічалися</div><div id="h2h">' + h2h(L) + '</div></section>';
    h += '<section class="row2c"><div class="card ch rise" style="animation-delay:.26s"><h3>Найактивніші за участю</h3><div class="hint">Скільки тендерів, скільки виграли · клік — досьє</div>' +
      listBars(R.slice().sort(function (a, b) { return b.part - a.part || b.sum - a.sum; }).slice(0, 10).map(function (s) { return { key: s.key, name: s.name, sum: s.part, sub: s.won + ' з ' + s.part + ' виграно' }; }), 'data-open-sup') + '</div>' +
      '<div class="card ch rise" style="animation-delay:.3s"><h3>Нові переможці періоду<span class="r">' + fresh.length + '</span></h3><div class="hint">Перша перемога в базі — в обраному періоді</div>' +
      (fresh.length ? listBars(fresh.slice(0, 10).map(function (s) { return { key: s.key, name: s.name, sum: s.sum, sub: s.wins + ' ' + plural(s.wins, 'перемога', 'перемоги', 'перемог') }; }), 'data-open-sup') : '<div class="nodata">' + (B.from > Date.now() - 90 * DAY ? 'Потрібно більше історії в базі, щоб визначати новачків' : 'Нових переможців немає') + '</div>') + '</div></section>';
    return h;
  }
  function leaders(L) {
    var m = {};
    L.forEach(function (x) { x.wins.forEach(function (w) { if (!w.a) return; var c = m[x.main] || (m[x.main] = { tot: 0, s: {} }); c.tot += w.a; c.s[w.k] = (c.s[w.k] || 0) + w.a; }); });
    var cats = Object.keys(m).sort(function (a, b) { return m[b].tot - m[a].tot; });
    if (!cats.length) return '<div class="nodata">Перемог ще немає</div>';
    return cats.map(function (c) {
      var C = m[c], ks = Object.keys(C.s).sort(function (a, b) { return C.s[b] - C.s[a]; }), top = ks.slice(0, 3), rest = C.tot - top.reduce(function (s, k) { return s + C.s[k]; }, 0);
      return '<div class="ld"><div class="lh"><span class="dot" style="--c:' + catColor(c) + '"></span><b>' + esc(CAT[c].name) + '</b><span class="faint">' + short(C.tot) + ' ₴ · ' + ks.length + ' ' + plural(ks.length, 'переможець', 'переможці', 'переможців') + '</span></div>' +
        '<div class="lb">' + top.map(function (k, i) { return '<button data-open-sup="' + esc(k) + '" style="flex-grow:' + (C.s[k] / C.tot * 100).toFixed(2) + ';background:' + catColor(c) + ';opacity:' + [1, .7, .48][i] + '" data-tip2="' + esc(orgShort(NAMES[k])) + '|' + money(C.s[k]) + '|' + pct(C.s[k] / C.tot) + ' перемог у категорії"></button>'; }).join('') +
        (rest > 0 ? '<i style="flex-grow:' + (rest / C.tot * 100).toFixed(2) + '"></i>' : '') + '</div>' +
        '<div class="ln">' + top.map(function (k, i) { return '<button data-open-sup="' + esc(k) + '"><span class="num">' + (i + 1) + '.</span> ' + esc(cut(orgShort(NAMES[k]), 30)) + ' <b>' + pct(C.s[k] / C.tot) + '</b></button>'; }).join('') + '</div></div>';
    }).join('');
  }
  function meets(L) {
    var M = {};
    L.forEach(function (x) {
      if (x.pk.length < 2 || x.g === 'open') return;
      var win = {}; x.wins.forEach(function (w) { win[w.k] = 1; });
      x.pk.forEach(function (a) { x.pk.forEach(function (b) {
        if (a === b) return; var k = a + '|' + b, r = M[k] || (M[k] = { n: 0, a: 0, b: 0, ids: [] });
        r.n++; r.ids.push(x.id); if (win[a] && !win[b]) r.a++; if (win[b] && !win[a]) r.b++;
      }); });
    });
    return M;
  }
  function h2h(L) {
    var M = meets(L), deg = {};
    Object.keys(M).forEach(function (k) { var a = k.split('|')[0]; deg[a] = (deg[a] || 0) + M[k].n; });
    var top = Object.keys(deg).sort(function (a, b) { return deg[b] - deg[a]; }).slice(0, 10);
    if (top.length < 2) return '<div class="nodata">Замало тендерів з кількома відомими учасниками</div>';
    var mx = 1; top.forEach(function (a) { top.forEach(function (b) { var r = M[a + '|' + b]; if (r && r.n > mx) mx = r.n; }); });
    var h = '<div style="overflow:auto"><table class="mx"><thead><tr><th></th>' + top.map(function (b, i) { return '<th title="' + esc(NAMES[b]) + '"><button data-open-sup="' + esc(b) + '">' + (i + 1) + '. ' + esc(cut(orgShort(NAMES[b]).replace(/^(ТОВ|ФОП|ПП|ДП)\s+/, ''), 14)) + '</button></th>'; }).join('') + '</tr></thead><tbody>';
    top.forEach(function (a, i) {
      h += '<tr><th><button data-open-sup="' + esc(a) + '">' + (i + 1) + '. ' + esc(cut(orgShort(NAMES[a]), 34)) + '</button></th>';
      top.forEach(function (b) {
        var r = M[a + '|' + b];
        if (a === b) h += '<td class="me"></td>';
        else if (!r) h += '<td></td>';
        else { var lv = 1 + Math.min(5, Math.floor(Math.sqrt(r.n / mx) * 5.999));
          h += '<td><button class="cell" data-open-pair="' + esc(a + '|' + b) + '" style="--b:var(--q' + lv + ')" title="' + r.n + ' ' + plural(r.n, 'зустріч', 'зустрічі', 'зустрічей') + '"><span class="' + (r.a > r.b ? 'good' : r.a < r.b ? 'bad' : '') + '">' + r.a + ':' + r.b + '</span></button></td>'; }
      });
      h += '</tr>';
    });
    return h + '</tbody></table></div>';
  }
  function pairCard(key) {
    var p = key.split('|'), a = p[0], b = p[1], L = scope().filter(function (x) { return x.g !== 'open' && x.pk.indexOf(a) >= 0 && x.pk.indexOf(b) >= 0; }).sort(function (x, y) { return y.pub - x.pub; });
    var wa = 0, wb = 0, sa = 0, sb = 0;
    L.forEach(function (x) { var A1 = x.wins.filter(function (w) { return w.k === a; }), B1 = x.wins.filter(function (w) { return w.k === b; }); if (A1.length && !B1.length) wa++; if (B1.length && !A1.length) wb++; A1.forEach(function (w) { sa += w.a; }); B1.forEach(function (w) { sb += w.a; }); });
    var h = '<div class="ds-tools">' + scopeBar() + '</div><div class="vs"><button class="vsd" data-open-sup="' + esc(a) + '">' + ava(NAMES[a], 'sup') + '<b>' + esc(orgShort(NAMES[a])) + '</b><small>' + (sa ? short(sa) + ' ₴ перемог' : 'без перемог') + '</small></button>' +
      '<div class="score num"><span class="' + (wa > wb ? 'good' : '') + '">' + wa + '</span><i>:</i><span class="' + (wb > wa ? 'good' : '') + '">' + wb + '</span><small>' + tn(L.length) + ' разом</small></div>' +
      '<button class="vsd" data-open-sup="' + esc(b) + '">' + ava(NAMES[b], 'sup') + '<b>' + esc(orgShort(NAMES[b])) + '</b><small>' + (sb ? short(sb) + ' ₴ перемог' : 'без перемог') + '</small></button></div>';
    if (!L.length) return h + '<div class="nodata">За обраними умовами спільних тендерів немає</div>';
    return h + sec('Спільні тендери', L.length) + mrows(L, function (o) {
      var w = o.wins.filter(function (v) { return v.k === a || v.k === b; })[0];
      return w ? '<span class="tag win">' + esc(cut(orgShort(w.n), 22)) + '</span>' : o.wins.length ? '<span class="tag">' + esc(cut(orgShort(o.wins[0].n), 22)) + '</span>' : '<span class="tag">' + esc(F.statusName(o.st)) + '</span>';
    });
  }
  function scatter(host, L, w, h) {
    var R = supStats(L).filter(function (s) { return s.partK >= 2; });
    if (R.length < 2) { host.innerHTML = '<div class="nodata">Замало завершених тендерів з відомими учасниками</div>'; return; }
    var m = { l: 40, r: 14, t: 12, b: 30 }, xmax = d3.max(R, function (s) { return s.partK; });
    var x = d3.scaleSqrt().domain([0, xmax * 1.08]).range([m.l, w - m.r]), y = d3.scaleLinear().domain([0, 1]).range([h - m.b, m.t]);
    var rr = d3.scaleSqrt().domain([0, d3.max(R, function (s) { return s.sum; }) || 1]).range([4, 22]);
    var svg = d3.select(host).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).attr('class', 'scat');
    [0, .25, .5, .75, 1].forEach(function (v) { svg.append('line').attr('class', 'gl').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y(v)).attr('y2', y(v)); svg.append('text').attr('class', 'ax').attr('x', m.l - 8).attr('y', y(v)).attr('dy', '0.32em').attr('text-anchor', 'end').text(v * 100 + '%'); });
    x.ticks(5).filter(function (v) { return v > 0 && v === Math.round(v); }).forEach(function (v) { svg.append('text').attr('class', 'ax').attr('x', x(v)).attr('y', h - m.b + 16).attr('text-anchor', 'middle').text(v); });
    svg.append('text').attr('class', 'ax').attr('x', w - m.r).attr('y', h - 2).attr('text-anchor', 'end').text('участей у завершених тендерах →');
    var top = R.slice().sort(function (a, b) { return b.sum - a.sum; }), lab = {}; top.slice(0, 7).forEach(function (s) { lab[s.key] = 1; });
    var g = svg.selectAll('g.pt').data(top.slice().reverse()).enter().append('g').attr('class', 'pt').attr('transform', function (s) { return 'translate(' + x(s.partK) + ',' + y(s.winK / s.partK) + ')'; })
      .on('mousemove', function (ev, s) { showTip('<b>' + esc(cut(orgShort(s.name), 60)) + '</b><span>Виграв ' + s.winK + ' з ' + s.partK + ' (' + pct(s.winK / s.partK) + ')</span><span class="m">' + (s.sum ? money(s.sum) + ' перемог' : 'без перемог') + '</span><span class="h">Клік — досьє</span>', ev); })
      .on('mouseleave', hideTip).on('click', function (ev, s) { hideTip(); openD('sup', s.key); });
    g.append('circle').attr('r', calm() ? function (s) { return rr(s.sum); } : 0).style('fill', function (s) { return s.sum ? catColor(Object.keys(s.cats).sort(function (a, b) { return s.cats[b] - s.cats[a]; })[0]) : 'var(--s0)'; })
      .call(function (c) { if (!calm()) c.transition().duration(700).delay(function (s, i) { return i * 12; }).ease(d3.easeBackOut).attr('r', function (s) { return rr(s.sum); }); });
    var placed = [];   // підписи, що не налазять один на одного
    top.slice(0, 7).forEach(function (s) { var px = x(s.partK), py = y(s.winK / s.partK); if (placed.some(function (q) { return Math.abs(q[1] - py) < 14 && Math.abs(q[0] - px) < 120; })) delete lab[s.key]; else placed.push([px, py]); });
    g.filter(function (s) { return lab[s.key]; }).append('text').attr('class', 'pl').attr('text-anchor', function (s) { return x(s.partK) > w * 0.72 ? 'end' : 'start'; })
      .attr('x', function (s) { var o = rr(s.sum) + 5; return x(s.partK) > w * 0.72 ? -o : o; }).attr('dy', '0.32em')
      .text(function (s) { return cut(orgShort(s.name).replace(/^(ТОВ|ФОП|ПП|ДП)\s+/, ''), 22); });
  }

  // ---------- моє: обране, нотатки, стеження (зберігаються лише на цьому комп’ютері, у mt_pc_v1) ----------
  function favOn(id) { return !!(P.fav && P.fav[id]); }
  function watchOf(k, key) { return (P.watch || []).filter(function (w) { return w.k === k && w.key === key; })[0]; }
  function watchMatch(w, x) {
    if (w.k === 'org') return x.okey === w.key;
    if (w.k === 'sup') return x.pk.indexOf(w.key) >= 0;
    return passF(x, Object.assign(defF(), w.f || {}), { period: 1 });
  }
  function watchNews(w) {
    var nw = [], ch = [];
    D.forEach(function (x) { if (!watchMatch(w, x)) return; if (x.pub > w.seen) nw.push(x); else if (modMs(x) > w.seen) ch.push(x); });
    nw.sort(function (a, b) { return b.pub - a.pub; }); ch.sort(function (a, b) { return modMs(b) - modMs(a); });
    return { nw: nw, ch: ch };
  }
  function unseen() { return (P.watch || []).reduce(function (s, w) { var n = watchNews(w); return s + n.nw.length + n.ch.length; }, 0); }
  function toggleWatch(k, key, name, f) {
    P.watch = P.watch || [];
    var w = watchOf(k, key);
    if (w) { P.watch.splice(P.watch.indexOf(w), 1); toast('Більше не стежу: ' + cut(orgShort(name), 40)); }
    else { P.watch.unshift({ k: k, key: key, name: name, f: f || null, seen: Date.now(), at: Date.now() }); toast('Стежу: ' + cut(orgShort(name), 40) + '. Нове з’явиться в розділі «Моє»'); }
    saveP();
  }
  function watchBtn(k, key, name) {
    var on = !!watchOf(k, key);
    return '<button class="f' + (on ? ' on' : '') + '" data-watch="' + k + '|' + esc(key) + '" data-wname="' + esc(name) + '" title="' + (on ? 'Не стежити' : 'Показувати нові тендери й зміни в розділі «Моє»') + '">' + ICON.bell + (on ? 'Стежу' : 'Стежити') + '</button>';
  }
  function noteBox(key, label) {
    var n = (P.notes || {})[key];
    return '<div class="nbox"><textarea data-note="' + esc(key) + '" data-nlabel="' + esc(label) + '" rows="' + (n && n.t ? 3 : 1) + '" placeholder="Нотатка для себе…">' + esc(n ? n.t : '') + '</textarea>' +
      '<small class="ns">' + (n && n.t ? 'Збережено ' + esc(dfull(n.at)) : 'Бачите лише ви, зберігається на цьому комп’ютері') + '</small></div>';
  }
  var nT;
  function saveNote(el) {
    P.notes = P.notes || {};
    var k = el.dataset.note, v = el.value.replace(/\s+$/, '');
    if (v) P.notes[k] = { t: v, at: Date.now(), name: el.dataset.nlabel }; else delete P.notes[k];
    el.rows = v ? Math.max(3, Math.min(10, v.split('\n').length + 1)) : 1;
    clearTimeout(nT); nT = setTimeout(function () { saveP(); var s = el.parentNode && el.parentNode.querySelector('.ns'); if (s) s.textContent = v ? 'Збережено' : 'Нотатку видалено'; }, 350);
  }
  function openNoteTarget(k) {
    var p = k.indexOf(':'), kind = k.slice(0, p), key = k.slice(p + 1);
    openD(kind === 't' ? 't' : kind, key);
  }
  // ---------- «Сплячі» клієнти: раніше купували в «ЕМ», а останні N місяців — лише в конкурентів ----------
  // Враховано фільтри категорій, регіону й мінімальної суми; період і решта фільтрів тут не діють (потрібна вся історія).
  var SLC = { key: '', rows: [] };
  function sleepQ() { return P.slq === 6 ? 6 : 3; }
  function sleepRows(q) {
    q = q || sleepQ();
    var key = [D.length, F.S.lastSync, Math.floor(Date.now() / 36e5), q, FL.min, FL.cats.join(','), FL.region, P.my.map(function (m) { return m.k; }).join(',')].join('|');
    if (SLC.key === key) return SLC.rows;
    var MY = myKeys(), now = Date.now(), cut0 = now - q * 30.44 * DAY, C = {};
    D.forEach(function (x) {
      if (x.val < FL.min) return;
      if (FL.cats.length && !x.cats.some(function (c) { return FL.cats.indexOf(c) >= 0; })) return;
      if (FL.region && x.reg !== FL.region) return;
      var c = C[x.okey] || (C[x.okey] = { k: x.okey, name: x.org, reg: x.reg, q: q, emN: 0, emSum: 0, emLast: 0, emWho: {}, emNow: 0, lostN: 0, lostSum: 0, lostIds: [], lastLost: 0, rv: {}, bid: 0, nobid: 0, open: [] });
      if (x.g === 'open' && (!(x.end > 0) || x.end > now)) c.open.push(x);
      var ours = x.wins.filter(function (w) { return MY[w.k]; });
      if (x.pub < cut0) {
        if (!ours.length) return;
        c.emN++; if (x.pub > c.emLast) c.emLast = x.pub;
        ours.forEach(function (w) { c.emSum += w.a || 0; c.emWho[w.k] = (c.emWho[w.k] || 0) + (w.a || 1); });
        return;
      }
      if (ours.length) { c.emNow++; return; }
      if (!x.wins.length) return;
      var s = 0;
      x.wins.forEach(function (w) { s += w.a || 0; var r = c.rv[w.k] || (c.rv[w.k] = { k: w.k, n: 0, sum: 0 }); if (r.last !== x.id) { r.n++; r.last = x.id; } r.sum += w.a || 0; });
      c.lostN++; c.lostSum += s || x.val; c.lostIds.push(x.id); if (x.pub > c.lastLost) c.lastLost = x.pub;
      if (x.pk.some(function (k) { return MY[k]; })) c.bid++; else c.nobid++;
    });
    var rows = Object.keys(C).map(function (k) { return C[k]; }).filter(function (c) { return c.emN && !c.emNow && c.lostN; });
    rows.forEach(function (c) {
      c.rivals = Object.keys(c.rv).map(function (k) { return c.rv[k]; }).sort(function (a, b) { return b.sum - a.sum || b.n - a.n; });
      c.emTop = Object.keys(c.emWho).sort(function (a, b) { return c.emWho[b] - c.emWho[a]; })[0] || '';
      c.open.sort(function (a, b) { return (a.end || 9e15) - (b.end || 9e15); });
    });
    rows.sort(function (a, b) { return b.lostSum - a.lostSum; });
    SLC.key = key; SLC.rows = rows;
    return rows;
  }
  function sleepMgr(k) { var a = TEAM.st === 'ok' && TEAM.assign[k]; return a ? a.m : ''; }
  function sleepNavN() { if (!P.my.length || !D.length) return ''; var me = meMgr(), R = sleepRows(); if (me) R = R.filter(function (r) { return sleepMgr(r.k) === me.email; }); return R.length ? num(R.length) : ''; }
  function sleepMyNote(email, other) {
    if (!P.my.length) return '';
    var n = sleepRows().filter(function (r) { return sleepMgr(r.k) === email; }).length;
    return n ? '<button class="f slmy" data-view="sleep">' + ICON.zz + '<span><b>' + n + ' ' + (other ? plural(n, 'клініка', 'клініки', 'клінік') + ' менеджера' : plural(n, 'ваша клініка', 'ваші клініки', 'ваших клінік')) + '</b> останні ' + sleepQ() + ' міс. купують лише в конкурентів — список дзвінків →</span></button>' : '';
  }
  function sleepFilter(R) {
    var me = meMgr(), m = UI.slm != null ? UI.slm : me ? 'me' : '';
    UI.slm = m;
    if (m === 'me') return me ? R.filter(function (r) { return sleepMgr(r.k) === me.email; }) : R;
    if (m === '-') return R.filter(function (r) { return !sleepMgr(r.k); });
    if (m) return R.filter(function (r) { return sleepMgr(r.k) === m; });
    return R;
  }
  function sleepView() {
    var q = sleepQ(), all = sleepRows(q), R = sleepFilter(all), me = meMgr();
    var cn = !FL.cats.length ? 'усі' : FL.cats.length === 1 ? CAT[FL.cats[0]].name : FL.cats.length + ' ' + plural(FL.cats.length, 'категорія', 'категорії', 'категорій'), mn = MINS.filter(function (m) { return m[0] === FL.min; })[0];
    // тут діють лише категорії, регіон і сума — інші фільтри сторінок не показуємо
    var h = '<div class="bar"><h1>Сплячі клієнти</h1>' + chip('cats', 'Категорії', cn, FL.cats.length) + chip('region', 'Регіон', FL.region ? FL.region.replace(' обл.', '') : 'уся Україна', FL.region) + chip('min', 'Сума', mn ? mn[1] : '', FL.min !== MIN_SUM) +
      '<span class="grow"></span><button class="f" data-act="pal">' + ICON.find + 'Швидкий пошук <span class="kbd">Ctrl K</span></button></div>';
    var mOpts = '<option value="">Усі менеджери (' + all.length + ')</option>' + (me ? '<option value="me"' + (UI.slm === 'me' ? ' selected' : '') + '>Мої клініки</option>' : '') +
      (TEAM.st === 'ok' ? TEAM.managers.filter(function (m) { return !me || m.email !== me.email; }).map(function (m) { var n = all.filter(function (r) { return sleepMgr(r.k) === m.email; }).length; return '<option value="' + esc(m.email) + '"' + (UI.slm === m.email ? ' selected' : '') + '>' + esc(m.name) + ' (' + n + ')</option>'; }).join('') +
        '<option value="-"' + (UI.slm === '-' ? ' selected' : '') + '>Без менеджера (' + all.filter(function (r) { return !sleepMgr(r.k); }).length + ')</option>' : '');
    h += '<section class="card slbar rise"><div class="sltx"><b>Хто це:</b> замовники, які раніше купували в «' + MYL + '», а за останні ' + q + ' міс. купили лише в конкурентів (жодної нашої перемоги). Найбільші втрати — першими.</div>' +
      '<div class="slctl"><span class="faint sm">Тихо вже</span><span class="seg"><button data-slq="3" class="' + (q === 3 ? 'on' : '') + '">3 міс.</button><button data-slq="6" class="' + (q === 6 ? 'on' : '') + '">6 міс.</button></span>' +
      '<select class="f" id="slm">' + mOpts + '</select><span class="grow"></span><button class="f" data-slcsv="1"' + (R.length ? '' : ' disabled') + '>' + ICON.dl + 'Список дзвінків (CSV)</button></div></section>';
    if (!P.my.length) return h + '<section class="card nodata rise" style="height:220px">Список «' + MYL + '» порожній — додайте свої контрагенти в розділі «Контрагенти», і тут з’являться клієнти, які перестали в нас купувати.</section>';
    if (!R.length) return h + '<section class="card nodata rise" style="height:220px">' + (all.length ? 'У вибраного менеджера сплячих клієнтів немає.' : 'Сплячих клієнтів немає: усі, хто купував у нас, і далі купують у нас' + (FL.cats.length || FL.region ? ' (з урахуванням фільтрів категорій і регіону)' : '') + '.') + '</section>';
    var lost = R.reduce(function (s, r) { return s + r.lostSum; }, 0), bid = R.reduce(function (s, r) { return s + r.bid; }, 0), nob = R.reduce(function (s, r) { return s + r.nobid; }, 0), op = R.filter(function (r) { return r.open.length; }).length;
    var RV = {}; R.forEach(function (r) { r.rivals.forEach(function (v) { var t = RV[v.k] || (RV[v.k] = { k: v.k, sum: 0, c: 0 }); t.sum += v.sum; t.c++; }); });
    var top = Object.keys(RV).map(function (k) { return RV[k]; }).sort(function (a, b) { return b.sum - a.sum; })[0];
    h += '<section class="kpis">' +
      '<div class="card kpi main rise"><div class="k">Сплячих клієнтів</div><div class="v num">' + num(R.length) + '</div><div class="d">' + (op ? '<b>' + op + '</b> зараз мають відкритий тендер' : 'відкритих тендерів у них зараз немає') + '</div></div>' +
      '<div class="card kpi rise" style="animation-delay:.04s"><div class="k">Пішло конкурентам за ' + q + ' міс.</div><div class="v num">' + short(lost) + ' ₴</div><div class="d">' + tn(bid + nob) + '</div></div>' +
      '<div class="card kpi rise" style="animation-delay:.08s"><div class="k">Ми навіть не подавались</div><div class="v num">' + (bid + nob ? pct(nob / (bid + nob)) : '—') + '</div><div class="d">' + nob + ' без нашої участі · ' + bid + ' програли</div></div>' +
      '<div class="card kpi rise" style="animation-delay:.12s"><div class="k">Забирає найбільше</div><div class="v sm2">' + (top ? esc(cut(orgShort(kName(top.k)), 30)) : '—') + '</div><div class="d">' + (top ? short(top.sum) + ' ₴ · у ' + top.c + ' ' + plural(top.c, 'клієнта', 'клієнтів', 'клієнтів') : '') + '</div></div></section>';
    var showMgr = TEAM.st === 'ok' && TEAM.managers.length;
    h += '<section class="card tbl sltbl rise"><div style="overflow:auto"><table><thead><tr><th>Замовник</th>' + (showMgr ? '<th>Менеджер</th>' : '') + '<th>Купували в «' + MYL + '»</th><th style="text-align:right">У конкурентів за ' + q + ' міс.</th><th>У кого купують</th><th>Ми в цих торгах</th><th>Зараз</th></tr></thead><tbody>' +
      R.map(function (r) {
        var cur = sleepMgr(r.k), o = r.open[0];
        return '<tr><td class="w"><button class="lnk2" data-open-org="' + esc(r.k) + '">' + esc(cut(orgShort(r.name), 80)) + '</button><span class="sm">' + esc([r.reg, edr(r.k) ? 'ЄДРПОУ ' + edr(r.k) : ''].filter(Boolean).join(' · ')) + '</span></td>' +
          (showMgr ? '<td><select class="f mgrsel sm' + (cur ? ' on' : '') + '" data-mgr="' + esc(r.k) + '" data-mgrn="' + esc(r.name) + '"><option value="">—</option>' + TEAM.managers.map(function (m) { return '<option value="' + esc(m.email) + '"' + (m.email === cur ? ' selected' : '') + '>' + esc(m.name.split(' ').slice(0, 2).join(' ')) + '</option>'; }).join('') + '</select></td>' : '') +
          '<td><b>' + dfull(r.emLast) + '</b><span class="sm">' + tn(r.emN) + (r.emSum ? ' · ' + short(r.emSum) + ' ₴' : '') + (r.emTop ? '<br>' + esc(cut(orgShort(kName(r.emTop)), 34)) : '') + '</span></td>' +
          '<td class="n"><b>' + short(r.lostSum) + ' ₴</b><button class="lnk sm" data-sltl="' + esc(r.k) + '" title="Показати ці торги">' + tn(r.lostN) + '</button></td>' +
          '<td>' + r.rivals.slice(0, 2).map(function (v) { return '<div class="slrv"><button class="lnk2" data-open-sup="' + esc(v.k) + '" title="' + esc(kName(v.k)) + '">' + esc(cut(orgShort(kName(v.k)), 30)) + '</button><span class="num">' + (v.sum ? short(v.sum) + ' ₴' : tn(v.n)) + '</span></div>'; }).join('') + (r.rivals.length > 2 ? '<span class="sm faint">+ ще ' + (r.rivals.length - 2) + '</span>' : '') + '</td>' +
          '<td class="sm">' + [r.bid ? 'програли ' + r.bid : '', r.nobid ? 'не подавались ' + r.nobid : ''].filter(Boolean).join('<br>') + '</td>' +
          '<td>' + (o ? '<button class="tag win" data-open-t="' + esc(o.id) + '" title="' + esc(o.what || '') + '">відкритий' + (o.end ? ' до ' + dshort(o.end) : '') + (r.open.length > 1 ? ' · +' + (r.open.length - 1) : '') + '</button>' : '<span class="faint sm">відкритих немає<br>востаннє купили ' + dshort(r.lastLost) + '</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="pager"><span class="faint sm">Враховано фільтри категорій, регіону й суми; період не діє — порівнюємо всю історію в базі. Клік по кількості торгів — ці торги, по назві — досьє.</span></div></section>';
    UI.slRows = R;
    return h;
  }
  function sleepCsv() {
    var R = UI.slRows || [], q = sleepQ();
    var head = ['Менеджер', 'Замовник', 'ЄДРПОУ', 'Регіон', 'Остання покупка в ' + MYL, 'Покупок в ' + MYL, 'Сума в ' + MYL + ', грн', 'Через кого (' + MYL + ')', 'У конкурентів за ' + q + ' міс., грн', 'Тендерів у конкурентів', 'Головний конкурент', 'Сума головного конкурента, грн', 'Інші конкуренти', 'Ми програли', 'Ми не подавались', 'Відкритий тендер зараз', 'Кінець подання', 'Посилання на відкритий тендер'];
    var cell = function (v) { v = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    var money0 = function (v) { return String(Math.round(v || 0)); };
    var rows = R.map(function (r) {
      var m = sleepMgr(r.k), o = r.open[0], t0 = r.rivals[0];
      return [m ? mgrName(m) : '', r.name, edr(r.k), r.reg, dfull(r.emLast), r.emN, money0(r.emSum), r.emTop ? kName(r.emTop) : '', money0(r.lostSum), r.lostN, t0 ? kName(t0.k) : '', t0 ? money0(t0.sum) : '',
        r.rivals.slice(1, 4).map(function (v) { return kName(v.k); }).join('; '), r.bid, r.nobid, o ? (o.what || o.t.tid) : '', o && o.end ? dfull(o.end) : '', o ? F.prozorroUrl(o.t) : ''];
    });
    var text = '﻿' + [head].concat(rows).map(function (r) { return r.map(cell).join(';'); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })); a.download = 'splyachi-kliyenty-' + isoDay(Date.now()) + '.csv';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
  }

  // ---------- «Моє»: персональний робочий стіл ----------
  function myGreet() { var h = new Date().getHours(); return h < 5 ? 'Доброї ночі' : h < 12 ? 'Доброго ранку' : h < 18 ? 'Добрий день' : h < 23 ? 'Добрий вечір' : 'Доброї ночі'; }
  function myCountdown(t) { var l = t - Date.now(), d = Math.floor(l / DAY), hh = Math.floor((l % DAY) / 36e5); return l <= 0 ? 'завершено' : d ? d + ' дн ' + hh + ' год' : hh ? hh + ' год ' + Math.floor((l % 36e5) / 6e4) + ' хв' : Math.max(1, Math.floor(l / 6e4)) + ' хв'; }
  // помісячні суми закупівель замовника за 12 місяців — для міні-графіка на плитці
  function mySpark(L) {
    var n = new Date(), b = []; for (var i = 11; i >= 0; i--) b.push({ y: new Date(n.getFullYear(), n.getMonth() - i, 1).getTime(), v: 0 });
    L.forEach(function (x) { for (var j = 11; j >= 0; j--) if (x.pub >= b[j].y) { b[j].v += x.val || 0; break; } });
    var mx = Math.max.apply(null, b.map(function (q) { return q.v; }).concat([1]));
    return '<span class="spk" title="Закупівлі за 12 місяців">' + b.map(function (q) { return '<i style="height:' + (q.v ? Math.max(8, q.v / mx * 100) : 4).toFixed(0) + '%"' + (q.v ? '' : ' class="z"') + '></i>'; }).join('') + '</span>';
  }
  function clinicTiles(keys) {
    var cab = UI.view === 'my' && !!cabMode();
    var by = {}; D.forEach(function (x) { if (keys[x.okey]) (by[x.okey] = by[x.okey] || []).push(x); });
    var now = Date.now(), y0 = now - 365 * DAY, sl = {}; if (P.my.length) sleepRows().forEach(function (r) { sl[r.k] = 1; });
    var rows = Object.keys(keys).map(function (k) {
      var L = by[k] || [], open = L.filter(function (x) { return x.g === 'open' && (!(x.end > 0) || x.end > now); }).sort(function (a, b) { return (a.end || 9e15) - (b.end || 9e15); });
      return { k: k, L: L, name: L[0] ? L[0].org : TEAM.assign[k] && TEAM.assign[k].n || k, reg: L[0] ? L[0].reg : '', open: open, last: L.reduce(function (m, x) { return Math.max(m, x.pub || 0); }, 0),
        sum: L.filter(function (x) { return x.pub >= y0; }).reduce(function (s, x) { return s + (x.val || 0); }, 0), sleep: !!sl[k] };
    });
    rows.sort(function (a, b) { return (b.open.length ? 1 : 0) - (a.open.length ? 1 : 0) || (a.open[0] ? (a.open[0].end || 9e15) - ((b.open[0] || {}).end || 9e15) : 0) || b.sum - a.sum; });
    return '<div class="ctiles">' + rows.map(function (r) {
      var o = r.open[0];
      return '<button class="ctile' + (r.open.length ? ' hot' : '') + (cab && UI.drw === r.k ? ' on' : '') + '" ' + (cab ? 'data-mycl="' + esc(r.k) + '" data-mycln="' + esc(r.name) + '" data-ct="Картка клієнта"' : 'data-open-org="' + esc(r.k) + '"') + '><span class="ct-h"><b>' + esc(cut(orgShort(r.name), 60)) + '</b>' + (r.sleep ? '<span class="ct-z" title="Останні місяці купує лише в конкурентів">' + ICON.zz + '</span>' : '') + '</span>' +
        '<span class="ct-m">' + esc(r.reg || '') + (r.L.length ? ' · ' + tn(r.L.length) : '') + '</span>' +
        '<span class="ct-b"><span class="ct-v"><b class="num">' + (r.sum ? short(r.sum) + ' ₴' : '—') + '</b><small>за рік</small></span>' + mySpark(r.L) + '</span>' +
        '<span class="ct-f">' + (o ? '<span class="ct-o">' + r.open.length + ' ' + plural(r.open.length, 'відкритий', 'відкриті', 'відкритих') + (o.end ? ' · до ' + dshort(o.end) : '') + '</span>' : '<span class="faint">' + (r.last ? 'останній ' + dfull(r.last) : 'тендерів у базі ще немає') + '</span>') + '</span></button>';
    }).join('') + '</div>';
  }
  function myClinics(A) {
    if (!A.on) return '';
    var card = '';
    var me = A.me, keys = Object.keys(TEAM.assign);
    if (me) {
      var mine = {}; keys.forEach(function (k) { if (TEAM.assign[k].m === me.email) mine[k] = 1; });
      var n = Object.keys(mine).length;
      return '<section class="card mb rise" id="mycl"><div class="mb-h"><h2>' + (A.other ? 'Клієнти · ' + esc(me.name.split(/\s+/).slice(0, 2).join(' ')) : cabMode() ? 'Мої клієнти' : 'Мої клініки') + '<span>' + n + '</span></h2><span class="faint sm">' + (cabMode() ? 'клік — картка клієнта' : 'спільне для команди · Google-таблиця') + '</span></div>' + card +
        (n ? clinicTiles(mine) : '<p class="empty">' + (A.other ? 'За цим менеджером поки не закріплено жодної клініки.' : 'Поки за вами не закріплено жодної клініки. Відкрийте досьє замовника й виберіть себе в полі «Менеджер».') + '</p>') + sleepMyNote(me.email, A.other) + '</section>';
    }
    if (!keys.length) return card ? '<section class="card mb rise" id="mycl">' + card + '</section>' : '';
    var per = {}; keys.forEach(function (k) { var m = TEAM.assign[k].m; (per[m] = per[m] || {})[k] = 1; });
    var order = TEAM.managers.map(function (m) { return m.email; }).filter(function (e) { return per[e]; }).concat(Object.keys(per).filter(function (e) { return !TEAM.managers.some(function (m) { return m.email === e; }); }));
    return '<section class="card mb rise" id="mycl"><div class="mb-h"><h2>' + (cabMode() ? 'Клієнти менеджерів' : 'Клініки менеджерів') + '<span>' + keys.length + '</span></h2><span class="faint sm">' + (cabMode() ? 'клік — картка клієнта' : 'менеджер, який увійшов своєю поштою, бачить тут лише свої') + '</span></div>' + card + order.map(function (e, i) {
      var ks = per[e], n = Object.keys(ks).length, op = D.filter(function (x) { return ks[x.okey] && x.g === 'open'; }).length, nm = mgrName(e);
      return '<details class="mgrg"' + (i ? '' : ' open') + '><summary><span class="av">' + esc(nm.split(' ').slice(0, 2).map(function (s) { return s.charAt(0); }).join('')) + '</span><b>' + esc(nm) + '</b><span class="faint">' + n + ' ' + plural(n, 'клініка', 'клініки', 'клінік') + (op ? ' · ' + op + ' ' + plural(op, 'відкритий тендер', 'відкриті тендери', 'відкритих тендерів') : '') + '</span></summary>' + clinicTiles(ks) + '</details>';
    }).join('') + '</section>';
  }
  // Чий робочий стіл показувати: за замовчуванням — того, хто увійшов; '*' — уся команда
  function myAs() {
    var on = gsUrl() && TEAM.st === 'ok', self = on ? meMgr() : null, e = (cabRole() === 'manager' ? '' : UI.myAs) || (self ? self.email : '*');
    if (!on) return { on: false, self: null, me: null, other: false };
    var me = e === '*' ? null : TEAM.managers.filter(function (m) { return m.email === e; })[0] || { email: e, name: mgrName(e) };
    return { on: true, self: self, me: me, other: !!me && (!self || me.email !== self.email), all: !me };
  }
  function myAsPick(A) {
    if (!A.on || !TEAM.managers.length || cabRole() === 'manager' || cabMode() === 'tender') return '';
    var cur = A.me ? A.me.email : '*';
    return '<label class="chip sel" title="Показати робочий стіл іншого менеджера">' + ICON.org + '<select id="myas">' +
      TEAM.managers.map(function (m) { return '<option value="' + esc(m.email) + '"' + (m.email === cur ? ' selected' : '') + '>' + esc(m.name) + (A.self && A.self.email === m.email ? ' (я)' : '') + '</option>'; }).join('') +
      '<option value="*"' + (cur === '*' ? ' selected' : '') + '>Уся команда</option></select></label>';
  }
  // ---------- Кабінети у «Моє»: менеджер / керівник відділу і тендерний менеджер (адмін перемикається між ними) ----------
  // Нотатки під клієнта, план роботи й виконання плану зберігає Google-скрипт (action=cab / cabSave): їх бачать автор, керівник відділу й адмін.
  var CAB = { st: '', role: '', me: '', notes: [], tasks: [], plan: [], busy: false, err: '', t: 0, saving: false };
  function cabRole() { return CAB.role || TEAM.role || (TEAM.admin ? 'admin' : ''); }
  function cabBoss() { var r = cabRole(); return r === 'admin' || r === 'head'; }
  // який кабінет показувати: тендерний відділ — тендерний; адмін — на вибір; менеджер і керівник — кабінет менеджера
  function cabMode() { var r = cabRole(); if (r === 'tender') return 'tender'; if (r === 'admin') return P.cab === 'tender' ? 'tender' : 'mgr'; return r === 'manager' || r === 'head' ? 'mgr' : ''; }
  // перемальовка зі збереженням прокрутки панелей (банер, бокова картка, підсумок)
  var CAB_SCR = ['.cfull-b', '.cdrw-b', '.cdash'];
  function cabRender() {
    var keep = {}; CAB_SCR.forEach(function (q) { var e = document.querySelector(q); if (e) keep[q] = e.scrollTop; });
    render();
    CAB_SCR.forEach(function (q) { var e = document.querySelector(q); if (e && keep[q]) e.scrollTop = keep[q]; });
  }
  function cabPull(force) {
    var u = gsUrl(); if (!u || CAB.busy || !cabRole()) return;
    if (!force && CAB.st && Date.now() - CAB.t < 5 * 60000) return;
    CAB.busy = true;
    F.authReady().then(function () { return F.fetch(u + '?action=cab&limit=1' + F.authQ(), { redirect: 'follow', cache: 'no-store' }); }).then(gsJson).then(function (j) {
      CAB.busy = false; cabAdopt(j); if (UI.view === 'my') cabRender();
    }).catch(function () { CAB.busy = false; if (CAB.st !== 'ok') { CAB.st = 'err'; CAB.err = 'Не вдалося отримати дані кабінету. Перевірте інтернет і спробуйте ще раз.'; } CAB.t = Date.now(); if (UI.view === 'my') cabRender(); });
  }
  function cabAdopt(j) {
    CAB.t = Date.now();
    if (!j || j.app !== 'medtender') { CAB.st = 'err'; CAB.err = 'Сервер відповів не так, як очікувалось.'; return false; }
    if (j.error) { CAB.st = j.error === 'CAB_DENIED' ? 'no' : 'err'; CAB.err = j.message || j.error; return false; }
    if (j.action !== 'cab') { CAB.st = 'old'; return false; }
    CAB.st = 'ok'; CAB.err = ''; CAB.role = j.role || ''; CAB.me = j.me || ''; CAB.notes = j.notes || []; CAB.tasks = j.tasks || []; CAB.plan = j.plan || [];
    return true;
  }
  // запис через GET (як і решта сайту): kind note|task, op add|edit|del|done
  function cabSave(q, ok) {
    var u = gsUrl(); if (!u) return;
    if (CAB.st !== 'ok') { toast(CAB.st === 'old' ? 'Оновіть файл auth у Apps Script і зробіть нове розгортання' : 'Кабінет ще не завантажився'); return; }
    if (CAB.saving) { toast('Зачекайте: попередня зміна ще зберігається'); return; }
    CAB.saving = true;
    var qs = Object.keys(q).map(function (k) { return '&' + k + '=' + encodeURIComponent(q[k] == null ? '' : q[k]); }).join('');
    F.authReady().then(function () { return F.fetch(u + '?action=cabSave&limit=1' + qs + F.authQ(), { redirect: 'follow', cache: 'no-store' }); }).then(gsJson).then(function (j) {
      CAB.saving = false;
      if (j && j.error && j.error !== 'CAB_DENIED') { toast(j.message || 'Не вдалося зберегти'); return; }
      if (cabAdopt(j)) { if (ok) toast(ok); } else if (CAB.st === 'old') toast('Оновіть файл auth у Apps Script і зробіть нове розгортання');
      cabRender();
    }).catch(function () { CAB.saving = false; toast('Не вдалося зберегти. Перевірте інтернет і спробуйте ще раз.'); });
  }
  function cabState(what) {   // повідомлення замість блоку, поки даних немає
    if (CAB.st === 'ok') return '';
    if (CAB.st === 'old') return '<p class="empty">Скрипт на сервері ще старий: оновіть файл auth у Apps Script і зробіть нове розгортання — тоді тут з’являться ' + what + '.</p>';
    if (CAB.st === 'no' || CAB.st === 'err') return '<p class="empty">' + esc(CAB.err) + '</p>';
    return '<div class="csk"><i></i><i></i><i></i></div>';
  }
  // ---- хто увійшов: ім’я й посада (з аркушів «Співробітники»/«Менеджери», інакше з Google-входу)
  var ROLE_L = { admin: 'Адміністратор', head: 'Керівник відділу', tender: 'Тендерний менеджер', manager: 'Менеджер' };
  function nameIF(n) { var w = String(n || '').trim().split(/\s+/).filter(Boolean); return w.length >= 2 ? w[1] + ' ' + w[0] : w[0] || ''; }   // «Прізвище Ім’я По батькові» → «Ім’я Прізвище»
  function idtName() {
    try {
      var t = String(F.S.idt || '').split('.')[1]; if (!t) return P.myName || '';
      t = t.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '=';
      var b = atob(t), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
      var n = String(JSON.parse(new TextDecoder().decode(u)).name || '').trim();
      if (n && n !== P.myName) { P.myName = n; saveP(); }
      return n || P.myName || '';
    } catch (e) { return P.myName || ''; }
  }
  function myIdent() {
    var e = rightsMail(), n = TEAM.name ? nameIF(TEAM.name) : '', m = meMgr();
    if (!n && m) n = nameIF(m.name);
    if (!n) n = idtName();
    var r = cabRole(), pos = TEAM.pos ? TEAM.pos.charAt(0).toUpperCase() + TEAM.pos.slice(1) : ROLE_L[r] || '';
    if (r === 'admin' && TEAM.pos) pos += ' · адміністратор';
    n = n || (e ? e.split('@')[0] : '');
    return { n: n, e: e, pos: pos, ini: n.split(/\s+/).slice(0, 2).map(function (s) { return s.charAt(0); }).join('').toUpperCase() || '?' };
  }
  function myIdentHtml() {
    var I = myIdent(); if (!I.n) return '';
    return '<div class="mh-me"><span class="mh-av">' + esc(I.ini) + '</span><span class="mh-mi"><b>' + esc(I.n) + '</b><small>' + esc([I.pos, I.e].filter(Boolean).join(' · ')) + '</small></span></div>';
  }
  function surOf(n) { return String(n || '').trim().split(/\s+/)[0].toLowerCase(); }
  // проєкти менеджера (або всієї команди) з таблиці проєктів
  function cabProj(me) {
    if (PJ.st !== 'ok') return [];
    if (!me) return PJ.R;
    var s = surOf(me.name); if (s.length < 3) return [];
    return PJ.R.filter(function (r) { return (r.mgrs || [r.mgr]).some(function (m) { return String(m).toLowerCase().indexOf(s) >= 0; }); });
  }
  function cabProjState() {
    if (PJ.st === 'ok') return '';
    if (!PJ.busy && (!PJ.st || Date.now() - (PJ.tf || 0) > 60000)) { PJ.tf = Date.now(); pjPull(); }   // після помилки — не частіше ніж раз на хвилину
    if (PJ.st === 'old') return '<p class="empty">Скрипт на сервері ще старий: оновіть файл auth у Apps Script.</p>';
    if (PJ.st === 'no' || PJ.st === 'err') return '<p class="empty">' + esc(PJ.err || 'Таблиця проєктів недоступна.') + '</p>';
    return '<div class="csk"><i></i><i></i><i></i></div>';
  }
  function cabClKey(r) { var e = pjEdr(r.edr); return e ? 'e:' + e : 'n:' + String(r.cl || '').trim(); }
  function cabOwner(t) { return t.fr || t.by; }
  function cabWho(e) {
    var n = mgrName(e); if (n === e) { var s = (TEAM.staff || []).filter(function (x) { return x.email === e; })[0]; if (s) n = s.name; }
    if (n === e && e === rightsMail()) { var I = myIdent(); if (I.n) return I.n; }
    return n === e ? String(e || '').split('@')[0] : n.split(/\s+/).slice(0, 2).join(' ');
  }
  function cabIni(e) { return cabWho(e).split(/\s+/).slice(0, 2).map(function (s) { return s.charAt(0); }).join('').toUpperCase(); }
  function cabMeFor(A) { return A.me ? A.me.email : CAB.me || rightsMail(); }
  function pjSt(r) { return String(r.st || '').replace(/^\d+(\.\d+)?\.?\s*/, ''); }
  var SGC = { work: 'acc', bid: 'vio', ship: 'warn', done: 'good', lost: 'mute', move: 'mute' };
  function stChip(r) { return '<span class="cst ' + (SGC[r.sg] || 'mute') + '">' + esc(cut(pjSt(r), 30)) + '</span>'; }

  // ---- виконання плану: справжні дані з аркуша «Виконання плану», а поки він порожній — демо
  function cabHash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
  function cabPlanData() {
    if (CAB.plan.length) return { demo: false, R: CAB.plan };
    var n = new Date(), Y = n.getFullYear(), M = n.getMonth(), frac = Math.min(1, n.getDate() / new Date(Y, M + 1, 0).getDate()), R = [];
    TEAM.managers.forEach(function (m) {
      var base = 1.2e6 + cabHash(m.email) * 2.8e6;
      for (var i = 0; i < 12; i++) {
        var p = Math.round(base * (0.8 + cabHash(m.email + i) * 0.45) / 1e4) * 1e4, k = 0.62 + cabHash(m.email + 'f' + i) * 0.55;
        R.push({ e: m.email, m: Y + '-' + String(i + 1).padStart(2, '0'), p: p, f: i < M ? Math.round(p * k) : i === M ? Math.round(p * k * frac) : 0 });
      }
    });
    return { demo: true, R: R };
  }
  function cabPct(f, p) { return p > 0 ? f / p : 0; }
  function pctCls(v) { return v >= 1 ? 'ok' : v >= 0.8 ? 'mid' : 'low'; }
  function cabRing(v, size, lbl) {
    var r = 42, c = 2 * Math.PI * r, w = Math.max(0, Math.min(1, v));
    return '<svg class="cring ' + pctCls(v) + '" viewBox="0 0 100 100" width="' + size + '" height="' + size + '" style="--c:' + c.toFixed(1) + ';--o:' + (c * (1 - w)).toFixed(1) + '"><circle cx="50" cy="50" r="' + r + '" class="bg"/><circle cx="50" cy="50" r="' + r + '" class="fg" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - w)).toFixed(1) + '" transform="rotate(-90 50 50)"/>' +
      '<text x="50" y="' + (lbl ? 52 : 57) + '" text-anchor="middle">' + Math.round(v * 100) + '%</text>' + (lbl ? '<text x="50" y="66" text-anchor="middle" class="sm">' + esc(lbl) + '</text>' : '') + '</svg>';
  }
  function cabPlanFor(A) {
    var P0 = cabPlanData(), em = A.me ? A.me.email : null, n = new Date(), Y = String(n.getFullYear()), cm = Y + '-' + String(n.getMonth() + 1).padStart(2, '0');
    var R = P0.R.filter(function (x) { return (!em || x.e === em) && x.m.slice(0, 4) === Y; });
    var mon = []; for (var i = 1; i <= 12; i++) { var k = Y + '-' + String(i).padStart(2, '0'), L = R.filter(function (x) { return x.m === k; }); mon.push({ k: k, p: L.reduce(function (a, x) { return a + x.p; }, 0), f: L.reduce(function (a, x) { return a + x.f; }, 0) }); }
    var cur = mon.filter(function (x) { return x.k === cm; })[0] || { p: 0, f: 0 }, ytd = mon.filter(function (x) { return x.k <= cm; }).reduce(function (a, x) { return { p: a.p + x.p, f: a.f + x.f }; }, { p: 0, f: 0 });
    var per = {}; if (!em) P0.R.forEach(function (x) { if (x.m === cm) { var o = per[x.e] || (per[x.e] = { p: 0, f: 0 }); o.p += x.p; o.f += x.f; } });
    var dim = new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate(), fc = n.getDate() > 1 ? cur.f / (n.getDate() - 0.5) * dim : cur.f;   // прогноз за поточним темпом
    return { demo: P0.demo, mon: mon, cur: cur, ytd: ytd, cm: cm, per: per, has: R.length > 0, fc: Math.max(cur.f, fc), dl: dim - n.getDate() + 1 };
  }
  var MONS = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'];
  var MONF = ['січень', 'лютий', 'березень', 'квітень', 'травень', 'червень', 'липень', 'серпень', 'вересень', 'жовтень', 'листопад', 'грудень'];
  function cabBars(D0, cls) {
    var mx = Math.max.apply(null, D0.mon.map(function (m) { return Math.max(m.p, m.f); }).concat([1]));
    return '<div class="' + cls + '" role="img" aria-label="План і факт по місяцях">' + D0.mon.map(function (m, i) {
      var pc = cabPct(m.f, m.p), cur = m.k === D0.cm, fut = m.k > D0.cm;
      var tip = MONF[i] + ': ' + (fut ? 'план ' + short(m.p) + ' ₴' : 'факт ' + short(m.f) + ' з ' + short(m.p) + ' ₴ · ' + Math.round(pc * 100) + '%') + (cur ? ' · прогноз ' + short(D0.fc) + ' ₴' : '');
      return '<div class="cpb' + (cur ? ' cur' : '') + (fut ? ' fut' : '') + '" data-ct="' + esc(tip) + '" style="--i:' + i + '"><span class="cpb-c"><i class="p" style="height:' + (m.p / mx * 100).toFixed(1) + '%"></i>' +
        (cur && D0.fc > m.f ? '<i class="fc" style="height:' + Math.min(100, D0.fc / mx * 100).toFixed(1) + '%"></i>' : '') + '<i class="f ' + pctCls(pc) + '" style="height:' + (m.f / mx * 100).toFixed(1) + '%"></i></span><span class="cpb-n">' + MONS[i] + '</span></div>';
    }).join('') + '</div>';
  }
  function cabPlanBox(A) {
    var D0 = cabPlanFor(A), n = new Date(), demo = D0.demo ? '<span class="cdemo" data-ct="Справжні план і факт з’являться, коли їх внесуть в аркуш «Виконання плану» Google-таблиці">демо-дані</span>' : '';
    var h = '<section class="card mb cab-plan rise" id="cplan"><div class="mb-h"><h2>Виконання плану' + demo + '</h2><span class="faint sm">' + esc(MONF[n.getMonth()]) + ' ' + n.getFullYear() + (A.me ? '' : ' · уся команда') + '</span></div>';
    if (!D0.has && !(!A.me && Object.keys(D0.per).length)) return h + '<p class="empty">Для ' + (A.me ? 'цього менеджера' : 'команди') + ' плану ще немає.</p></section>';
    var cp = cabPct(D0.cur.f, D0.cur.p), yp = cabPct(D0.ytd.f, D0.ytd.p), left = Math.max(0, D0.cur.p - D0.cur.f), fp = cabPct(D0.fc, D0.cur.p);
    h += '<div class="cp-top">' + cabRing(cp, 118, 'місяць') + '<div class="cp-k"><div><span class="l">Факт місяця</span><b class="num">' + short(D0.cur.f) + ' ₴</b><span class="s">з плану ' + short(D0.cur.p) + ' ₴</span></div>' +
      '<div class="' + (fp >= 1 ? 'good' : fp < 0.8 ? 'bad' : '') + '"><span class="l">Прогноз</span><b class="num">' + short(D0.fc) + ' ₴</b><span class="s">за поточним темпом · ' + Math.round(fp * 100) + '% плану</span></div>' +
      '<div><span class="l">Залишилось</span><b class="num">' + (left ? short(left) + ' ₴' : '✓ виконано') + '</b><span class="s">' + (left ? D0.dl + ' ' + plural(D0.dl, 'день', 'дні', 'днів') + ' · ' + short(left / Math.max(1, D0.dl)) + ' ₴/день' : 'понад план ' + short(D0.cur.f - D0.cur.p) + ' ₴') + '</span></div>' +
      '<div><span class="l">З початку року</span><b class="num">' + Math.round(yp * 100) + '%</b><span class="s">' + short(D0.ytd.f) + ' з ' + short(D0.ytd.p) + ' ₴</span></div></div></div>';
    h += cabBars(D0, 'cp-bars') + '<div class="cp-lg"><span><i class="p"></i>план</span><span><i class="fc"></i>прогноз</span><span><i class="f"></i>≥ 100%</span><span><i class="f mid"></i>80–99%</span><span><i class="f low"></i>менше 80%</span></div>';
    if (!A.me) {
      var ks = Object.keys(D0.per).sort(function (a, b) { return cabPct(D0.per[b].f, D0.per[b].p) - cabPct(D0.per[a].f, D0.per[a].p); });
      h += '<div class="cp-team">' + ks.map(function (e, i) { var o = D0.per[e], pc = cabPct(o.f, o.p);
        return '<button class="cpt" data-myas="' + esc(e) + '" data-ct="Відкрити кабінет менеджера"><span class="cpt-r">' + (i + 1) + '</span><span class="cav">' + esc(cabIni(e)) + '</span><span class="cpt-n">' + esc(cabWho(e)) + '</span><span class="cpt-b"><i class="' + pctCls(pc) + '" style="width:' + Math.min(100, pc * 100).toFixed(1) + '%"></i></span><b class="num">' + Math.round(pc * 100) + '%</b><span class="cpt-v num">' + short(o.f) + ' / ' + short(o.p) + '</span></button>';
      }).join('') + '</div>';
    }
    return h + '</section>';
  }

  // ---- історія клієнтів: оборот, відвантаження, оплати й заборгованість з таблиці проєктів
  // строк оплати: колонка з датою оплати, якщо її додадуть у таблицю; інакше — орієнтовна дата відвантаження (або дата договору) + відтермінування
  function cabDef() { return P.cabDef != null ? +P.cabDef : 30; }
  function cabDue(r) { if (!(r.debt > 0)) return null; if (r.pd) return r.pd; var b = r.od || r.cd; return b ? b + cabDef() * DAY : r.cTo || null; }
  var HST = { over: ['Протермінована', 'crit'], term: ['У межах відтермінування', 'warn'], work: ['У роботі', 'acc'], done: ['Завершено успішно', 'good'], lost: ['Без угоди', 'mute'] };
  function cabHist(A) {
    var t0 = sod(Date.now()), by = {};
    cabProj(A.me).forEach(function (r) {
      var k = cabClKey(r), o = by[k] || (by[k] = { k: k, cl: r.cl, edr: pjEdr(r.edr), R: [], sum: 0, ship: 0, paid: 0, debt: 0, over: 0, term: 0, act: 0, shipN: 0, done: 0, lost: 0, last: 0, due: 0, od: 0, mg: {} });
      o.R.push(r);
      if (r.sg === 'done' || r.sg === 'ship') { o.sum += r.v; o.ship += r.ship; o.paid += r.paid; }
      if (r.sg === 'done') o.done++; else if (r.sg === 'ship') o.shipN++; else if (r.sg === 'work' || r.sg === 'bid') o.act++; else o.lost++;
      if (r.debt > 0) { o.debt += r.debt; var d = cabDue(r); r.due = d; if (d && d < t0) { o.over += r.debt; o.od = Math.max(o.od, Math.round((t0 - d) / DAY)); } else { o.term += r.debt; if (d && (!o.due || d < o.due)) o.due = d; } }
      o.last = Math.max(o.last, r.cd || 0, r.od || 0, r.dl || 0);
      (r.mgrs || [r.mgr]).forEach(function (m) { o.mg[m] = 1; });
    });
    return Object.keys(by).map(function (k) {
      var o = by[k]; o.st = o.over > 0 ? 'over' : o.term > 0 ? 'term' : o.act + o.shipN > 0 ? 'work' : o.done > 0 || (o.ship > 0 && o.paid >= o.ship - 1) ? 'done' : 'lost';
      return o;
    });
  }
  function histSort(L, s) {
    var f = { debt: function (a, b) { return b.over - a.over || b.debt - a.debt || b.sum - a.sum; }, sum: function (a, b) { return b.sum - a.sum; }, last: function (a, b) { return b.last - a.last; }, name: function (a, b) { return orgShort(a.cl).localeCompare(orgShort(b.cl), 'uk'); } }[s] || null;
    return L.slice().sort(f || function (a, b) { return b.over - a.over || b.debt - a.debt || b.sum - a.sum; });
  }
  function histAgg(H) {
    var g = { all: { n: H.length, v: 0 } }; Object.keys(HST).forEach(function (k) { g[k] = { n: 0, v: 0 }; });
    H.forEach(function (o) { g[o.st].n++; g[o.st].v += o.st === 'over' ? o.over : o.st === 'term' ? o.term : o.sum; g.all.v += o.debt; });
    g.debt = H.reduce(function (a, o) { return a + o.debt; }, 0); g.over$ = H.reduce(function (a, o) { return a + o.over; }, 0); g.term$ = H.reduce(function (a, o) { return a + o.term; }, 0);
    g.ship = H.reduce(function (a, o) { return a + o.ship; }, 0); g.paid = H.reduce(function (a, o) { return a + o.paid; }, 0); g.sum = H.reduce(function (a, o) { return a + o.sum; }, 0);
    return g;
  }
  function dueLbl(o) { return o.over > 0 ? '<span class="due crit">прострочено ' + o.od + ' ' + plural(o.od, 'день', 'дні', 'днів') + '</span>' : o.term > 0 ? '<span class="due warn">' + (o.due ? 'оплата до ' + dshort(o.due) : 'строк не вказано') + '</span>' : ''; }
  function histRow(o, A, full) {
    var pp = o.ship ? Math.min(1, o.paid / o.ship) : o.st === 'done' ? 1 : 0, hs = HST[o.st];
    return '<div class="hr ' + o.st + (UI.hx === o.k && full ? ' open' : '') + '"><button class="hr-m" data-mycl="' + esc(o.k) + '" data-mycln="' + esc(o.cl) + '" data-ct="Картка клієнта">' +
      '<span class="hr-n"><b>' + esc(cut(orgShort(o.cl), 64)) + '</b><small>' + o.R.length + ' ' + plural(o.R.length, 'проєкт', 'проєкти', 'проєктів') + (o.edr ? ' · ' + esc(o.edr) : '') + (A.me ? '' : ' · ' + esc(Object.keys(o.mg).join(', '))) + '</small></span>' +
      '<span class="cst ' + hs[1] + '">' + hs[0] + '</span>' +
      (full ? '<span class="hr-v num"><small>оборот</small>' + (o.sum ? short(o.sum) + ' ₴' : '—') + '</span>' : '') +
      '<span class="hr-p"><span class="hr-pb"><i style="width:' + (pp * 100).toFixed(1) + '%"></i></span><small>оплачено ' + Math.round(pp * 100) + '%</small></span>' +
      '<span class="hr-d num">' + (o.debt > 0 ? '<b>' + short(o.debt) + ' ₴</b>' + dueLbl(o) : '<span class="faint">боргу немає</span>') + '</span></button>' +
      (full ? '<button class="hr-x" data-hx="' + esc(o.k) + '" data-ct="Проєкти клієнта" aria-label="Проєкти">' + (UI.hx === o.k ? '−' : '+') + '</button>' : '') +
      (full && UI.hx === o.k ? '<div class="hr-pj">' + o.R.slice().sort(function (a, b) { return (b.cd || b.dl || 0) - (a.cd || a.dl || 0); }).map(function (r) {
        return '<div class="hpj"><b>№ ' + esc(r.id) + '</b><span>' + esc(cut(r.br, 34)) + '</span>' + stChip(r) + '<span class="num">' + short(r.v) + ' ₴</span><span class="num">' + (r.debt > 0 ? '<b class="' + (r.due && r.due < sod(Date.now()) ? 'late' : 'wrn') + '">борг ' + short(r.debt) + ' ₴</b>' + (r.due ? ' · до ' + dfull(r.due) : '') : r.ship ? 'оплачено' : '') + '</span></div>'; }).join('') + '</div>' : '') + '</div>';
  }
  function histBar(g, big) {
    var tot = g.paid + g.over$ + g.term$; if (!tot) return '';
    var seg = function (k, v, cls, lbl) { return v > 0 ? '<button class="hb-s ' + cls + '" data-hopen="' + k + '" style="flex:' + v + '" data-ct="' + lbl + ': ' + money(v) + '">' + (big && v / tot > 0.08 ? '<span>' + short(v) + '</span>' : '') + '</button>' : ''; };
    return '<div class="hbar' + (big ? ' big' : '') + '">' + seg('done', g.paid, 'good', 'Оплачено') + seg('term', g.term$, 'warn', 'У межах відтермінування') + seg('over', g.over$, 'crit', 'Протерміновано') + '</div>';
  }
  function cabHistBox(A) {
    var h = '<section class="card mb cab-hist rise" id="chist"><div class="mb-h"><h2>Історія клієнтів</h2><span class="faint sm">оборот, оплати й борги · таблиця проєктів</span><button class="f sm cexp" data-full="hist" data-ct="Розгорнути на весь екран">⤢ Розгорнути</button></div>';
    var st = cabProjState(); if (st) return h + st + '</section>';
    var H = cabHist(A), g = histAgg(H);
    if (!H.length) return h + '<p class="empty">Проєктів з клієнтами в таблиці немає.</p></section>';
    h += '<div class="hk">' +
      '<button class="hk-t" data-hopen="all"><span class="l">Заборгованість</span><b class="num">' + short(g.debt) + ' ₴</b><span class="s">' + (g.over.n + g.term.n) + ' ' + plural(g.over.n + g.term.n, 'клієнт', 'клієнти', 'клієнтів') + '</span></button>' +
      '<button class="hk-t crit" data-hopen="over"><span class="l">Протермінована</span><b class="num">' + short(g.over$) + ' ₴</b><span class="s">' + g.over.n + ' ' + plural(g.over.n, 'клієнт', 'клієнти', 'клієнтів') + '</span></button>' +
      '<button class="hk-t warn" data-hopen="term"><span class="l">У межах відтермінування</span><b class="num">' + short(g.term$) + ' ₴</b><span class="s">' + g.term.n + ' · відтермінування ' + cabDef() + ' дн.</span></button>' +
      '<button class="hk-t good" data-hopen="done"><span class="l">Завершено успішно</span><b class="num">' + g.done.n + '</b><span class="s">' + plural(g.done.n, 'клієнт', 'клієнти', 'клієнтів') + ' без боргу</span></button></div>';
    h += histBar(g) + '<div class="chl">' + histSort(H.filter(function (o) { return o.debt > 0; }), 'debt').slice(0, 5).map(function (o) { return histRow(o, A, false); }).join('') + '</div>' +
      '<button class="lnk sm more" data-full="hist">Уся історія · ' + H.length + ' ' + plural(H.length, 'клієнт', 'клієнти', 'клієнтів') + ' →</button>';
    return h + '</section>';
  }
  function cabHistFull(A) {
    var H = cabHist(A), g = histAgg(H), f = UI.hf || 'all', q = String(UI.hq || '').toLowerCase(), s = UI.hs || 'debt';
    var L = histSort(H.filter(function (o) { return (f === 'all' || o.st === f) && (!q || (o.cl + ' ' + o.edr + ' ' + Object.keys(o.mg).join(' ') + ' ' + o.R.map(function (r) { return r.id + ' ' + r.br; }).join(' ')).toLowerCase().indexOf(q) >= 0); }), s);
    var chip = function (k, lbl, cls) { var x = g[k]; return '<button class="hf ' + (cls || '') + (f === k ? ' on' : '') + '" data-hf="' + k + '"><span>' + lbl + '</span><b>' + x.n + '</b>' + (k !== 'all' && k !== 'lost' ? '<small>' + short(x.v) + ' ₴</small>' : '') + '</button>'; };
    return '<div class="cfull" role="dialog" aria-modal="true" aria-label="Історія клієнтів"><div class="cfull-w"><div class="cfull-h"><div><span class="cc-k">' + esc(A.me ? A.me.name.split(/\s+/).slice(0, 2).join(' ') : 'Уся команда') + ' · таблиця проєктів</span><h2>Історія клієнтів</h2></div>' +
      '<div class="cfull-a"><label class="cq">' + ICON.find + '<input id="chq" value="' + esc(UI.hq || '') + '" placeholder="Клієнт, ЄДРПОУ, № проєкту, товар…" autocomplete="off"></label>' +
      '<label class="csel" data-ct="Скільки днів після відвантаження клієнт має на оплату (якщо в таблиці немає колонки з датою оплати)">Відтермінування <select id="cdef">' + [0, 14, 30, 45, 60, 90, 120].map(function (d) { return '<option value="' + d + '"' + (d === cabDef() ? ' selected' : '') + '>' + d + ' дн.</option>'; }).join('') + '</select></label>' +
      '<button class="f ib" data-full="" data-ct="Закрити (Esc)">✕</button></div></div>' +
      '<div class="hsum"><div class="hsum-k"><div><span class="l">Оборот</span><b class="num">' + short(g.sum) + ' ₴</b></div><div><span class="l">Відвантажено</span><b class="num">' + short(g.ship) + ' ₴</b></div><div><span class="l">Оплачено</span><b class="num">' + short(g.paid) + ' ₴</b><small>' + (g.ship ? Math.round(g.paid / g.ship * 100) : 0) + '%</small></div><div class="crit"><span class="l">Протерміновано</span><b class="num">' + short(g.over$) + ' ₴</b></div><div class="warn"><span class="l">У межах відтермінування</span><b class="num">' + short(g.term$) + ' ₴</b></div></div>' + histBar(g, true) + '</div>' +
      '<div class="hfs">' + chip('all', 'Усі') + chip('over', 'Протермінована заборгованість', 'crit') + chip('term', 'Заборгованість у межах відтермінування', 'warn') + chip('done', 'Успішно завершена співпраця', 'good') + chip('work', 'У роботі', 'acc') + (g.lost.n ? chip('lost', 'Без угоди', 'mute') : '') +
      '<span class="hsrt">Сортувати: <span class="seg">' + [['debt', 'борг'], ['sum', 'оборот'], ['last', 'свіжі'], ['name', 'назва']].map(function (x) { return '<button data-hs="' + x[0] + '" class="' + (s === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</span></span></div>' +
      '<div class="cfull-b">' + (L.length ? '<div class="chl full">' + L.slice(0, 300).map(function (o) { return histRow(o, A, true); }).join('') + '</div>' : '<p class="empty">Нічого не знайшли за цими умовами.</p>') +
      '<p class="note">Протермінована — строк оплати минув. Строк оплати береться з колонки з датою оплати, якщо її додати в таблицю проєктів; поки її немає — орієнтовна дата відвантаження (або дата договору) плюс відтермінування ' + cabDef() + ' дн.</p></div></div></div>';
  }

  // ---- план роботи: тиждень / місяць
  function cabMon(t) { var d = new Date(sod(t)), w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return d.getTime(); }
  function cabTasksOf(A) { return CAB.tasks.filter(function (t) { return !A.me || cabOwner(t) === A.me.email; }); }
  function tDay(t) { return Date.parse(t.d + 'T00:00'); }
  function tLate(t) { return !t.done && (t.per || 'd') === 'd' && tDay(t) < sod(Date.now()); }
  function cabTask(t, A, opt) {
    opt = opt || {};
    var mine = cabBoss() || t.by === CAB.me, own = cabOwner(t), late = tLate(t);
    return '<div class="ctk' + (t.done ? ' done' : '') + (late ? ' late' : '') + '"><button class="ctk-c" data-ctd="' + esc(t.id) + '" data-on="' + (t.done ? '0' : '1') + '" data-ct="' + (t.done ? 'Повернути в роботу' : 'Позначити виконаною') + '" aria-label="Виконано">' + (t.done ? '✓' : '') + '</button>' +
      '<span class="ctk-t">' + esc(t.t) + (opt.date ? '<small class="ctk-d">' + (late ? 'прострочено · ' : '') + (t.per === 'w' ? 'ціль тижня' : t.per === 'm' ? 'ціль місяця' : dshort(tDay(t))) + '</small>' : '') + (t.cl && !opt.nocl ? '<button class="ctk-k" data-mycl="' + esc(t.k || '') + '" data-mycln="' + esc(t.cl) + '">' + esc(cut(orgShort(t.cl), 34)) + '</button>' : '') +
      (!A.me && !opt.noown ? '<span class="ctk-o" data-ct="' + esc(cabWho(own)) + '">' + esc(cabIni(own)) + '</span>' : t.by !== own ? '<span class="ctk-o" data-ct="Поставив(ла) ' + esc(cabWho(t.by)) + '">від ' + esc(cabWho(t.by).split(' ')[0]) + '</span>' : '') + '</span>' +
      (late && mine ? '<button class="ctk-mv" data-ctmv="' + esc(t.id) + '" data-ct="Перенести на сьогодні">→ сьогодні</button>' : '') +
      (mine ? '<button class="ctk-x" data-ctdel="' + esc(t.id) + '" data-ct="Видалити" aria-label="Видалити">✕</button>' : '') + '</div>';
  }
  var TPL = ['Дзвінок', 'Візит', 'Надіслати КП', 'Нагадати про оплату', 'Документи', 'Зустріч'];
  function cabWorkBox(A) {
    var per = UI.cabPer === 'm' ? 'm' : 'w', off = UI.cabOff || 0, now = Date.now(), t0 = sod(now);
    var h = '<section class="card mb cab-work rise" id="cwork"><div class="mb-h"><h2>План роботи</h2><span class="cw-c"><span class="seg"><button data-cper="w" class="' + (per === 'w' ? 'on' : '') + '">Тиждень</button><button data-cper="m" class="' + (per === 'm' ? 'on' : '') + '">Місяць</button></span>' +
      '<button class="f ib" data-coff="-1" data-ct="Назад">‹</button><button class="f" data-coff="0"' + (off ? '' : ' disabled') + '>' + (per === 'w' ? 'Цей тиждень' : 'Цей місяць') + '</button><button class="f ib" data-coff="1" data-ct="Далі">›</button></span></div>';
    var st = cabState('задачі'); if (st) return h + st + '</section>';
    var T = cabTasksOf(A), DN = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'], body = '', goals, a, b, title;
    if (per === 'w') {
      a = cabMon(now) + off * 7 * DAY; b = a + 7 * DAY;
      title = dshort(a) + ' – ' + dshort(b - DAY);
      goals = T.filter(function (t) { var d = tDay(t); return t.per === 'w' && d >= a && d < b; });
      body = '<div class="cw-week">' + [0, 1, 2, 3, 4, 5, 6].map(function (i) {
        var d = a + i * DAY, iso = isoDay(d), L = T.filter(function (t) { return (t.per || 'd') === 'd' && t.d === iso; }), dn = L.filter(function (t) { return t.done; }).length;
        return '<div class="cw-d' + (d === t0 ? ' td' : '') + (d < t0 ? ' past' : '') + (i > 4 ? ' we' : '') + (UI.cabDay === iso ? ' sel' : '') + '"><button class="cw-h" data-cday="' + iso + '" data-ct="Додати задачу на цей день"><span>' + DN[i] + '</span><b>' + new Date(d).getDate() + '</b>' + (L.length ? '<em class="' + (dn === L.length ? 'all' : '') + '">' + dn + '/' + L.length + '</em>' : '<em class="add">+</em>') + '</button>' +
          L.map(function (t) { return cabTask(t, A); }).join('') + '</div>';
      }).join('') + '</div>';
    } else {
      var n = new Date(); a = new Date(n.getFullYear(), n.getMonth() + off, 1).getTime(); var am = new Date(a); b = new Date(am.getFullYear(), am.getMonth() + 1, 1).getTime();
      title = MONF[am.getMonth()] + ' ' + am.getFullYear();
      goals = T.filter(function (t) { var d = tDay(t); return t.per === 'm' && d >= a && d < b; });
      var g0 = cabMon(a), cells = '';
      for (var d = g0; d < b || (d - g0) / DAY % 7; d += DAY) {
        var iso = isoDay(d), L = T.filter(function (t) { return (t.per || 'd') === 'd' && t.d === iso; }), inM = d >= a && d < b;
        cells += '<button class="cw-m' + (inM ? '' : ' out') + (sod(d) === t0 ? ' td' : '') + (UI.cabDay === iso ? ' sel' : '') + '" data-cday="' + iso + '"><b>' + new Date(d).getDate() + '</b>' +
          L.slice(0, 3).map(function (t) { return '<span class="' + (t.done ? 'dn' : tLate(t) ? 'lt' : '') + '">' + esc(cut(t.t, 28)) + '</span>'; }).join('') + (L.length > 3 ? '<em>+' + (L.length - 3) + '</em>' : '') + '</button>';
      }
      body = '<div class="cw-mh">' + DN.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div><div class="cw-mg">' + cells + '</div>';
      var sd = UI.cabDay && Date.parse(UI.cabDay + 'T00:00') >= a && Date.parse(UI.cabDay + 'T00:00') < b ? UI.cabDay : '';
      if (sd) { var SL = T.filter(function (t) { return (t.per || 'd') === 'd' && t.d === sd; }); body += '<div class="cw-sd"><b>' + dfull(Date.parse(sd + 'T00:00')) + '</b>' + (SL.length ? SL.map(function (t) { return cabTask(t, A); }).join('') : '<span class="faint sm">задач немає — додайте нижче</span>') + '</div>'; }
    }
    var inP = T.filter(function (t) { var d = tDay(t); return d >= a && d < b; }), doneN = inP.filter(function (t) { return t.done; }).length, lateN = T.filter(tLate).length;
    h += '<div class="cw-t"><b>' + esc(title) + '</b><span class="faint sm">' + (inP.length ? 'виконано ' + doneN + ' з ' + inP.length : 'задач ще немає') + '</span>' + (inP.length ? '<span class="cw-p"><i style="width:' + (doneN / inP.length * 100).toFixed(1) + '%"></i></span>' : '') + (lateN ? '<span class="cst crit">' + lateN + ' ' + plural(lateN, 'прострочена', 'прострочені', 'прострочених') + '</span>' : '') + '</div>';
    h += '<div class="cw-g"><span class="cw-gl">' + (per === 'w' ? 'Цілі тижня' : 'Цілі місяця') + '</span>' + (goals.length ? goals.map(function (t) { return cabTask(t, A); }).join('') : '<span class="faint sm">ще не поставлено — оберіть «ціль тижня» у формі</span>') + '</div>' + body;
    // форма
    var mine = {}, me = A.me || A.self; if (me) Object.keys(TEAM.assign).forEach(function (k) { if (TEAM.assign[k].m === me.email) mine[k] = TEAM.assign[k].n || k; });
    var mk = Object.keys(mine).sort(function (x, y) { return String(mine[x]).localeCompare(String(mine[y]), 'uk'); });
    var dflt = UI.cabDay || (off ? isoDay(a) : isoDay(t0));
    h += '<form class="cw-f" data-cab-task><div class="cw-tpl">' + TPL.map(function (x) { return '<button type="button" class="tpl" data-tpl="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div>' +
      '<input id="ctt" maxlength="1000" placeholder="Нова задача: дзвінок, візит, КП…" autocomplete="off"><input id="ctd" type="date" value="' + dflt + '">' +
      '<select id="ctp" aria-label="На що задача"><option value="d">на день</option><option value="w">ціль тижня</option><option value="m">ціль місяця</option></select>' +
      (mk.length ? '<select id="ctk" aria-label="Клієнт"><option value="">без клієнта</option>' + mk.map(function (k) { return '<option value="' + esc(k) + '">' + esc(cut(orgShort(mine[k]), 46)) + '</option>'; }).join('') + '</select>' : '') +
      (cabBoss() && TEAM.managers.length ? '<select id="ctf" aria-label="Для кого">' + TEAM.managers.map(function (m) { return '<option value="' + esc(m.email) + '"' + (cabMeFor(A) === m.email ? ' selected' : '') + '>для: ' + esc(m.name.split(/\s+/).slice(0, 2).join(' ')) + '</option>'; }).join('') + '<option value="' + esc(CAB.me) + '"' + (!A.me && !TEAM.managers.some(function (m) { return m.email === CAB.me; }) ? ' selected' : '') + '>для себе</option></select>' : '') +
      '<button class="f on" type="submit"' + (CAB.saving ? ' disabled' : '') + '>Додати</button></form>';
    return h + '</section>';
  }

  // ---- «Фокус дня»: прострочене, сьогодні, найближчі строки, борги й давно без контакту
  function cabOpenBy() { if (cabOpenBy.a === D && cabOpenBy.t > Date.now() - 60000) return cabOpenBy.m; var m = {}, now = Date.now(); D.forEach(function (x) { if (x.g === 'open' && (!(x.end > 0) || x.end > now)) (m[x.okey] = m[x.okey] || []).push(x); }); cabOpenBy.a = D; cabOpenBy.t = now; cabOpenBy.m = m; return m; }
  function cabQuiet(A) {
    var me = A.me || A.self; if (!me || CAB.st !== 'ok') return [];
    var touch = {}, lim = Date.now() - 30 * DAY, O = cabOpenBy();
    CAB.notes.forEach(function (n) { touch[n.k] = Math.max(touch[n.k] || 0, n.up || n.at || 0); });
    CAB.tasks.forEach(function (t) { if (t.k) touch[t.k] = Math.max(touch[t.k] || 0, t.at || 0); });
    return Object.keys(TEAM.assign).filter(function (k) { return TEAM.assign[k].m === me.email && !(touch[k] > lim); })
      .map(function (k) { return { k: k, n: TEAM.assign[k].n || k, t: touch[k] || 0, open: (O[k] || []).length }; }).sort(function (a, b) { return b.open - a.open || a.t - b.t; });
  }
  function cabFocusBox(A, dls) {
    var t0 = sod(Date.now()), T = CAB.st === 'ok' ? cabTasksOf(A) : [];
    var late = T.filter(tLate), today = T.filter(function (t) { return (t.per || 'd') === 'd' && tDay(t) === t0; });
    var soon = (dls || []).filter(function (d) { return d.x.end < t0 + 2 * DAY; }).map(function (d) { return { t: d.x.end, h: '<button class="fx" data-open-t="' + esc(d.x.id) + '"><span class="fx-i crit">' + ICON.bell + '</span><span>' + esc(cut(d.x.what, 54)) + '<small>подання ' + (d.x.end < t0 + DAY ? 'сьогодні' : 'завтра') + ' · ' + esc(cut(orgShort(d.x.org), 30)) + '</small></span></button>' }; });
    cabProj(A.me).forEach(function (r) { if ((r.sg === 'work' || r.sg === 'bid') && r.dl >= t0 && r.dl < t0 + 2 * DAY) soon.push({ t: r.dl, h: '<button class="fx" data-mycl="' + esc(cabClKey(r)) + '" data-mycln="' + esc(r.cl) + '"><span class="fx-i warn">' + ICON.proj + '</span><span>№ ' + esc(r.id) + ' · ' + esc(cut(orgShort(r.cl), 40)) + '<small>строк проєкту ' + (r.dl < t0 + DAY ? 'сьогодні' : 'завтра') + ' · ' + esc(cut(r.br, 24)) + '</small></span></button>' }); });
    var debt = cabHist(A).filter(function (o) { return o.over > 0; }).sort(function (a, b) { return b.over - a.over; }).slice(0, 3);
    var quiet = cabQuiet(A).slice(0, 3);
    var h = '<section class="card mb cab-focus rise" id="cfocus"><div class="mb-h"><h2>Фокус дня</h2><span class="faint sm">' + esc(new Date().toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' })) + '</span></div>';
    var n = late.length + today.length + soon.length + debt.length + quiet.length;
    if (!n) return h + '<div class="fz-e"><b>Вільний день ✓</b><span>Прострочених задач і найближчих строків немає. Сплануйте тиждень нижче.</span></div></section>';
    if (late.length || today.length) h += '<div class="fz-g"><span class="fz-l">Задачі' + (late.length ? ' · <b class="late">' + late.length + ' прострочено</b>' : '') + '</span>' + late.concat(today).slice(0, 6).map(function (t) { return cabTask(t, A, { date: 1 }); }).join('') + '</div>';
    if (soon.length) h += '<div class="fz-g"><span class="fz-l">Строки сьогодні й завтра</span>' + soon.sort(function (a, b) { return a.t - b.t; }).slice(0, 4).map(function (x) { return x.h; }).join('') + '</div>';
    if (debt.length) h += '<div class="fz-g"><span class="fz-l">Протермінована оплата</span>' + debt.map(function (o) { return '<div class="fx"><span class="fx-i crit">₴</span><button class="fx-t" data-mycl="' + esc(o.k) + '" data-mycln="' + esc(o.cl) + '">' + esc(cut(orgShort(o.cl), 40)) + '<small>' + short(o.over) + ' ₴ · прострочено ' + o.od + ' дн.</small></button><button class="f sm" data-remind="' + esc(o.k) + '" data-n="' + esc(o.cl) + '" data-v="' + Math.round(o.over) + '" data-ct="Створити задачу на сьогодні">Нагадати</button></div>'; }).join('') + '</div>';
    if (quiet.length) h += '<div class="fz-g"><span class="fz-l">Давно без контакту · 30+ днів</span>' + quiet.map(function (o) { return '<div class="fx"><span class="fx-i acc">' + ICON.zz + '</span><button class="fx-t" data-mycl="' + esc(o.k) + '" data-mycln="' + esc(o.n) + '">' + esc(cut(orgShort(o.n), 40)) + '<small>' + (o.t ? 'останній запис ' + dshort(o.t) : 'нотаток і задач ще немає') + (o.open ? ' · ' + o.open + ' відкр. тендер' : '') + '</small></button><button class="f sm" data-call="' + esc(o.k) + '" data-n="' + esc(o.n) + '" data-ct="Запланувати дзвінок на сьогодні">Дзвінок</button></div>'; }).join('') + '</div>';
    return h + '</section>';
  }
  // швидка задача по клієнту (з картки, фокусу дня, підсумку)
  function cabQuick(text, k, cn, d, A) {
    cabSave({ kind: 'task', op: 'add', t: text, d: d || isoDay(Date.now()), per: 'd', k: k || '', cn: cn || '', fr: cabBoss() && A && A.me ? A.me.email : '' }, 'Задачу додано в план');
  }
  // звіт за тиждень — текстом у буфер обміну (для керівника чи наради)
  function cabReport(A) {
    var a = cabMon(Date.now()), b = a + 7 * DAY, D0 = cabPlanFor(A), I = myIdent(), n = new Date();
    var T = cabTasksOf(A).filter(function (t) { var d = tDay(t); return d >= a && d < b; }), dn = T.filter(function (t) { return t.done; }), nd = T.filter(function (t) { return !t.done; });
    var H = cabHist(A), g = histAgg(H);
    var L = ['Звіт за тиждень ' + dshort(a) + ' – ' + dshort(b - DAY) + ' · ' + (A.me ? A.me.name : A.all ? 'уся команда' : I.n), '',
      'План ' + MONF[n.getMonth()] + ': факт ' + money(D0.cur.f) + ' з ' + money(D0.cur.p) + ' (' + Math.round(cabPct(D0.cur.f, D0.cur.p) * 100) + '%), прогноз ' + money(D0.fc) + (D0.demo ? ' [демо-дані]' : ''),
      'Задачі: виконано ' + dn.length + ' з ' + T.length];
    dn.forEach(function (t) { L.push('  ✓ ' + t.t + (t.cl ? ' — ' + orgShort(t.cl) : '')); });
    nd.forEach(function (t) { L.push('  • ' + t.t + (t.cl ? ' — ' + orgShort(t.cl) : '') + ' (не виконано)'); });
    L.push('', 'Заборгованість: ' + money(g.debt) + ', з неї протерміновано ' + money(g.over$) + ' (' + g.over.n + ' ' + plural(g.over.n, 'клієнт', 'клієнти', 'клієнтів') + ')');
    histSort(H.filter(function (o) { return o.over > 0; }), 'debt').slice(0, 5).forEach(function (o) { L.push('  ! ' + orgShort(o.cl) + ' — ' + money(o.over) + ', прострочено ' + o.od + ' дн.'); });
    var txt = L.join('\n');
    (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { toast('Звіт скопійовано — вставте в месенджер чи пошту'); }, function () { prompt('Скопіюйте звіт', txt); });
  }

  // ---- картка клієнта: бокова панель праворуч (≈ 1/3 екрана)
  function cabDrawer(k, nm, A) {
    var code = /^e:(\d+)$/.exec(k), L = D.filter(function (x) { return x.okey === k; }), now = Date.now(), y0 = now - 365 * DAY, t0 = sod(now);
    var name = (L[0] && L[0].org) || nm || (TEAM.assign[k] && TEAM.assign[k].n) || k;
    var open = L.filter(function (x) { return x.g === 'open' && (!(x.end > 0) || x.end > now); }).sort(function (a, b) { return (a.end || 9e15) - (b.end || 9e15); });
    var sum = L.filter(function (x) { return x.pub >= y0; }).reduce(function (s, x) { return s + (x.val || 0); }, 0);
    var R = PJ.st === 'ok' ? PJ.R.filter(function (r) { return cabClKey(r) === k || (code && pjEdr(r.edr) === code[1]) || (!code && looseName(r.cl) === looseName(name)); }) : [];
    R.forEach(function (r) { r.due = cabDue(r); });
    var debt = R.reduce(function (a, r) { return a + (r.debt || 0); }, 0), over = R.reduce(function (a, r) { return a + (r.debt > 0 && r.due && r.due < t0 ? r.debt : 0); }, 0);
    var ship = R.reduce(function (a, r) { return a + (r.ship || 0); }, 0), paid = R.reduce(function (a, r) { return a + (r.paid || 0); }, 0);
    var work = R.filter(function (r) { return r.sg === 'work' || r.sg === 'bid'; });
    var kk = code ? code[1] : k, N = CAB.notes.filter(function (n) { return n.k === kk || n.k === k; }).sort(function (a, b) { return b.at - a.at; });
    var TK = CAB.tasks.filter(function (t) { return t.k === k || t.k === kk; }).sort(function (a, b) { return (a.done - b.done) || (a.d < b.d ? -1 : 1); });
    var as = TEAM.assign[k], tab = UI.drwTab || 'o';
    var tb = function (id, lbl, n) { return '<button class="dt' + (tab === id ? ' on' : '') + '" data-dtab="' + id + '">' + lbl + (n != null ? '<span>' + n + '</span>' : '') + '</button>'; };
    var h = '<div class="cdrw-bg" data-drwx></div><aside class="cdrw" role="dialog" aria-modal="true" aria-label="Картка клієнта"><div class="cdrw-h"><div class="cdrw-t"><span class="cc-k">Картка клієнта</span><h3>' + esc(orgShort(name)) + '</h3><span class="faint sm">' + (code ? 'ЄДРПОУ ' + esc(code[1]) + ' · ' : '') + (L[0] ? esc(L[0].reg) + ' · ' : '') + (as ? 'менеджер: ' + esc(mgrName(as.m)) : 'менеджера не закріплено') + '</span></div>' +
      '<span class="cc-a">' + (L.length || code ? '<button class="f sm" data-open-org="' + esc(k) + '">Досьє →</button>' : '') + '<button class="f ib" data-drwx data-ct="Закрити (Esc)">✕</button></span></div>' +
      '<div class="cdk"><div><span class="l">Закупівлі за рік</span><b class="num">' + (sum ? short(sum) + ' ₴' : '—') + '</b><span class="s">' + tn(L.length) + ' у базі</span></div>' +
      '<div><span class="l">Відкриті зараз</span><b class="num">' + open.length + '</b><span class="s">' + (open[0] && open[0].end ? 'до ' + dshort(open[0].end) : 'подання немає') + '</span></div>' +
      '<div class="' + (over > 0 ? 'crit' : debt > 0 ? 'warn' : '') + '"><span class="l">Борг</span><b class="num">' + (PJ.st === 'ok' ? (debt > 0 ? short(debt) + ' ₴' : '0') : '…') + '</b><span class="s">' + (over > 0 ? 'прострочено ' + short(over) + ' ₴' : debt > 0 ? 'у межах відтермінування' : 'боргу немає') + '</span></div>' +
      '<div><span class="l">Проєкти</span><b class="num">' + (PJ.st === 'ok' ? R.length : '…') + '</b><span class="s">' + work.length + ' у роботі</span></div></div>' +
      '<div class="dts">' + tb('o', 'Огляд') + tb('n', 'Нотатки', N.length) + tb('k', 'Задачі', TK.filter(function (t) { return !t.done; }).length) + tb('p', 'Проєкти', R.length) + tb('t', 'Тендери', open.length) + '</div><div class="cdrw-b">';
    var quick = '<form class="dq" data-cab-quick data-k="' + esc(k) + '" data-n="' + esc(name) + '"><input name="dqt" maxlength="1000" placeholder="Що зробити по клієнту…" autocomplete="off"><select name="dqd" aria-label="Коли"><option value="0">сьогодні</option><option value="1">завтра</option><option value="3">за 3 дні</option><option value="7">за тиждень</option><option value="14">за 2 тижні</option></select><button class="f on" type="submit"' + (CAB.saving ? ' disabled' : '') + '>У план</button></form>';
    if (tab === 'o') {
      h += '<div class="cdsec"><h4>Оплати</h4>' + (ship ? '<div class="dpay"><span class="hr-pb big"><i style="width:' + Math.min(100, paid / ship * 100).toFixed(1) + '%"></i></span><span class="num">оплачено <b>' + short(paid) + ' ₴</b> з ' + short(ship) + ' ₴ відвантаженого (' + Math.round(paid / ship * 100) + '%)</span></div>' : '<p class="faint sm">Відвантажень ще не було.</p>') +
        R.filter(function (r) { return r.debt > 0; }).sort(function (a, b) { return (a.due || 9e15) - (b.due || 9e15); }).map(function (r) { var ov = r.due && r.due < t0;
          return '<div class="dd ' + (ov ? 'crit' : 'warn') + '"><b>№ ' + esc(r.id) + '</b><span>' + esc(cut(r.br, 30)) + '</span><span class="num"><b>' + short(r.debt) + ' ₴</b></span><span class="due ' + (ov ? 'crit' : 'warn') + '">' + (r.due ? (ov ? 'прострочено ' + Math.round((t0 - r.due) / DAY) + ' дн.' : 'до ' + dshort(r.due)) : 'строк ?') + '</span></div>'; }).join('') +
        (debt > 0 && CAB.st === 'ok' ? '<button class="f sm" data-remind="' + esc(k) + '" data-n="' + esc(name) + '" data-v="' + Math.round(over || debt) + '">Нагадати про оплату · задача на сьогодні</button>' : '') + '</div>';
      h += '<div class="cdsec"><h4>Наступний крок</h4>' + (CAB.st === 'ok' ? quick + (TK.filter(function (t) { return !t.done; }).slice(0, 3).map(function (t) { return cabTask(t, A, { date: 1, nocl: 1 }); }).join('')) : cabState('задачі')) + '</div>';
      h += '<div class="cdsec"><h4>Останні нотатки</h4>' + (N.length ? N.slice(0, 2).map(function (n) { return '<div class="cnote"><p>' + esc(n.t) + '</p><span class="cn-m">' + esc(cabWho(n.by)) + ' · ' + dfull(n.up || n.at) + '</span></div>'; }).join('') + (N.length > 2 ? '<button class="lnk sm" data-dtab="n">Усі нотатки · ' + N.length + ' →</button>' : '') : '<p class="faint sm">Нотаток ще немає. <button class="lnk sm" data-dtab="n">Додати →</button></p>') + '</div>';
      if (work.length) h += '<div class="cdsec"><h4>Проєкти в роботі</h4>' + work.map(function (r) { return '<div class="cc-p"><b>№ ' + esc(r.id) + '</b><span>' + esc(cut(r.br, 28)) + '</span>' + stChip(r) + '<span class="num">' + (r.dl ? pjWhen(r.dl, 'минув') : '') + '</span></div>'; }).join('') + '</div>';
    } else if (tab === 'n') {
      h += '<div class="cdsec">' + (CAB.st === 'ok' ? '<form class="cc-f" data-cab-note data-k="' + esc(k) + '" data-n="' + esc(name) + '"><textarea id="cnt" maxlength="1000" rows="3" placeholder="Що домовились, кому дзвонити, що важливо…"></textarea><button class="f on" type="submit"' + (CAB.saving ? ' disabled' : '') + '>Зберегти</button></form>' +
        (N.length ? N.map(function (n) { var mine = cabBoss() || n.by === CAB.me;
          return '<div class="cnote"><p>' + esc(n.t) + '</p><span class="cn-m"><span class="cav sm">' + esc(cabIni(n.by)) + '</span>' + esc(cabWho(n.by)) + ' · ' + dfull(n.up || n.at) + (n.up && n.up - n.at > 60000 ? ' (змінено)' : '') + (mine ? '<button class="lnk" data-cnedit="' + esc(n.id) + '">змінити</button><button class="lnk" data-cndel="' + esc(n.id) + '">видалити</button>' : '') + '</span></div>';
        }).join('') : '<p class="faint sm">Нотаток ще немає. Їх бачите ви, керівник відділу й адміністратор.</p>') : cabState('нотатки')) + '</div>';
    } else if (tab === 'k') {
      h += '<div class="cdsec">' + (CAB.st === 'ok' ? quick + (TK.length ? TK.map(function (t) { return cabTask(t, A, { date: 1, nocl: 1 }); }).join('') : '<p class="faint sm">Задач по клієнту ще немає.</p>') : cabState('задачі')) + '</div>';
    } else if (tab === 'p') {
      h += '<div class="cdsec">' + (PJ.st !== 'ok' ? cabProjState() : R.length ? '<div class="dtl">' + R.slice().sort(function (a, b) { return (b.y || '').localeCompare(a.y || '') || (b.cd || b.dl || 0) - (a.cd || a.dl || 0); }).map(function (r) {
        return '<div class="dtl-i ' + (SGC[r.sg] || 'mute') + '"><i></i><div><b>№ ' + esc(r.id) + ' · ' + esc(r.y) + '</b>' + stChip(r) + '<span>' + esc(cut(r.br, 60)) + '</span><small class="num">' + short(r.v) + ' ₴' + (r.ship ? ' · відвантажено ' + short(r.ship) + ' · оплачено ' + short(r.paid) : '') + (r.debt > 0 ? ' · <b class="' + (r.due && r.due < t0 ? 'late' : 'wrn') + '">борг ' + short(r.debt) + ' ₴</b>' : '') + '</small>' + (r.note ? '<small class="faint">' + esc(cut(r.note, 140)) + '</small>' : '') + '</div></div>'; }).join('') + '</div>' : '<p class="faint sm">Проєктів з цим клієнтом у таблиці немає.</p>') + '</div>';
    } else {
      var rec = L.filter(function (x) { return open.indexOf(x) < 0; }).sort(function (a, b) { return b.pub - a.pub; }).slice(0, 8);
      h += '<div class="cdsec"><h4>Відкриті</h4>' + (open.length ? open.map(function (x) { var dl = F.deadline(x.t); return '<button class="cc-t" data-open-t="' + esc(x.id) + '"><span>' + esc(cut(x.what, 70)) + '</span><span class="num">' + short(x.val) + ' ₴' + (dl ? ' · <span class="dl l-' + dl.level + '">' + esc(dl.text) + '</span>' : '') + '</span></button>'; }).join('') : '<p class="faint sm">Зараз подання немає.</p>') +
        '<h4>Останні</h4>' + (rec.length ? rec.map(function (x) { return '<button class="cc-t" data-open-t="' + esc(x.id) + '"><span>' + esc(cut(x.what, 70)) + '<small>' + dfull(x.pub) + ' · ' + esc(F.statusName(x.st)) + '</small></span><span class="num">' + short(x.val) + ' ₴</span></button>'; }).join('') : '<p class="faint sm">Інших тендерів у базі немає.</p>') + '</div>';
    }
    return h + '</div></aside>';
  }

  // ---- «Підсумок»: головне на одному екрані
  function cabDash(A, dls) {
    var D0 = cabPlanFor(A), n = new Date(), t0 = sod(Date.now()), a = cabMon(Date.now()), b = a + 7 * DAY, I = myIdent();
    var T = CAB.st === 'ok' ? cabTasksOf(A) : [], TW = T.filter(function (t) { var d = tDay(t); return d >= a && d < b; }), dnW = TW.filter(function (t) { return t.done; }).length;
    var ag = T.filter(function (t) { return tLate(t) || ((t.per || 'd') === 'd' && tDay(t) === t0) || (t.per === 'w' && !t.done && tDay(t) >= a && tDay(t) < b); }).sort(function (x, y) { return (x.done - y.done) || (x.d < y.d ? -1 : 1); });
    var H = cabHist(A), g = histAgg(H), top = histSort(H.filter(function (o) { return o.debt > 0; }), 'debt').slice(0, 5);
    var PR = cabProj(A.me).filter(function (r) { return (r.sg === 'work' || r.sg === 'bid') && r.dl && r.dl >= t0 && r.dl < t0 + 14 * DAY; });
    var EV = (dls || []).filter(function (d) { return d.x.end < t0 + 14 * DAY; }).map(function (d) { return { t: sod(d.x.end), k: 't', lbl: cut(d.x.what, 46), sub: cut(orgShort(d.x.org), 30), id: d.x.id }; })
      .concat(PR.map(function (r) { return { t: sod(r.dl), k: 'p', lbl: '№ ' + r.id + ' · ' + cut(orgShort(r.cl), 34), sub: cut(r.br, 24), ck: cabClKey(r), cn: r.cl }; })).sort(function (x, y) { return x.t - y.t; });
    var cp = cabPct(D0.cur.f, D0.cur.p), fp = cabPct(D0.fc, D0.cur.p), team = !A.me && Object.keys(D0.per).length;
    var who = A.me ? nameIF(A.me.name) : A.all ? 'Уся команда' : I.n, wn = Math.ceil(((t0 - new Date(n.getFullYear(), 0, 1).getTime()) / DAY + new Date(n.getFullYear(), 0, 1).getDay() + 1) / 7);
    var kt = function (o) { return '<' + (o.act ? 'button' : 'div') + ' class="kt ' + (o.cls || '') + '"' + (o.act || '') + ' style="--i:' + o.i + '"><span class="kt-l"><i class="kt-d"></i>' + o.l + '</span><b class="num" data-cnt="' + o.v + '" data-f="' + o.f + '">' + o.txt + '</b><span class="kt-s">' + o.s + '</span>' + (o.p != null ? '<span class="kt-p"><i style="width:' + Math.min(100, o.p * 100).toFixed(1) + '%"></i></span>' : '') + '</' + (o.act ? 'button' : 'div') + '>'; };
    var h = '<div class="cdash" role="dialog" aria-modal="true" aria-label="Підсумок"><div class="cdx"><header class="cdx-h"><div class="cdx-id"><span class="mh-av lg">' + esc(A.all && !A.me ? '∑' : who.split(/\s+/).slice(0, 2).map(function (x) { return x.charAt(0); }).join('').toUpperCase()) + '</span><div><span class="cc-k">Підсумок · ' + esc(n.toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' })) + ' · ' + wn + '-й тиждень</span><h2>' + esc(who) + '</h2><small>' + esc(A.me ? 'менеджер' : A.all ? 'зведено по менеджерах' : I.pos) + (D0.demo ? ' · план — демо-дані' : '') + '</small></div></div>' +
      '<div class="cdx-a"><button class="f" data-full="hist">' + ICON.org + 'Історія клієнтів</button>' + (CAB.st === 'ok' ? '<button class="f" data-act="cabrep">' + ICON.dl + 'Звіт за тиждень</button>' : '') + '<button class="f ib" data-act="cabdash" data-ct="Закрити (Esc)">✕</button></div></header>';
    h += '<div class="cdx-k">' +
      kt({ i: 0, l: 'План місяця', v: Math.round(cp * 100), f: 'pct', txt: Math.round(cp * 100) + '%', s: short(D0.cur.f) + ' з ' + short(D0.cur.p) + ' ₴', p: cp, cls: pctCls(cp), act: ' data-jumpc="cplan"' }) +
      kt({ i: 1, l: 'Прогноз місяця', v: Math.round(D0.fc), f: 'short', txt: short(D0.fc) + ' ₴', s: Math.round(fp * 100) + '% плану за поточним темпом', p: fp, cls: pctCls(fp) }) +
      kt({ i: 2, l: 'Заборгованість', v: Math.round(g.debt), f: 'short', txt: short(g.debt) + ' ₴', s: (g.over.n + g.term.n) + ' ' + plural(g.over.n + g.term.n, 'клієнт', 'клієнти', 'клієнтів'), act: ' data-hopen="all"' }) +
      kt({ i: 3, l: 'Протерміновано', v: Math.round(g.over$), f: 'short', txt: short(g.over$) + ' ₴', s: g.over.n ? g.over.n + ' ' + plural(g.over.n, 'клієнт', 'клієнти', 'клієнтів') + ' · відкрити →' : 'усе в строк', cls: g.over$ > 0 ? 'low' : 'ok', act: ' data-hopen="over"' }) +
      kt({ i: 4, l: 'Задачі тижня', v: dnW, f: 'int', txt: dnW + ' / ' + TW.length, s: T.filter(tLate).length ? T.filter(tLate).length + ' прострочено' : TW.length ? 'усе за планом' : 'ще не сплановано', p: TW.length ? dnW / TW.length : 0, cls: T.filter(tLate).length ? 'low' : 'ok', act: ' data-jumpc="cwork"' }) +
      kt({ i: 5, l: 'Строки · 14 днів', v: EV.length, f: 'int', txt: String(EV.length), s: EV[0] ? 'найближчий ' + dshort(EV[0].t) : 'спокійно' }) + '</div>';
    // план: кільце + графік
    h += '<div class="cdx-g"><section class="dc span7" style="--i:6"><div class="dc-h"><h3>Виконання плану</h3>' + (D0.demo ? '<span class="cdemo">демо</span>' : '') + '<span class="faint sm">наведіть на місяць</span></div><div class="dpl">' + cabRing(cp, 150, MONF[n.getMonth()]) +
      '<div class="dpl-k"><div><span class="l">Факт</span><b class="num">' + short(D0.cur.f) + ' ₴</b></div><div><span class="l">План</span><b class="num">' + short(D0.cur.p) + ' ₴</b></div><div><span class="l">З початку року</span><b class="num">' + Math.round(cabPct(D0.ytd.f, D0.ytd.p) * 100) + '%</b></div><div><span class="l">Треба на день</span><b class="num">' + (D0.cur.p > D0.cur.f ? short((D0.cur.p - D0.cur.f) / Math.max(1, D0.dl)) + ' ₴' : '✓') + '</b></div></div></div>' + cabBars(D0, 'cp-bars dash') + '</section>';
    // борги: кільцева діаграма
    var R0 = 54, C0 = 2 * Math.PI * R0, dt = g.over$ + g.term$, ofs = 0, seg = function (v, cls, k) { if (!(v > 0)) return ''; var len = v / dt * C0, s = '<circle class="dn-s ' + cls + '" data-hopen="' + k + '" cx="70" cy="70" r="' + R0 + '" stroke-dasharray="' + len.toFixed(1) + ' ' + (C0 - len).toFixed(1) + '" stroke-dashoffset="' + (-ofs).toFixed(1) + '" transform="rotate(-90 70 70)"><title>' + (k === 'over' ? 'Протерміновано' : 'У межах відтермінування') + ': ' + money(v) + '</title></circle>'; ofs += len; return s; };
    h += '<section class="dc span5" style="--i:7"><div class="dc-h"><h3>Заборгованість</h3><button class="lnk sm" data-full="hist">історія →</button></div><div class="ddn"><svg viewBox="0 0 140 140" width="150" height="150" class="cdn"><circle cx="70" cy="70" r="' + R0 + '" class="dn-bg"/>' + (dt ? seg(g.over$, 'crit', 'over') + seg(g.term$, 'warn', 'term') : '<circle cx="70" cy="70" r="' + R0 + '" class="dn-s good"/>') +
      '<text x="70" y="68" text-anchor="middle" class="dn-v">' + (dt ? short(dt) : '0') + '</text><text x="70" y="86" text-anchor="middle" class="dn-l">' + (dt ? '₴ борг' : 'боргів немає') + '</text></svg><div class="ddn-l">' +
      '<button data-hopen="over"><i class="crit"></i><span>Протерміновано</span><b class="num">' + short(g.over$) + ' ₴</b></button><button data-hopen="term"><i class="warn"></i><span>У межах відтермінування</span><b class="num">' + short(g.term$) + ' ₴</b></button><button data-hopen="done"><i class="good"></i><span>Завершено успішно</span><b class="num">' + g.done.n + '</b></button>' +
      '<span class="ddn-p">оплачено ' + (g.ship ? Math.round(g.paid / g.ship * 100) : 0) + '% відвантаженого</span></div></div>' +
      (top.length ? '<div class="dtop">' + top.map(function (o) { return '<button class="dtop-r" data-mycl="' + esc(o.k) + '" data-mycln="' + esc(o.cl) + '"><span>' + esc(cut(orgShort(o.cl), 38)) + '</span><span class="dtop-b"><i class="' + (o.over > 0 ? 'crit' : 'warn') + '" style="width:' + (o.debt / top[0].debt * 100).toFixed(1) + '%"></i></span><b class="num">' + short(o.debt) + '</b></button>'; }).join('') + '</div>' : '') + '</section>';
    // сьогодні
    h += '<section class="dc span5" style="--i:8"><div class="dc-h"><h3>Сьогодні</h3><span class="faint sm">прострочене, задачі дня й цілі тижня</span></div>' + (CAB.st === 'ok' ? (ag.length ? '<div class="dag">' + ag.slice(0, 7).map(function (t) { return cabTask(t, A, { date: 1 }); }).join('') + '</div>' : '<div class="fz-e"><b>Задач на сьогодні немає</b><span>Додайте першу просто тут.</span></div>') +
      '<form class="dq" data-cab-quick data-k="" data-n=""><input name="dqt" maxlength="1000" placeholder="Швидка задача на сьогодні…" autocomplete="off"><input type="hidden" name="dqd" value="0"><button class="f on" type="submit"' + (CAB.saving ? ' disabled' : '') + '>Додати</button></form>' : cabState('задачі')) + '</section>';
    // шкала строків
    var days = []; for (var i = 0; i < 14; i++) days.push(t0 + i * DAY);
    var mxE = Math.max(1, Math.max.apply(null, days.map(function (d) { return EV.filter(function (e) { return e.t === d; }).length; })));
    h += '<section class="dc span7" style="--i:9"><div class="dc-h"><h3>Строки на 2 тижні</h3><span class="faint sm"><i class="lg-t"></i>тендери <i class="lg-p"></i>проєкти</span></div><div class="dtl14">' + days.map(function (d, i) { var E = EV.filter(function (e) { return e.t === d; }), dw = new Date(d).getDay();
        return '<div class="d14' + (i === 0 ? ' td' : '') + (dw === 0 || dw === 6 ? ' we' : '') + '" data-ct="' + esc(E.length ? E.map(function (e) { return (e.k === 't' ? 'Тендер: ' : 'Проєкт: ') + e.lbl; }).join(' · ') : 'Строків немає') + '"><span class="d14-c">' + E.map(function (e) { return '<i class="' + e.k + '" style="height:' + (100 / mxE).toFixed(1) + '%"></i>'; }).join('') + '</span><span class="d14-n">' + new Date(d).getDate() + '</span><span class="d14-w">' + ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][dw] + '</span></div>'; }).join('') + '</div>' +
      (EV.length ? '<div class="dev">' + EV.slice(0, 5).map(function (e) { return '<button class="dev-r" ' + (e.k === 't' ? 'data-open-t="' + esc(e.id) + '"' : 'data-mycl="' + esc(e.ck) + '" data-mycln="' + esc(e.cn) + '"') + '><span class="dev-d ' + e.k + '">' + dshort(e.t) + '</span><span>' + esc(e.lbl) + '<small>' + esc(e.sub) + '</small></span><span class="faint sm">' + (e.t === t0 ? 'сьогодні' : 'через ' + Math.round((e.t - t0) / DAY) + ' дн.') + '</span></button>'; }).join('') + '</div>' : '<p class="faint sm">Найближчих строків немає.</p>') + '</section>';
    if (team) {
      var ks = Object.keys(D0.per).sort(function (x, y) { return cabPct(D0.per[y].f, D0.per[y].p) - cabPct(D0.per[x].f, D0.per[x].p); });
      h += '<section class="dc span12" style="--i:10"><div class="dc-h"><h3>Команда</h3><span class="faint sm">клік — підсумок менеджера</span></div><div class="dtm">' + ks.map(function (e) { var o = D0.per[e], pc = cabPct(o.f, o.p), m = TEAM.managers.filter(function (x) { return x.email === e; })[0], hg = m ? histAgg(cabHist({ me: m })) : null, lt = CAB.tasks.filter(function (t) { return cabOwner(t) === e && tLate(t); }).length;
        return '<button class="dtm-c" data-myas="' + esc(e) + '">' + cabRing(pc, 64) + '<span class="dtm-i"><b>' + esc(cabWho(e)) + '</b><small>' + short(o.f) + ' з ' + short(o.p) + ' ₴</small><small>' + (hg ? (hg.over$ > 0 ? '<span class="late">прострочено ' + short(hg.over$) + ' ₴</span>' : 'боргів у строк') : '') + (lt ? ' · <span class="late">' + lt + ' задач прострочено</span>' : '') + '</small></span></button>'; }).join('') + '</div></section>';
    }
    var quiet = cabQuiet(A);
    if (quiet.length) h += '<section class="dc span12" style="--i:11"><div class="dc-h"><h3>Давно без контакту</h3><span class="faint sm">30+ днів без нотаток і задач · клік — картка клієнта</span></div><div class="dqt">' + quiet.slice(0, 12).map(function (o) { return '<button class="dqt-c" data-mycl="' + esc(o.k) + '" data-mycln="' + esc(o.n) + '">' + esc(cut(orgShort(o.n), 34)) + (o.open ? '<b>' + o.open + '</b>' : '') + '</button>'; }).join('') + '</div></section>';
    return h + '</div></div></div>';
  }
  // анімація чисел у підсумку (лише щойно відкритому)
  function cabCount() {
    if (!UI.anim) return; UI.anim = false; if (calm()) return;
    var E = document.querySelectorAll('.cdash [data-cnt]'), t1 = performance.now();
    var fmt = function (v, f) { return f === 'pct' ? Math.round(v) + '%' : f === 'short' ? short(v) + ' ₴' : String(Math.round(v)); };
    E.forEach(function (e) { e.dataset.fin = e.textContent; });
    (function step(t) { var k = Math.min(1, (t - t1) / 800), e5 = 1 - Math.pow(1 - k, 3);
      E.forEach(function (e) { if (e.dataset.f === 'int') return; e.textContent = k >= 1 ? e.dataset.fin : fmt(+e.dataset.cnt * e5, e.dataset.f); });
      if (k < 1) requestAnimationFrame(step); })(t1);
  }

  // ---- кабінет тендерного менеджера
  function tzData() {
    var now = Date.now(), t0 = sod(now), I = pzIdx(), W = PJ.R.filter(function (r) { return r.sg === 'work' || r.sg === 'bid'; });
    var wait = W.filter(function (r) { return r.sg === 'work'; }), A0 = now - 60 * DAY, found = 0;
    wait.forEach(function (r) {
      r.cand = null; r.candL = false; if (r.tid && I.m[r.tid]) { r.cand = I.m[r.tid]; r.candL = true; return; }
      var e = pjEdr(r.edr); if (!e || !I.e[e]) return;
      var L = I.e[e].filter(function (t) { var p = Date.parse(t.pub || ''); return p >= A0 && (t.st === 'active.enquiries' || t.st === 'active.tendering'); });
      if (L.length) { r.cand = L.sort(function (x, y) { return Date.parse(y.pub) - Date.parse(x.pub); })[0]; found++; }
    });
    P.tzSeen = P.tzSeen || {};
    var CH = [], LNK = W.filter(function (r) { return r.tid; }), tzd = 0;
    LNK.forEach(function (r) { var t = I.m[r.tid]; if (!t) return; var was = P.tzSeen[r.tid]; if (!was) { P.tzSeen[r.tid] = t.st; tzd = 1; } else if (was !== t.st) CH.push({ r: r, t: t, was: was }); });
    if (tzd) saveP();   // щойно додані посилання — запам’ятати поточний статус, далі показувати лише зміни
    var EV = [];
    W.forEach(function (r) { if (r.dl && r.dl >= t0 && r.dl < t0 + 14 * DAY) EV.push({ t: sod(r.dl), r: r, k: 'p' }); var t = r.tid && I.m[r.tid], e = t && Date.parse(t.end || ''); if (e && e >= t0 && e < t0 + 14 * DAY && (t.st === 'active.enquiries' || t.st === 'active.tendering')) EV.push({ t: sod(e), r: r, k: 't', x: t }); });
    return { I: I, W: W, wait: wait, bid: W.filter(function (r) { return r.sg === 'bid'; }), found: found, CH: CH, LNK: LNK, Z: pjPz(W).L.filter(function (z) { return z.k !== 'nolink'; }), EV: EV.sort(function (a, b) { return a.t - b.t; }), t0: t0 };
  }
  function tzCand(r) {
    var c = r.cand;
    return c ? '<b class="ok">' + (r.candL ? 'Тендер: ' + esc(F.statusName(c.st)) : 'Схоже, оголошено') + '</b><small>' + esc(cut(c.t, 60)) + (c.end ? ' · подання до ' + dfull(Date.parse(c.end)) : '') + '</small>' : '<span class="faint">ще не оголошено</span><small>' + (r.dl ? 'орієнтовний строк ' + dfull(r.dl) : 'строк не вказано') + (r.kp ? ' · КП ' + short(r.kp) + ' ₴' : '') + '</small>';
  }
  function tzLink(t) { return t ? '<span class="tzl"><a href="' + esc(F.prozorroUrl(t)) + '" target="_blank" rel="noopener">' + esc(t.tid) + ' ↗</a><button class="cpy" data-copy="' + esc(t.tid) + '" data-ct="Скопіювати номер">⧉</button></span>' : '<span></span>'; }
  function tenderCab(A) {
    var st = cabProjState();
    if (st) return '<section class="card mb rise">' + st + '</section>';
    var Z = tzData(), soon = Z.W.filter(function (r) { return r.dl && r.dl >= Z.t0 && r.dl < Z.t0 + 7 * DAY; }).length;
    var h = '<section class="ckp rise">' +
      '<button class="mt" data-full="work"><span class="l">Проєкти в роботі</span><b class="num">' + Z.W.length + '</b><span class="s">' + Z.wait.length + ' пропрацювання · ' + Z.bid.length + ' тендер і договір</span><span class="mt-g"><i class="acc" style="flex:' + Z.wait.length + '"></i><i class="vio" style="flex:' + Z.bid.length + '"></i></span></button>' +
      '<button class="mt" data-full="wait"><span class="l">Чекаємо оголошення</span><b class="num">' + Z.wait.length + '</b><span class="s">' + (Z.found ? '<b class="ok">' + Z.found + ' схоже вже оголошено</b>' : 'нових оголошень не видно') + '</span></button>' +
      '<button class="mt' + (Z.CH.length ? ' warn' : '') + '" data-jump="tz-c"><span class="l">Зміни на ProZorro</span><b class="num">' + Z.CH.length + '</b><span class="s">' + Z.Z.length + ' ' + plural(Z.Z.length, 'підказка', 'підказки', 'підказок') + ' оновити статус</span></button>' +
      '<button class="mt' + (soon ? ' warn' : '') + '" data-full="work" data-tday="7"><span class="l">Строк подання ≤ 7 днів</span><b class="num">' + soon + '</b><span class="s">у проєктах у роботі →</span></button></section>';
    // календар подання
    var days = []; for (var i = 0; i < 14; i++) days.push(Z.t0 + i * DAY);
    h += '<section class="card mb rise tzcal"><div class="mb-h"><h2>Календар строків · 14 днів</h2><span class="faint sm"><i class="lg-p"></i>строк проєкту <i class="lg-t"></i>кінець подання на ProZorro · клік — проєкти цього дня</span></div><div class="tzc">' + days.map(function (d, i) { var E = Z.EV.filter(function (e) { return e.t === d; }), dw = new Date(d).getDay();
      return '<button class="tzd' + (i === 0 ? ' td' : '') + (dw === 0 || dw === 6 ? ' we' : '') + (E.length ? ' has' : '') + '" data-full="work" data-tday="' + isoDay(d) + '" data-ct="' + esc(E.length ? E.map(function (e) { return '№ ' + e.r.id + ' · ' + orgShort(e.r.cl); }).join(' · ') : 'Строків немає') + '"><span class="tzd-w">' + ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][dw] + '</span><b>' + new Date(d).getDate() + '</b><span class="tzd-e">' + E.slice(0, 4).map(function (e) { return '<i class="' + e.k + '"></i>'; }).join('') + '</span>' + (E.length ? '<em>' + E.length + '</em>' : '') + '</button>'; }).join('') + '</div></section>';
    // зміни статусів
    h += '<section class="card mb rise" id="tz-c"><div class="mb-h"><h2>Зміни статусів на ProZorro<span>' + Z.CH.length + '</span></h2>' + (Z.CH.length ? '<button class="lnk sm" data-act="tzseen">Позначити все переглянутим</button>' : '') + '</div>' +
      (Z.CH.length ? '<div class="tz-l">' + Z.CH.map(function (c) { return '<div class="tz-r new"><button class="tz-n" data-mycl="' + esc(cabClKey(c.r)) + '" data-mycln="' + esc(c.r.cl) + '"><b>№ ' + esc(c.r.id) + ' · ' + esc(cut(orgShort(c.r.cl), 50)) + '</b><small>' + esc(cut(c.r.br, 40)) + '</small></button><span class="tz-s"><span class="was">' + esc(F.statusName(c.was)) + '</span><b>→ ' + esc(F.statusName(c.t.st)) + '</b></span>' + tzLink(c.t) + '<button class="f sm" data-tzok="' + esc(c.t.tid) + '">Переглянуто</button></div>'; }).join('') + '</div>'
        : '<p class="empty">' + (Z.LNK.length ? 'З останнього перегляду статуси не змінились. Стежимо за ' + Z.LNK.length + ' ' + plural(Z.LNK.length, 'тендером', 'тендерами', 'тендерами') + ' проєктів у роботі.' : 'У проєктах у роботі немає посилань на тендери ProZorro.') + '</p>') +
      (Z.Z.length ? '<details class="tz-z"><summary>Що оновити в таблиці проєктів · ' + Z.Z.length + '</summary><div class="tz-l">' + Z.Z.slice(0, 40).map(function (z) { var pk = PZK.filter(function (q) { return q[0] === z.k; })[0];
        return '<div class="tz-r"><button class="tz-n" data-mycl="' + esc(cabClKey(z.r)) + '" data-mycln="' + esc(z.r.cl) + '"><b>№ ' + esc(z.r.id) + ' · ' + esc(cut(orgShort(z.r.cl), 50)) + '</b><small>' + esc(pk ? pk[1] : '') + '</small></button><span class="tz-s">' + esc(z.pz) + '<small>' + esc(z.fix) + '</small></span>' + tzLink(z.t) + '<span></span></div>'; }).join('') + '</div></details>' : '') + '</section>';
    // звужені блоки: чекаємо оголошення і проєкти в роботі
    var W4 = Z.wait.slice().sort(function (x, y) { return (y.cand ? 1 : 0) - (x.cand ? 1 : 0) || (x.dl || 9e15) - (y.dl || 9e15); }).slice(0, 4);
    var P4 = Z.W.slice().sort(function (x, y) { return (x.dl || 9e15) - (y.dl || 9e15); }).slice(0, 4);
    var mini = function (r, right) { return '<button class="tzm" data-mycl="' + esc(cabClKey(r)) + '" data-mycln="' + esc(r.cl) + '"><span><b>№ ' + esc(r.id) + ' · ' + esc(cut(orgShort(r.cl), 38)) + '</b><small>' + esc(cut(r.br, 26)) + ' · ' + esc(cut(pjSt(r), 24)) + '</small></span>' + right + '</button>'; };
    h += '<div class="tzg"><section class="card mb rise" id="tz-a"><div class="mb-h"><h2>Чекаємо оголошення<span>' + Z.wait.length + '</span></h2><button class="f sm cexp" data-full="wait">Відкрити все ⤢</button></div>' +
      '<div class="tzs"><div><b class="num">' + Z.found + '</b><span>схоже оголошено</span></div><div><b class="num">' + (Z.wait.length - Z.found - Z.wait.filter(function (r) { return r.candL; }).length) + '</b><span>ще чекаємо</span></div><div><b class="num">' + short(Z.wait.reduce(function (a, r) { return a + (r.kp || 0); }, 0)) + '</b><span>₴ сума КП</span></div></div>' +
      (W4.length ? W4.map(function (r) { return mini(r, r.cand ? '<span class="cst good">' + (r.candL ? 'тендер є' : 'оголошено?') + '</span>' : '<span class="faint sm">' + (r.dl ? dshort(r.dl) : '—') + '</span>'); }).join('') : '<p class="empty">Проєктів на пропрацюванні немає.</p>') + '</section>' +
      '<section class="card mb rise" id="tz-w"><div class="mb-h"><h2>Проєкти в роботі<span>' + Z.W.length + '</span></h2><button class="f sm cexp" data-full="work">Відкрити таблицю ⤢</button></div>' +
      '<div class="tzs"><div><b class="num">' + Z.wait.length + '</b><span>пропрацювання</span></div><div><b class="num">' + Z.bid.length + '</b><span>тендер і договір</span></div><div><b class="num">' + soon + '</b><span>строк ≤ 7 днів</span></div></div>' +
      (P4.length ? P4.map(function (r) { return mini(r, '<span class="sm num">' + (r.dl ? pjWhen(r.dl, 'минув') : '<span class="faint">—</span>') + '</span>'); }).join('') : '<p class="empty">Проєктів у роботі немає.</p>') + '</section></div>';
    return h + cabWorkBox(A);
  }
  function tzFull(kind) {
    var Z = tzData(), q = String(UI.tq || '').toLowerCase(), mg = UI.tm || '', t0 = Z.t0;
    var td = UI.tday || '', tdN = /^\d+$/.test(td) ? +td : 0, tdD = /^\d{4}-/.test(td) ? Date.parse(td + 'T00:00') : 0;
    var L = (kind === 'wait' ? Z.wait : Z.W).filter(function (r) {
      if (mg && (r.mgrs || [r.mgr]).indexOf(mg) < 0) return false;
      if (q && (r.id + ' ' + r.cl + ' ' + r.br + ' ' + r.st + ' ' + (r.mgrs || []).join(' ')).toLowerCase().indexOf(q) < 0) return false;
      if (kind === 'work' && UI.tst && r.sg !== UI.tst) return false;
      if (kind === 'wait' && UI.tfound && !r.cand) return false;
      if (tdN && !(r.dl >= t0 && r.dl < t0 + tdN * DAY)) return false;
      if (tdD) { var t = r.tid && Z.I.m[r.tid], e = t && Date.parse(t.end || ''); if (!(sod(r.dl || 0) === tdD || (e && sod(e) === tdD))) return false; }
      return true;
    });
    var srt = UI.tsrt || 'dl';
    L.sort(srt === 'kp' ? function (a, b) { return (b.kp || 0) - (a.kp || 0); } : srt === 'found' ? function (a, b) { return (b.cand ? 1 : 0) - (a.cand ? 1 : 0) || (a.dl || 9e15) - (b.dl || 9e15); } : function (a, b) { return (a.dl || 9e15) - (b.dl || 9e15); });
    var M = {}; (kind === 'wait' ? Z.wait : Z.W).forEach(function (r) { (r.mgrs || [r.mgr]).forEach(function (m) { M[m] = (M[m] || 0) + 1; }); });
    var h = '<div class="cfull" role="dialog" aria-modal="true"><div class="cfull-w"><div class="cfull-h"><div><span class="cc-k">Тендерний кабінет · таблиця проєктів</span><h2>' + (kind === 'wait' ? 'Чекаємо оголошення' : 'Проєкти в роботі') + '<span class="cnt">' + L.length + '</span></h2></div>' +
      '<div class="cfull-a"><label class="cq">' + ICON.find + '<input id="ctq" value="' + esc(UI.tq || '') + '" placeholder="№, клієнт, товар, менеджер…" autocomplete="off"></label>' +
      '<select id="ctm" class="csel2" aria-label="Менеджер"><option value="">усі менеджери</option>' + Object.keys(M).sort().map(function (m) { return '<option value="' + esc(m) + '"' + (mg === m ? ' selected' : '') + '>' + esc(m) + ' · ' + M[m] + '</option>'; }).join('') + '</select>' +
      '<button class="f ib" data-full="" data-ct="Закрити (Esc)">✕</button></div></div><div class="hfs">' +
      (kind === 'work' ? [['', 'Усі', Z.W.length], ['work', 'Пропрацювання', Z.wait.length], ['bid', 'Тендер і договір', Z.bid.length]].map(function (x) { return '<button class="hf' + ((UI.tst || '') === x[0] ? ' on' : '') + '" data-tst="' + x[0] + '"><span>' + x[1] + '</span><b>' + x[2] + '</b></button>'; }).join('')
        : '<button class="hf' + (!UI.tfound ? ' on' : '') + '" data-tfound="0"><span>Усі</span><b>' + Z.wait.length + '</b></button><button class="hf good' + (UI.tfound ? ' on' : '') + '" data-tfound="1"><span>Схоже оголошено або є тендер</span><b>' + Z.wait.filter(function (r) { return r.cand; }).length + '</b></button>') +
      (td ? '<button class="hf on warn" data-tday=""><span>Строк: ' + (tdN ? '≤ ' + tdN + ' днів' : dfull(tdD)) + '</span><b>✕</b></button>' : '') +
      '<span class="hsrt">Сортувати: <span class="seg">' + [['dl', 'строк'], ['kp', 'сума КП']].concat(kind === 'wait' ? [['found', 'оголошені']] : []).map(function (x) { return '<button data-tsrt="' + x[0] + '" class="' + (srt === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</span></span></div><div class="cfull-b">';
    if (!L.length) return h + '<p class="empty">Нічого не знайшли за цими умовами.</p></div></div></div>';
    if (kind === 'wait') h += '<div class="tz-l big">' + L.map(function (r) { return '<div class="tz-r' + (r.cand ? ' hit' : '') + '"><button class="tz-n" data-mycl="' + esc(cabClKey(r)) + '" data-mycln="' + esc(r.cl) + '"><b>№ ' + esc(r.id) + ' · ' + esc(cut(orgShort(r.cl), 60)) + '</b><small>' + esc(cut(r.br, 40)) + ' · ' + esc(cut(pjSt(r), 40)) + ' · ' + esc((r.mgrs || [r.mgr]).join(', ')) + (r.reg ? ' · ' + esc(r.reg) : '') + '</small></button><span class="tz-s">' + tzCand(r) + '</span>' + tzLink(r.cand) + '<span class="num sm">' + (r.kp ? short(r.kp) + ' ₴' : '') + '</span></div>'; }).join('') + '</div>';
    else h += '<div class="pjscroll"><table class="tz-t"><thead><tr><th>№</th><th>Клієнт</th><th>Товар</th><th>Статус</th><th>Менеджер</th><th style="text-align:right">Сума КП</th><th>Строк</th><th>ProZorro</th></tr></thead><tbody>' + L.map(function (r) { var t = r.tid ? Z.I.m[r.tid] : null;
        return '<tr data-mycl="' + esc(cabClKey(r)) + '" data-mycln="' + esc(r.cl) + '"><td class="sm"><b>' + esc(r.id) + '</b></td><td>' + esc(cut(orgShort(r.cl), 60)) + '<small class="faint" style="display:block">' + esc(r.reg || '') + '</small></td><td class="sm">' + esc(cut(r.br, 30)) + '</td><td>' + stChip(r) + '</td><td class="sm">' + esc((r.mgrs || [r.mgr]).join(', ')) + '</td><td class="n num">' + (r.kp ? short(r.kp) + ' ₴' : '—') + '</td><td class="sm num">' + (r.dl ? pjWhen(r.dl, 'строк минув') : '<span class="faint">—</span>') + '</td><td class="sm">' + (t ? '<span class="tzl"><a href="' + esc(F.prozorroUrl(t)) + '" target="_blank" rel="noopener">' + esc(F.statusName(t.st)) + ' ↗</a><button class="cpy" data-copy="' + esc(t.tid) + '" data-ct="Скопіювати ' + esc(t.tid) + '">⧉</button></span>' : r.tid ? '<span class="faint">' + esc(r.tid) + '</span>' : '<span class="faint">без посилання</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    return h + '</div></div></div>';
  }
  function tzSeenAll() { var I = pzIdx().m; P.tzSeen = P.tzSeen || {}; PJ.R.forEach(function (r) { if (r.tid && I[r.tid]) P.tzSeen[r.tid] = I[r.tid].st; }); saveP(); }
  // панелі поверх сторінки: підсумок, банер на весь екран, бокова картка клієнта
  function cabOverlays(A, dls) {
    var CM = cabMode(), h = '';
    if (UI.dash && CM === 'mgr') h += cabDash(A, dls);
    if (UI.full === 'hist' && CM === 'mgr') h += PJ.st === 'ok' ? cabHistFull(A) : '';
    else if ((UI.full === 'wait' || UI.full === 'work') && CM === 'tender' && PJ.st === 'ok') h += tzFull(UI.full);
    if (UI.drw != null && UI.drw !== '') h += cabDrawer(UI.drw, UI.drwN, A);
    if (UI.anim) setTimeout(cabCount, 30);
    return h;
  }
  function cabClose() { if (UI.drw) { UI.drw = ''; return true; } if (UI.full) { UI.full = ''; return true; } if (UI.dash) { UI.dash = false; return true; } return false; }

  function myView() {
    var A = myAs(), now = Date.now(), t0 = sod(now), me = A.me, em = F.authState().email || '', CM = cabMode();
    if (CM) cabPull();
    var first = A.self ? (A.self.name.split(/\s+/)[1] || A.self.name) : '';
    // обране, нотатки й стеження — особисті (лише на цьому комп’ютері): на столі іншого менеджера їх не показуємо
    var pers = !A.other, W = pers ? P.watch || [] : [], WN = W.map(watchNews);
    var fav = Object.keys(pers && P.fav || {}).map(function (id) { return BYID[id]; }).filter(Boolean), gone = Object.keys(P.fav || {}).length - fav.length;
    var notes = Object.keys(P.notes || {}).map(function (k) { return { k: k, n: P.notes[k] }; }).sort(function (a, b) { return b.n.at - a.n.at; });
    var mine = {}; if (me) Object.keys(TEAM.assign).forEach(function (k) { if (TEAM.assign[k].m === me.email) mine[k] = 1; });
    // дедлайни: обране + мої клініки + стеження
    var DL = {};
    function addDL(x, s) { if (x.g !== 'open' || !(x.end > now)) return; (DL[x.id] = DL[x.id] || { x: x, s: {} }).s[s] = 1; }
    fav.forEach(function (x) { addDL(x, 'fav'); });
    D.forEach(function (x) { if (mine[x.okey]) addDL(x, 'cl'); W.forEach(function (w) { if (watchMatch(w, x)) addDL(x, 'w'); }); });
    var dls = Object.keys(DL).map(function (k) { return DL[k]; }).sort(function (a, b) { return a.x.end - b.x.end; });
    var news = 0; WN.forEach(function (n) { news += n.nw.length + n.ch.length; });
    var sleepN = P.my.length ? sleepRows().filter(function (r) { return !me || sleepMgr(r.k) === me.email; }).length : 0;
    var teamK = me ? mine : gsUrl() && TEAM.st === 'ok' ? TEAM.assign : {}, teamOn = Object.keys(teamK).length > 0;
    var openMine = D.filter(function (x) { return teamK[x.okey] && x.g === 'open' && (!(x.end > 0) || x.end > now); }).length;
    var wk = dls.filter(function (d) { return d.x.end < t0 + 7 * DAY; }).length;
    // ---- шапка
    var sum = [];
    if (wk) sum.push('<b>' + wk + '</b> ' + plural(wk, 'дедлайн', 'дедлайни', 'дедлайнів') + ' цього тижня');
    if (news) sum.push('<b>' + news + '</b> ' + plural(news, 'зміна', 'зміни', 'змін') + ' у стеженні');
    if (sleepN) sum.push('<b>' + sleepN + '</b> ' + plural(sleepN, 'сплячий клієнт', 'сплячі клієнти', 'сплячих клієнтів'));
    var nx = dls[0];
    var h = '<section class="mh rise"><div class="mh-l">' + (CM ? myIdentHtml() : '') + '<div class="mh-k">' + myGreet() + (first ? ', ' + esc(first) : '') + '</div><h1>' + (CM === 'tender' ? 'Кабінет тендерного менеджера' : A.other ? (CM ? 'Кабінет · ' : 'Робочий стіл · ') + esc(me.name.split(/\s+/).slice(0, 2).join(' ')) : A.all && (A.self || CM) ? (CM ? 'Кабінет керівника · уся команда' : 'Робочий стіл команди') : CM ? 'Кабінет менеджера' : 'Ваш робочий стіл') + '</h1>' +
      '<p class="mh-s">' + esc(new Date().toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' })) + ' · ' + (sum.length ? sum.join(' · ') : 'усе спокійно: термінових справ немає') + '</p>' +
      '<div class="mh-c">' + (cabRole() === 'admin' ? '<span class="seg cabsw"><button data-cabmode="mgr" class="' + (CM === 'mgr' ? 'on' : '') + '">Кабінет менеджера</button><button data-cabmode="tender" class="' + (CM === 'tender' ? 'on' : '') + '">Тендерний кабінет</button></span>' : '') +
        (myAsPick(A) || '<span class="chip">' + (em ? esc(em) : 'TenderBase') + '</span>') + (CM === 'mgr' ? '<button class="chip b cdbtn" data-act="cabdash" title="Головне на одному екрані">' + ICON.over + 'Підсумок</button>' : '') + '<span class="chip">Дані оновлено ' + esc(F.S.lastSync ? ago(F.S.lastSync) : '—') + '</span>' +
      '<button class="chip b" data-act="pal">' + ICON.find + 'Швидкий пошук <span class="kbd">Ctrl K</span></button></div></div>' +
      '<div class="mh-r">' +
      '<' + (nx ? 'button' : 'div') + ' class="mt big' + (nx ? '' : ' off') + '"' + (nx ? ' data-open-t="' + esc(nx.x.id) + '"' : '') + '><span class="l">Найближчий дедлайн</span><b class="num">' + (nx ? myCountdown(nx.x.end) : '—') + '</b><span class="s">' + (nx ? esc(cut(nx.x.what, 46)) + ' · ' + esc(cut(orgShort(nx.x.org), 28)) : (pers ? 'немає відкритих тендерів у вашому списку' : 'немає відкритих тендерів у клініках менеджера')) + '</span>' + (nx ? '<i class="pg"><u style="width:' + Math.max(4, Math.min(100, (1 - (nx.x.end - now) / (14 * DAY)) * 100)).toFixed(0) + '%"></u></i>' : '') + '</' + (nx ? 'button' : 'div') + '>' +
      '<div class="mt"><span class="l">' + (me ? (A.other ? 'Відкриті в клініках менеджера' : 'Відкриті в моїх клініках') : 'Відкриті в клініках команди') + '</span><b class="num">' + (teamOn ? openMine : '—') + '</b><span class="s">' + (teamOn ? 'подання триває' : 'клініки ще не закріплені') + '</span></div>' +
      (pers ? '<button class="mt" data-jump="feed"><span class="l">Нове у стеженні</span><b class="num">' + news + '</b><span class="s">' + W.length + ' ' + plural(W.length, 'джерело', 'джерела', 'джерел') + '</span></button>'
        : '<div class="mt"><span class="l">Закріплено клінік</span><b class="num">' + Object.keys(mine).length + '</b><span class="s">за менеджером</span></div>') +
      '<button class="mt' + (sleepN ? ' warn' : '') + '" data-view="sleep"><span class="l">Сплячі клієнти</span><b class="num">' + sleepN + '</b><span class="s">список дзвінків →</span></button>' +
      '</div></section>';
    // ---- кабінет: менеджера (план, борги, план роботи) або тендерного менеджера
    if (CM === 'mgr') h += '<div class="cgrid">' + cabPlanBox(A) + cabFocusBox(A, dls) + '</div>' + cabHistBox(A) + cabWorkBox(A);
    else if (CM === 'tender') h += tenderCab(A);
    // ---- шкала дедлайнів на 14 днів
    var days = []; for (var i = 0; i < 14; i++) days.push({ t: t0 + i * DAY, L: [] });
    var later = 0; dls.forEach(function (d) { var j = Math.floor((d.x.end - t0) / DAY); if (j >= 0 && j < 14) days[j].L.push(d); else later++; });
    var DN = ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
    h += '<section class="card tl14 rise" style="animation-delay:.04s"><div class="mb-h"><h2>Дедлайни · 14 днів<span>' + (dls.length - later) + '</span></h2><span class="tlg">' + (pers ? '<i class="s-fav"></i>обране' : '') + '<i class="s-cl"></i>' + (A.other ? 'клініки менеджера' : 'мої клініки') + '' + (pers ? '<i class="s-w"></i>стеження' : '') + '' + (later ? '<em>пізніше ще ' + later + '</em>' : '') + '</span></div>' +
      (dls.length ? '<div class="tl-g">' + days.map(function (d, j) {
        var dt = new Date(d.t), we = dt.getDay() === 0 || dt.getDay() === 6;
        return '<div class="tl-d' + (j === 0 ? ' td' : '') + (we ? ' we' : '') + (d.L.length ? ' has' : '') + '"><span class="tl-n">' + (j === 0 ? 'Сьогодні' : j === 1 ? 'Завтра' : DN[dt.getDay()]) + '<b>' + dt.getDate() + '</b></span>' +
          d.L.slice(0, 3).map(function (q) { var s = q.s.cl ? 'cl' : q.s.fav ? 'fav' : 'w'; return '<button class="tl-p s-' + s + '" data-open-t="' + esc(q.x.id) + '" title="' + esc(q.x.what + ' — ' + orgShort(q.x.org) + ' · до ' + new Date(q.x.end).toLocaleString('uk-UA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + '"><span>' + esc(cut(orgShort(q.x.org), 34)) + '</span><small class="num">' + short(q.x.val) + '</small></button>'; }).join('') +
          (d.L.length > 3 ? '<span class="tl-m">+' + (d.L.length - 3) + '</span>' : '') + '</div>';
      }).join('') + '</div>' : '<p class="empty">' + (pers ? 'Відкритих тендерів з дедлайнами у вашому списку немає. Додавайте тендери в обране (☆), стежте за замовниками — і їхні строки подання з’являться тут.' : 'У клініках менеджера зараз немає відкритих тендерів.') + '</p>') + '</section>';
    // ---- основна сітка
    var L1 = CM === 'tender' ? '' : myClinics(A);
    // обране як дошка
    var cols = [['open', 'Подання', function (x) { return x.g === 'open'; }], ['review', 'Розгляд', function (x) { return x.g === 'review'; }], ['done', 'Завершені', function (x) { return x.g === 'done' || x.g === 'fail'; }]];
    L1 += '<section class="card mb rise" style="animation-delay:.08s"><div class="mb-h"><h2>Обране<span>' + fav.length + '</span></h2><span class="faint sm">☆ у картці тендера — і він тут</span></div>' +
      (fav.length ? '<div class="kb">' + cols.map(function (c) {
        var L = fav.filter(c[2]).sort(function (a, b) { return c[0] === 'open' ? (a.end || 9e15) - (b.end || 9e15) : b.pub - a.pub; });
        return '<div class="kb-c k-' + c[0] + '"><div class="kb-h"><span>' + c[1] + '</span><b>' + L.length + '</b></div>' + (L.length ? L.slice(0, 4).map(function (x) {
          var dl = F.deadline(x.t), w = x.wins[0];
          return '<button class="kb-i" data-open-t="' + esc(x.id) + '"><span class="kb-t"><span class="dot" style="--c:' + catColor(x.main) + '"></span>' + esc(cut(x.what, 70)) + '</span><span class="kb-o">' + esc(cut(orgShort(x.org), 44)) + '</span>' +
            '<span class="kb-f"><b class="num">' + short(x.val) + ' ₴</b>' + (dl ? '<span class="dl l-' + dl.level + '">' + esc(dl.text) + '</span>' : w ? '<span class="kb-w">→ ' + esc(cut(orgShort(w.n), 22)) + '</span>' : '<span class="faint">' + esc(F.statusName(x.st)) + '</span>') + '</span></button>';
        }).join('') + (L.length > 4 ? '<span class="kb-m">ще ' + (L.length - 4) + '</span>' : '') : '<span class="kb-e">порожньо</span>') + '</div>';
      }).join('') + '</div>' : '<p class="empty">Натисніть ☆ у картці тендера, щоб додати його сюди. Тендери розкладуться по колонках: подання, розгляд, завершені.</p>') +
      (gone > 0 ? '<p class="note">' + gone + ' з обраних зараз не показуються: вони не відповідають правилам відбору (наприклад, сума стала меншою за 30 000 ₴).</p>' : '') + '</section>';
    // стрічка змін зі стеження
    var FD = []; W.forEach(function (w, i) { WN[i].nw.forEach(function (x) { FD.push({ x: x, w: w, i: i, t: x.pub, n: 1 }); }); WN[i].ch.forEach(function (x) { FD.push({ x: x, w: w, i: i, t: modMs(x), n: 0 }); }); });
    FD.sort(function (a, b) { return b.t - a.t; });
    var R1 = '<section class="card mb rise" id="feed" style="animation-delay:.06s"><div class="mb-h"><h2>Стрічка стеження<span>' + news + '</span></h2>' + (news ? '<button class="lnk sm" data-act="wseenall">Позначити все переглянутим</button>' : '') + '</div>' +
      (W.length ? '<div class="wch">' + W.map(function (w, i) {
        var n = WN[i].nw.length + WN[i].ch.length, ic = w.k === 'org' ? ICON.org : w.k === 'sup' ? ICON.sup : ICON.list, open = w.k === 'set' ? 'data-wset="' + i + '"' : 'data-open-' + w.k + '="' + esc(w.key) + '"';
        return '<span class="wcp' + (n ? ' has' : '') + '"><button ' + open + ' title="' + esc(w.name) + ' — ' + { org: 'замовник', sup: 'постачальник', set: 'набір фільтрів' }[w.k] + '">' + ic + '<span>' + esc(cut(orgShort(w.name), 26)) + '</span>' + (n ? '<b>' + n + '</b>' : '') + '</button>' +
          (n ? '<button class="x" data-wseen="' + i + '" title="Переглянуто">✓</button>' : '') + '<button class="x" data-wdel="' + i + '" title="Не стежити">✕</button></span>';
      }).join('') + '</div>' : '') +
      (FD.length ? '<div class="feed" data-navset>' + FD.slice(0, 14).map(function (f) {
        return '<button class="fi" data-open-t="' + esc(f.x.id) + '"><span class="fi-b ' + (f.n ? 'nw' : 'ch') + '">' + (f.n ? 'нове' : 'зміна') + '</span><span class="fi-w"><span>' + esc(cut(f.x.what, 80)) + '</span><small>' + esc(cut(orgShort(f.w.name), 34)) + ' · ' + esc(ago(f.t)) + ' · ' + esc(F.statusName(f.x.st)) + '</small></span><b class="num">' + short(f.x.val) + ' ₴</b></button>';
      }).join('') + (FD.length > 14 ? '<p class="note">І ще ' + (FD.length - 14) + '. Натисніть на джерело вгорі, щоб побачити все.</p>' : '') + '</div>'
        : '<p class="empty">' + (W.length ? 'Нічого нового — усе переглянуто.' : 'Відкрийте досьє замовника чи постачальника й натисніть «Стежити» або дзвіночок біля збереженого набору. Тут з’являтимуться нові тендери й зміни.') + '</p>') + '</section>';
    // нотатки-стікери
    R1 += '<section class="card mb rise" style="animation-delay:.1s"><div class="mb-h"><h2>Нотатки<span>' + notes.length + '</span></h2></div>' +
      (notes.length ? '<div class="stk">' + notes.slice(0, 12).map(function (r, i) {
        var kind = r.k.split(':')[0];
        return '<button class="stn s' + (i % 4) + '" data-onote="' + esc(r.k) + '"><span class="stn-k">' + { t: 'Тендер', org: 'Замовник', sup: 'Постачальник' }[kind] + ' · ' + esc(dfull(r.n.at)) + '</span><span class="stn-t">' + esc(cut(r.n.t, 160)) + '</span><span class="stn-n">' + esc(cut(orgShort(r.n.name || ''), 50)) + '</span></button>';
      }).join('') + '</div>' : '<p class="empty">Нотатки пишуться в картці тендера й у досьє замовника чи постачальника. Тут вони збираються стікерами.</p>') + '</section>';
    // сервіс
    var perm = window.Notification ? Notification.permission : 'unsupported';
    R1 += '<section class="card mb svc rise" style="animation-delay:.14s"><div class="mb-h"><h2>Сервіс</h2><span class="faint sm">обране, нотатки й стеження — на цьому комп’ютері</span></div><div class="svc-g">' +
      (perm === 'granted' ? '<span class="ok">✓ Сповіщення увімкнено</span>' : perm === 'unsupported' ? '' : '<button class="f" data-act="notify">' + ICON.bell + 'Увімкнути сповіщення</button>') +
      '<button class="f" data-act="backup">' + ICON.dl + 'Завантажити копію</button><button class="f" data-act="restore">Відновити з копії</button><input type="file" id="restoref" accept="application/json,.json" hidden></div>' +
      '<p class="note">Копія — файл з обраним, нотатками, стеженням і наборами: знадобиться на іншому комп’ютері чи в іншому браузері.</p></section>';
    var dsh = CM ? cabOverlays(A, dls) : '';
    if (!pers) return h + myClinics(A) + '<p class="note">Обране, нотатки й стеження в браузері кожен веде свої, тому на чужому столі їх не видно.' + (CM ? ' Нотатки під клієнта й план роботи — спільні: їх видно вище.' : ' Свій стіл — у списку зверху.') + '</p>' + dsh;
    return h + '<div class="mgrid"><div class="mg-l">' + L1 + '</div><div class="mg-r">' + R1 + '</div></div>' + dsh;
  }
  function backup() {
    var data = { app: 'medtenders-pc', v: 1, at: new Date().toISOString(), fav: P.fav || {}, notes: P.notes || {}, watch: P.watch || [], sets: P.sets || [], my: P.my || [], groups: P.groups || [] };
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' })); a.download = 'medtenders-moie-' + isoDay(Date.now()) + '.json';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
  }
  function restore(file) {
    var r = new FileReader();
    r.onload = function () {
      try {
        var d = JSON.parse(r.result); if (!d || d.app !== 'medtenders-pc') throw new Error('x');
        // додаємо до наявного, нічого не стираючи
        P.fav = Object.assign({}, d.fav || {}, P.fav || {}); P.notes = Object.assign({}, d.notes || {}, P.notes || {});
        var have = {}; (P.watch || []).forEach(function (w) { have[w.k + '|' + w.key] = 1; }); P.watch = (P.watch || []).concat((d.watch || []).filter(function (w) { return !have[w.k + '|' + w.key]; }));
        var hs = {}; P.sets.forEach(function (s) { hs[s.name] = 1; }); P.sets = P.sets.concat((d.sets || []).filter(function (s) { return !hs[s.name]; }));
        mergeGroupsFrom(d);
        groupsChanged(); rebuild();
        saveP(); render(); toast('Копію відновлено');
      } catch (e) { toast('Це не файл копії «Державних закупівель»'); }
    };
    r.readAsText(file);
  }
  function notifyWatch(before) {
    var after = unseen(); if (after <= before) return;
    toast('Стеження: нового — ' + (after - before) + '. Дивіться розділ «Моє»');
    try { if (window.Notification && Notification.permission === 'granted' && document.hidden) new Notification('Державні закупівлі', { body: 'Стеження: нового — ' + (after - before), icon: 'icon-192.png' }); } catch (e) { /* без сповіщень */ }
  }

  // ---------- швидкий пошук Ctrl+K ----------
  var ORGS = [], SUPS = [];
  function buildIndex() {
    var m = {};
    D.forEach(function (x) { var o = m[x.okey] || (m[x.okey] = { key: x.okey, name: x.org, edr: x.t.edr || '', reg: x.reg, n: 0, sum: 0 }); o.n++; o.sum += x.val; });
    ORGS = Object.keys(m).map(function (k) { var o = m[k]; o.hay = F.norm(o.name + ' ' + o.edr + ' ' + orgShort(o.name)); return o; });
    var s = supStats(D); SUPS = s.map(function (r) { r.hay = F.norm(r.name + ' ' + (r.key.indexOf('e:') === 0 ? r.key.slice(2) : '') + ' ' + orgShort(r.name)); return r; });
  }
  var PAL = null;
  function actions() {
    var A = [
      ['Головна', 'Перейти', ICON.over, function () { go('over'); }], ['Тендери', 'Перейти', ICON.list, function () { go('list'); }],
      ['Замовники', 'Перейти', ICON.org, function () { go('org'); }], ['Постачальники', 'Перейти', ICON.sup, function () { go('sup'); }],
      ['Конкуренти', 'Перейти', ICON.comp, function () { go('comp'); }], ['Сигнали', 'Перейти', ICON.sig, function () { go('sigs'); }],
      ['Моє: обране, нотатки, стеження', 'Перейти', ICON.star, function () { go('my'); }], ['Сплячі клієнти: список дзвінків', 'Перейти', ICON.zz, function () { go('sleep'); }],
      ['Ціни за одиницю', 'Перейти', ICON.price, function () { go('price'); }], ['Прогноз (оцінка)', 'Перейти', ICON.fc, function () { go('fc'); }],
      [P.theme === 'dark' ? 'Світла тема' : 'Темна тема', 'Вигляд', P.theme === 'dark' ? ICON.sun : ICON.moon, function () { P.theme = P.theme === 'dark' ? 'light' : 'dark'; saveP(); applyTheme(); render(); }],
      [P.calm ? 'Увімкнути анімації' : 'Вимкнути анімації', 'Вигляд', ICON.wave, function () { P.calm = !P.calm; saveP(); applyTheme(); render(); }],
      ['Оновити дані', 'Дані', ICON.sync, function () { sync(); }], ['Експорт в Excel (.xlsx)', 'Дані', ICON.dl, function () { exportXlsx(); }], ['PDF-звіт за поточними фільтрами', 'Дані', ICON.print, function () { reportPdf(); }],
      ['Завантажити CSV', 'Дані', ICON.list, function () { csv(); }], ['Режим презентації', 'Вигляд', ICON.play, function () { openPres(); }],
      ['Скинути фільтри', 'Фільтри', ICON.x, function () { FL = Object.assign(defF(), { period: FL.period, from: FL.from, to: FL.to }); changed(); }]
    ];
    PERIODS.forEach(function (p) { A.push(['Період: ' + p[1], 'Фільтри', ICON.fc, function () { FL.period = p[0]; changed(); }]); });
    CATS.forEach(function (c) { A.push(['Категорія: ' + c.name, 'Фільтри', '<span class="dot" style="--c:' + catColor(c.id) + '"></span>', function () { FL.cats = [c.id]; changed(); }]); });
    Object.keys(REG_ID).forEach(function (n) { if (n !== 'м. Севастополь') A.push(['Регіон: ' + n, 'Фільтри', ICON.map, function () { FL.region = n; changed(); }]); });
    P.sets.forEach(function (s, i) { A.push(['Набір: ' + s.name, 'Збережені набори', ICON.star, function () { FL = Object.assign(defF(), s.f); changed(); }]); });
    return A;
  }
  function go(v) { UI.view = v; UI.page = 0; render(); window.scrollTo(0, 0); }
  function words(q) { return F.norm(q).trim().split(' ').filter(Boolean); }
  function hit(hay, W) { for (var i = 0; i < W.length; i++) if (hay.indexOf(W[i]) < 0) return false; return true; }
  function palItems(q) {
    var W = words(q), out = [];
    function add(g, title, sub, ic, run, meta) { out.push({ g: g, title: title, sub: sub, ic: ic, run: run, meta: meta || '' }); }
    if (!W.length) {
      (P.recent || []).forEach(function (r) {
        if (r.k === 't' && BYID[r.key]) { var x = BYID[r.key]; add('Нещодавні', x.what, orgShort(x.org), '<span class="dot" style="--c:' + catColor(x.main) + '"></span>', function () { openD('t', r.key); }, short(x.val) + ' ₴'); }
        else if (r.k === 'org') add('Нещодавні', orgShort(r.name), 'Замовник', ICON.org, function () { openD('org', r.key); });
        else if (r.k === 'sup') add('Нещодавні', orgShort(r.name), 'Постачальник', ICON.sup, function () { openD('sup', r.key); });
      });
      actions().slice(0, 12).forEach(function (a) { add(a[1], a[0], '', a[2], a[3]); });
      return out;
    }
    var tid = q.trim().toUpperCase();
    var T = D.filter(function (x) { return x.t.tid === tid || hit(x.hay, W); }).sort(function (a, b) { return (b.t.tid === tid) - (a.t.tid === tid) || b.pub - a.pub; }).slice(0, 7);
    T.forEach(function (x) { add('Тендери', x.what, dfull(x.pub) + ' · ' + orgShort(x.org) + ' · ' + F.statusName(x.st), '<span class="dot" style="--c:' + catColor(x.main) + '"></span>', function () { openD('t', x.id, T.map(function (y) { return y.id; })); }, short(x.val) + ' ₴'); });
    ORGS.filter(function (o) { return hit(o.hay, W); }).sort(function (a, b) { return b.sum - a.sum; }).slice(0, 5).forEach(function (o) {
      add('Замовники', orgShort(o.name), (o.edr ? 'ЄДРПОУ ' + o.edr + ' · ' : '') + o.reg + ' · ' + tn(o.n), ICON.org, function () { openD('org', o.key); }, short(o.sum) + ' ₴');
    });
    SUPS.filter(function (s) { return hit(s.hay, W); }).sort(function (a, b) { return b.sum - a.sum || b.part - a.part; }).slice(0, 5).forEach(function (s) {
      add('Постачальники', orgShort(s.name), (s.key.indexOf('e:') === 0 ? 'ЄДРПОУ ' + s.key.slice(2) + ' · ' : '') + s.wins + ' ' + plural(s.wins, 'перемога', 'перемоги', 'перемог') + ' · ' + s.part + ' участей', ICON.sup, function () { openD('sup', s.key); }, s.sum ? short(s.sum) + ' ₴' : '');
    });
    actions().filter(function (a) { return hit(F.norm(a[0] + ' ' + a[1]), W); }).slice(0, 6).forEach(function (a) { add(a[1] === 'Перейти' ? 'Дії' : a[1], a[0], '', a[2], a[3]); });
    if (D.some(function (x) { return hit(x.hay, W); })) add('Фільтр', 'Показати всі тендери зі словами «' + q.trim() + '»', 'Застосувати як пошук у розділі «Тендери»', ICON.find, function () { FL.q = q.trim(); UI.view = 'list'; UI.page = 0; changed(); });
    return out;
  }
  var palRoot = document.createElement('div'); palRoot.className = 'pal-root'; document.body.appendChild(palRoot);
  // Постачальники-переможці у великому вікні поверх сторінки (не на весь екран); ✕, Esc або клік повз вікно — закрити
  var BIG = false, bigRoot = document.createElement('div'); bigRoot.className = 'big-root'; document.body.appendChild(bigRoot);
  function drawBig() {
    if (!BIG) return;
    var st = bigRoot.querySelector('.stop'), sy = st ? st.scrollTop : 0;
    bigRoot.innerHTML = '<div class="scrim" data-act="supclose"></div>' + supCard(list({ sup: 1 }), true);
    var b = document.getElementById('bub2'); if (b) bubbles(b, list({ sup: 1 }), b.clientWidth, b.clientHeight || 600);
    st = bigRoot.querySelector('.stop'); if (st) st.scrollTop = sy;
  }
  function openBig() { hideTip(); BIG = true; bigRoot.classList.remove('on'); drawBig(); void bigRoot.offsetWidth; bigRoot.classList.add('on'); document.documentElement.classList.add('noscroll'); }
  function closeBig() { if (!BIG) return; hideTip(); BIG = false; bigRoot.classList.remove('on'); document.documentElement.classList.remove('noscroll'); setTimeout(function () { if (!BIG && !CBIG) bigRoot.innerHTML = ''; }, 250); }

  // Будь-який інший блок із заголовком теж розгортається у велике вікно поверх сторінки.
  // Сам блок переноситься у вікно (на сторінці лишається заглушка його висоти), графік у ньому малюється наново під більший розмір;
  // після кожного render() блок із тим самим ключем знову переноситься у вікно, тож фільтри й кліки всередині працюють як звичайно.
  var CBIG = null, CPEND = null;
  var CHARTS = {
    sankey: function (el) { sankey(el, list(), el.clientWidth, el.clientHeight || 318); },
    tree: function (el) { treemap(el, list(), el.clientWidth, el.clientHeight || 300); },
    flow: function (el) { flow(el, list({ period: 1 }), el.clientWidth, el.clientHeight || 300); },
    scat: function (el) { scatter(el, list(), el.clientWidth, el.clientHeight || 330); },
    pstrip: function (el) { strip(el, UI.pR || [], UI.pM, el.clientWidth, el.clientHeight || 300); },
    fcv: function (el) { fcChart(el, UI.fcV, el.clientWidth, el.clientHeight || 280); },
    empie: function (el) { emPie(el, el.clientWidth, el.clientHeight || 300); }
  };
  function redrawIn(card) { Object.keys(CHARTS).forEach(function (id) { var el = card.querySelector('#' + id); if (el) { el.innerHTML = ''; CHARTS[id](el); } }); }
  var XPB = function () { return '<button class="xpb" data-act="cbig" title="Розгорнути ширше" aria-label="Розгорнути">' + ICON.expand + '</button>'; };
  function addExpand() {
    var seen = {}, HC = [1, 4, 6, 3, 5, 2, 7, 8], hi = 0;
    // кожен блок із заголовком отримує власний колір позначки — по колу з палітри
    mainEl.querySelectorAll('.card').forEach(function (c) {
      if (c.querySelector(':scope > h3, :scope > .hd > h3')) c.style.setProperty('--hc', 'var(--s' + HC[hi++ % HC.length] + ')');
    });
    mainEl.querySelectorAll('.card.ch').forEach(function (c) {
      if (c.classList.contains('sup2')) return;   // у «Постачальників-переможців» власне велике вікно
      var h = c.querySelector(':scope > h3'); if (!h) return;
      var t = h.dataset.t || (h.firstChild && h.firstChild.nodeType === 3 ? h.firstChild.nodeValue : h.textContent).trim(), k = UI.view + '|' + t;
      seen[k] = (seen[k] || 0) + 1; c.dataset.xk = k + '|' + seen[k]; c.dataset.xt = t;
      h.insertAdjacentHTML('beforeend', XPB());
    });
  }
  function openCBig(card, anim) {
    if (CPEND) CPEND();
    if (BIG) closeBig();
    hideTip();
    var ph = document.createElement('div'); ph.className = 'xph'; ph.style.height = card.offsetHeight + 'px';
    card.replaceWith(ph);
    CBIG = { key: card.dataset.xk, card: card, ph: ph };
    card.classList.add('bigm'); card.classList.remove('rise');
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-label', card.dataset.xt || '');
    var BX = '<button class="bigx" data-act="cclose" title="Закрити (Esc)" aria-label="Закрити">' + ICON.x + '</button>';
    var b = card.querySelector(':scope > h3 > .xpb'); if (b) b.outerHTML = BX; else card.insertAdjacentHTML('afterbegin', BX);
    if (anim) bigRoot.classList.remove('on');
    bigRoot.innerHTML = '<div class="scrim" data-act="cclose"></div>'; bigRoot.appendChild(card);
    redrawIn(card);
    if (anim) void bigRoot.offsetWidth;
    bigRoot.classList.add('on'); document.documentElement.classList.add('noscroll');
  }
  function closeCBig() {
    if (!CBIG) return; hideTip();
    var C = CBIG; CBIG = null;
    bigRoot.classList.remove('on'); document.documentElement.classList.remove('noscroll');
    CPEND = function () {   // повертаємо блок на сторінку, коли вікно згасне
      CPEND = null; C.card.remove();
      if (!BIG && !CBIG) bigRoot.innerHTML = '';
      if (!C.ph.isConnected) return;
      C.card.classList.remove('bigm'); C.card.removeAttribute('role'); C.card.removeAttribute('aria-modal'); C.card.removeAttribute('aria-label');
      var x = C.card.querySelector(':scope > h3 > .bigx'); if (x) x.outerHTML = XPB(); else { x = C.card.querySelector(':scope > .bigx'); if (x) x.remove(); }
      C.ph.replaceWith(C.card); redrawIn(C.card);
    };
    setTimeout(function () { if (CPEND) CPEND(); }, 230);
  }
  // перед render(): старий блок прибираємо з вікна, щоб його графіки (з тими самими id) не плутались із новими
  function dropCBig() { if (!CBIG || !CBIG.card.isConnected) return; var l = CBIG.card.lastElementChild; CBIG.sc = l ? l.scrollTop : 0; CBIG.card.remove(); }
  function reCBig() {   // після render(): знайти той самий блок у новій розмітці й знову показати його у вікні
    if (!CBIG) return;
    var k = CBIG.key, sc = CBIG.sc || 0, c = null;
    mainEl.querySelectorAll('.card[data-xk]').forEach(function (x) { if (x.dataset.xk === k) c = x; });
    if (!c) return closeCBig();
    CBIG.card.remove(); CBIG = null; openCBig(c, false);
    if (sc && c.lastElementChild) c.lastElementChild.scrollTop = sc;
  }
  function openPal() {
    if (PAL) return closePal();
    hideTip(); UI.pop = '';
    PAL = { q: '', sel: 0, items: [] };
    palRoot.innerHTML = '<div class="scrim" data-palx></div><div class="pal" role="dialog" aria-label="Швидкий пошук"><div class="pin">' + ICON.find + '<input id="palq" placeholder="Тендер, номер UA-…, замовник, постачальник, ЄДРПОУ або дія" autocomplete="off" spellcheck="false"><span class="kbd">Esc</span></div><div class="pl" id="pall"></div>' +
      '<div class="pf"><span><span class="kbd">↑</span><span class="kbd">↓</span> вибір</span><span><span class="kbd">Enter</span> відкрити</span><span><span class="kbd">Esc</span> закрити</span></div></div>';
    void palRoot.offsetWidth; palRoot.classList.add('on');
    var inp = document.getElementById('palq'); inp.focus(); palDraw();
  }
  function closePal() { PAL = null; palRoot.classList.remove('on'); setTimeout(function () { if (!PAL) palRoot.innerHTML = ''; }, 250); }
  function palDraw() {
    PAL.items = palItems(PAL.q); PAL.sel = Math.min(PAL.sel, Math.max(0, PAL.items.length - 1));
    var g = '', h = '';
    PAL.items.forEach(function (it, i) {
      if (it.g !== g) { g = it.g; h += '<div class="pg">' + esc(g) + '</div>'; }
      h += '<button class="pi' + (i === PAL.sel ? ' sel' : '') + '" data-pi="' + i + '"><span class="pic">' + it.ic + '</span><span class="pt"><span>' + esc(it.title) + '</span>' + (it.sub ? '<small>' + esc(it.sub) + '</small>' : '') + '</span>' + (it.meta ? '<b class="num">' + esc(it.meta) + '</b>' : '') + '</button>';
    });
    var L = document.getElementById('pall'); if (!L) return;
    L.innerHTML = h || '<div class="nodata" style="min-height:90px">Нічого не знайдено</div>';
    var s = L.querySelector('.sel'); if (s) s.scrollIntoView({ block: 'nearest' });
  }
  function palRun(i) { var it = PAL && PAL.items[i]; if (!it) return; closePal(); setTimeout(it.run, 10); }

  // ---------- структура й рух категорій ----------
  // На цих двох графіках кожен тендер рахується один раз — за основною категорією (де найбільше його позицій)
  function mainAgg(L) {
    var m = {}; L.forEach(function (x) { var c = m[x.main] || (m[x.main] = { id: x.main, sum: 0, n: 0 }); c.sum += sval(x); c.n++; });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.sum - a.sum; });
  }
  function monthsOf(L) {
    var now = new Date(), M = [];
    for (var i = 11; i >= 0; i--) { var d = new Date(now.getFullYear(), now.getMonth() - i, 1); M.push({ y: d.getFullYear(), m: d.getMonth(), cats: {}, sum: 0, n: 0 }); }
    L.forEach(function (x) {
      var d = new Date(x.pub), k = (d.getFullYear() - M[0].y) * 12 + d.getMonth() - M[0].m; if (k < 0 || k > 11) return;
      var m = M[k], v = sval(x); m.sum += v; m.n++; m.cats[x.main] = (m.cats[x.main] || 0) + v;
    });
    var first = 0; while (first < 9 && !M[first].n) first++;   // починаємо з першого місяця, за який є дані (щонайменше 3 місяці)
    return M.slice(first);
  }
  function axisShort(v) { return !v ? '0' : v >= 1e6 ? String(+(v / 1e6).toFixed(1)).replace('.', ',') + ' млн' : v >= 1e3 ? Math.round(v / 1e3) + ' тис.' : String(v); }
  function monName(m) { return MON[m.m] + (m.m === 0 ? ' ' + m.y : ''); }

  function flow(host, L, w, h, opt) {
    opt = opt || {};
    var M = monthsOf(L), share = opt.share != null ? opt.share : !!P.flowShare;
    if (!M.some(function (m) { return m.n; })) { host.innerHTML = '<div class="nodata">Даних за останні 12 місяців немає</div>'; return; }
    var tot = {}; M.forEach(function (m) { Object.keys(m.cats).forEach(function (c) { tot[c] = (tot[c] || 0) + m.cats[c]; }); });
    var ks = Object.keys(tot).sort(function (a, b) { return tot[b] - tot[a]; }), top = ks.slice(0, ks.length > 8 ? 7 : 8), rest = ks.slice(top.length);
    var keys = top.concat(rest.length ? ['other'] : []);
    var rows = M.map(function (m) {
      var r = {}; top.forEach(function (k) { r[k] = m.cats[k] || 0; });
      if (rest.length) r.other = rest.reduce(function (s, k) { return s + (m.cats[k] || 0); }, 0);
      if (share && m.sum) keys.forEach(function (k) { r[k] /= m.sum; });
      return r;
    });
    var S = d3.stack().keys(keys)(rows);
    var ml = 50, mr = 10, mt = 10, mb = 24; h -= 28;   // знизу — легенда
    w = Math.max(240, w || 0);   // у вузькому вікні малюємо щонайменше на 240 пікселів, SVG стискається під картку
    var x = d3.scalePoint().domain(d3.range(M.length)).range([ml, w - mr]);
    var max = share ? 1 : d3.max(M, function (m) { return m.sum; }) || 1;
    var y = d3.scaleLinear().domain([0, max]).nice(4).range([h - mb, mt]);
    var svg = d3.select(host).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).attr('class', 'flow').style('height', h + 'px');
    var uid = 'fc' + Math.random().toString(36).slice(2, 8);
    var clip = svg.append('clipPath').attr('id', uid).append('rect').attr('x', 0).attr('y', 0).attr('height', h).attr('width', calm() ? w : ml);
    if (!calm()) clip.transition().duration(1100).ease(d3.easeCubicInOut).attr('width', w);
    y.ticks(4).forEach(function (t) {
      svg.append('line').attr('class', 'gl').attr('x1', ml).attr('x2', w - mr).attr('y1', y(t)).attr('y2', y(t));
      svg.append('text').attr('class', 'ax').attr('x', ml - 8).attr('y', y(t)).attr('dy', '0.32em').attr('text-anchor', 'end').text(share ? Math.round(t * 100) + '%' : axisShort(t));
    });
    M.forEach(function (m, i) { svg.append('text').attr('class', 'ax').attr('x', x(i)).attr('y', h - 6).attr('text-anchor', i === 0 ? 'start' : i === M.length - 1 ? 'end' : 'middle').text(monName(m)); });
    var area = d3.area().x(function (d, i) { return x(i); }).y0(function (d) { return y(d[0]); }).y1(function (d) { return y(d[1]); }).curve(d3.curveMonotoneX);
    // сірі категорії розрізняємо відтінками сірого; «інші категорії» — найсвітліший
    var grey = 0, GC = {}; keys.forEach(function (k) { if (k === 'other') GC[k] = 'color-mix(in oklab,var(--s0) 38%,var(--surface))'; else if (!CAT[k].slot) { GC[k] = ['var(--s0)', 'color-mix(in oklab,var(--s0) 72%,var(--ink3))', 'color-mix(in oklab,var(--s0) 62%,var(--surface))', 'color-mix(in oklab,var(--s0) 80%,var(--ink))'][grey % 4]; grey++; } });
    var col = function (k) { return GC[k] || catColor(k); };
    var g = svg.append('g').attr('clip-path', 'url(#' + uid + ')');
    g.selectAll('path').data(S).enter().append('path').attr('class', 'ly').attr('d', area).style('fill', function (d) { return col(d.key); })
      .on('click', function (ev, d) { if (opt.static || d.key === 'other') return; hideTip(); FL.cats = FL.cats.length === 1 && FL.cats[0] === d.key ? [] : [d.key]; changed(); });
    host.insertAdjacentHTML('beforeend', '<div class="flg">' + keys.map(function (k) { return '<span><span class="dot" style="--c:' + col(k) + '"></span>' + esc(SHORT[k]) + '</span>'; }).join('') + '</div>');
    var vl = svg.append('line').attr('class', 'vl').attr('y1', mt).attr('y2', h - mb).style('opacity', 0);
    svg.append('rect').attr('class', 'fhit').attr('x', ml - 10).attr('y', 0).attr('width', w - mr - ml + 20).attr('height', h - mb)
      .on('mousemove', function (ev) {
        var p = d3.pointer(ev, svg.node()), i = Math.max(0, Math.min(M.length - 1, Math.round((p[0] - ml) / Math.max(1, x.step()))));
        var m = M[i]; vl.attr('x1', x(i)).attr('x2', x(i)).style('opacity', 1);
        showTip('<b>' + MON[m.m] + ' ' + m.y + '</b>' + (m.sum ? '<span>' + money(m.sum) + '</span><span class="m">' + tn(m.n) + '</span>' + keys.slice().reverse().filter(function (k) { return rows[i][k]; }).map(function (k) {
          var v = k === 'other' ? rest.reduce(function (s, c) { return s + (m.cats[c] || 0); }, 0) : m.cats[k];
          return '<span class="m"><span class="dot" style="--c:' + col(k) + '"></span> ' + esc(k === 'other' ? 'Інші категорії' : CAT[k].name) + ' · ' + short(v) + ' ₴ · ' + pct(v / m.sum) + '</span>';
        }).join('') : '<span class="m">' + (m.n ? tn(m.n) + ', договорів ще немає' : 'Тендерів немає') + '</span>') + (opt.static ? '' : '<span class="h">Клік по смузі — лише ця категорія</span>'), ev);
      })
      .on('mouseleave', function () { vl.style('opacity', 0); hideTip(); })
      .on('click', function (ev) {   // клік крізь прозорий шар — по смузі під курсором
        if (opt.static) return; this.style.display = 'none'; var el = document.elementFromPoint(ev.clientX, ev.clientY); this.style.display = '';
        if (el && el.classList.contains('ly')) el.dispatchEvent(new MouseEvent('click', ev));
      });
  }

  function treemap(host, L, w, h, opt) {
    opt = opt || {};
    if (!L.length) { host.innerHTML = '<div class="nodata">Тендерів немає</div>'; return; }
    var by = {}, total = 0;
    L.forEach(function (x) { var v = sval(x); if (!v) return; total += v; var c = by[x.main] || (by[x.main] = {}); var o = c[x.okey] || (c[x.okey] = { key: x.okey, name: x.org, value: 0, n: 0 }); o.value += v; o.n++; });
    if (!total) { host.innerHTML = '<div class="nodata">Тендерів з підписаним договором немає</div>'; return; }
    var kids = Object.keys(by).map(function (c) {
      var orgs = Object.keys(by[c]).map(function (k) { return by[c][k]; }).sort(function (a, b) { return b.value - a.value; });
      var lim = opt.per || 7, top = orgs.slice(0, lim), rest = orgs.slice(lim);
      var ch = top.map(function (o) { return { name: o.name, key: o.key, value: o.value, n: o.n, cat: c }; });
      if (rest.length) ch.push({ name: 'Ще ' + rest.length + ' ' + plural(rest.length, 'замовник', 'замовники', 'замовників'), key: '', value: rest.reduce(function (s, o) { return s + o.value; }, 0), n: rest.reduce(function (s, o) { return s + o.n; }, 0), cat: c, rest: true });
      return { cat: c, children: ch };
    });
    var root = d3.hierarchy({ children: kids }).sum(function (d) { return d.value || 0; }).sort(function (a, b) { return b.value - a.value; });
    d3.treemap().size([w, h]).paddingOuter(0).paddingTop(function (d) { return d.depth === 1 ? 22 : 0; }).paddingInner(3).round(true)(root);
    var svg = d3.select(host).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).attr('class', 'tm' + (opt.static ? ' static' : ''));
    var grp = svg.selectAll('g.tg').data(root.children || []).enter().append('g').attr('class', 'tg');
    grp.append('rect').attr('class', 'th').attr('x', function (d) { return d.x0; }).attr('y', function (d) { return d.y0; }).attr('width', function (d) { return Math.max(0, d.x1 - d.x0); }).attr('height', function (d) { return Math.max(0, d.y1 - d.y0); }).attr('rx', 8)
      .style('--c', function (d) { return catColor(d.data.cat); })
      .on('mousemove', function (ev, d) { showTip('<b>' + esc(CAT[d.data.cat].name) + '</b><span>' + money(d.value) + ' · ' + pct(d.value / total) + '</span><span class="m">' + tn(d.leaves().reduce(function (s, l) { return s + l.data.n; }, 0)) + ' за основною категорією</span>' + (opt.static ? '' : '<span class="h">Клік — лише ця категорія</span>'), ev); })
      .on('mouseleave', hideTip)
      .on('click', function (ev, d) { if (opt.static) return; hideTip(); FL.cats = FL.cats.length === 1 && FL.cats[0] === d.data.cat ? [] : [d.data.cat]; changed(); });
    grp.each(function (d) {
      var gw = d.x1 - d.x0; if (gw < 54 || d.y1 - d.y0 < 30) return;
      var t = d3.select(this).append('text').attr('class', 'tgl').attr('x', d.x0 + 8).attr('y', d.y0 + 15);
      var nm = CAT[d.data.cat].name, sm = ' ' + short(d.value) + ' · ' + pct(d.value / total), room = Math.floor((gw - 14) / 6.9);
      if (nm.length + sm.length <= room) { t.append('tspan').text(nm); t.append('tspan').attr('class', 'tgs').text(sm); }
      else t.text(cut(SHORT[d.data.cat] || nm, room));
    });
    var leaf = svg.selectAll('g.tl').data(root.leaves()).enter().append('g').attr('class', function (d) { return 'tl' + (d.data.rest ? ' rest' : '') + (CAT[d.data.cat].slot ? '' : ' g0'); })
      .attr('transform', function (d) { return 'translate(' + d.x0 + ',' + d.y0 + ')'; })
      .on('mousemove', function (ev, d) { var c = d.parent; showTip('<b>' + esc(d.data.rest ? d.data.name : cut(orgShort(d.data.name), 70)) + '</b><span>' + money(d.value) + '</span><span class="m">' + tn(d.data.n) + ' · ' + esc(CAT[d.data.cat].name) + ' · ' + pct(d.value / c.value) + ' категорії</span>' + (opt.static ? '' : '<span class="h">' + (d.data.rest ? 'Клік — лише ця категорія' : 'Клік — лише цей замовник · Shift+клік — досьє') + '</span>'), ev); })
      .on('mouseleave', hideTip)
      .on('click', function (ev, d) {
        if (opt.static) return; hideTip();
        if (d.data.rest || !d.data.key) { FL.cats = [d.data.cat]; return changed(); }
        if (ev.shiftKey) return openD('org', d.data.key);
        FL.org = FL.org === d.data.key ? '' : d.data.key; FL.orgName = d.data.name; changed();
      });
    leaf.append('rect').attr('width', function (d) { return Math.max(0, d.x1 - d.x0); }).attr('height', function (d) { return Math.max(0, d.y1 - d.y0); }).attr('rx', 5)
      .style('--c', function (d) { return catColor(d.data.cat); })
      .style('opacity', calm() ? null : 0).call(function (r) { if (!calm()) r.transition().duration(500).delay(function (d, i) { return 80 + i * 14; }).style('opacity', 1); });
    leaf.each(function (d) {
      var lw = d.x1 - d.x0, lh = d.y1 - d.y0; if (lw < 58 || lh < 26) return;
      var g = d3.select(this), room = Math.floor((lw - 12) / 6.4);
      var nm = d.data.rest ? d.data.name : orgShort(d.data.name).replace(/^(КНП|КП|ДП|ДУ)\s+/, '$1 ');
      g.append('text').attr('class', 'tn').attr('x', 7).attr('y', 16).text(cut(nm, room));
      if (lh > 40) g.append('text').attr('class', 'tv').attr('x', 7).attr('y', 32).text(short(d.value) + ' ₴');
    });
  }

  // ---------- експорт: Excel (власний генератор .xlsx, без сторонніх бібліотек), CSV, PDF ----------
  var CRC = null;
  function crc32(b) {
    if (!CRC) { CRC = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } }
    var r = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) r = CRC[(r ^ b[i]) & 255] ^ (r >>> 8); return (r ^ 0xFFFFFFFF) >>> 0;
  }
  function zipBlob(files, type) {   // ZIP без стиснення (для .xlsx цього достатньо)
    var enc = new TextEncoder(), parts = [], cen = [], off = 0, d = new Date();
    var tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dd = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    files.forEach(function (f) {
      var nm = enc.encode(f.name), data = enc.encode(f.data), crc = crc32(data), h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(10, tm, true); h.setUint16(12, dd, true);
      h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nm.length, true);
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(12, tm, true); c.setUint16(14, dd, true);
      c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
      parts.push(h.buffer, nm, data); cen.push(c.buffer, nm); off += 30 + nm.length + data.length;
    });
    var cs = cen.reduce(function (s, p) { return s + p.byteLength; }, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
    return new Blob(parts.concat(cen, [e.buffer]), { type: type });
  }
  function xesc(s) { return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function colName(i) { var s = ''; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function xdate(ms) { var d = new Date(ms); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()) / 864e5 + 25569; }
  var XS = { h: 1, m: 2, d: 3, l: 4, p: 5, w: 6, f: 7, t: 8, i: 9 };   // стилі клітинок (див. styles.xml нижче)
  function xcell(v, t, ref) {
    if (v == null || v === '') return '';
    if (t === 'l') { var tx = String(v[0]), u = String(v[1]).replace(/"/g, '""'); return '<c r="' + ref + '" s="4" t="str"><f>' + xesc('HYPERLINK("' + u + '","' + tx.replace(/"/g, '""') + '")') + '</f><v>' + xesc(tx) + '</v></c>'; }
    if (t === 'm' || t === 'p' || t === 'f' || t === 'i' || t === 'd' || t === 't') {
      var n = t === 'd' || t === 't' ? xdate(v) : v; if (typeof n !== 'number' || !isFinite(n)) return '';
      return '<c r="' + ref + '" s="' + XS[t] + '"><v>' + n + '</v></c>';
    }
    return '<c r="' + ref + '"' + (t === 'w' ? ' s="6"' : '') + ' t="inlineStr"><is><t xml:space="preserve">' + xesc(v) + '</t></is></c>';
  }
  function sheetXml(s) {
    var last = colName(s.cols.length - 1), out = '<row r="1">' + s.cols.map(function (c, i) { return '<c r="' + colName(i) + '1" s="1" t="inlineStr"><is><t>' + xesc(c.h) + '</t></is></c>'; }).join('') + '</row>';
    s.rows.forEach(function (row, ri) { var n = ri + 2; out += '<row r="' + n + '">' + row.map(function (v, i) { return xcell(v, s.cols[i].t, colName(i) + n); }).join('') + '</row>'; });
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<dimension ref="A1:' + last + (s.rows.length + 1) + '"/><sheetViews><sheetView workbookViewId="0"' + (s.first ? ' tabSelected="1"' : '') + '>' + (s.nofreeze ? '' : '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>') + '</sheetView></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="15"/><cols>' + s.cols.map(function (c, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (c.w || 14) + '" customWidth="1"/>'; }).join('') + '</cols>' +
      '<sheetData>' + out + '</sheetData>' + (s.rows.length && !s.nofreeze ? '<autoFilter ref="A1:' + last + (s.rows.length + 1) + '"/>' : '') + '</worksheet>';
  }
  function xlsxBlob(sheets) {
    var NS = 'http://schemas.openxmlformats.org/', head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
    var files = [
      { name: '[Content_Types].xml', data: head + '<Types xmlns="' + NS + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
        sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>' },
      { name: '_rels/.rels', data: head + '<Relationships xmlns="' + NS + 'package/2006/relationships"><Relationship Id="rId1" Type="' + NS + 'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="' + NS + 'package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>' },
      { name: 'docProps/core.xml', data: head + '<cp:coreProperties xmlns:cp="' + NS + 'package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>Державні закупівлі</dc:title><dc:creator>Державні закупівлі</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">' + new Date().toISOString().slice(0, 19) + 'Z</dcterms:created></cp:coreProperties>' },
      { name: 'xl/workbook.xml', data: head + '<workbook xmlns="' + NS + 'spreadsheetml/2006/main" xmlns:r="' + NS + 'officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>' +
        sheets.map(function (s, i) { return '<sheet name="' + xesc(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets><definedNames>' +
        sheets.map(function (s, i) { return s.rows.length && !s.nofreeze ? '<definedName name="_xlnm._FilterDatabase" localSheetId="' + i + '" hidden="1">\'' + xesc(s.name) + '\'!$A$1:$' + colName(s.cols.length - 1) + '$' + (s.rows.length + 1) + '</definedName>' : ''; }).join('') + '</definedNames></workbook>' },
      { name: 'xl/_rels/workbook.xml.rels', data: head + '<Relationships xmlns="' + NS + 'package/2006/relationships">' + sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + NS + 'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') +
        '<Relationship Id="rId' + (sheets.length + 1) + '" Type="' + NS + 'officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { name: 'xl/styles.xml', data: head + '<styleSheet xmlns="' + NS + 'spreadsheetml/2006/main"><numFmts count="4"><numFmt numFmtId="164" formatCode="dd.mm.yyyy"/><numFmt numFmtId="165" formatCode="0.0%"/><numFmt numFmtId="166" formatCode="#,##0.0"/><numFmt numFmtId="167" formatCode="dd.mm.yyyy hh:mm"/></numFmts>' +
        '<fonts count="3"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><u/><sz val="11"/><color rgb="FF1D4ED8"/><name val="Calibri"/><family val="2"/></font></fonts>' +
        '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEEF1F5"/><bgColor indexed="64"/></patternFill></fill></fills>' +
        '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFC9CED6"/></bottom><diagonal/></border></borders>' +
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="10">' +
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
        '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>' +
        '<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
        '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
        '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
        '<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
        '<xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
        '<xf numFmtId="167" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
        '<xf numFmtId="1" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
        '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' }
    ];
    sheets.forEach(function (s, i) { files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: sheetXml(s) }); });
    return zipBlob(files, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }
  function download(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function filterText() {
    var r = range(), p = periodName();
    if (FL.period !== 'all' && isFinite(r[0])) p += ' (' + dfull(r[0]) + ' – ' + dfull(Math.min(r[1], Date.now()) - 1) + ')';
    var a = ['Період: ' + p, 'Категорії: ' + (FL.cats.length ? FL.cats.map(function (c) { return CAT[c].name; }).join(', ') : 'усі'), 'Регіон: ' + (FL.region || 'уся Україна'),
      'Статус: ' + (FL.status ? GROUPS.filter(function (g) { return g[0] === FL.status; })[0][1] : 'усі'), 'Вид торгів: ' + (FL.pmt ? F.typeName(FL.pmt) : 'усі'), 'Сума: ' + ((MINS.filter(function (m) { return m[0] === FL.min; })[0] || [0, 'від 30 тис.'])[1]) + ' ₴'];
    if (FL.org) a.push('Замовник: ' + orgShort(FL.orgName)); if (FL.sup) a.push('Переможець: ' + orgShort(FL.supName)); if (FL.q) a.push('Пошук: «' + FL.q + '»');
    return a;
  }
  function exportXlsx() {
    var L = list().sort(function (a, b) { return b.pub - a.pub; });
    if (!L.length) { toast('За цими умовами тендерів немає — нічого вивантажувати'); return; }
    var link = function (x) { return [x.t.tid || x.id, F.prozorroUrl(x.t)]; };
    var T = { name: 'Тендери', first: 1, cols: [{ h: 'Оголошено', t: 'd', w: 12 }, { h: 'Номер', t: 'l', w: 23 }, { h: 'Що купують', w: 60 }, { h: 'Категорії', w: 30 }, { h: 'Основна категорія', w: 22 },
      { h: 'Замовник', w: 50 }, { h: 'ЄДРПОУ замовника', w: 12 }, { h: 'Регіон', w: 22 }, { h: 'Очікувана вартість, грн', t: 'm', w: 16 }, { h: 'Статус', w: 24 }, { h: 'Подання пропозицій до', t: 't', w: 17 },
      { h: 'Учасників', t: 'i', w: 10 }, { h: 'Переможець', w: 40 }, { h: 'ЄДРПОУ переможця', w: 12 }, { h: 'Сума перемоги, грн', t: 'm', w: 16 }, { h: 'Зниження ціни', t: 'p', w: 11 }, { h: 'Обране', w: 8 }, { h: 'Нотатка', w: 40 }],
      rows: L.map(function (x) {
        var wa = x.wins.reduce(function (s, w) { return s + (w.a || 0); }, 0), sv = saving(x.wins);
        return [x.pub, link(x), x.what, x.cats.map(function (c) { return CAT[c].name; }).join(', '), CAT[x.main].name, x.org, x.t.edr || '', x.reg, x.val, F.statusName(x.st), isFinite(x.end) ? x.end : '',
          x.ppl.length || '', x.wins.map(function (w) { return w.n; }).join('; '), x.wins.map(function (w) { return w.e; }).filter(Boolean).join('; '), wa || '', sv == null ? '' : sv, favOn(x.id) ? '★' : '', (P.notes || {})['t:' + x.id] || ''];
      }) };
    var I = { name: 'Позиції', cols: [{ h: 'Номер тендера', t: 'l', w: 23 }, { h: 'Опис позиції', w: 70 }, { h: 'Категорія', w: 24 }, { h: 'Код ДК', w: 14 }, { h: 'Кількість', t: 'f', w: 11 }, { h: 'Одиниця', w: 10 }, { h: 'Замовник', w: 44 }, { h: 'Регіон', w: 20 }, { h: 'Оголошено', t: 'd', w: 12 }], rows: [] };
    L.forEach(function (x) { x.items.forEach(function (y) { if (!y.cats.length) return; var it = y.it; I.rows.push([link(x), String(it.d || '').replace(/\s+/g, ' ').trim(), y.cats.map(function (c) { return CAT[c].name; }).join(', '), it.c || '', typeof it.q === 'number' ? it.q : '', it.u || '', x.org, x.reg, x.pub]); }); });
    var O = { name: 'Замовники', cols: [{ h: 'Замовник', w: 56 }, { h: 'ЄДРПОУ', w: 12 }, { h: 'Регіон', w: 22 }, { h: 'Тендерів', t: 'i', w: 10 }, { h: 'Сума, грн', t: 'm', w: 16 }, { h: 'Приймають пропозиції', t: 'i', w: 12 }, { h: 'Учасників у середньому', t: 'f', w: 12 }, { h: 'Частка з одним учасником', t: 'p', w: 12 }, { h: 'Зниження ціни', t: 'p', w: 11 }, { h: 'Основна категорія', w: 24 }],
      rows: orgStats(L).sort(function (a, b) { return b.sum - a.sum; }).map(function (s) {
        var mc = Object.keys(s.cats).sort(function (a, b) { return s.cats[b] - s.cats[a]; })[0], edr = (L.filter(function (x) { return x.okey === s.key; })[0] || { t: {} }).t.edr || '';
        var sv = saving(s.wins); return [s.name, edr, s.reg, s.count, s.sum, s.open || '', s.npN ? Math.round(s.np / s.npN * 10) / 10 : '', s.done ? s.single / s.done : '', sv == null ? '' : sv, mc ? CAT[mc].name : ''];
      }) };
    var Sp = { name: 'Постачальники', cols: [{ h: 'Постачальник', w: 50 }, { h: 'ЄДРПОУ', w: 12 }, { h: 'Перемог', t: 'i', w: 9 }, { h: 'Сума перемог, грн', t: 'm', w: 16 }, { h: 'Участей', t: 'i', w: 9 }, { h: 'Частка перемог', t: 'p', w: 11 }, { h: 'Зниження ціни', t: 'p', w: 11 }, { h: 'Замовників', t: 'i', w: 11 }, { h: 'Регіонів', t: 'i', w: 9 }, { h: 'Основна категорія', w: 24 }],
      rows: supStats(L).sort(function (a, b) { return b.sum - a.sum || b.part - a.part; }).map(function (s) {
        var mc = Object.keys(s.cats).sort(function (a, b) { return s.cats[b] - s.cats[a]; })[0], sv = saving(s.w);
        return [s.name, s.key.indexOf('e:') === 0 ? s.key.slice(2) : '', s.wins || '', s.sum || '', s.part, s.partK ? s.winK / s.partK : '', sv == null ? '' : sv, Object.keys(s.orgs).length || '', Object.keys(s.regs).length || '', mc ? CAT[mc].name : ''];
      }) };
    var A = agg(L), MA = {}; mainAgg(L).forEach(function (c) { MA[c.id] = c; });
    var C = { name: 'Категорії', cols: [{ h: 'Категорія', w: 28 }, { h: 'Тендерів, що містять категорію', t: 'i', w: 16 }, { h: 'Сума цих тендерів, грн', t: 'm', w: 18 }, { h: 'Тендерів, де категорія основна', t: 'i', w: 16 }, { h: 'Сума за основною категорією, грн', t: 'm', w: 18 }, { h: 'Частка суми (за основною)', t: 'p', w: 14 }],
      rows: CATS.filter(function (c) { return A.cat[c.id]; }).sort(function (a, b) { return A.cat[b.id].sum - A.cat[a.id].sum; }).map(function (c) { var m = MA[c.id]; return [c.name, A.cat[c.id].count, A.cat[c.id].sum, m ? m.n : '', m ? m.sum : '', m ? m.sum / A.sum : '']; }) };
    var R = { name: 'Регіони', cols: [{ h: 'Регіон', w: 26 }, { h: 'Тендерів', t: 'i', w: 10 }, { h: 'Сума, грн', t: 'm', w: 18 }, { h: 'Частка суми', t: 'p', w: 12 }],
      rows: Object.keys(A.reg).sort(function (a, b) { return A.reg[b].sum - A.reg[a].sum; }).map(function (k) { return [k === 'crimea' ? 'АР Крим' : REG_NAME[k], A.reg[k].count, A.reg[k].sum, A.reg[k].sum / A.sum]; }) };
    var M = monthsOf(list({ period: 1 })), mk = CATS.map(function (c) { return c.id; }).filter(function (k) { return M.some(function (m) { return m.cats[k]; }); });
    var Mo = { name: 'Помісячно', cols: [{ h: 'Місяць', w: 12 }, { h: 'Тендерів', t: 'i', w: 10 }, { h: 'Усього, грн', t: 'm', w: 16 }].concat(mk.map(function (k) { return { h: CAT[k].name + ', грн', t: 'm', w: 16 }; })),
      rows: M.map(function (m) { return [String(m.m + 1).padStart(2, '0') + '.' + m.y, m.n, m.sum].concat(mk.map(function (k) { return m.cats[k] || ''; })); }) };
    var info = [['Сформовано', new Date().toLocaleString('uk-UA')]].concat(filterText().map(function (s) { var i = s.indexOf(': '); return [s.slice(0, i), s.slice(i + 2)]; })).concat([
      ['Тендерів у файлі', String(L.length)], ['Джерело', 'ProZorro, коди ДК 3314 і 3316, тендери понад 30 000 ₴'],
      ['Як визначено категорії', 'За описом кожної позиції. Тендер може містити кілька категорій.'],
      ['Основна категорія', 'Категорія, до якої належить найбільше позицій тендера. На аркуші «Помісячно» кожен тендер — за основною категорією.'],
      ['Помісячно', 'Останні 12 місяців, усі фільтри, крім періоду.'], ['Зниження ціни', 'Ціна переможця проти очікуваної вартості лота чи тендера; лише там, де їх можна порівняти.'],
      ['Ціни за одиницю', 'З пропозиції переможця (якщо «кількість × ціна» збігається із сумою перемоги) або розрахунок «сума лота ÷ кількість» для лотів з однією позицією.'], ['Порожні клітинки', 'Даних немає в ProZorro або вони ще не з’явилися — нічого не дописано.']]);
    var In = { name: 'Про файл', nofreeze: 1, cols: [{ h: 'Параметр', w: 22 }, { h: 'Значення', t: 'w', w: 100 }], rows: info };
    var ids = {}; L.forEach(function (x) { ids[x.id] = 1; });
    var Pr = { name: 'Ціни', cols: [{ h: 'Оголошено', t: 'd', w: 12 }, { h: 'Номер тендера', t: 'l', w: 23 }, { h: 'Позиція', w: 70 }, { h: 'Категорія', w: 24 }, { h: 'Кількість', t: 'f', w: 11 }, { h: 'Одиниця', w: 9 }, { h: 'Очікувана ціна за од., грн', t: 'f', w: 14 }, { h: 'Ціна переможця за од., грн', t: 'f', w: 14 }, { h: 'Джерело ціни переможця', w: 18 }, { h: 'ПДВ', w: 8 }, { h: 'Переможець', w: 40 }, { h: 'Замовник', w: 44 }, { h: 'Регіон', w: 20 }],
      rows: priceRecs().filter(function (r) { return ids[r.x.id]; }).sort(function (a, b) { return b.x.pub - a.x.pub; }).map(function (r) {
        return [r.x.pub, link(r.x), r.d, CAT[r.cat].name, r.q, r.u, r.exp != null ? Math.round(r.exp * 100) / 100 : '', r.win != null ? Math.round(r.win * 100) / 100 : '', r.win != null ? (r.src === 'bid' ? 'з пропозиції' : 'розрахунок') : '', r.vat ? 'з ПДВ' : 'без ПДВ', r.w ? r.w.n : '', r.x.org, r.x.reg];
      }) };
    download(xlsxBlob([T, I, Pr, O, Sp, C, R, Mo, In]), 'medtenders-' + isoDay(Date.now()) + '.xlsx');
    toast('Excel: ' + tn(L.length) + ', 9 аркушів');
  }

  // PDF: окремий друкований звіт (браузер зберігає його як PDF у вікні друку)
  var FORCE_CALM = false;
  var rp = document.createElement('div'); rp.id = 'rp'; document.body.appendChild(rp);
  function printMode(cls) {
    hideTip(); FORCE_CALM = true; delete document.documentElement.dataset.theme; document.body.classList.add(cls);
    var done = function () {
      window.removeEventListener('afterprint', done); document.body.classList.remove(cls); FORCE_CALM = false; applyTheme();
      if (cls === 'print-rp') rp.innerHTML = ''; if (cls === 'print-dw') renderDrawer();
    };
    window.addEventListener('afterprint', done);
    setTimeout(function () { window.print(); }, 80);
  }
  function rbars(rows, max, label) {
    return '<table class="rt"><tbody>' + rows.map(function (r) {
      return '<tr><td class="nm">' + (r.c ? '<span class="dot" style="--c:' + r.c + '"></span>' : '') + esc(r.name) + '</td><td class="bb"><i style="width:' + Math.max(1, r.v / (max || 1) * 100).toFixed(1) + '%;background:' + (r.c || 'var(--q4)') + '"></i></td><td class="v num">' + r.txt + '</td>' + (r.sub != null ? '<td class="s num">' + r.sub + '</td>' : '') + '</tr>';
    }).join('') + '</tbody></table>' + (label ? '<div class="rn">' + label + '</div>' : '');
  }
  function reportPdf() {
    var L = list(), A = agg(L);
    if (!L.length) { toast('За цими умовами тендерів немає'); return; }
    FORCE_CALM = true;
    var wonSum = 0, sv = saving([].concat.apply([], L.map(function (x) { return x.wins; })));
    L.forEach(function (x) { x.wins.forEach(function (w) { wonSum += w.a || 0; }); });
    var cats = CATS.filter(function (c) { return A.cat[c.id]; }).sort(function (a, b) { return A.cat[b.id].sum - A.cat[a.id].sum; });
    var regs = Object.keys(A.reg).sort(function (a, b) { return A.reg[b].sum - A.reg[a].sum; }).slice(0, 10);
    var orgs = customers(L).slice(0, 10), sups = suppliers(L).filter(function (s) { return s.sum > 0; }).slice(0, 10);
    var sig = signalsOf(L), sc = {}; sig.forEach(function (s) { sc[s.k] = (sc[s.k] || 0) + 1; });
    var big = L.slice().sort(function (a, b) { return b.val - a.val; }).slice(0, 30);
    var h = '<div class="rh"><div class="brand"><div class="mark"><svg viewBox="0 0 16 16"><path d="M8 2.5v11M2.5 8h11" stroke="#C4D600" stroke-width="3.2" stroke-linecap="square"/></svg></div><div>Медичні тендери ProZorro<small>Аналітичний звіт · Державні закупівлі</small></div></div><div class="rd">Сформовано<br><b>' + esc(new Date().toLocaleString('uk-UA', { dateStyle: 'long', timeStyle: 'short' })) + '</b></div></div>' +
      '<div class="rf">' + filterText().map(esc).join(' · ') + '</div>' +
      '<div class="rk">' + [['Сума з договором', short(A.sum) + ' ₴'], ['Тендерів', num(A.count)], ['Приймають пропозиції', num(A.open)], ['Учасників на тендер', A.npN ? A.avg.toFixed(1).replace('.', ',') : '—'], ['Сума перемог', wonSum ? short(wonSum) + ' ₴' : '—'], ['Зниження ціни', sv == null ? '—' : savingTxt(sv)]].map(function (k) { return '<div><span>' + k[0] + '</span><b class="num">' + k[1] + '</b></div>'; }).join('') + '</div>' +
      '<section class="rs"><h2>Категорії</h2><p class="rn">Сума тендерів з підписаним договором, що містять категорію (тендер може містити кілька категорій)</p>' +
      rbars(cats.map(function (c) { return { name: c.name, c: catColor(c.id), v: A.cat[c.id].sum, txt: money(A.cat[c.id].sum), sub: tn(A.cat[c.id].count) }; }), cats.length ? A.cat[cats[0].id].sum : 1) + '</section>' +
      '<section class="rs"><h2>Структура: категорія → найбільші замовники</h2><p class="rn">Площа = сума тендерів з підписаним договором; кожен тендер — за основною категорією</p><div id="rtm"></div></section>' +
      '<section class="rs"><h2>Рух категорій за місяцями</h2><p class="rn">Останні 12 місяців, усі фільтри, крім періоду; кожен тендер — за основною категорією</p><div id="rfl"></div></section>' +
      '<section class="rs r2"><div><h2>Регіони</h2><div id="rmap"></div></div><div><h2>&nbsp;</h2>' + rbars(regs.map(function (k) { return { name: (k === 'crimea' ? 'АР Крим' : REG_NAME[k]).replace(' обл.', ''), v: A.reg[k].sum, txt: short(A.reg[k].sum) + ' ₴', sub: A.reg[k].count }; }), regs.length ? A.reg[regs[0]].sum : 1) + '</div></section>' +
      '<section class="rs r2"><div><h2>Найбільші замовники</h2>' + rbars(orgs.map(function (o) { return { name: cut(orgShort(o.name), 46), v: o.sum, txt: short(o.sum) + ' ₴', sub: o.count }; }), orgs.length ? orgs[0].sum : 1, 'Сума тендерів · кількість') + '</div>' +
      '<div><h2>Найбільші постачальники</h2>' + (sups.length ? rbars(sups.map(function (s) { return { name: cut(orgShort(s.name), 46), c: catColor(s.main), v: s.sum, txt: short(s.sum) + ' ₴', sub: s.wins }; }), sups[0].sum, 'Сума перемог · кількість перемог; колір — основна категорія') : '<p class="rn">Переможців у вибірці ще немає</p>') + '</div></section>' +
      '<section class="rs flowy"><h2>Сигнали</h2><div class="rsg">' + SIGT.filter(function (s) { return sc[s[0]]; }).map(function (s) { return '<span><b>' + sc[s[0]] + '</b> ' + esc(s[1]) + '</span>'; }).join('') + '</div>' +
      (sig.length ? '<table class="rl"><tbody>' + diverse(sig, 12).map(function (s) { return '<tr><td class="num">' + dfull(s.at || s.x.pub) + '</td><td><b>' + esc(SIG[s.k].name) + '</b>' + (s.txt ? ' · ' + esc(s.txt) : '') + '<br><span class="faint">' + esc(cut(s.x.what, 90)) + ' · ' + esc(cut(orgShort(s.x.org), 50)) + '</span></td><td class="num r">' + short(s.x.val) + ' ₴</td></tr>'; }).join('') + '</tbody></table>' : '<p class="rn">Сигналів немає</p>') + '</section>' +
      '<section class="rs flowy"><h2>Найбільші тендери</h2><table class="rl"><thead><tr><th>Оголошено</th><th>Що купують · замовник</th><th class="r">Сума</th><th>Статус · переможець</th></tr></thead><tbody>' +
      big.map(function (x) { return '<tr><td class="num">' + dfull(x.pub) + '<br><span class="faint">' + esc(x.t.tid || '') + '</span></td><td><span class="dot" style="--c:' + catColor(x.main) + '"></span> ' + esc(cut(x.what, 110)) + '<br><span class="faint">' + esc(cut(orgShort(x.org), 70)) + ' · ' + esc(x.reg) + '</span></td><td class="num r">' + money(x.val) + '</td><td>' + esc(F.statusName(x.st)) + (x.wins.length ? '<br><span class="faint">' + esc(cut(x.wins.map(function (w) { return orgShort(w.n); }).join(', '), 60)) + '</span>' : '') + '</td></tr>'; }).join('') +
      '</tbody></table>' + (L.length > big.length ? '<p class="rn">Показано 30 найбільших із ' + tn(L.length) + '. Повний перелік — у файлі Excel.</p>' : '') + '</section>' +
      '<div class="rfoot">Дані: ProZorro, коди ДК 3314 і 3316, тендери понад 30 000 ₴. Категорії визначені за описом позицій. Порожнє поле означає, що даних немає. Карта: @svg-maps/ukraine (CC BY 4.0).</div>';
    rp.innerHTML = h;
    treemap(document.getElementById('rtm'), L, 700, 250, { static: 1, per: 5 });
    flow(document.getElementById('rfl'), list({ period: 1 }), 700, 190, { static: 1, share: false });
    miniMap(document.getElementById('rmap'), A.reg);
    printMode('print-rp');
  }
  function diverse(sg, n) {   // спершу по одному сигналу кожного типу, потім решта за порядком
    var seen = {}, a = [], b = []; sg.forEach(function (s) { if (!seen[s.k]) { seen[s.k] = 1; a.push(s); } else b.push(s); });
    return a.concat(b).slice(0, n);
  }
  function printDrawer() { if (UI.stack.length) printMode('print-dw'); }
  function doExport(k) { if (k === 'xlsx') exportXlsx(); else if (k === 'csv') csv(); else if (k === 'pdf') reportPdf(); }

  // ---------- режим презентації ----------
  var PRES = null, presRoot = document.createElement('div'); presRoot.className = 'pres-root'; document.body.appendChild(presRoot);
  function bigN(k, v, m) { return '<div class="pbn"><div class="k">' + k + '</div><div class="v num">' + v + '</div>' + (m ? '<div class="m">' + m + '</div>' : '') + '</div>'; }
  function presSlides() {
    var L = list(), A = agg(L), MA = mainAgg(L), S = [];
    var won = 0, nw = 0; L.forEach(function (x) { if (x.wins.length) nw++; x.wins.forEach(function (w) { won += w.a || 0; }); });
    var r = range(), when = FL.period !== 'all' && isFinite(r[0]) ? dfull(r[0]) + ' – ' + dfull(Math.min(r[1], Date.now()) - 1) : L.length ? 'Усі тендери в базі: ' + dfull(d3.min(L, function (x) { return x.pub; })) + ' – ' + dfull(d3.max(L, function (x) { return x.pub; })) : 'Усі тендери в базі';
    var sub = filterText().slice(1).filter(function (s) { return !/: (усі|уся Україна|від 30 тис\. ₴)$/.test(s); });
    S.push({ k: 'Медичні тендери ProZorro', t: periodName(), lead: esc(when) + (sub.length ? ' · ' + esc(sub.join(' · ')) : ''), cls: 'cover',
      body: '<div class="pks">' + bigN('Сума з договором', short(A.sum) + ' ₴') + bigN('Тендерів', num(A.count)) + bigN('Приймають пропозиції', num(A.open)) + bigN('Учасників на тендер', A.npN ? A.avg.toFixed(1).replace('.', ',') : '—') + '</div>' +
        '<div class="pmix">' + MA.map(function (c) { return '<i style="flex-grow:' + (c.sum / (A.sum || 1) * 1000).toFixed(1) + ';background:' + catColor(c.id) + '"></i>'; }).join('') + '</div>' +
        '<div class="pleg">' + MA.slice(0, 8).map(function (c) { return '<span><span class="dot" style="--c:' + catColor(c.id) + '"></span>' + esc(CAT[c.id].name) + ' <b>' + pct(c.sum / A.sum) + '</b></span>'; }).join('') + '</div>' });
    if (!L.length) return S;
    var t1 = MA[0], t2 = MA[1];
    S.push({ k: 'Структура', t: 'Куди йдуть гроші', lead: esc(CAT[t1.id].name) + ' — <b>' + pct(t1.sum / A.sum) + '</b> суми' + (t2 ? ', разом із категорією «' + esc(CAT[t2.id].name) + '» — <b>' + pct((t1.sum + t2.sum) / A.sum) + '</b>' : '') + '. Усередині — найбільші замовники.',
      draw: function (el) { treemap(el, L, el.clientWidth, el.clientHeight, { static: 1, per: 8 }); } });
    var M = monthsOf(list({ period: 1 })), best = M.slice().sort(function (a, b) { return b.sum - a.sum; })[0];
    if (best && best.sum) S.push({ k: 'Динаміка', t: 'Рух категорій за місяцями', lead: 'Найбільший місяць — <b>' + MON[best.m] + ' ' + best.y + '</b>: ' + short(best.sum) + ' ₴, ' + tn(best.n) + '. Фільтри, крім періоду, діють.',
      draw: function (el) { flow(el, list({ period: 1 }), el.clientWidth, el.clientHeight, { static: 1 }); } });
    var regs = Object.keys(A.reg).sort(function (a, b) { return A.reg[b].sum - A.reg[a].sum; });
    if (regs.length) {
      var rn = function (k) { return (k === 'crimea' ? 'АР Крим' : REG_NAME[k]).replace(' обл.', ' область').replace('м. ', ''); };
      S.push({ k: 'Географія', t: 'Регіони', lead: 'Лідер — <b>' + esc(rn(regs[0])) + '</b>: ' + short(A.reg[regs[0]].sum) + ' ₴ (' + pct(A.reg[regs[0]].sum / A.sum) + ' суми). Тендери у ' + regs.length + ' ' + plural(regs.length, 'регіоні', 'регіонах', 'регіонах') + '.', cls: 'split',
        body: '<div class="pmap" id="pmap"></div><div class="plist">' + regs.slice(0, 7).map(function (k, i) { return '<div class="pr"><span class="i num">' + (i + 1) + '</span><span class="n">' + esc(rn(k)) + '</span><b class="num">' + short(A.reg[k].sum) + ' ₴</b><i style="width:' + (A.reg[k].sum / A.reg[regs[0]].sum * 100).toFixed(1) + '%"></i></div>'; }).join('') + '</div>',
        draw: function () { var m = mountMap(document.getElementById('pmap')); m.update(A.reg, FL.region); } });
    }
    if (won) {
      S.push({ k: 'Гроші', t: 'Топ співпраць', lead: 'Переможців визначено у <b>' + tn(nw) + '</b> на суму <b>' + short(won) + ' ₴</b>.', draw: function (el) { sankey(el, L, el.clientWidth, el.clientHeight); } });
      var sp = suppliers(L).filter(function (s) { return s.sum > 0; }), top5 = sp.slice(0, 5).reduce(function (s, x) { return s + x.sum; }, 0);
      S.push({ k: 'Конкуренція', t: 'Постачальники', lead: 'П’ять найбільших отримали <b>' + pct(top5 / won) + '</b> суми перемог · усього переможців: ' + sp.length + '.', cls: 'split',
        body: '<div class="pbub" id="pbub"></div><div class="plist">' + sp.slice(0, 7).map(function (s, i) { return '<div class="pr"><span class="i num">' + (i + 1) + '</span><span class="n"><span class="dot" style="--c:' + catColor(s.main) + '"></span> ' + esc(cut(orgShort(s.name), 34)) + '</span><b class="num">' + pct(s.sum / won) + '</b><i style="width:' + (s.sum / sp[0].sum * 100).toFixed(1) + '%;background:' + catColor(s.main) + '"></i></div>'; }).join('') + '</div>',
        draw: function () { var b = document.getElementById('pbub'); bubbles(b, L, b.clientWidth, b.clientHeight); } });
    }
    var sg = signalsOf(L).filter(function (s) { return !(P.sigOff || {})[s.k]; });
    if (sg.length) {
      var sc = {}; sg.forEach(function (s) { sc[s.k] = (sc[s.k] || 0) + 1; });
      S.push({ k: 'Сигнали', t: 'На що звернути увагу', lead: num(sg.length) + ' ' + plural(sg.length, 'подія', 'події', 'подій') + ' за поточними фільтрами.', cls: 'psig',
        body: '<div class="psg">' + SIGT.filter(function (s) { return sc[s[0]]; }).sort(function (a, b) { return sc[b[0]] - sc[a[0]]; }).slice(0, 6).map(function (s) { return '<div><span class="ic ' + s[3] + '">' + s[2] + '</span><b class="num">' + sc[s[0]] + '</b><span>' + esc(s[1]) + '</span></div>'; }).join('') + '</div>' +
          '<div class="psl">' + diverse(sg, 5).map(function (s) { var t = SIG[s.k]; return '<div><span class="ic ' + t.cls + '">' + t.ic + '</span><span class="n"><b>' + esc(t.name) + '</b>' + (s.txt ? ' · ' + esc(s.txt) : '') + '<small>' + esc(cut(s.x.what, 90)) + ' · ' + esc(cut(orgShort(s.x.org), 50)) + '</small></span><b class="num">' + short(s.x.val) + ' ₴</b></div>'; }).join('') + '</div>' });
    }
    return S;
  }
  function openPres() {
    if (PRES) return; hideTip(); UI.pop = ''; if (PAL) closePal(); if (UI.stack.length) closeD(true);
    PRES = { i: 0, S: presSlides(), fs: false };
    document.body.classList.add('pres-on'); presRoot.classList.add('on');
    var el = document.documentElement;
    if (el.requestFullscreen) el.requestFullscreen().then(function () { if (PRES) PRES.fs = true; }, function () { /* без повного екрана */ });
    presDraw(); presIdle();
  }
  function closePres() {
    if (!PRES) return; var fs = PRES.fs; PRES = null; hideTip();
    presRoot.classList.remove('on'); document.body.classList.remove('pres-on'); presRoot.innerHTML = '';
    if (fs && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () { });
  }
  function presGo(d) { if (!PRES) return; var n = Math.max(0, Math.min(PRES.S.length - 1, PRES.i + d)); if (n === PRES.i) return; PRES.dir = d > 0 ? 1 : -1; PRES.i = n; presDraw(); }
  function presDraw() {
    var s = PRES.S[PRES.i], n = PRES.S.length; hideTip();
    presRoot.innerHTML = '<div class="ps ' + (s.cls || '') + (PRES.dir < 0 ? ' back' : '') + '"><div class="pkk">' + esc(s.k) + '</div><h1>' + esc(s.t) + '</h1><p class="plead">' + s.lead + '</p>' +
      '<div class="pst" id="pst">' + (s.body || '') + '</div></div>' +
      '<div class="pft"><div class="brand"><div class="mark"><svg viewBox="0 0 16 16"><path d="M8 2.5v11M2.5 8h11" stroke="#C4D600" stroke-width="3.2" stroke-linecap="square"/></svg></div><div>Державні закупівлі</div></div>' +
      '<div class="pdots">' + PRES.S.map(function (x, i) { return '<button data-pres="' + i + '" class="' + (i === PRES.i ? 'on' : '') + '" title="' + esc(x.t) + '"></button>'; }).join('') + '</div>' +
      '<div class="pctl"><span class="num">' + (PRES.i + 1) + ' / ' + n + '</span><button data-pres="prev" title="Назад (←)"' + (PRES.i ? '' : ' disabled') + '>‹</button><button data-pres="next" title="Далі (→, пробіл)"' + (PRES.i < n - 1 ? '' : ' disabled') + '>›</button><button data-pres="close" title="Вийти (Esc)">✕</button></div></div>' +
      '<div class="pbar"><i style="width:' + ((PRES.i + 1) / n * 100).toFixed(1) + '%"></i></div>';
    if (s.draw) requestAnimationFrame(function () { var el = document.getElementById('pst'); if (el && PRES) s.draw(el); });
  }
  var idleT;
  function presIdle() { presRoot.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(function () { presRoot.classList.add('idle'); }, 2600); }
  presRoot.addEventListener('mousemove', presIdle);
  presRoot.addEventListener('click', function (e) {   // перехоплюємо до графіків: у презентації клік не змінює фільтри
    e.stopPropagation(); if (!PRES) return;
    var b = e.target.closest('[data-pres]');
    if (!b) return presGo(1);
    var v = b.dataset.pres;
    if (v === 'close') closePres(); else if (v === 'prev') presGo(-1); else if (v === 'next') presGo(1); else presGo(+v - PRES.i);
  }, true);
  document.addEventListener('fullscreenchange', function () { if (PRES && PRES.fs && !document.fullscreenElement) closePres(); });
  var presRT; window.addEventListener('resize', function () { if (!PRES) return; clearTimeout(presRT); presRT = setTimeout(function () { if (PRES) { PRES.dir = 0; presDraw(); } }, 200); });

  // ---------- ціни за одиницю ----------
  // Дві джерела, нічого не домислюємо:
  //  • «з пропозиції» — ціна за одиницю, яку переможець вказав у пропозиції (поле up з Google-скрипта). Беремо, лише якщо
  //    сума «кількість × ціна» по всіх позиціях лота збігається із сумою перемоги (±2%), або це запит ціни без аукціону.
  //  • «розрахунок» — лот (або тендер без лотів) містить лише одну позицію: ціна = сума ÷ кількість.
  var UNIT_N = { 'штука': 'шт', 'штуки': 'шт', 'шт': 'шт', 'упаковка': 'уп', 'упаковки': 'уп', 'уп': 'уп', 'пачка': 'пачка', 'набір': 'набір', 'комплект': 'компл.', 'пара': 'пара',
    'метр': 'м', 'метр погонний': 'м', 'рулон': 'рулон', 'флакон': 'фл.', 'кілограм': 'кг', 'літр': 'л', 'коробка': 'кор.', 'касета': 'касета', 'одиниця': 'од.', 'послуга': 'посл.' };
  function unitKey(u) { var s = F.norm(u).replace(/[.\s]+$/, '').trim(); return UNIT_N[s] || s || 'од.'; }
  var PR = null, HASPV = false;
  function priceRecs() {
    if (PR && PR.d === D) return PR.r;
    var out = []; HASPV = false;
    D.forEach(function (x) {
      var t = x.t, hidden = !!(t.more || t.other); if (t.pv) HASPV = true;
      var byLot = {}; x.items.forEach(function (y) { var l = y.it.lot || ''; (byLot[l] = byLot[l] || []).push(y); y.pr = null; });
      var nLots = Object.keys(x.lots).length;
      var bid = {};   // лот → чи можна довіряти цінам з пропозиції
      Object.keys(byLot).forEach(function (l) {
        var its = byLot[l], w = winOf(x, l);
        if (!w || !w.a || !its.every(function (y) { return y.it.up != null && y.it.q > 0; })) return;
        if (hidden) { bid[l] = t.pmt === 'priceQuotation'; return; }
        var s = its.reduce(function (a, y) { return a + y.it.q * y.it.up; }, 0);
        bid[l] = s > 0 && Math.abs(w.a / s - 1) <= 0.02;
      });
      x.items.forEach(function (y) {
        if (!y.cats.length || !(y.it.q > 0)) return;
        var l = y.it.lot || '', alone = !hidden && byLot[l].length === 1, w = winOf(x, l);
        var lv = l ? (x.lots[l] && x.lots[l].val) : (nLots <= 1 ? x.val : 0);
        var exp = alone && lv ? lv / y.it.q : null, win = null, src = '';
        if (w && w.a) {
          if (bid[l]) { win = y.it.up; src = 'bid'; }
          else if (alone && (!lv || w.a <= lv * 1.5)) { win = w.a / y.it.q; src = 'calc'; }
        }
        if (exp == null && win == null) return;
        var r = { x: x, y: y, d: String(y.it.d || '').replace(/\s+/g, ' ').trim(), cats: y.cats, cat: y.cats[0], q: y.it.q, u: unitKey(y.it.u), exp: exp, win: win, src: src,
          vat: src === 'bid' ? !!y.it.upv : !!t.vat, w: w && w.a ? w : null, hay: F.norm(y.it.d || '') };
        y.pr = r; out.push(r);
      });
    });
    PR = { d: D, r: out };
    return out;
  }
  function winOf(x, l) {
    var w = x.wins.filter(function (v) { return (v.lot || '') === l; })[0];
    if (!w && x.wins.length === 1 && !x.wins[0].lot) w = x.wins[0];
    return w || null;
  }
  function quant(a, p) { if (!a.length) return null; var i = (a.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return a[lo] + (a[hi] - a[lo]) * (i - lo); }
  function med(a) { return quant(a.slice().sort(function (p, q) { return p - q; }), 0.5); }
  function uprice(v) {   // ціна за одиницю: копійки для дешевих позицій
    if (v == null || !isFinite(v)) return '';
    var d = v < 10 ? 2 : v < 1000 ? (Math.round(v) === v ? 0 : 2) : 0;
    return new Intl.NumberFormat('uk-UA', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v) + ' ₴';
  }
  function priceSel() {   // позиції з цінами за поточними фільтрами (категорія — на рівні позиції) і пошуком цін
    var R = priceRecs(), ids = {}; list().forEach(function (x) { ids[x.id] = 1; });
    var W = words(UI.pq || '');
    return R.filter(function (r) { return ids[r.x.id] && (!FL.cats.length || r.cats.some(function (c) { return FL.cats.indexOf(c) >= 0; })) && (!W.length || hit(r.hay, W)); });
  }
  function phrases(R) {   // найчастіші «назви товарів» — перші два слова опису
    var m = {};
    R.forEach(function (r) {
      var w = r.hay.replace(/[^a-zа-яіїєґ0-9 ]/g, ' ').split(' ').filter(function (s) { return s.length >= 3 && !/^\d+$/.test(s); }).slice(0, 2);
      if (w.length < 2) return;
      var k = w.map(function (s) { var t = s.replace(/[аеєиіїоуюяйь]+$/, ''); return t.length >= 3 ? t : s; }).join(' '), o = m[k] || (m[k] = { k: k, n: 0, u: {}, p: {}, names: {} });   // «нитка/нитки» — одна основа
      o.n++; o.names[w.join(' ')] = (o.names[w.join(' ')] || 0) + 1; o.u[r.u] = (o.u[r.u] || 0) + 1; if (r.win != null) (o.p[r.u] = o.p[r.u] || []).push(r.win);
    });
    return Object.keys(m).map(function (k) { var o = m[k]; o.name = Object.keys(o.names).sort(function (a, b) { return o.names[b] - o.names[a]; })[0]; o.unit = Object.keys(o.u).sort(function (a, b) { return o.u[b] - o.u[a]; })[0]; o.med = o.p[o.unit] ? med(o.p[o.unit]) : null; o.cnt = o.p[o.unit] ? o.p[o.unit].length : 0; return o; })
      .filter(function (o) { return o.n >= 3; }).sort(function (a, b) { return b.n - a.n; });
  }
  function priceView() {
    var all = priceSel(), units = {};
    all.forEach(function (r) { units[r.u] = (units[r.u] || 0) + 1; });
    var ul = Object.keys(units).sort(function (a, b) { return units[b] - units[a]; });
    var u = UI.pu && units[UI.pu] ? UI.pu : ul[0];
    var R = all.filter(function (r) { return r.u === u; });
    var wins = R.filter(function (r) { return r.win != null; }).map(function (r) { return r.win; }).sort(function (a, b) { return a - b; });
    var both = R.filter(function (r) { return r.win != null && r.exp != null; }).map(function (r) { return 1 - r.win / r.exp; });
    var m = quant(wins, 0.5), totalPos = 0;
    list().forEach(function (x) { x.items.forEach(function (y) { if (y.cats.length && (!FL.cats.length || y.cats.some(function (c) { return FL.cats.indexOf(c) >= 0; }))) totalPos++; }); });
    var h = topbar('Ціни');
    h += '<div class="pq card rise"><label class="search big">' + ICON.find + '<input id="pq" placeholder="Що порівняти? Напр.: поліпропілен 3/0, бинт 7х14, кліпса hem-o-lok" value="' + esc(UI.pq || '') + '" autocomplete="off">' + (UI.pq ? '<button class="kbd" data-pq="">✕</button>' : '') + '</label>' +
      (ul.length > 1 ? '<span class="seg">' + ul.slice(0, 5).map(function (k) { return '<button data-pu="' + esc(k) + '" class="' + (k === u ? 'on' : '') + '">за ' + esc(k) + ' <span class="faint">' + units[k] + '</span></button>'; }).join('') + '</span>' : '') + '</div>';
    if (!HASPV) h += '<div class="note-pv"><b>Зараз показано лише ціни, розраховані з лотів з однією позицією.</b> Після оновлення Google-скрипта (додається ціна з пропозиції переможця) позицій з ціною стане в кілька разів більше.</div>';
    if (!all.length) return h + '<div class="card nodata" style="height:260px">' + (UI.pq ? 'Позицій з ціною за запитом «' + esc(UI.pq) + '» немає' : 'За цими умовами позицій з ціною немає') + '</div>';
    var cmp = !!UI.pq;
    h += '<section class="kpis">' +
      kpiC('Позицій з ціною', num(all.length), 'з ' + num(totalPos) + ' позицій за фільтрами' + (totalPos ? ' · ' + pct(all.length / totalPos) : '')) +
      kpiC('Медіана ціни переможця', m != null ? uprice(m) : '—', m != null ? 'за ' + esc(u) + ' · ' + wins.length + ' ' + plural(wins.length, 'позиція', 'позиції', 'позицій') : 'переможців ще немає') +
      kpiC('Половина цін — у межах', wins.length >= 4 ? uprice(quant(wins, 0.25)) + ' – ' + uprice(quant(wins, 0.75)) : '—', wins.length >= 4 ? 'від 25-го до 75-го процентиля' : 'потрібно щонайменше 4 ціни') +
      kpiC('Зниження від очікуваної', both.length ? savingTxt(med(both)) : '—', both.length ? 'медіана по ' + both.length + ' ' + plural(both.length, 'позиції', 'позиціях', 'позиціях') : 'немає позицій з обома цінами') + '</section>';
    h += '<section class="grid pg2"><div class="card ch rise"><h3>Ціна переможця за ' + esc(u) + '<span class="r">логарифмічна шкала · клік — тендер</span></h3><div class="hint">' + (cmp ? 'Кожна точка — позиція за запитом «' + esc(UI.pq) + '»; лінія — медіана' : 'Усі позиції з ціною; щоб порівнювати схожі товари, введіть назву в поле вище') + ' · порожні кружки — лише очікувана ціна</div><div id="pstrip" style="height:300px"></div></div>';
    if (cmp) {
      var sm = {}; R.forEach(function (r) { if (r.win == null || !r.w) return; var s = sm[r.w.k] || (sm[r.w.k] = { k: r.w.k, n: r.w.n, p: [] }); s.p.push(r.win); });
      var sl = Object.keys(sm).map(function (k) { var s = sm[k]; s.m = med(s.p); return s; }).sort(function (a, b) { return b.p.length - a.p.length || a.m - b.m; }).slice(0, 9);
      h += '<div class="card ch rise"><h3>Постачальники: медіана ціни<span class="r">порівняно з медіаною вибірки</span></h3><div class="hint">За ' + esc(u) + ' · лише позиції за запитом · клік — досьє</div>' +
        (sl.length ? '<div class="svm">' + sl.map(function (s) {
          var d = m ? s.m / m - 1 : 0, wd = Math.min(50, Math.abs(d) * 50);
          return '<button class="svr" data-open-sup="' + esc(s.k) + '"><span class="n">' + esc(cut(orgShort(s.n), 34)) + '<small>' + s.p.length + ' ' + plural(s.p.length, 'позиція', 'позиції', 'позицій') + '</small></span><span class="dv"><i class="' + (d > 0 ? 'up' : 'dn') + '" style="' + (d > 0 ? 'left:50%' : 'right:50%') + ';width:' + wd.toFixed(1) + '%"></i></span><b class="num">' + uprice(s.m) + '<small class="' + (d > 0.005 ? 'hi' : d < -0.005 ? 'lo' : '') + '">' + (Math.abs(d) < 0.005 ? 'як медіана' : (d > 0 ? '+' : '−') + pct(Math.abs(d))) + '</small></b></button>';
        }).join('') + '</div>' : '<div class="nodata">Переможців серед цих позицій ще немає</div>') + '</div></section>';
    } else {
      var ph = phrases(all).slice(0, 10);
      h += '<div class="card ch rise"><h3>Найчастіші товари<span class="r">клік — порівняти ціни</span></h3><div class="hint">Перші слова опису позиції · медіана ціни переможця</div>' +
        (ph.length ? '<div class="phr">' + ph.map(function (o) { return '<button data-pq="' + esc(o.k) + '" title="Пошук за основами слів «' + esc(o.k) + '»"><span class="n">' + esc(o.name) + '<small>' + o.n + ' ' + plural(o.n, 'позиція', 'позиції', 'позицій') + '</small></span><b class="num">' + (o.med != null ? uprice(o.med) + '<small>за ' + esc(o.unit) + '</small>' : '<small>лише очікувані</small>') + '</b></button>'; }).join('') + '</div>' : '<div class="nodata">Замало позицій</div>') + '</div></section>';
    }
    // таблиця
    var by = UI.sorts.price || 'pub';
    R.sort(function (a, b) { return by === 'win' ? (b.win || 0) - (a.win || 0) : by === 'cheap' ? (a.win == null ? 9e15 : a.win) - (b.win == null ? 9e15 : b.win) : by === 'dev' && m ? Math.abs((b.win || m) / m - 1) - Math.abs((a.win || m) / m - 1) : b.x.pub - a.x.pub; });
    var size = 50, pages = Math.max(1, Math.ceil(R.length / size)); UI.page = Math.min(UI.page, pages - 1);
    var sb = function (k, n) { return '<button data-sort="' + k + '" class="' + (by === k ? 'on' : '') + '">' + n + (by === k ? ' ↓' : '') + '</button>'; };
    h += '<section class="card tbl rise" style="margin-top:12px"><div class="pager" style="border-bottom:1px solid var(--line)"><span><b>' + num(R.length) + '</b> ' + plural(R.length, 'позиція', 'позиції', 'позицій') + ' за ' + esc(u) + ' · сортування: ' + sb('pub', 'нові') + ' ' + sb('cheap', 'дешевші') + ' ' + sb('win', 'дорожчі') + (cmp && m ? ' ' + sb('dev', 'найдалі від медіани') : '') + '</span><div><button class="f" data-act="xlsx">' + ICON.dl + 'Excel</button></div></div>' +
      '<div style="overflow:auto"><table class="ptab"><thead><tr><th>Оголошено</th><th>Позиція</th><th style="text-align:right">Кількість</th><th style="text-align:right">Очікувана за од.</th><th style="text-align:right">Ціна переможця за од.</th>' + (cmp && m ? '<th style="text-align:right">До медіани</th>' : '') + '<th>Переможець · замовник</th></tr></thead><tbody data-navset>' +
      R.slice(UI.page * size, UI.page * size + size).map(function (r) {
        var dv = cmp && m && r.win != null ? r.win / m - 1 : null;
        return '<tr data-open-t="' + esc(r.x.id) + '"><td class="sm num">' + dfull(r.x.pub) + '</td><td class="w"><b>' + esc(cut(r.d, 150)) + '</b><span class="sm"><span class="dot" style="--c:' + catColor(r.cat) + '"></span> ' + esc(CAT[r.cat].name) + ' · ' + esc(r.x.t.tid || '') + '</span></td>' +
          '<td class="n num">' + esc(F.fmtQty(r.q)) + ' ' + esc(r.u) + '</td><td class="n num">' + uprice(r.exp) + '</td>' +
          '<td class="n num"><b>' + uprice(r.win) + '</b>' + (r.win != null ? '<small class="src">' + (r.src === 'bid' ? 'з пропозиції' : 'розрахунок') + (r.vat ? '' : ' · без ПДВ') + '</small>' : '') + '</td>' +
          (cmp && m ? '<td class="n num ' + (dv == null ? '' : dv > 0.25 ? 'hi' : dv < -0.25 ? 'lo' : '') + '">' + (dv == null ? '' : (dv >= 0 ? '+' : '−') + pct(Math.abs(dv))) + '</td>' : '') +
          '<td class="sm">' + (r.w ? esc(cut(orgShort(r.w.n), 50)) + '<br>' : '') + '<span class="faint">' + esc(cut(orgShort(r.x.org), 60)) + ' · ' + esc(r.x.reg) + '</span></td></tr>';
      }).join('') + '</tbody></table></div>' + pagerHtml(R.length, pages) + '</section>';
    h += '<p class="method">Як рахуються ціни. <b>З пропозиції</b> — ціна за одиницю, яку переможець указав у своїй пропозиції; беремо лише тоді, коли «кількість × ціна» по всіх позиціях лота збігається із сумою перемоги (±2%) або це запит ціни без аукціону. <b>Розрахунок</b> — у лоті лише одна позиція, тож ціна = сума ÷ кількість. Ціни як у ProZorro: з ПДВ або без, позначено. Порівнюйте позиції з однаковою одиницею виміру; «до медіани» — лише в межах вашого запиту.</p>';
    UI.pR = R; UI.pM = m; UI.pU = u;
    return h;
  }
  function kpiC(k, v, d) { return '<div class="card kpi rise"><div class="k">' + k + '</div><div class="v num sm2">' + v + '</div><div class="d">' + d + '</div></div>'; }
  function strip(host, R, m, w, h) {
    var P = R.filter(function (r) { return (r.win || r.exp) > 0; });
    if (!P.length) { host.innerHTML = '<div class="nodata">Немає цін</div>'; return; }
    var ml = 62, mr = 12, mt = 10, mb = 24;
    var x0 = d3.min(P, function (r) { return r.x.pub; }), x1 = d3.max(P, function (r) { return r.x.pub; });
    if (x1 - x0 < 7 * DAY) { x0 -= 3 * DAY; x1 += 3 * DAY; }
    var x = d3.scaleTime().domain([x0, x1]).range([ml, w - mr]);
    var lo = d3.min(P, function (r) { return Math.min(r.win || Infinity, r.exp || Infinity); }), hi = d3.max(P, function (r) { return Math.max(r.win || 0, r.exp || 0); });
    var y = d3.scaleLog().domain([lo / 1.3, hi * 1.3]).range([h - mb, mt]);
    var svg = d3.select(host).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).attr('class', 'strip');
    y.ticks(5).filter(function (t, i, a) { return a.length <= 6 || String(t)[0] === '1' || String(t)[0] === '5'; }).forEach(function (t) {
      svg.append('line').attr('class', 'gl').attr('x1', ml).attr('x2', w - mr).attr('y1', y(t)).attr('y2', y(t));
      svg.append('text').attr('class', 'ax').attr('x', ml - 8).attr('y', y(t)).attr('dy', '0.32em').attr('text-anchor', 'end').text(t >= 1000 ? axisShort(t) : nf.format(t));
    });
    x.ticks(6).forEach(function (t) { svg.append('text').attr('class', 'ax').attr('x', x(t)).attr('y', h - 6).attr('text-anchor', 'middle').text(dshort(t)); });
    if (m) { svg.append('line').attr('class', 'mline').attr('x1', ml).attr('x2', w - mr).attr('y1', y(m)).attr('y2', y(m)); }
    var jit = function (r) { var s = 0, id = r.x.id + r.d; for (var i = 0; i < id.length; i++) s = (s * 31 + id.charCodeAt(i)) % 997; return (s / 997 - 0.5) * 10; };
    var g = svg.append('g').selectAll('circle').data(P).enter().append('circle')
      .attr('cx', function (r) { return x(r.x.pub) + jit(r); }).attr('cy', function (r) { return y(r.win || r.exp); })
      .attr('class', function (r) { return r.win != null ? 'pt' : 'pt open'; }).style('--c', function (r) { return catColor(r.cat); })
      .attr('r', calm() ? 4.5 : 0)
      .on('mousemove', function (ev, r) { showTip('<b>' + esc(cut(r.d, 90)) + '</b>' + (r.win != null ? '<span>' + uprice(r.win) + ' за ' + esc(r.u) + ' · переможець</span>' : '') + (r.exp != null ? '<span class="m">Очікувана: ' + uprice(r.exp) + '</span>' : '') + '<span class="m">' + esc(F.fmtQty(r.q)) + ' ' + esc(r.u) + ' · ' + dfull(r.x.pub) + (r.w ? ' · ' + esc(cut(orgShort(r.w.n), 40)) : '') + '</span><span class="m">' + esc(cut(orgShort(r.x.org), 60)) + '</span><span class="h">Клік — картка тендера</span>', ev); })
      .on('mouseleave', hideTip)
      .on('click', function (ev, r) { hideTip(); openD('t', r.x.id); });
    if (!calm()) g.transition().duration(500).delay(function (r, i) { return Math.min(600, i * 4); }).attr('r', 4.5);
  }

  // ---------- План: звіт продажів з окремої Google-таблиці (через скрипт; лише адміністратори й пошти PLAN_EMAILS) ----------
  // Дані тримаємо лише в пам’яті сторінки: на пристрої не зберігаються.
  var PL = { st: '', years: [], err: '', busy: false, t: 0, y: '', reg: '', brand: '', cons: '', q: '', sort: 'sum', page: 0 };
  function planPull(force) {
    var u = gsUrl(); if (!u || PL.busy) return;
    if (!force && PL.st === 'ok' && Date.now() - PL.t < 10 * 60000) return;
    PL.busy = true; PL.err = ''; if (UI.view === 'plan') render();
    F.authReady().then(function () { return F.fetch(u + '?action=plan&limit=1' + F.authQ(), { redirect: 'follow', cache: 'no-store' }); }).then(gsJson).then(function (j) {
      PL.busy = false;
      if (!j || j.app !== 'medtender') throw new Error('x');
      if (j.error) { PL.st = /^AUTH_/.test(j.error) ? 'err' : 'no'; PL.err = j.message || j.error; }
      else if (j.action !== 'plan') { PL.st = 'old'; }
      else {
        PL.st = 'ok'; PL.t = Date.now();
        PL.years = (j.years || []).map(function (y) { return { name: String(y.name), rows: (y.rows || []).map(function (r) { return { reg: String(r[0] || ''), brand: String(r[1] || '').trim() || 'Без бренду', cons: String(r[2] || '').trim(), v: Number(r[3]) || 0 }; }) }; })
          .sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; });
        var real = PL.years.slice(), fy = planForecast(); if (fy) PL.years.push(fy);
        if (!real.some(function (y) { return y.name === PL.y; })) PL.y = real.length ? real[real.length - 1].name : (fy ? fy.name : '');
      }
      if (UI.view === 'plan') render();
    }).catch(function () { PL.busy = false; if (PL.st !== 'ok') PL.st = 'err'; PL.err = 'Не вдалося отримати План. Перевірте інтернет і спробуйте ще раз.'; if (UI.view === 'plan') render(); });
  }
  // Прогноз наступного року. Модель навчається на переходах «рік → наступний рік» у самих даних
  // (з кожною новою парою аркушів-років стає точнішою):
  //  1) для пари «регіон × споживач × бренд» очікуваний оборот = торішній × коефіцієнт його розміру —
  //     як у середньому змінювались такі самі за розміром пари (з урахуванням тих, хто більше не купив);
  //  2) поправка бренду: наскільки постійні клієнти бренду купували більше/менше, ніж передбачає розмір;
  //     зважена на кількість клієнтів і вдвічі приглушена, бо різкі стрибки брендів рідко повторюються;
  //  3) нові клієнти: скільки нових пар з'являлось за рік, по бренду й регіону;
  //  4) повернення (мінусові суми) не переносяться; діапазон — бутстреп по клієнтах (80%).
  var PL_BK = [1e4, 5e4, 2e5, 1e6, 5e6];      // межі розміру, ₴: 10 тис., 50 тис., 200 тис., 1 млн, 5 млн ₴
  var PL_NEW = 'Нові клієнти (оцінка)';
  function plBk(v) { for (var i = 0; i < PL_BK.length; i++) if (v < PL_BK[i]) return i; return PL_BK.length; }
  function plKey(r) { return r.reg + '\u0001' + r.cons + '\u0001' + r.brand; }
  function plAgg(Y) { var m = {}; Y.rows.forEach(function (r) { var k = plKey(r); if (!m[k]) m[k] = { reg: r.reg, cons: r.cons, brand: r.brand, v: 0 }; m[k].v += r.v; }); return m; }
  function planForecast() {
    var real = PL.years.filter(function (y) { return /^\d{4}$/.test(y.name); });
    if (real.length < 2) return null;
    var M = real.map(plAgg), T = [], i;
    for (i = 1; i < M.length; i++) Object.keys(M[i - 1]).forEach(function (k) { var a = M[i - 1][k]; if (a.v > 0) T.push({ reg: a.reg, cons: a.cons, brand: a.brand, a: a.v, b: Math.max(0, M[i][k] ? M[i][k].v : 0), bk: plBk(a.v), last: i === M.length - 1 }); });
    // 1) коефіцієнт розміру (сусідні розміри зливаються, якщо в групі замало пар)
    var S = PL_BK.map(function () { return { a: 0, b: 0, n: 0, rep: 0 }; }).concat([{ a: 0, b: 0, n: 0, rep: 0 }]);
    T.forEach(function (t) { var s = S[t.bk]; s.a += t.a; s.b += t.b; s.n++; if (t.b > 0) s.rep++; });
    var all = S.reduce(function (o, s) { return { a: o.a + s.a, b: o.b + s.b, n: o.n + s.n, rep: o.rep + s.rep }; }, { a: 0, b: 0, n: 0, rep: 0 });
    var mul = S.map(function (s, j) { var a = s.a, b = s.b, n = s.n, rep = s.rep, d = 1;
      while (n < 25 && d < S.length) { [j - d, j + d].forEach(function (x) { if (S[x]) { a += S[x].a; b += S[x].b; n += S[x].n; rep += S[x].rep; } }); d++; }
      return { m: a > 0 ? Math.max(0.3, Math.min(2, b / a)) : (all.a ? all.b / all.a : 1), p: n ? rep / n : 0 }; });
    // 2) поправка бренду
    var BE = {};
    T.forEach(function (t) { var e = BE[t.brand] || (BE[t.brand] = { act: 0, exp: 0, n: 0 }); e.act += t.b; e.exp += t.a * mul[t.bk].m; e.n++; });
    var adj = {};
    Object.keys(BE).forEach(function (k) { var e = BE[k], raw = e.exp > 0 ? e.act / e.exp : 1, w = e.n / (e.n + 60); adj[k] = Math.max(0.6, Math.min(1.4, 1 + (raw - 1) * w * 0.5)); });
    // 3) нові пари за останній рік (по бренду й регіону), згладжені до середньої частки нових
    var P = M[M.length - 2], L = M[M.length - 1], NB = {}, LB = {}, nTot = 0, lTot = 0;
    Object.keys(L).forEach(function (k) { var o = L[k]; if (o.v <= 0) return;
      var lb = LB[o.brand] || (LB[o.brand] = { v: 0, n: 0, reg: {} }); lb.v += o.v; lb.n++; lb.reg[o.reg] = (lb.reg[o.reg] || 0) + o.v; lTot += o.v;
      if (!P[k] || P[k].v <= 0) { var nb = NB[o.brand] || (NB[o.brand] = { v: 0, reg: {} }); nb.v += o.v; nb.reg[o.reg] = (nb.reg[o.reg] || 0) + o.v; nTot += o.v; } });
    var share = lTot ? nTot / lTot : 0, rows = [], newTot = 0;
    Object.keys(L).forEach(function (k) { var o = L[k]; if (o.v <= 0) return; var q = mul[plBk(o.v)];
      rows.push({ reg: o.reg, brand: o.brand, cons: o.cons, v: o.v * q.m * (adj[o.brand] || 1), p: q.p }); });
    Object.keys(LB).forEach(function (b) { var lb = LB[b], nb = NB[b] || { v: 0, reg: {} }, w = lb.n / (lb.n + 60), amt = w * nb.v + (1 - w) * lb.v * share;
      if (amt <= 0) return; newTot += amt;
      Object.keys(lb.reg).forEach(function (r) { var sh = 0.5 * (nb.v ? (nb.reg[r] || 0) / nb.v : lb.reg[r] / lb.v) + 0.5 * lb.reg[r] / lb.v;
        if (sh > 0) rows.push({ reg: r, brand: b, cons: PL_NEW, v: amt * sh, nw: true }); }); });
    return { name: String(Number(real[real.length - 1].name) + 1), fc: true, base: real[real.length - 1].name, first: real[0].name, pairs: M.length - 1,
      T: T, mul: mul, adj: adj, newTot: newTot, share: share, rows: rows };
  }
  // діапазон прогнозу для вибраних фільтрів: бутстреп по парах «споживач × бренд» (10-й і 90-й перцентилі)
  function planRange(Y, tot) {
    var T = Y.T.filter(function (t) { return (!PL.reg || t.reg === PL.reg) && (!PL.brand || t.brand === PL.brand) && (!PL.cons || t.cons === PL.cons); });
    if (T.length < 3) return null;
    var a0 = 0, b0 = 0; T.forEach(function (t) { a0 += t.a; b0 += t.b; }); if (!b0) return null;
    var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, R = [];
    for (var s = 0; s < 400; s++) { var a = 0, b = 0; for (var j = 0; j < T.length; j++) { var t = T[(rnd() * T.length) | 0]; a += t.a; b += t.b; } R.push(a ? b / a : 0); }
    R.sort(function (x, y) { return x - y; }); var c = b0 / a0;
    return { lo: tot * R[Math.floor(R.length * 0.1)] / c, hi: tot * R[Math.floor(R.length * 0.9)] / c };
  }
  function planYear(name) { return PL.years.filter(function (y) { return y.name === name; })[0] || null; }
  // skip — вимір, який не фільтруємо (щоб у його власному блоці було видно всі варіанти)
  function planRows(y, skip) {
    if (!y) return [];
    var q = PL.q.toLowerCase();
    return y.rows.filter(function (r) {
      if (skip !== 'reg' && PL.reg && r.reg !== PL.reg) return false;
      if (skip !== 'brand' && PL.brand && r.brand !== PL.brand) return false;
      if (skip !== 'cons' && PL.cons && r.cons !== PL.cons) return false;
      if (skip !== 'cons' && q && r.cons.toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function planBy(R, k) { var m = {}; R.forEach(function (r) { var o = m[r[k]] || (m[r[k]] = { k: r[k], v: 0, n: 0, cons: {}, brands: {}, reg: {} }); o.v += r.v; o.n++; o.cons[r.cons] = 1; o.brands[r.brand] = (o.brands[r.brand] || 0) + r.v; o.reg[r.reg] = (o.reg[r.reg] || 0) + r.v; }); return m; }
  function planSum(R) { return R.reduce(function (a, r) { return a + r.v; }, 0); }
  function planDelta(cur, prev) {
    if (prev == null) return '';
    if (!prev) return cur > 0 ? '<span class="pd up">нове</span>' : '';
    var d = cur / prev - 1;
    return '<span class="pd ' + (d >= 0 ? 'up' : 'dn') + '">' + (d >= 0 ? '+' : '−') + pct(Math.abs(d)) + '</span>';
  }
  function planView() {
    var h = '<div class="bar"><h1>План</h1>';
    if (PL.st === 'ok' && PL.years.length) h += '<span class="seg">' + PL.years.map(function (y) { return '<button data-ply="' + esc(y.name) + '" class="' + (y.name === PL.y ? 'on' : '') + '"' + (y.fc ? ' title="Прогноз за даними ' + esc(y.first) + '–' + esc(y.base) + '"' : '') + '>' + esc(y.name) + (y.fc ? ' · прогноз' : '') + '</button>'; }).join('') + '</span>';
    var pk = [['reg', 'Регіон', PL.reg && PL.reg.replace(' обл.', '')], ['brand', 'Бренд', PL.brand], ['cons', 'Споживач', PL.cons && cut(orgShort(PL.cons), 40)]].filter(function (p) { return p[2]; });
    h += pk.map(function (p) { return '<button class="f on" data-plx="' + p[0] + '" title="Прибрати фільтр">' + p[1] + ': <b>' + esc(p[2]) + '</b> ✕</button>'; }).join('') +
      '<span class="grow"></span><label class="search">' + ICON.find + '<input id="plq" placeholder="Кінцевий споживач…" value="' + esc(PL.q) + '" autocomplete="off"></label>' +
      '<button class="f" data-plr="1"' + (PL.busy ? ' disabled' : '') + '>' + (PL.busy ? 'Оновлюю…' : 'Оновити') + '</button></div>';
    if (PL.st !== 'ok') {
      planPull();
      var msg = PL.busy || !PL.st ? 'Завантажую План…' : PL.st === 'old' ? 'Скрипт на сервері ще старий: оновіть файл auth у Apps Script і зробіть нове розгортання.' : esc(PL.err || 'Не вдалося отримати План.');
      return h + '<section class="card nodata rise" style="height:220px">' + msg + '</section>';
    }
    if (!PL.years.length) return h + '<section class="card nodata rise" style="height:220px">У таблиці Плану не знайдено даних</section>';
    var yi = PL.years.map(function (y) { return y.name; }).indexOf(PL.y), Y = PL.years[yi], PY = yi > 0 ? PL.years[yi - 1] : null;
    var R = planRows(Y), PR = PY ? planRows(PY) : null, tot = planSum(R), ptot = PR ? planSum(PR) : null;
    if (Y.fc) h += '<div class="fcb"><span class="est">Прогноз</span><span>' + esc(Y.name) + ' — оцінка, а не факт. Модель навчена на тому, як реально змінювались закупівлі клієнтів ' + esc(Y.first) + '–' + esc(Y.base) + ': великі разові закупівлі рідко повторюються, дрібні клієнти частіше ростуть, частина клієнтів іде, а приходять нові (рядок «' + PL_NEW + '», ' + pct(Y.share) + ' обороту за рік). ' + (Y.pairs < 2 ? 'Модель бачить лише одну зміну рік→рік, тому діапазон широкий; з кожним новим роком у таблиці прогноз уточнюватиметься сам.' : 'Враховано ' + Y.pairs + ' зміни рік→рік.') + '</span></div>';
    var rng = Y.fc ? planRange(Y, tot) : null;
    var byC = planBy(R, 'cons'), byB = planBy(R, 'brand'), byR = planBy(R, 'reg');
    var nC = Object.keys(byC).length, nB = Object.keys(byB).length, nR = Object.keys(byR).length;
    h += '<section class="kpis">' +
      '<div class="card kpi main rise"><div class="k">Оборот з ПДВ · ' + esc(Y.name) + (Y.fc ? ' <span class="est">прогноз</span>' : '') + '</div><div class="v num">' + short(tot) + ' ₴</div><div class="d">' + (PY ? 'до ' + esc(PY.name) + ': ' + short(ptot) + ' ₴ ' + planDelta(tot, ptot) : money(tot)) + (rng ? '<br>імовірно (80%) від ' + short(rng.lo) + ' до ' + short(rng.hi) + ' ₴' : '') + '</div></div>' +
      '<div class="card kpi rise"><div class="k">Кінцевих споживачів</div><div class="v num">' + num(nC) + '</div><div class="d">' + (PR ? 'у ' + esc(PY.name) + ': ' + num(Object.keys(planBy(PR, 'cons')).length) : 'з оборотом за рік') + '</div></div>' +
      '<div class="card kpi rise"><div class="k">Брендів</div><div class="v num">' + num(nB) + '</div><div class="d">' + (nB ? 'найбільший: ' + esc(cut(Object.keys(byB).sort(function (a, b) { return byB[b].v - byB[a].v; })[0], 26)) : '') + '</div></div>' +
      '<div class="card kpi rise"><div class="k">Регіонів</div><div class="v num">' + num(nR) + '</div><div class="d">середньо на регіон ' + short(nR ? tot / nR : 0) + ' ₴</div></div></section>';
    // карта (без фільтра регіону) і бренди (без фільтра бренду)
    var RB = planRows(Y, 'brand'), PB = PY ? planBy(planRows(PY, 'brand'), 'brand') : null, B = planBy(RB, 'brand'), bk = Object.keys(B).sort(function (a, b) { return B[b].v - B[a].v; }), bmx = bk.length ? Math.max(1, B[bk[0]].v) : 1, btot = planSum(RB);
    h += '<section class="grid fg"><div class="card ch rise"><h3>Регіони<span class="r">' + (PL.reg ? 'клік по області — уся Україна' : 'клік по області — фільтр') + '</span></h3><div class="hint">Насиченість кольору = оборот' + (PL.brand || PL.cons ? ' за вибраним брендом / споживачем' : '') + '</div><div class="mapw plmap" id="plmap"><div class="legend">менше<i style="background:var(--q1)"></i><i style="background:var(--q2)"></i><i style="background:var(--q3)"></i><i style="background:var(--q4)"></i><i style="background:var(--q5)"></i><i style="background:var(--q6)"></i>більше</div></div></div>' +
      '<div class="card ch rise"><h3>Бренди<span class="r">клік — фільтр</span></h3><div class="hint">Оборот за брендом' + (PY ? ' · зміна до ' + esc(PY.name) : '') + '</div><div class="plb">' +
      (bk.length ? bk.map(function (k) { var o = B[k], on = PL.brand === k;
        return '<button class="plbr' + (on ? ' on' : '') + (PL.brand && !on ? ' dim' : '') + '" data-plb="' + esc(k) + '"><span class="n">' + esc(k) + '<small>' + num(Object.keys(o.cons).length) + ' ' + plural(Object.keys(o.cons).length, 'споживач', 'споживачі', 'споживачів') + ' · ' + pct(btot ? o.v / btot : 0, 1) + '</small></span><b class="num">' + short(o.v) + ' ₴' + (PB ? planDelta(o.v, PB[k] ? PB[k].v : 0) : '') + '</b><span class="bar"><i style="width:' + Math.max(1, o.v / bmx * 100).toFixed(1) + '%"></i></span></button>';
      }).join('') : '<div class="nodata">Немає даних</div>') + '</div></div></section>';
    // споживачі (усі фільтри, крім самого споживача)
    var RC = planRows(Y, 'cons'), C = planBy(RC, 'cons'), PC = PY ? planBy(planRows(PY, 'cons'), 'cons') : null, ctot = planSum(RC);
    var q = PL.q.toLowerCase(), ck = Object.keys(C).filter(function (k) { return !q || k.toLowerCase().indexOf(q) >= 0; });
    var PP = {}; if (Y.fc) RC.forEach(function (r) { if (r.p == null) return; var o = PP[r.cons] || (PP[r.cons] = { v: 0, p: 0 }), w = r.v > 0 ? r.v : 0; o.v += w; o.p += w * r.p; });
    var srt = PL.sort;
    ck.sort(function (a, b) { if (srt === 'name') return a.localeCompare(b, 'uk'); if (srt === 'd' && PC) { var da = C[a].v - (PC[a] ? PC[a].v : 0), db = C[b].v - (PC[b] ? PC[b].v : 0); return db - da; } return C[b].v - C[a].v; });
    // ті, хто купував торік, а цього року — ні (лише без пошуку за назвою споживача)
    var lost = PC && !PL.cons && !Y.fc ? Object.keys(PC).filter(function (k) { return !C[k] && PC[k].v > 0 && (!q || k.toLowerCase().indexOf(q) >= 0); }).sort(function (a, b) { return PC[b].v - PC[a].v; }) : [];
    var size = 50, pages = Math.max(1, Math.ceil(ck.length / size)); PL.page = Math.min(PL.page, pages - 1);
    var sb = function (k, n) { return '<button data-pls="' + k + '" class="' + (srt === k ? 'on' : '') + '">' + n + '</button>'; };
    h += '<section class="card tbl rise" style="margin-top:12px"><div class="pager" style="border-bottom:1px solid var(--line)"><span><b>Кінцеві споживачі</b> · ' + num(ck.length) + (q ? ' за пошуком' : '') + ' · ' + short(ctot) + ' ₴</span><span class="grow"></span><span class="seg">' + sb('sum', 'за оборотом') + (PC ? sb('d', 'за зростанням') : '') + sb('name', 'за назвою') + '</span></div>' +
      (ck.length ? '<div style="overflow:auto"><table class="pltbl"><thead><tr><th>#</th><th>Споживач</th><th>Регіон</th><th>Бренди</th><th style="text-align:right">Оборот ' + esc(Y.name) + '</th><th style="text-align:right">Частка</th>' + (Y.fc ? '<th style="text-align:right" title="Як часто такі самі за розміром клієнти купували знову наступного року">Шанс повтору</th>' : '') + (PC ? '<th style="text-align:right">' + esc(PY.name) + '</th><th style="text-align:right">Зміна</th>' : '') + '</tr></thead><tbody>' +
        ck.slice(PL.page * size, PL.page * size + size).map(function (k, i) {
          var o = C[k], bs = Object.keys(o.brands).sort(function (a, b) { return o.brands[b] - o.brands[a]; }), rg = Object.keys(o.reg).sort(function (a, b) { return o.reg[b] - o.reg[a]; }), pv = PC ? (PC[k] ? PC[k].v : 0) : null;
          return '<tr class="' + (PL.cons === k ? 'on' : '') + (k === PL_NEW ? ' nw' : '') + '" data-plc="' + esc(k) + '"><td class="faint num">' + (PL.page * size + i + 1) + '</td><td class="w"><b>' + esc(cut(k, 110)) + '</b></td><td class="sm">' + (k === PL_NEW && rg.length > 3 ? rg.length + ' регіонів · див. карту' : esc(rg.map(function (r) { return r.replace(' обл.', ''); }).join(', '))) + '</td>' +
            '<td class="sm">' + esc(bs.slice(0, 3).join(', ')) + (bs.length > 3 ? ' <span class="faint">+' + (bs.length - 3) + '</span>' : '') + '</td><td class="n num"><b>' + money(o.v) + '</b></td><td class="n num faint">' + pct(ctot ? o.v / ctot : 0, 1) + '</td>' +
            (Y.fc ? '<td class="n num faint">' + (k === PL_NEW ? '—' : pct(PP[k] && PP[k].v ? PP[k].p / PP[k].v : 0)) + '</td>' : '') +
            (PC ? '<td class="n num faint">' + (pv ? money(pv) : '—') + '</td><td class="n num">' + planDelta(o.v, pv) + '</td>' : '') + '</tr>';
        }).join('') + '</tbody></table></div>' + (pages > 1 ? '<div class="pager"><span>Сторінка ' + (PL.page + 1) + ' з ' + pages + '</span><span class="grow"></span><button class="f" data-plp="-1"' + (PL.page ? '' : ' disabled') + '>← Назад</button><button class="f" data-plp="1"' + (PL.page < pages - 1 ? '' : ' disabled') + '>Далі →</button></div>' : '')
        : '<div class="nodata" style="height:140px">Нікого не знайдено</div>') + '</section>';
    if (lost.length) h += '<section class="card tbl rise" style="margin-top:12px"><div class="pager" style="border-bottom:1px solid var(--line)"><span><b>Купували в ' + esc(PY.name) + ', а в ' + esc(Y.name) + ' — ні</b> · ' + num(lost.length) + ' · ' + short(lost.reduce(function (a, k) { return a + PC[k].v; }, 0)) + ' ₴ торішнього обороту</span></div><div style="overflow:auto"><table class="pltbl"><tbody>' +
      lost.slice(0, 30).map(function (k) { var o = PC[k], bs = Object.keys(o.brands).sort(function (a, b) { return o.brands[b] - o.brands[a]; });
        return '<tr><td class="w"><b>' + esc(cut(k, 110)) + '</b></td><td class="sm">' + esc(Object.keys(o.reg).join(', ').replace(/ обл\./g, '')) + '</td><td class="sm">' + esc(bs.slice(0, 3).join(', ')) + '</td><td class="n num">' + money(o.v) + '</td></tr>'; }).join('') +
      '</tbody></table></div>' + (lost.length > 30 ? '<p class="note">Показано 30 найбільших з ' + num(lost.length) + '.</p>' : '') + '</section>';
    h += '<p class="method">Дані — звіт продажів із Google-таблиці (кожен аркуш — рік). Використовуються лише регіон, бренд, кінцевий споживач і сума обороту з ПДВ. Зміна рахується до попереднього аркуша-року за тими самими фільтрами. Ці дані на пристрої не зберігаються, бачать їх лише адміністратори та люди, яким це дозволено в скрипті.</p>';
    return h;
  }
  var PLMAP = {
    val: function (v) { return Math.max(0, v.sum); },
    lab: function (v) { return short(v.sum); },
    tip: function (v) { return '<span>' + money(v.sum) + '</span><span class="m">' + num(v.n) + ' ' + plural(v.n, 'споживач', 'споживачі', 'споживачів') + '</span>'; },
    click: function (name) { PL.reg = PL.reg === name ? '' : name; PL.page = 0; render(); }
  };
  function planDraw() {
    var host = document.getElementById('plmap'); if (!host || PL.st !== 'ok') return;
    var Y = planYear(PL.y), R = planRows(Y, 'reg'), vals = {};
    R.forEach(function (r) { var id = REG_ID[r.reg]; if (!id) return; var o = vals[id] || (vals[id] = { sum: 0, n: 0, c: {} }); o.sum += r.v; if (!o.c[r.cons]) { o.c[r.cons] = 1; o.n++; } });
    mountMap(host, PLMAP).update(vals, PL.reg);
  }

  // ---------- Проєкти (таблиця тендерних проєктів; лише адміністратори; дані лише в пам'яті сторінки) ----------
  var PJ = { st: '', sh: [], R: [], err: '', busy: false, t: 0, y: '', kind: '', mgr: '', reg: '', brand: '', stage: '', q: '', type: '', pt: '', blk: '', cl: '', wst: [], wsort: { k: '', d: 1 }, wmode: '', wm: '', wc: '', pzk: '', msk: '', open: '', all: false, ex: {}, np: [] };
  var PJ_ST = [['work', 'Пропрацювання', '#E08A1E'], ['bid', 'Підготовка й торги', '#7A5AF8'], ['ship', 'Виграно — вантажити', '#2E90FA'], ['done', 'Реалізовано', '#2E9E6B'], ['move', 'Перенесено', '#98A2B3'], ['lost', 'Втрачено / скасовано', '#D92D20']];
  var PJ_SN = {}; PJ_ST.forEach(function (s) { PJ_SN[s[0]] = s; });
  function pjStage(s) {
    s = String(s || '').toLowerCase();
    if (!s.trim() || /об.єднано/.test(s)) return '';
    if (/відмін|не відбув|не дійшов/.test(s)) return 'lost';
    if (/перенесен|не планується|переоголош/.test(s)) return 'move';
    if (/повністю відвантаж|реалізовано/.test(s)) return 'done';
    if (/можна вантажити|частково відвантаж/.test(s)) return 'ship';
    if (/кваліфікац|наша участь|підготовк|підписання договору/.test(s)) return 'bid';   // статуси 4–5: підготовка до тендеру, кваліфікація, договір (у партнерів — «Підготовка тендеру», «Наша участь»)
    if (/^\s*[123](\.\d+)?\.?\s/.test(s)) return 'work';   // статуси 1–3: запланований, розробка ТЗ, бронь, МТВ, очікування
    return 'work';
  }
  function pjNum(s) { s = String(s == null ? '' : s).replace(/[\s ]/g, '').replace(',', '.'); var v = parseFloat(s); return /^-?\d/.test(s) && isFinite(v) ? v : null; }
  function pjDate(s) { var m = String(s || '').match(/(\d{1,2})\.(\d{1,2})\.(\d{2,4})/); if (!m) return null; var y = +m[3]; if (y < 100) y += 2000; var d = new Date(y, +m[2] - 1, +m[1]).getTime(); return isNaN(d) ? null : d; }
  function pjReg(s) {
    s = String(s || '').toLowerCase().replace(/[’'`]/g, '').trim(); if (!s) return '';
    if (/^м\.?\s*київ|^київ$/.test(s)) return 'м. Київ';
    var k = s.slice(0, 5); return Object.keys(REG_ID).filter(function (r) { return r.toLowerCase().replace(/[’'`]/g, '').slice(0, 5) === k && r !== 'м. Київ'; })[0] || '';
  }
  function pjBG(s, base) {
    s = String(s || '').trim(); if (!s) return { k: '', v: 0 };
    if (/#ref|#n\/a|#value|#div|#name|#error/i.test(s)) return { k: 'err', v: 0 };
    if (/без покриття/i.test(s)) return { k: 'none', v: 0 };
    if (/рахун/i.test(s)) return { k: 'cash', v: 0 };
    var m = s.match(/(\d+(?:[.,]\d+)?)\s*%/); if (m) return { k: 'pct', v: base * parseFloat(m[1].replace(',', '.')) / 100 };
    m = s.match(/\d[\d\s ]*(?:[.,]\d+)?/); if (m) { var v = pjNum(m[0]); if (v > 0) return { k: 'sum', v: v }; }
    return { k: 'err', v: 0 };
  }
  function pjType(r) { return r.kind === 'partner' ? 'Через партнера' : r.type || 'Не вказано'; }
  function pjDocP(r) { return r.kind === 'direct' && (r.sg === 'done' || r.sg === 'ship') && (!/^так/i.test(r.docC) || (r.sg === 'done' && !/^так/i.test(r.docN))); }
  // оплати в таблиці почали вести не з першого року: роки, де оплат майже немає, не вважаємо боргом
  function pjPay() {
    var o = {}; PJ.R.forEach(function (r) { if (r.ship > 1) { var k = r.kind + '|' + r.y, x = o[k] || (o[k] = [0, 0]); x[0]++; if (r.paid > 0) x[1]++; } });
    PJ.np = Object.keys(o).filter(function (k) { return o[k][0] >= 3 && o[k][1] / o[k][0] < 0.5; });
    // партнер: колонка «Партнер»; до 2025 року вона порожня — тоді беремо першого «Учасника». Назви зводимо без форми власності й регістру
    var nm = {};
    PJ.R.forEach(function (r) {
      var raw = r.kind === 'partner' ? (r.pt || String(r.pa || '').split(/[\/\n;]/)[0]).replace(/\s+/g, ' ').trim() : '';
      r.ptk = raw ? raw.toLowerCase().replace(/[«»"'`′’ʼ.,]/g, ' ').split(/\s+/).filter(function (w) { return w && !/^(тов|тзов|фоп|пп|нвп|тд|ооо|приватне|підприємство|товариство)$/.test(w); }).join(' ') : '';
      r.ptOld = !r.pt && !!raw;
      if (r.ptk) { var x = nm[r.ptk] || (nm[r.ptk] = {}); x[raw] = (x[raw] || 0) + 1; }
    });
    PJ.ptn = {}; Object.keys(nm).forEach(function (k) { PJ.ptn[k] = Object.keys(nm[k]).sort(function (a, b) { return nm[k][b] - nm[k][a]; })[0]; });
    PJ.R.forEach(function (r) { r.np = PJ.np.indexOf(r.kind + '|' + r.y) >= 0; if (r.np) r.debt = 0; });
    // спільні записи «Прізвище1 Н./Прізвище2 І.» — проєкт рахується кожному з менеджерів
    var SPL = /\s*(?:[\/,;+&]|\s(?:і|та)\s|-(?=[А-ЯІЇЄҐ]))\s*/, sur = function (x) { return String(x).toLowerCase().replace(/[’ʼ`]/g, "'").trim().split(/[\s.]+/)[0]; }, cnt = {};
    PJ.R.forEach(function (r) { if (r.mgr !== '—' && r.mgr.split(SPL).length === 1) { var k = sur(r.mgr), x = cnt[k] || (cnt[k] = {}); x[r.mgr] = (x[r.mgr] || 0) + 1; } });
    var canon = {}; Object.keys(cnt).forEach(function (k) { canon[k] = Object.keys(cnt[k]).sort(function (a, b) { return cnt[k][b] - cnt[k][a]; })[0]; });
    PJ.R.forEach(function (r) { var ps = r.mgr.split(SPL).map(function (x) { return x.trim(); }).filter(Boolean);
      r.mgrs = ps.length > 1 ? ps.map(function (x) { return canon[sur(x)] || x; }).filter(function (x, i, a) { return a.indexOf(x) === i; }) : [r.mgr]; });
  }
  // «актуально»: проєкти цього й минулого року або з датою (договір, поставка, відвантаження), що ще не минула
  function pjFresh(r) { var cy = new Date().getFullYear(), lim = Date.now() - 30 * DAY; return !/^20\d\d$/.test(r.y) || +r.y >= cy - 1 || [r.cTo, r.dTo, r.od].some(function (t) { return t && t >= lim; }); }
  function pjOwe(r) { return r.debt > 0 || (r.sg === 'ship' && r.to > 1); }
  var PJ_BLK = {
    work: ['На пропрацюванні', function (r) { return r.sg === 'work'; }],   // лише статуси 1–3; 4 і далі — у «Реалізовано»
    late: ['Строк подання минув', function (r) { return (r.sg === 'work' || r.sg === 'bid') && r.dl && r.dl < Date.now(); }],
    won: ['Реалізовано й виграно', function (r) { return r.sg === 'done' || r.sg === 'ship'; }],
    conv: ['Завершені: виграні + втрачені', function (r) { return r.sg === 'done' || r.sg === 'ship' || r.sg === 'lost'; }],
    cash: ['Гроші, які мають зайти', function (r) { return pjOwe(r) && pjFresh(r); }],
    old: ['Старі незакриті проєкти', function (r) { return pjOwe(r) && !pjFresh(r); }],
    debt: ['Відвантажено, не оплачено', function (r) { return r.debt > 0 && pjFresh(r); }],
    to: ['Виграно, ще відвантажити', function (r) { return r.sg === 'ship' && r.to > 1 && pjFresh(r); }],
    bg: ['З банківською гарантією', function (r) { return !!r.bgK; }],
    i20: ['Намір +20% без ДУ', function (r) { return r.i20 && !r.d20; }],
    doc: ['Немає документів', pjDocP],
    move: ['Перенесено', function (r) { return r.sg === 'move'; }],
    lost: ['Втрачено', function (r) { return r.sg === 'lost'; }]
  };
  function pjNorm(sh) {
    var H = sh.head.map(function (h) { return String(h || '').replace(/\s+/g, ' ').trim(); });
    var c = function (re) { for (var i = 0; i < H.length; i++) if (re.test(H[i])) return i; return -1; };
    var g = function (r, i) { return i >= 0 ? String(r[i] == null ? '' : r[i]).trim() : ''; };
    var D1 = sh.kind === 'direct';
    var ix = { id: c(/^(проект|№ проекту)/i), y: c(/^рік/i), reg: c(/^регіон/i), cl: c(/^клієнт/i), edr: c(/єдрпоу/i), mgr: c(/менеджер$/i), br: c(/^товар/i), kp: c(/^сума кп/i),
      dl: c(/^кінцевий строк/i), cTo: c(/договір діє/i), dTo: c(/^поставка до/i), ext: c(/^подовження/i), acc: D1 ? c(/^акцептована/i) : c(/^вартість товара/i),
      ship: D1 ? c(/відвантажено по бас \(факт/i) : c(/^відвантажено, грн/i), paid: D1 ? c(/^сума оплати бас/i) : c(/^сума оплати/i), paid2: D1 ? -1 : c(/^сплачено бас/i),
      to: D1 ? c(/^довантажити \(товар/i) : c(/^довантажити/i), link: c(/^посилання/i), type: c(/^тип процедури/i), st: c(/^поточний статус/i),
      n1: D1 ? c(/^коментарі менеджера/i) : c(/^коментарі менеджерів/i), n2: D1 ? c(/^комментарі та наші/i) : c(/^коментар$/i),
      i20: c(/намір про 20/i), d20: c(/дата підписання ду 20/i), s20: c(/^сума 20/i), docC: c(/екземляру договору/i), docN: c(/екземляру накладних/i), mv: c(/перенесено на наступний/i),
      bud: c(/^бюджет/i), pt: c(/^партнер/i), pa: c(/^учасник/i), mtv: c(/мтв/i), bg: c(/^бг$/i), od: c(/^орієнтовна дата відвантаж/i), cd: c(/^дата договору/i), pd: c(/(термін|строк|дата)\s+оплат|оплатити до|відтермін/i) };
    return sh.rows.map(function (r) {
      var st = g(r, ix.st), sg = pjStage(st); if (!sg) return null;
      if (sh.kind === 'partner' && /наша участь/i.test(st)) return null;   // партнерські «Наша участь» не враховуємо ніде
      var kp = pjNum(g(r, ix.kp)) || 0, acc = pjNum(g(r, ix.acc)) || 0, ship = pjNum(g(r, ix.ship)) || 0, paid = Math.max(pjNum(g(r, ix.paid)) || 0, pjNum(g(r, ix.paid2)) || 0), to = pjNum(g(r, ix.to));
      if (to == null || to < 0) to = sg === 'ship' && acc ? Math.max(0, acc - ship) : 0;
      var note = [g(r, ix.n1), g(r, ix.n2)].filter(Boolean).join(' · ');
      var brands = g(r, ix.br).split(/[\/,;+]| і /).map(function (b) { return b.trim(); }).filter(Boolean);
      var reg = pjReg(g(r, ix.reg)), bgT = g(r, ix.bg), bg = pjBG(bgT, acc || kp);
      return { kind: sh.kind, id: g(r, ix.id), y: g(r, ix.y) || (String(g(r, ix.id)).match(/-(\d{2})$/) ? '20' + RegExp.$1 : ''), reg: reg, reg0: g(r, ix.reg), cl: g(r, ix.cl), edr: g(r, ix.edr), mgr: g(r, ix.mgr) || '—',
        brands: brands.length ? brands : ['Без бренду'], br: g(r, ix.br), type: g(r, ix.type), st: st, sg: sg, kp: kp, acc: acc, ship: ship, paid: paid, to: sg === 'ship' ? to : 0,
        v: (sg === 'done' || sg === 'ship') && acc ? acc : kp, debt: (sg === 'done' || sg === 'ship') && ship - paid > 1 ? ship - paid : 0,
        dl: pjDate(g(r, ix.dl)), cTo: pjDate(g(r, ix.ext)) || pjDate(g(r, ix.cTo)), dTo: pjDate(g(r, ix.dTo)), link: (g(r, ix.link).match(/https?:\/\/\S+/) || [''])[0],
        note: note, wip: /про?п?рацю/i.test(note), i20: /^так/i.test(g(r, ix.i20)), d20: g(r, ix.d20), s20: pjNum(g(r, ix.s20)) || 0,
        docC: g(r, ix.docC), docN: g(r, ix.docN), bud: g(r, ix.bud), pt: g(r, ix.pt), pa: g(r, ix.pa), mtv: g(r, ix.mtv), bgT: bgT, bgK: bg.k, bg: bg.v, od: pjDate(g(r, ix.od)), cd: pjDate(g(r, ix.cd)), pd: pjDate(g(r, ix.pd)), tid: pjTidOf(g(r, ix.link)) };
    }).filter(Boolean);
  }
  function pjPull(force) {
    var u = gsUrl(); if (!u || PJ.busy) return;
    if (!force && PJ.st === 'ok' && Date.now() - PJ.t < 10 * 60000) return;
    PJ.busy = true; PJ.err = ''; if (UI.view === 'proj') render();
    F.authReady().then(function () { return F.fetch(u + '?action=projects&limit=1' + F.authQ(), { redirect: 'follow', cache: 'no-store' }); }).then(gsJson).then(function (j) {
      PJ.busy = false;
      if (!j || j.app !== 'medtender') throw new Error('x');
      if (j.error) { PJ.st = /^AUTH_/.test(j.error) ? 'err' : 'no'; PJ.err = j.message || j.error; }
      else if (j.action !== 'projects') PJ.st = 'old';
      else {
        PJ.st = 'ok'; PJ.t = Date.now(); PJ.sh = j.sheets || [];
        PJ.R = [].concat.apply([], PJ.sh.map(pjNorm)); pjPay();
        var ys = pjYears(); if (!PJ.y || (PJ.y !== 'all' && ys.indexOf(PJ.y) < 0)) PJ.y = ys.indexOf(String(new Date().getFullYear())) >= 0 ? String(new Date().getFullYear()) : ys[ys.length - 1] || 'all';
      }
      if (UI.view === 'proj' || UI.view === 'my') render();
    }).catch(function () { PJ.busy = false; if (PJ.st !== 'ok') PJ.st = 'err'; PJ.err = 'Не вдалося отримати проєкти. Перевірте інтернет і спробуйте ще раз.'; if (UI.view === 'proj' || UI.view === 'my') render(); });
  }
  function pjYears() { var o = {}; PJ.R.forEach(function (r) { if (/^20\d\d$/.test(r.y)) o[r.y] = 1; }); return Object.keys(o).sort(); }
  // skip — який фільтр не застосовувати (для блоку, що сам цим фільтром керує)
  function pjRows(skip) {
    var q = PJ.q.toLowerCase(), CY = String(new Date().getFullYear()), sk = {}; String(skip || '').split(',').forEach(function (k) { sk[k] = 1; });
    var bf = PJ.blk && PJ_BLK[PJ.blk] ? PJ_BLK[PJ.blk][1] : null;
    return PJ.R.filter(function (r) {
      if (!sk.y && PJ.y !== 'all' && r.y !== PJ.y && !(PJ.y === CY && (r.sg === 'work' || r.sg === 'bid') && r.y && r.y < CY)) return false;   // відкрите пропрацювання з минулих років видно в поточному році
      if (!sk.cl && PJ.cl && pjClKey(r) !== PJ.cl) return false;
      if (PJ.kind && r.kind !== PJ.kind) return false;
      if (!sk.mgr && PJ.mgr && r.mgrs.indexOf(PJ.mgr) < 0) return false;
      if (!sk.reg && PJ.reg && r.reg !== PJ.reg) return false;
      if (!sk.brand && PJ.brand && r.brands.indexOf(PJ.brand) < 0) return false;
      if (!sk.stage && PJ.stage && r.sg !== PJ.stage) return false;
      if (!sk.type && PJ.type && pjType(r) !== PJ.type) return false;
      if (!sk.pt && PJ.pt && r.ptk !== PJ.pt) return false;
      if (!sk.blk && bf && !bf(r)) return false;
      if (q && (r.cl + ' ' + r.id + ' ' + r.br + ' ' + r.note + ' ' + r.pt + ' ' + r.pa).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function pjSum(R, f) { return R.reduce(function (a, r) { return a + (f ? f(r) : r.v); }, 0); }
  function pjConv(R) { var w = R.filter(function (r) { return r.sg === 'done' || r.sg === 'ship'; }), l = R.filter(function (r) { return r.sg === 'lost'; }); return { w: w.length, l: l.length, p: w.length + l.length ? w.length / (w.length + l.length) : null, ws: pjSum(w), ls: pjSum(l) }; }
  function pjDays(t) { return t == null ? null : Math.round((t - new Date(new Date().toDateString()).getTime()) / DAY); }
  function pjWhen(t, pastTxt) { var d = pjDays(t); if (d == null) return '<span class="faint">—</span>'; return '<span class="' + (d < 0 ? 'late' : d <= 14 ? 'soon' : 'faint') + '">' + dfull(t) + '<br><small>' + (d < 0 ? (pastTxt || 'минуло') + ' ' + -d + ' дн. тому' : d === 0 ? 'сьогодні' : 'через ' + d + ' дн.') + '</small></span>'; }
  function pjBadge(sg) { var s = PJ_SN[sg]; return '<span class="pjst" style="--c:' + s[2] + '">' + esc(s[1]) + '</span>'; }
  function pjRowsHtml(L, cols, lim) {
    return L.slice(0, lim || 1e9).map(function (r) {
      var key = r.kind + ':' + r.id + ':' + r.cl, on = PJ.open === key;
      var h = '<tr class="' + (on ? 'on' : '') + '" data-pjo="' + esc(key) + '">' + cols.map(function (c) { return '<td' + (c[2] ? ' class="' + c[2] + '"' : '') + '>' + c[1](r) + '</td>'; }).join('') + '</tr>';
      if (on) h += '<tr class="pjd"><td colspan="' + cols.length + '"><div class="pjdg">' +
        [['Проєкт', r.id + ' · ' + (r.kind === 'direct' ? 'прямий' : 'партнерський') + (r.type ? ' · ' + r.type : '')], ['Статус', r.st], ['Клієнт', r.cl + (r.edr ? ' (' + r.edr + ')' : '')], ['Регіон', r.reg0], ['Менеджер', r.mgr], ['Товар', r.br],
          r.pt ? ['Партнер / учасник', r.pt + (r.pa ? ' / ' + r.pa : '')] : null, ['Сума КП', r.kp ? money(r.kp) : '—'], r.acc ? ['Акцептована вартість', money(r.acc)] : null, r.cd ? ['Дата підписання договору', dfull(r.cd)] : null, r.ship ? ['Відвантажено', money(r.ship)] : null, r.paid ? ['Оплачено', money(r.paid)] : null,
          r.to ? ['Довантажити', money(r.to)] : null, r.dl ? ['Строк подання', dfull(r.dl)] : null, r.cTo ? ['Договір діє до', dfull(r.cTo)] : null, r.dTo ? ['Поставка до', dfull(r.dTo)] : null, r.bud ? ['Бюджет', r.bud] : null, r.bgT ? ['БГ', r.bgT + (r.bgK === 'pct' && r.bg ? ' ≈ ' + money(r.bg) : '')] : null, r.np && r.ship ? ['Оплата', 'за цей рік оплати в таблиці не ведуться'] : null,
          r.i20 ? ['Намір про 20%', 'так' + (r.d20 ? ' · ДУ: ' + r.d20 : ' · ДУ ще немає') + (r.s20 ? ' · ' + money(r.s20) : '')] : null, r.note ? ['Коментарі', r.note] : null].filter(Boolean)
          .map(function (p) { return '<div><span class="faint">' + esc(p[0]) + '</span><b>' + esc(p[1]) + '</b></div>'; }).join('') +
        (r.link ? '<div><span class="faint">ProZorro</span><a href="' + esc(r.link) + '" target="_blank" rel="noopener">відкрити тендер ↗</a></div>' : '') + '</div></td></tr>';
      return h;
    }).join('');
  }
  // компактний блок: на сторінці — коротко (.pjmini), у вікні (кнопка ↗) — повністю (.pjfull)
  function pjBox(o) {
    var fl = o.blk ? '<button class="pjflt' + (PJ.blk === o.blk ? ' on' : '') + '" data-pjl="' + o.blk + '" title="Залишити на всій сторінці (у картках і всіх блоках) лише проєкти цього блоку">' + (PJ.blk === o.blk ? 'Лише ці ✕' : 'Лише ці') + '</button>' : '';
    if (o.xl) fl = pjXlBtn(o.xl) + fl;
    return '<section class="card ch tbl pjc rise ' + (o.cls || '') + (o.blk && PJ.blk === o.blk ? ' pjon' : '') + '">' +
      '<h3' + (o.key ? ' data-t="' + esc(o.key) + '"' : '') + '>' + o.title + '<span class="r">' + (o.right || '') + fl + '</span></h3>' +
      '<div class="pjbody"><div class="pjmini">' + o.mini + (o.more ? '<div class="pjmore"><button class="f" data-act="cbig">' + o.more + ' ↗</button></div>' : '') + '</div><div class="pjfull">' + (o.full == null ? o.mini : o.full) + '</div></div></section>';
  }
  function pjTable(L, cols, lim, head) {
    if (!L.length) return '';
    return '<div class="pjtw"><table class="pltbl pjt">' + (head === false ? '' : '<thead><tr>' + cols.map(function (c) { var on = c[3] && PJ.wsort.k === c[3];
        return '<th' + (/n/.test(c[2]) ? ' style="text-align:right"' : '') + '>' + (c[3] ? '<button class="pjsrt' + (on ? ' on' : '') + '" data-pjsort="' + c[3] + '" title="Упорядкувати">' + c[0] + '<i>' + (on ? (PJ.wsort.d > 0 ? '▲' : '▼') : '↕') + '</i></button>' : c[0]) + '</th>'; }).join('') + '</tr></thead>') +
      '<tbody>' + pjRowsHtml(L, cols, lim) + '</tbody></table></div>';
  }
  function pjNone(t) { return '<div class="nodata" style="height:80px">' + t + '</div>'; }
  // ======== Проєкти × ProZorro: звірка статусів, пропущені тендери, «що горить», Excel ========
  var PJX = {};   // вивантаження в Excel: work (пропрацювання / реалізовано), cash, pz, miss
  // ---------- Прозоро-маркет (таблиця товарів на Прозоро-маркеті й ціни, за якими вони там продавались; дані лише в пам'яті сторінки) ----------
  // Аркуш з колонками «Артикул» і «Посилання…» — група товарів. Ціни — позиції переможних пропозицій у «Запитах ціни» (збирає pmarket.gs).
  var PMK = { st: '', busy: false, err: '', t: 0, G: [], A: {}, alias: {}, sales: [], salesN: 0, scan: null, q: '', og: -1, f: '', sub: '', gq: '', open: '', find: {}, scanBusy: false };
  var PMK_F = [['', 'Усі'], ['on', 'Додано на маркет'], ['off', 'Не додано'], ['prof', 'З профілем'], ['noprof', 'Без профілю'], ['noname', 'Без назви'], ['err', 'З помилками'], ['sold', 'Продавались'], ['unsold', 'Додано, не продавались']];
  // розбір таблиці, зіставлення продажів і ціни — спільні з версією для телефона (pm.js)
  var PM = window.MTPM, pmkKey = PM.key, pmkNm = PM.nm, pmkUrl = PM.url, pmkPrice = PM.price, pmkMoney = PM.money, pmkRange = PM.range;
  function pmkBuild(j) { var M = PM.build(j); PMK.G = M.G; PMK.A = M.A; PMK.alias = M.alias; PMK.sales = M.sales; PMK.salesN = M.salesN; PMK.scan = M.scan; }
  function pmkPull(force) {
    var u = gsUrl(); if (!u || PMK.busy) return;
    if (!force && PMK.st === 'ok' && Date.now() - PMK.t < 10 * 60000) return;
    PMK.busy = true; PMK.err = ''; if (UI.view === 'pmk') render();
    F.authReady().then(function () { return F.fetch(u + '?action=pmarket&limit=1' + F.authQ(), { redirect: 'follow', cache: 'no-store' }); }).then(gsJson).then(function (j) {
      PMK.busy = false;
      if (!j || j.app !== 'medtender') throw new Error('x');
      if (j.error) { PMK.st = /^AUTH_/.test(j.error) ? 'err' : 'no'; PMK.err = j.message || j.error; PMK.code = j.error; }
      else if (j.action !== 'pmarket') PMK.st = 'old';
      else { PMK.st = 'ok'; PMK.t = Date.now(); pmkBuild(j); }
      if (UI.view === 'pmk') render();
    }).catch(function () { PMK.busy = false; if (PMK.st !== 'ok') PMK.st = 'err'; PMK.err = 'Не вдалося отримати дані Прозоро-маркету. Перевірте інтернет і спробуйте ще раз.'; if (UI.view === 'pmk') render(); });
  }
  // артикула немає в таблиці — шукаємо в повному списку товарів Prozorro Market (аркуш на сервері)
  function pmkRemote(q) {
    var u = gsUrl(), k = pmkKey(q); if (!u || PMK.find[k]) return;
    PMK.find[k] = { st: 'busy' };
    F.authReady().then(function () { return F.fetch(u + '?action=pmFind&limit=1&q=' + encodeURIComponent(q) + F.authQ(), { redirect: 'follow', cache: 'no-store' }); }).then(gsJson).then(function (j) {
      PMK.find[k] = j && j.action === 'pmFind' ? { st: 'ok', found: j.found || [] } : { st: 'err', msg: (j && j.message) || '' };
      if (UI.view === 'pmk') render();
    }).catch(function () { PMK.find[k] = { st: 'err' }; if (UI.view === 'pmk') render(); });
  }
  function pmkScanNow() {
    var u = gsUrl(); if (!u || PMK.scanBusy) return;
    PMK.scanBusy = true; render();
    F.authReady().then(function () { return F.fetch(u + '?action=pmScan&limit=1' + F.authQ(), { redirect: 'follow', cache: 'no-store' }); }).then(gsJson).then(function (j) {
      PMK.scanBusy = false;
      var r = j && j.res;
      if (j && j.error) toast(j.message || j.error);
      else if (r && r.busy) toast('Збір цін уже йде (запуск за розкладом). Спробуйте за кілька хвилин');
      else if (r) toast('Перевірено тендерів: ' + r.fetched + ', нових рядків з цінами: ' + r.lines + (r.wait ? ' · у черзі ще ' + r.wait : '') + (r.note ? ' · ' + r.note : ''));
      pmkPull(true);
    }).catch(function () { PMK.scanBusy = false; toast('Сервер не відповів. Збір цін може тривати довше — оновіть сторінку за кілька хвилин'); render(); });
  }
  function pmkMiss(t) { return '<span class="pmk-miss">' + t + '</span>'; }
  function pmkSt(it) { return it.link ? '<span class="pmk-pill on">На маркеті</span>' : '<span class="pmk-pill off">Не додано</span>'; }
  var pmkProblems = PM.problems;
  function pmkSalesTable(S, lim) {
    if (!S.length) return '';
    return '<div class="pjtw"><table class="pltbl pjt pmk-st"><thead><tr><th>Дата</th><th>Замовник</th><th>Переможець</th><th style="text-align:right">К-сть</th><th style="text-align:right">Ціна за од.</th><th>Тендер</th></tr></thead><tbody>' +
      S.slice(0, lim || 1e9).map(function (s) {
        return '<tr><td class="sm num" style="white-space:nowrap">' + (s.ms ? dfull(s.ms) : '—') + '</td><td class="w"><b>' + esc(cut(orgShort(s.buyer), 70)) + '</b>' + (s.reg ? '<span class="sm faint"> · ' + esc(s.reg.replace(' область', ' обл.')) + '</span>' : '') + '</td>' +
          '<td class="sm">' + esc(cut(orgShort(s.sup), 46)) + '</td><td class="n num">' + (s.q ? num(s.q) + (s.u ? ' <span class="faint">' + esc(cut(s.u, 8)) + '</span>' : '') : '—') + '</td>' +
          '<td class="n num"><b>' + pmkMoney(s.p) + '</b><span class="sm faint"> ' + (s.vat ? 'з ПДВ' : 'без ПДВ') + '</span>' + (s.st !== 'complete' ? '<br><span class="sm faint" title="Переможця визначено, договір ще не підписано">без договору</span>' : '') + '</td>' +
          '<td class="sm"><a href="https://prozorro.gov.ua/tender/' + esc(s.tid || s.id) + '" target="_blank" rel="noopener">' + esc(s.tid || 'відкрити') + ' ↗</a></td></tr>';
      }).join('') + '</tbody></table></div>' + (lim && S.length > lim ? '<div class="sm faint" style="padding:6px 2px 0">Показано ' + lim + ' останніх з ' + S.length + '</div>' : '');
  }
  function pmkPriceBlock(it, lim) {
    var pr = it.pr;
    if (!pr) {
      var why = !PMK.scan || !PMK.scan.at ? 'Ціни ще не збиралися (див. примітку внизу сторінки).' : it.link ? 'Продажів цього товару в «Запитах ціни» поки не знайдено.' : 'Товару немає на маркеті, тож і продажів немає.';
      return '<div class="pmk-pr none"><span class="faint">Ціна на маркеті</span><b>—</b><small>' + why + '</small></div>';
    }
    var same = it.S.length && it.S[0].its.length > 1 ? it.S[0].its.filter(function (x) { return x !== it; }).map(function (x) { return x.a; }) : [];
    return '<div class="pmk-pr"><span class="faint">' + (pr.min === pr.max ? 'Ціна на маркеті' : 'Діапазон цін на маркеті') + '</span><b class="num">' + pmkRange(pr) + '</b>' +
      '<small>за одиницю, ' + pr.vat + ' · ' + pr.n + ' ' + plural(pr.n, 'продаж', 'продажі', 'продажів') + (pr.n > 2 ? ' · медіана ' + pmkMoney(pr.med) : '') + ' · останній ' + (pr.last.ms ? dfull(pr.last.ms) : '—') + ' за ' + pmkMoney(pr.last.p) + (pr.q ? ' · продано ' + num(pr.q) + ' од.' : '') + '</small>' +
      (same.length ? '<small class="pmk-note">Той самий товар у каталозі, що й ' + esc(same.slice(0, 4).join(', ')) + ' — ціни спільні.</small>' : '') + '</div>' + pmkSalesTable(it.S, lim || 8);
  }
  function pmkCard(it) {
    var g = PMK.G[it.g], P = pmkProblems(it);
    var f = function (k, v) { return '<div class="pmk-fr"><span class="faint">' + k + '</span><div>' + v + '</div></div>'; };
    var h = '<div class="pmk-it' + (P.length ? ' warn' : '') + '"><div class="pmk-ih"><b class="pmk-art">' + esc(it.a) + '</b>' + pmkSt(it) +
      '<span class="pmk-grp">' + esc(g.label) + (it.sub ? ' · ' + esc(it.sub) : '') + (g.code ? ' · ДК ' + esc(g.code) : '') + '</span>' +
      (P.length ? '<span class="pmk-warn">Не заповнено: ' + P.join(', ') + '</span>' : '<span class="pmk-ok">Усе заповнено</span>') + '</div><div class="pmk-fs">' +
      f('Назва в е-каталозі', it.mkt ? '<b>' + esc(it.mkt) + '</b>' + (!g.hasMkt && g.fullH ? ' <span class="sm faint">(колонка «' + esc(g.fullH) + '»)</span>' : '') : pmkMiss('немає назви в е-каталозі')) +
      f('Посилання на товар', it.link ? '<a href="' + esc(it.link) + '" target="_blank" rel="noopener">відкрити товар на маркеті ↗</a> <span class="sm faint">' + esc(it.link.split('/').pop()) + '</span>' : pmkMiss('немає посилання — товар не додано на маркет') + (it.linkTxt ? ' <span class="sm faint">у клітинці: «' + esc(cut(it.linkTxt, 60)) + '»</span>' : '')) +
      f('Профіль', it.prof ? '<a href="' + esc(it.prof) + '" target="_blank" rel="noopener">відкрити профіль ↗</a>' + (it.profT ? '<div class="sm pmk-pt">' + esc(it.profT) + '</div>' : '') : pmkMiss('немає профілю')) +
      (it.full ? f('Повне найменування', esc(it.full)) : '') +
      (it.cat && it.brand ? f('Категорія', esc(it.cat)) : '') +
      (it.feat ? f('Характеристики', esc(it.feat)) : '') +
      (it.excl ? f('Ексклюзивність', esc(it.excl)) : '') +
      (it.eP ? f('Помилка в профілі', '<span class="pmk-bad">' + esc(it.eP) + '</span>') : '') +
      (it.eL ? f('Помилка в посиланні', '<span class="pmk-bad">' + esc(it.eL) + '</span>') : '') +
      (it.note ? f('Коментар', esc(it.note)) : '') +
      f('У таблиці', 'аркуш «' + esc(g.name) + '», рядок ' + it.row) +
      '</div>' + pmkPriceBlock(it) + '</div>';
    return h;
  }
  function pmkSearch() {
    var q = PMK.q.trim(); if (!q) return '';
    var k = pmkKey(q), exact = PMK.A[k] || [], h = '';
    if (exact.length) return '<div class="pmk-res">' + (exact.length > 1 ? '<div class="pmk-rh">Артикул <b>' + esc(q) + '</b> є в ' + exact.length + ' ' + plural(exact.length, 'групі', 'групах', 'групах') + '</div>' : '') + exact.map(pmkCard).join('') + '</div>';
    var nq = pmkNm(q), part = [];
    PMK.G.forEach(function (g) { g.items.forEach(function (it) { if ((k.length >= 2 && it.ak.indexOf(k) >= 0) || (nq.length >= 3 && (pmkNm(it.mkt).indexOf(nq) >= 0 || pmkNm(it.full).indexOf(nq) >= 0))) part.push(it); }); });
    h += '<div class="pmk-none"><b>Артикулу «' + esc(q) + '» немає на Прозоро-маркеті</b><span>Його немає в жодній групі таблиці Прозоро-маркету' + (part.length ? ', але є схожі позиції нижче.' : '.') + '</span></div>';
    if (part.length) h += '<div class="pmk-rh">Схожі артикули й назви · ' + part.length + '</div><div class="pmk-sim">' + part.slice(0, 14).map(function (it) {
      return '<button class="pmk-si" data-pmka="' + esc(it.a) + '"><b>' + esc(it.a) + '</b>' + pmkSt(it) + '<span>' + esc(cut(it.mkt || it.full, 110)) + '</span><small>' + esc(PMK.G[it.g].label) + (it.pr ? ' · ' + pmkRange(it.pr) : '') + '</small></button>'; }).join('') + '</div>';
    if (q.length >= 3) {
      var r = PMK.find[k]; if (!r) { pmkRemote(q); r = PMK.find[k]; }
      h += '<div class="pmk-rh">Повний список товарів Prozorro Market (усі постачальники)</div>' + (r.st === 'busy' ? '<div class="sm faint pmk-pad">Шукаю «' + esc(q) + '» у повному списку…</div>' : r.st === 'err' ? '<div class="sm faint pmk-pad">Не вдалося перевірити повний список' + (r.msg ? ': ' + esc(r.msg) : '') + '.</div>' :
        !r.found.length ? '<div class="sm faint pmk-pad">У повному списку товарів маркету «' + esc(q) + '» теж немає.</div>' :
        '<div class="pmk-sim">' + r.found.map(function (x) { return '<div class="pmk-si ext"><b>' + esc(cut(x.name, 140)) + '</b><small>' + esc([x.brand, x.cpv, x.ean ? 'EAN ' + x.ean : ''].filter(Boolean).join(' · ')) + '</small>' + (pmkUrl(x.link) ? '<a href="' + esc(pmkUrl(x.link)) + '" target="_blank" rel="noopener">відкрити на маркеті ↗</a>' : '') + '</div>'; }).join('') + '</div>');
    }
    return '<div class="pmk-res">' + h + '</div>';
  }
  function pmkStat(L) {
    var o = { n: L.length, on: 0, prof: 0, name: 0, sold: 0, err: 0, full: 0 };
    L.forEach(function (it) { if (it.link) o.on++; if (it.prof) o.prof++; if (it.mkt) o.name++; if (it.pr) o.sold++; if (it.eP || it.eL) o.err++; if (it.link && it.prof && it.mkt) o.full++; });
    return o;
  }
  function pmkPct(a, b) { return b ? Math.round(a / b * 100) : 0; }
  function pmkPass(it, f) {
    return !f || (f === 'on' ? !!it.link : f === 'off' ? !it.link : f === 'prof' ? !!it.prof : f === 'noprof' ? !it.prof : f === 'noname' ? !it.mkt : f === 'err' ? !!(it.eP || it.eL) : f === 'sold' ? !!it.pr : f === 'unsold' ? !!it.link && !it.pr : true);
  }
  // Група для повноекранного списку: одна з груп або всі разом (og = -2 — відкрито з карток-підсумків угорі)
  function pmkCurG() {
    if (PMK.og !== -2) return PMK.G[PMK.og];
    return { label: 'Усі групи', code: '', dup: 0, all: true, ix: { brand: -1 }, items: [].concat.apply([], PMK.G.map(function (g) { return g.items; })) };
  }
  function pmkSubOf(g, it) { return g.all ? PMK.G[it.g].label : it.sub; }
  function pmkGroupModal() {
    var g = pmkCurG(); if (!g) return '';
    var q = pmkNm(PMK.gq), qk = pmkKey(PMK.gq), base = g.items.filter(function (it) { return !PMK.sub || pmkSubOf(g, it) === PMK.sub; });
    var L = base.filter(function (it) { return pmkPass(it, PMK.f) && (!q || it.ak.indexOf(qk) >= 0 || pmkNm(it.mkt + ' ' + it.full).indexOf(q) >= 0); });
    var s = pmkStat(base), subs = {}; g.items.forEach(function (it) { var sb = pmkSubOf(g, it); if (sb) subs[sb] = (subs[sb] || 0) + 1; });
    var SK = Object.keys(subs).sort(function (a, b) { return subs[b] - subs[a]; });
    var cnt = {}; PMK_F.forEach(function (x) { cnt[x[0]] = base.filter(function (it) { return pmkPass(it, x[0]); }).length; });
    var body = '<div class="pjsumln">' + num(s.n) + ' ' + plural(s.n, 'позиція', 'позиції', 'позицій') + ' · додано на маркет <b>' + num(s.on) + '</b> (' + pmkPct(s.on, s.n) + '%) · з профілем <b>' + num(s.prof) + '</b> (' + pmkPct(s.prof, s.n) + '%) · продавались <b>' + num(s.sold) + '</b>' + (g.dup ? ' · повторів артикула в аркуші: ' + g.dup : '') + '</div>' +
      '<div class="bar pmk-gbar"><span class="pmk-chips">' + PMK_F.filter(function (x) { return !x[0] || cnt[x[0]]; }).map(function (x) { return '<button class="pmk-chip' + (PMK.f === x[0] ? ' on' : '') + (x[0] === 'off' || x[0] === 'noprof' || x[0] === 'noname' || x[0] === 'err' ? ' bad' : '') + '" data-pmkf="' + x[0] + '">' + x[1] + ' <b>' + num(cnt[x[0]]) + '</b></button>'; }).join('') + '</span>' +
      '<span class="grow"></span>' + (SK.length > 1 ? '<select class="f pmk-sel" data-pmksub><option value="">' + (g.all ? 'Усі групи' : g.ix.brand >= 0 ? 'Усі бренди' : 'Усі категорії') + '</option>' + SK.map(function (k) { return '<option value="' + esc(k) + '"' + (PMK.sub === k ? ' selected' : '') + '>' + esc(cut(k, 40)) + ' (' + subs[k] + ')</option>'; }).join('') + '</select>' : '') +
      '<label class="search">' + ICON.find + '<input id="pmkgq" placeholder="Артикул або назва" value="' + esc(PMK.gq) + '" autocomplete="off"></label></div>';
    var LIM = 600;
    body += !L.length ? pjNone('Немає позицій за цим фільтром') : '<div class="pjtw"><table class="pltbl pjt pmk-t"><thead><tr><th>Артикул</th><th>' + (g.all ? 'Група' : g.ix.brand >= 0 ? 'Бренд' : 'Категорія') + '</th><th>Назва в е-каталозі</th><th>Товар</th><th>Профіль</th><th style="text-align:right">Ціна на маркеті</th></tr></thead><tbody>' +
      L.slice(0, LIM).map(function (it) {
        var key = it.g + '|' + it.ak + '|' + it.row, on = PMK.open === key;
        var r = '<tr class="' + (on ? 'on' : '') + '" data-pmko="' + esc(key) + '"><td><b>' + esc(it.a) + '</b></td><td class="sm">' + esc(cut(pmkSubOf(g, it), 28)) + (g.all && it.sub ? '<br><span class="faint">' + esc(cut(it.sub, 28)) + '</span>' : '') + '</td>' +
          '<td class="w' + (it.mkt ? '' : ' pmk-x') + '">' + (it.mkt ? esc(cut(it.mkt, 150)) : 'немає назви') + '</td>' +
          '<td class="' + (it.link ? '' : 'pmk-x') + '">' + (it.link ? '<a href="' + esc(it.link) + '" target="_blank" rel="noopener">на маркеті ↗</a>' : 'не додано') + '</td>' +
          '<td class="' + (it.prof ? '' : 'pmk-x') + '">' + (it.prof ? '<a href="' + esc(it.prof) + '" target="_blank" rel="noopener">профіль ↗</a>' : 'немає') + (it.eP || it.eL ? ' <span class="pmk-bad" title="' + esc([it.eP, it.eL].filter(Boolean).join(' · ')) + '">помилка</span>' : '') + '</td>' +
          '<td class="n num">' + (it.pr ? '<b>' + pmkRange(it.pr) + '</b><br><span class="sm faint">' + it.pr.n + ' ' + plural(it.pr.n, 'продаж', 'продажі', 'продажів') + ' · ' + (it.pr.last.ms ? dfull(it.pr.last.ms) : '') + '</span>' : '<span class="faint">—</span>') + '</td></tr>';
        if (on) r += '<tr class="pjd"><td colspan="6">' + pmkCard(it) + '</td></tr>';
        return r;
      }).join('') + '</tbody></table></div>' + (L.length > LIM ? '<div class="sm faint" style="padding:8px 2px">Показано ' + LIM + ' з ' + num(L.length) + ' — уточніть пошук або фільтр, або завантажте все в Excel.</div>' : '');
    return '<section class="card ch tbl pjhid pmk-m" data-pk="pmk"><h3 data-t="' + (g.all ? 'Прозоро-маркет' : 'Група Прозоро-маркету') + '">' + esc(g.all ? 'Усі групи' + (PMK.f ? ' · ' + (PMK_F.filter(function (x) { return x[0] === PMK.f; })[0] || ['', ''])[1].toLowerCase() : '') : g.label) + (g.code ? ' <span class="faint" style="font-weight:500">· ДК ' + esc(g.code) + '</span>' : '') + '<span class="r">' + pjXlBtn('pmk') + '</span></h3><div class="pjhb">' + body + '</div></section>';
  }
  PJX.pmk = function () { pmkXlsx(); };
  function pmkXlsx() {
    var g = pmkCurG(); if (!g) return;
    var q = pmkNm(PMK.gq), qk = pmkKey(PMK.gq);
    var L = g.items.filter(function (it) { return (!PMK.sub || pmkSubOf(g, it) === PMK.sub) && pmkPass(it, PMK.f) && (!q || it.ak.indexOf(qk) >= 0 || pmkNm(it.mkt + ' ' + it.full).indexOf(q) >= 0); });
    pjXlsx('ПМ ' + g.label, [['Артикул', '', 14, function (it) { return it.a; }]].concat(g.all ? [['Група', '', 18, function (it) { return PMK.G[it.g].label; }]] : [], [[g.ix.brand >= 0 ? 'Бренд' : 'Категорія', '', 18, function (it) { return it.sub; }],
      ['Назва в е-каталозі', 'w', 60, function (it) { return it.mkt; }], ['Повне найменування', 'w', 50, function (it) { return it.full; }],
      ['Товар на маркеті', 'l', 18, function (it) { return it.link ? ['відкрити', it.link] : 'не додано'; }], ['Профіль', 'l', 14, function (it) { return it.prof ? ['відкрити', it.prof] : 'немає'; }],
      ['Не заповнено', '', 22, function (it) { return pmkProblems(it).join(', '); }], ['Мін. ціна', 'f', 12, function (it) { return it.pr ? it.pr.min : null; }], ['Макс. ціна', 'f', 12, function (it) { return it.pr ? it.pr.max : null; }],
      ['Продажів', 'i', 10, function (it) { return it.pr ? it.pr.n : null; }], ['Останній продаж', 'd', 14, function (it) { return it.pr && it.pr.last.ms ? it.pr.last.ms : null; }], ['ПДВ', '', 10, function (it) { return it.pr ? it.pr.vat : ''; }]]), L);
  }
  function pmkView() {
    var h = '<div class="bar"><h1>Прозоро-маркет</h1>';
    if (PMK.st === 'ok') h += '<span class="sm faint">' + (PMK.scan && PMK.scan.at ? 'Ціни: ' + num(PMK.sales.length) + ' ' + plural(PMK.sales.length, 'продаж', 'продажі', 'продажів') + ' наших товарів · оновлено ' + esc(ago(PMK.scan.at)) : 'Ціни ще не збиралися') + '</span>';
    h += '<span class="grow"></span>' + (TEAM.admin && PMK.st === 'ok' ? '<button class="f" data-pmkscan="1"' + (PMK.scanBusy ? ' disabled' : '') + ' title="Перевірити нові «Запити ціни» в ProZorro зараз (до ~40 с)">' + (PMK.scanBusy ? 'Збираю ціни…' : 'Зібрати ціни зараз') + '</button>' : '') +
      '<button class="f" data-pmkr="1"' + (PMK.busy ? ' disabled' : '') + '>' + (PMK.busy ? 'Оновлюю…' : 'Оновити') + '</button></div>';
    if (PMK.st !== 'ok') {
      pmkPull();
      var msg = PMK.busy || !PMK.st ? 'Завантажую таблицю Прозоро-маркету…' : PMK.st === 'old' ? 'Скрипт на сервері ще старий: додайте файл pmarket.gs, оновіть auth.gs у Apps Script і зробіть нове розгортання.' : esc(PMK.err || 'Не вдалося отримати дані Прозоро-маркету.') +
        (PMK.code === 'PM_NO_SHEET' ? '<br><span class="sm">Адміністратору: «Налаштування проєкту» → «Властивості скрипта» → PM_SHEET_ID = ідентифікатор таблиці (частина посилання між /d/ і /edit).</span>' : '');
      return h + '<section class="card nodata rise" style="height:220px">' + msg + '</section>';
    }
    var AL = [].concat.apply([], PMK.G.map(function (g) { return g.items; })), S = pmkStat(AL);
    h += '<section class="card pmk-s rise"><div class="pmk-sh"><div><b>Пошук за артикулом</b><span class="sm faint">Назва в е-каталозі, посилання, профіль і ціни продажу на маркеті</span></div></div>' +
      '<label class="pmk-q">' + ICON.find + '<input id="pmkq" placeholder="Введіть артикул, напр. W9500T, VS920 або 1903GB" value="' + esc(PMK.q) + '" autocomplete="off" spellcheck="false">' + (PMK.q ? '<button class="pmk-qx" data-pmka="" title="Очистити">' + ICON.x + '</button>' : '') + '</label>' + pmkSearch() + '</section>';
    h += '<section class="kpis pmk-k">' +
      // картки — фільтри: клік відкриває всі позиції всіх груп з цим фільтром; «не додано» й «без профілю» — протилежний фільтр
      '<div class="card kpi main rise pmk-kf" data-pmkk="" role="button" tabindex="0" title="Усі позиції всіх груп"><div class="k">Позицій у таблиці</div><div class="v num">' + num(S.n) + '</div><div class="d">' + PMK.G.length + ' ' + plural(PMK.G.length, 'група', 'групи', 'груп') + ' товарів</div></div>' +
      '<div class="card kpi rise pmk-kf" data-pmkk="on" role="button" tabindex="0" title="Показати позиції, додані на маркет"><div class="k">Додано на маркет</div><div class="v num">' + num(S.on) + '</div><div class="d"><b>' + pmkPct(S.on, S.n) + '%</b> · ' + (S.n - S.on ? '<button class="pmk-kl" data-pmkk="off" title="Показати позиції, яких немає на маркеті">не додано ' + num(S.n - S.on) + '</button>' : 'не додано 0') + '</div></div>' +
      '<div class="card kpi rise pmk-kf" data-pmkk="prof" role="button" tabindex="0" title="Показати позиції з профілем"><div class="k">З профілем</div><div class="v num">' + num(S.prof) + '</div><div class="d"><b>' + pmkPct(S.prof, S.n) + '%</b> · ' + (S.n - S.prof ? '<button class="pmk-kl" data-pmkk="noprof" title="Показати позиції без профілю">без профілю ' + num(S.n - S.prof) + '</button>' : 'без профілю 0') + '</div></div>' +
      '<div class="card kpi rise pmk-kf" data-pmkk="sold" role="button" tabindex="0" title="Показати позиції, що продавались на маркеті"><div class="k">Продавались на маркеті</div><div class="v num">' + num(S.sold) + '</div><div class="d">' + (S.on ? '<b>' + pmkPct(S.sold, S.on) + '%</b> доданих · ' : '') + num(PMK.sales.length) + ' ' + plural(PMK.sales.length, 'продаж', 'продажі', 'продажів') + '</div></div></section>' +
      '<div class="sm faint pmk-kh">Клік по картці — усі позиції з цим фільтром на весь екран</div>';
    h += '<div class="pmk-gt"><h2>Групи товарів</h2><span class="sm faint">Клік по банеру — усі позиції групи на весь екран</span></div><section class="pmk-gs">' + PMK.G.map(function (g, i) {
      var s = pmkStat(g.items), bar = function (v, cls) { return '<span class="pmk-bar"><i class="' + cls + '" style="width:' + pmkPct(v, s.n) + '%"></i></span>'; };
      return '<button class="card pmk-b rise" data-pmkg="' + i + '" style="--gc:var(--s' + [1, 4, 6, 3, 5, 2, 7, 8][i % 8] + ')"><span class="pmk-bt">' + esc(g.label) + (g.code ? '<small>ДК ' + esc(g.code) + '</small>' : '') + '</span>' +
        '<span class="pmk-bv num">' + num(s.n) + '<small>' + plural(s.n, 'позиція', 'позиції', 'позицій') + '</small></span>' +
        '<span class="pmk-bl"><span>Додано на маркет</span><b>' + num(s.on) + ' <small>' + pmkPct(s.on, s.n) + '%</small></b></span>' + bar(s.on, 'a') +
        '<span class="pmk-bl"><span>З профілем</span><b>' + num(s.prof) + ' <small>' + pmkPct(s.prof, s.n) + '%</small></b></span>' + bar(s.prof, 'b') +
        '<span class="pmk-bc">' + (s.n - s.on ? '<i class="bad">не додано ' + num(s.n - s.on) + '</i>' : '') + (s.n - s.prof ? '<i class="warn">без профілю ' + num(s.n - s.prof) + '</i>' : '') + (s.n - s.name ? '<i class="warn">без назви ' + num(s.n - s.name) + '</i>' : '') + (s.sold ? '<i class="ok">продавались ' + num(s.sold) + '</i>' : '') + (s.n && s.full === s.n ? '<i class="ok">усе заповнено</i>' : '') + '</span></button>';
    }).join('') + '</section>';
    var sc = PMK.scan || {};
    h += '<div class="method pmk-meth"><div><b>Звідки дані</b>Таблиця Прозоро-маркету: кожен аркуш з колонками «Артикул» і «Посилання» — група. «Додано на маркет» — є посилання на товар; «з профілем» — є посилання на профіль. Службові аркуші (Робочий, Контроль профілів, Списки на додавання, Штрих коди) групами не рахуються.</div>' +
      '<div><b>Як знайдено ціни</b>У «Запиті ціни (електронний каталог)» переможець указує кожен товар з каталогу з точною назвою і ціною за одиницю. Ціну беремо з переможних пропозицій, де назва товару збігається з «Назвою в е-каталозі» (або з назвою з аркуша «Штрих коди»), чи в назві є артикул. Скасовані закупівлі не враховуються.</div>' +
      '<div><b>Стан збору цін</b>' + (sc.at ? 'Перевірено ' + num(sc.seen || 0) + ' ' + plural(sc.seen || 0, 'тендер', 'тендери', 'тендерів') + ' «Запит ціни» з бази, востаннє ' + esc(ago(sc.at)) + (sc.wait ? '; у черзі ще ' + num(sc.wait) + ' — докачуються щогодини' : '') + '. Усього рядків продажів: ' + num(PMK.salesN) + '.' + (sc.note ? ' ' + esc(sc.note) : '') : 'Ще не запускався. Адміністратору: в Apps Script один раз запустіть функцію pmSetup (файл pmarket.gs) — далі ціни збиратимуться самі щогодини.') + '</div></div>';
    return h + pmkGroupModal();
  }
  function pjTidOf(s) { var m = /(UA-\d{4}-\d{2}-\d{2}-\d{6}-[a-z])/i.exec(String(s || '')); return m ? m[1].slice(0, -1).toUpperCase() + m[1].slice(-1).toLowerCase() : ''; }
  function pjEdr(s) { var d = String(s || '').replace(/\D/g, ''); return d.length >= 5 && d.length < 8 ? ('00000000' + d).slice(-8) : d; }
  var PZI = { a: null, n: -1, m: {}, e: {}, min: 0 };
  function pzIdx() {   // тендери в базі сайту: за номером UA-… і за ЄДРПОУ замовника
    var A = F.all();
    if (PZI.a !== A || PZI.n !== A.length) {
      PZI = { a: A, n: A.length, m: {}, e: {}, min: 0 };
      A.forEach(function (t) { if (t.tid) PZI.m[t.tid] = t; var e = pjEdr(t.edr); if (e) (PZI.e[e] = PZI.e[e] || []).push(t); var p = Date.parse(t.pub || ''); if (p && (!PZI.min || p < PZI.min)) PZI.min = p; });
    }
    return PZI;
  }
  // переможці тендеру й чи є серед них ми (ваші компанії з «Моїх» або, для партнерських, учасник/партнер з таблиці)
  function pzOurs(r, t) {
    var my = myKeys(), wins = (t.win || []).filter(function (w) { return w && w.n; });
    var pa = r.kind === 'partner' ? String((r.pa || '') + '\n' + (r.pt || '')).split(/[\/\n;]/).map(looseName).filter(function (x) { return x.length > 3; }) : [];
    var ours = wins.filter(function (w) { if (my[F.winnerKey(w)]) return true; var l = looseName(w.n); return l.length > 3 && pa.some(function (p) { return l === p || l.indexOf(p) >= 0 || p.indexOf(l) >= 0; }); });
    return { wins: wins, ours: ours, known: !!(P.my || []).length || pa.length > 0 };
  }
  var PZK = [['sign', 'Договір підписано — оновіть статус'], ['win', 'Нас визнано переможцем'], ['ann', 'Тендер уже оголошено'], ['other', 'Переміг інший учасник'], ['lost', 'Тендер скасовано / не відбувся'],
    ['won', 'Виграли, а в таблиці «втрачено»'], ['dl', 'Інший строк подання'], ['cd', 'Немає дати договору'], ['acc', 'Немає акцептованої вартості'], ['nolink', 'Немає посилання на тендер']];
  function pjPz(L) {
    var I = pzIdx().m, out = [], st = { link: 0, found: 0 }, CY = String(new Date().getFullYear());
    PJ.R.forEach(function (r) { r.pzi = null; r.pzt = null; });
    L.forEach(function (r) {
      var add = function (k, pz, fix, t) { var x = { k: k, r: r, t: t || null, pz: pz, fix: fix }; out.push(x); if (!r.pzi && k !== 'nolink') r.pzi = x; };
      if (!r.tid) {
        if (r.y === CY && (r.sg === 'bid' || r.sg === 'ship' || r.sg === 'done') && !/ч\/з партнер/i.test(r.st))
          add('nolink', 'Немає посилання' + (r.guess ? ' · схоже, це ' + r.guess.tid : ''), 'Додайте посилання на тендер у колонку «Посилання»', r.guess);
        return;
      }
      st.link++;
      var t = I[r.tid]; if (!t) return; st.found++; r.pzt = t;
      var o = pzOurs(r, t), sgn = t.sg ? Date.parse(t.sg) : 0, end = Date.parse(t.end || '') || 0, s = t.st || '';
      var open = s === 'active.enquiries' || s === 'active.tendering', going = open || /^active\.(pre-qualification|auction|qualification|stage2)/.test(s), pre = r.sg === 'work', dr = r.kind === 'direct';
      if ((s === 'cancelled' || s === 'unsuccessful') && r.sg !== 'lost' && r.sg !== 'move') add('lost', F.statusName(s), 'Поставте статус «Тендер не відбувся» або «Проект відмінено»', t);
      else if (o.ours.length && r.sg === 'lost') add('won', 'Переможець — ' + orgShort(o.ours[0].n), 'Перевірте статус: у таблиці проєкт втрачено', t);
      else if (o.ours.length && sgn && (pre || r.sg === 'bid')) add('sign', 'Договір підписано ' + dfull(sgn), dr ? 'Статус «6. Тендер виграно, можна вантажити»' : 'Статус «4. Тендер виграно, можна вантажити»', t);
      else if (o.ours.length && !sgn && pre) add('win', 'Нас визнано переможцем — ' + orgShort(o.ours[0].n), dr ? 'Статус «4.2. Підготовка договору» або «5. Чекаємо підписання договору»' : 'Оновіть статус', t);
      else if (!o.ours.length && o.known && o.wins.length && (s === 'complete' || s === 'active.awarded') && (pre || r.sg === 'bid'))
        add('other', 'Переміг ' + orgShort(o.wins[0].n) + (o.wins.length > 1 ? ' (і ще ' + (o.wins.length - 1) + ')' : ''), 'Якщо програли — статус «Тендер не відбувся (дискв., інший переможець)»', t);
      else if (going && pre) add('ann', F.statusName(s) + (open && end ? ' · подання до ' + dfull(end) : ''), dr ? 'Статус «4. Підготовка до тендеру»' : 'Статус «3.1. Підготовка тендеру»', t);
      if (open && end && r.dl && isoDay(end) !== isoDay(r.dl)) add('dl', 'Строк подання ' + dfull(end), 'У таблиці ' + dfull(r.dl) + ' — виправте «Кінцевий строк подання»', t);
      if (dr && o.ours.length && r.sg !== 'lost' && !/ч\/з партнер/i.test(r.st)) {
        if (sgn && !r.cd) add('cd', 'Договір від ' + dfull(sgn), 'Заповніть «Дата договору»', t);
        var oa = o.ours.reduce(function (a, w) { return a + (w.a || 0); }, 0);
        if (oa > 0 && !r.acc) add('acc', 'Сума перемоги ' + money(oa), 'Заповніть «Акцептована вартість»', t);
      }
    });
    return { L: out, st: st };
  }
  // тендери у ваших клініках (з таблиці проєктів), яких немає в таблиці
  function pjMiss() {
    var Z = pzIdx(), CY = new Date().getFullYear(), y0 = new Date(CY, 0, 1).getTime(), now = Date.now(), my = myKeys();
    var C = {}, linked = {}, noL = {}, okC = {};
    pjRows('stage,blk,y').forEach(function (r) { okC[pjEdr(r.edr) ? 'e' + pjEdr(r.edr) : 'n' + looseName(r.cl)] = 1; });
    var yr = /^20\d\d$/.test(PJ.y) ? +PJ.y : 0; if (yr) y0 = new Date(yr, 0, 1).getTime(); else if (PJ.y === 'all') y0 = 0; var y1 = yr ? new Date(yr + 1, 0, 1).getTime() : 9e15;
    var ck = function (edr, name) { var e = pjEdr(edr); return e ? 'e' + e : 'n' + looseName(name); };
    PJ.R.forEach(function (r) {
      r.guess = null; if (r.tid) linked[r.tid] = 1;
      var k = ck(r.edr, r.cl), c = C[k] || (C[k] = { k: k, cl: r.cl, y: '', mg: r.mgrs, n: 0 }); c.n++;
      if ((r.y || '') >= c.y) { c.y = r.y || ''; c.mg = r.mgrs; c.cl = r.cl; }
      if (!r.tid && r.dl) (noL[k] = noL[k] || []).push(r);
    });
    // проєкт без посилання, а в базі є тендер цього клієнта з тим самим строком подання (±2 дні) — вважаємо, що це він
    Object.keys(noL).forEach(function (k) {
      if (k.charAt(0) !== 'e') return;
      (Z.e[k.slice(1)] || []).forEach(function (t) {
        var end = Date.parse(t.end || ''); if (!end || linked[t.tid]) return;
        noL[k].forEach(function (r) { if (!r.guess && Math.abs(end - r.dl) <= 2.5 * DAY) { r.guess = t; linked[t.tid] = 2; } });
      });
    });
    var out = [];
    D.forEach(function (x) {
      var t = x.t; if (!t.tid || linked[t.tid]) return;
      var e = pjEdr(t.edr), c = (e && C['e' + e]) || C['n' + looseName(t.org)]; if (!c) return;
      if (PJ.mgr && c.mg.indexOf(PJ.mgr) < 0) return;
      if (!okC[c.k]) return;
      var open = (t.st === 'active.enquiries' || t.st === 'active.tendering') && x.end > now;
      if (!open && (x.pub < y0 || x.pub >= y1 || t.st === 'cancelled' || t.st === 'unsuccessful')) return;
      var part = x.pk.some(function (k) { return my[k]; });
      out.push({ x: x, c: c, k: open ? 'open' : part ? 'part' : 'past' });
    });
    return out.sort(function (a, b) { return (a.k === 'open' ? a.x.end : 9e15) - (b.k === 'open' ? b.x.end : 9e15) || b.x.pub - a.x.pub; });
  }
  // «Що горить»: строки цього тижня
  function pjHot(A, M, Z) {
    var t0 = sod(Date.now()), t7 = t0 + 7 * DAY, t14 = t0 + 14 * DAY, S = [];
    var dlOf = function (r) { var t = r.pzt, e = t && (t.st === 'active.enquiries' || t.st === 'active.tendering') ? Date.parse(t.end || '') : 0; return e || r.dl; };
    var W = A.filter(function (r) { return (r.sg === 'work' || r.sg === 'bid') && !/кваліфікац|договор/i.test(r.st); }), Sh = A.filter(function (r) { return r.sg === 'ship' && r.to > 1 && pjFresh(r); });
    var mk = function (r, when, txt, sum) { return { r: r, when: when, txt: txt, sum: sum }; };
    S.push(['dl', 'Строк подання пропозицій — найближчі 7 днів', W.filter(function (r) { var d = dlOf(r); return d && d >= t0 && d < t7; }).map(function (r) { return mk(r, dlOf(r), r.st.replace(/^\d+(\.\d+)?\.?\s*/, ''), r.kp); })]);
    S.push(['miss', 'Тендери у ваших клініках без проєкту — подання закінчується за 7 днів', M.filter(function (m) { return m.k === 'open' && m.x.end < t7; }).map(function (m) { return { m: m, when: m.x.end, txt: m.x.what, sum: m.x.val }; })]);
    S.push(['dl0', 'Строк подання минув, а статус не оновлено (останні 30 днів)', W.filter(function (r) { var d = dlOf(r); return d && d < t0 && d >= t0 - 30 * DAY; }).map(function (r) { return mk(r, dlOf(r), r.st.replace(/^\d+(\.\d+)?\.?\s*/, ''), r.kp); })]);
    S.push(['ship', 'Поставка: строк цього тижня або вже минув (за 60 днів)', Sh.filter(function (r) { var d = r.dTo || r.od; return d && d < t7 && d >= t0 - 60 * DAY; }).map(function (r) { return mk(r, r.dTo || r.od, 'ще відвантажити', r.to); })]);
    S.push(['cto', 'Договір закінчується за 14 днів, а товар ще не довантажено', Sh.filter(function (r) { return r.cTo && r.cTo >= t0 && r.cTo < t14; }).map(function (r) { return mk(r, r.cTo, 'договір діє до · ще відвантажити', r.to); })]);
    S.push(['bg', 'Банківські гарантії закінчуються за 14 днів', pjBgRows(A).filter(function (b) { return b.r.cTo && b.r.cTo >= t0 && b.r.cTo < t14; }).map(function (b) { return mk(b.r, b.r.cTo, 'гарантія · ' + b.r.bgT, b.r.bg); })]);
    S.push(['pz', 'ProZorro: нас визнано переможцем або підписано договір — оновіть статус', Z.L.filter(function (z) { return z.k === 'sign' || z.k === 'win'; }).map(function (z) { return mk(z.r, z.t && z.t.sg ? Date.parse(z.t.sg) : null, z.pz + ' → ' + z.fix, z.r.acc || z.r.kp); })]);
    S.forEach(function (s) { s[2].sort(function (a, b) { return (a.when || 9e15) - (b.when || 9e15); }); });
    return S;
  }
  function pjTbl(L, cols) {
    return L.length ? '<div class="pjtw"><table class="pltbl pjt"><thead><tr>' + cols.map(function (c) { return '<th' + (/\bn\b/.test(c[2] || '') ? ' style="text-align:right"' : '') + '>' + c[0] + '</th>'; }).join('') + '</tr></thead><tbody>' +
      L.map(function (x) { return '<tr>' + cols.map(function (c) { return '<td' + (c[2] ? ' class="' + c[2] + '"' : '') + '>' + c[1](x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' : '';
  }
  function pjModal(k, title, right, body) { return '<section class="card ch tbl pjhid" data-pk="' + k + '"><h3>' + title + '<span class="r">' + (right || '') + '</span></h3><div class="pjhb">' + body + '</div></section>'; }
  function pjXlBtn(k) { return '<button class="pjxl" data-pjxl="' + k + '" title="Завантажити цю таблицю в Excel (.xlsx)"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v8M4.5 6.5 8 10l3.5-3.5M2.5 13.5h11"/></svg>Excel</button>'; }
  function pjXlsx(name, cols, L) {
    var sheet = { name: name.replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31), first: true, cols: cols.map(function (c) { return { h: c[0], t: c[1], w: c[2] }; }),
      rows: L.map(function (r) { return cols.map(function (c) { var v = c[3](r); return v == null || v === 0 ? '' : v; }); }) };
    download(xlsxBlob([sheet]), name + ' ' + isoDay(Date.now()) + '.xlsx');
    toast('Завантажено: ' + name + ' · ' + L.length + ' ' + plural(L.length, 'рядок', 'рядки', 'рядків'));
  }
  var PJXC = [['№ проєкту', '', 10, function (r) { return r.id; }], ['Рік', '', 6, function (r) { return r.y; }], ['Вид', '', 12, function (r) { return r.kind === 'direct' ? 'прямий' : 'партнерський'; }],
    ['Клієнт', 'w', 42, function (r) { return r.cl; }], ['ЄДРПОУ', '', 11, function (r) { return r.edr; }], ['Регіон', '', 16, function (r) { return r.reg0; }], ['Менеджер', '', 20, function (r) { return r.mgr; }],
    ['Товар', 'w', 24, function (r) { return r.br; }], ['Статус', 'w', 30, function (r) { return r.st; }], ['Партнер / учасник', 'w', 24, function (r) { return r.kind === 'partner' ? r.pt || r.pa : ''; }]];
  var PJXE = [['Коментар', 'w', 50, function (r) { return r.note; }], ['ProZorro', 'l', 26, function (r) { return r.link ? [r.tid || 'відкрити', r.link] : ''; }]];
  function pjPzView(Z) {
    var cnt = {}; Z.L.forEach(function (z) { cnt[z.k] = (cnt[z.k] || 0) + 1; });
    if (PJ.pzk && !cnt[PJ.pzk]) PJ.pzk = '';
    var L = Z.L.filter(function (z) { return !PJ.pzk || z.k === PJ.pzk; });
    var chips = '<div class="pjchips"><button class="pjchip all' + (!PJ.pzk ? ' on' : '') + '" data-pjzk="">Усі <b>' + Z.L.length + '</b></button>' +
      PZK.filter(function (k) { return cnt[k[0]]; }).map(function (k) { return '<button class="pjchip' + (PJ.pzk === k[0] ? ' on' : '') + (k[0] === 'nolink' || k[0] === 'cd' || k[0] === 'acc' || k[0] === 'dl' ? ' old' : '') + '" data-pjzk="' + k[0] + '">' + k[1] + ' <b>' + cnt[k[0]] + '</b></button>'; }).join('') + '</div>';
    var nf = Z.st.link - Z.st.found;
    var info = '<div class="pjsumln">Перевірено проєктів із посиланням на ProZorro: <b>' + num(Z.st.link) + '</b> · знайдено в базі сайту: <b>' + num(Z.st.found) + '</b>' +
      (nf ? ' · не знайдено ' + num(nf) + ' — тендер давніший за базу сайту' + (PZI.min ? ' (вона з ' + dfull(PZI.min) + ')' : '') + ' або не з ваших категорій товарів' : '') + '.<br>Переможця «ми» сайт визначає за вашими компаніями з розділу «Мої компанії», а в партнерських — за учасником і партнером з таблиці.</div>';
    var tidC = function (z) { var t = z.t; if (!t) return '<span class="faint">—</span>'; return (BYID[t.id] ? '<button class="lnk" data-open-t="' + esc(t.id) + '">' + esc(t.tid) + '</button>' : '<span class="sm">' + esc(t.tid) + '</span>') + ' <a href="' + esc(F.prozorroUrl(t)) + '" target="_blank" rel="noopener" title="Відкрити на ProZorro">↗</a>'; };
    var cols = [['№', function (z) { return '<b>' + esc(z.r.id) + '</b><br><small class="faint">' + (z.r.kind === 'direct' ? 'прямий' : 'партнер.') + (z.r.y ? ' · ' + esc(z.r.y) : '') + '</small>'; }, 'sm'],
      ['Клієнт', function (z) { return '<b>' + esc(cut(orgShort(z.r.cl), 60)) + '</b><span class="sm">' + esc(z.r.mgr) + '</span>'; }, 'w'],
      ['У таблиці', function (z) { return '<span class="sm">' + esc(z.r.st) + '</span>'; }, 'sm'],
      ['У ProZorro', function (z) { return '<b class="sm">' + esc(z.pz) + '</b>' + (z.t && z.k !== 'lost' && z.k !== 'ann' ? '<br><small class="faint">' + esc(F.statusName(z.t.st)) + '</small>' : ''); }, 'sm'],
      ['Що зробити в таблиці', function (z) { return '<span class="sm">' + esc(z.fix) + '</span>'; }, 'sm'], ['Тендер', tidC, 'sm']];
    PJX.pz = function () { pjXlsx('Звірка з ProZorro', [['Що не так', '', 30, function (z) { return (PZK.filter(function (k) { return k[0] === z.k; })[0] || ['', z.k])[1]; }]].concat(PJXC.map(function (c) { return [c[0], c[1], c[2], function (z) { return c[3](z.r); }]; }),
      [['У ProZorro', 'w', 40, function (z) { return z.pz; }], ['Що зробити', 'w', 44, function (z) { return z.fix; }], ['Тендер', 'l', 26, function (z) { return z.t ? [z.t.tid, F.prozorroUrl(z.t)] : ''; }]]), L); };
    return pjModal('pz', 'Звірка з ProZorro', L.length ? pjXlBtn('pz') : '', info + chips + (L.length ? pjTbl(L, cols) : pjNone('Розбіжностей не знайдено')));
  }
  var MSK = [['open', 'Ще можна подати'], ['part', 'Ми брали участь, але проєкту немає'], ['past', 'Пройшли без нас (цього року)']];
  function pjMissView(M) {
    var cnt = {}; M.forEach(function (m) { cnt[m.k] = (cnt[m.k] || 0) + 1; });
    if (PJ.msk && !cnt[PJ.msk]) PJ.msk = '';
    var L = M.filter(function (m) { return !PJ.msk || m.k === PJ.msk; });
    var chips = '<div class="pjchips"><button class="pjchip all' + (!PJ.msk ? ' on' : '') + '" data-pjmk="">Усі <b>' + M.length + '</b></button>' +
      MSK.filter(function (k) { return cnt[k[0]]; }).map(function (k) { return '<button class="pjchip' + (PJ.msk === k[0] ? ' on' : '') + (k[0] === 'open' ? ' hot' : '') + '" data-pjmk="' + k[0] + '">' + k[1] + ' <b>' + cnt[k[0]] + '</b></button>'; }).join('') + '</div>';
    var info = '<div class="pjsumln">Тендери з ваших категорій товарів у клініках, з якими вже були проєкти (за ЄДРПОУ або назвою з таблиці проєктів), але яких немає в таблиці' + (PJ.mgr ? ' · лише клініки менеджера <b>' + esc(PJ.mgr) + '</b>' : '') + '.</div>';
    var cols = [['Замовник', function (m) { return '<b>' + esc(cut(orgShort(m.x.org || m.c.cl), 60)) + '</b><span class="sm">' + esc(m.c.mg.join(', ')) + ' · ' + m.c.n + ' ' + plural(m.c.n, 'проєкт', 'проєкти', 'проєктів') + ' у таблиці</span>'; }, 'w'],
      ['Тендер', function (m) { return '<button class="lnk tl2" data-open-t="' + esc(m.x.id) + '" title="' + esc(m.x.what) + '">' + esc(cut(m.x.what, 80)) + '</button><span class="sm">' + esc(m.x.t.tid) + ' <a href="' + esc(F.prozorroUrl(m.x.t)) + '" target="_blank" rel="noopener" title="Відкрити на ProZorro">↗</a></span>'; }, 'w'],
      ['Сума', function (m) { return '<b>' + short(m.x.val) + ' ₴</b>'; }, 'n num'],
      ['Подання / статус', function (m) { return m.k === 'open' ? pjWhen(m.x.end, 'минуло') : '<span class="sm">' + esc(F.statusName(m.x.st)) + '</span><br><small class="faint">оголошено ' + dfull(m.x.pub) + '</small>'; }, 'sm num'],
      ['Переможець', function (m) { var w = m.x.wins.concat(m.x.pend || []); return (m.k === 'part' ? '<span class="pjtag">ми брали участь</span><br>' : '') + (w.length ? '<span class="sm">' + esc(cut(orgShort(w[0].n), 50)) + (w.length > 1 ? ' +' + (w.length - 1) : '') + '</span>' : '<span class="faint">ще немає</span>'); }, 'sm']];
    PJX.miss = function () { pjXlsx('Пропущені тендери', [['Що', '', 26, function (m) { return (MSK.filter(function (k) { return k[0] === m.k; })[0] || ['', ''])[1]; }], ['Замовник', 'w', 44, function (m) { return m.x.org; }], ['ЄДРПОУ', '', 11, function (m) { return m.x.t.edr; }],
      ['Менеджер клініки', '', 22, function (m) { return m.c.mg.join(', '); }], ['Тендер', 'w', 60, function (m) { return m.x.what; }], ['Сума', 'm', 14, function (m) { return m.x.val; }], ['Оголошено', 'd', 12, function (m) { return m.x.pub; }],
      ['Подання до', 'd', 12, function (m) { return m.x.end || ''; }], ['Статус', '', 20, function (m) { return F.statusName(m.x.st); }], ['Переможець', 'w', 30, function (m) { var w = m.x.wins.concat(m.x.pend || []); return w.map(function (x) { return x.n; }).join('; '); }],
      ['ProZorro', 'l', 26, function (m) { return [m.x.t.tid, F.prozorroUrl(m.x.t)]; }]], L); };
    return pjModal('miss', 'Пропущені тендери', L.length ? pjXlBtn('miss') : '', info + chips + (L.length ? pjTbl(L, cols) : pjNone('Пропущених тендерів не знайдено')));
  }
  function pjHotView(S) {
    var n = 0; S.forEach(function (s) { n += s[2].length; });
    var body = S.filter(function (s) { return s[2].length; }).map(function (s) {
      var rows = s[2].map(function (e) {
        var r = e.r, m = e.m, t0 = sod(Date.now()), late = e.when && e.when < t0;
        var who = r ? '<b>' + esc(cut(orgShort(r.cl), 60)) + '</b><span class="sm">' + esc(r.id) + ' · ' + esc(r.mgr) + (r.br ? ' · ' + esc(cut(r.br, 30)) : '') + '</span>'
          : '<b>' + esc(cut(orgShort(m.x.org), 60)) + '</b><span class="sm">' + esc(m.c.mg.join(', ')) + ' · <button class="lnk" data-open-t="' + esc(m.x.id) + '">' + esc(m.x.t.tid) + '</button></span>';
        return '<tr><td class="sm num" style="white-space:nowrap">' + (e.when ? pjWhen(e.when, late ? 'минуло' : '') : '<span class="faint">—</span>') + '</td><td class="w">' + who + '</td><td class="sm">' + esc(cut(e.txt || '', 90)) + '</td><td class="n num">' + (e.sum ? '<b>' + short(e.sum) + ' ₴</b>' : '') + '</td></tr>';
      }).join('');
      return '<div class="pjhs"><h4>' + esc(s[1]) + ' <b>' + s[2].length + '</b></h4><div class="pjtw"><table class="pltbl pjt"><tbody>' + rows + '</tbody></table></div></div>';
    }).join('');
    return pjModal('hot', 'Що горить цього тижня', 'на ' + dfull(Date.now()), body || pjNone('Цього тижня нічого термінового'));
  }
  function projView() {
    var h = '<div class="bar"><h1>Проєкти</h1>';
    if (PJ.st === 'ok') {
      h += '<span class="seg">' + pjYears().concat(['all']).map(function (y) { return '<button data-pjy="' + y + '" class="' + (PJ.y === y ? 'on' : '') + '">' + (y === 'all' ? 'Усі роки' : y) + '</button>'; }).join('') + '</span>' +
        '<span class="seg">' + [['', 'Усі'], ['direct', 'Прямі'], ['partner', 'Партнерські']].map(function (k) { return '<button data-pjk="' + k[0] + '" class="' + (PJ.kind === k[0] ? 'on' : '') + '">' + k[1] + '</button>'; }).join('') + '</span>';
    }
    h += '<span class="grow"></span><label class="search">' + ICON.find + '<input id="pjq" placeholder="Клієнт, № проєкту, коментар…" value="' + esc(PJ.q) + '" autocomplete="off"></label>' +
      '<button class="f" data-pjr="1"' + (PJ.busy ? ' disabled' : '') + '>' + (PJ.busy ? 'Оновлюю…' : 'Оновити') + '</button></div>';
    var XM, XZ, XH;
    if (PJ.st === 'ok') {
      var CY0 = new Date().getFullYear(), AY = pjRows();   // усі фільтри сторінки, і рік теж
      XM = pjMiss(); XZ = pjPz(PJ.y !== 'all' ? AY : AY.filter(function (r) { return !/^20\d\d$/.test(r.y) || +r.y >= CY0 - 1 || r.sg === 'work' || r.sg === 'bid' || r.sg === 'ship'; })); XH = pjHot(AY, XM, XZ);
      h += pjFilters({ hot: XH.reduce(function (a, s) { return a + s[2].length; }, 0), pz: XZ.L.filter(function (z) { return z.k !== 'nolink'; }).length, pzA: XZ.L.length, miss: XM.length, open: XM.filter(function (m) { return m.k === 'open'; }).length });
    }
    if (PJ.st !== 'ok') {
      pjPull();
      var msg = PJ.busy || !PJ.st ? 'Завантажую проєкти…' : PJ.st === 'old' ? 'Скрипт на сервері ще старий: оновіть файл auth у Apps Script і зробіть нове розгортання.' : esc(PJ.err || 'Не вдалося отримати проєкти.');
      return h + '<section class="card nodata rise" style="height:220px">' + msg + '</section>';
    }
    var R = pjRows(), RS = pjRows('stage'), now = Date.now(), CY = String(new Date().getFullYear());
    var W = R.filter(PJ_BLK.work[1]), C = pjConv(R), Mv = R.filter(PJ_BLK.move[1]);
    var A = R, Cs = A.filter(PJ_BLK.cash[1]), cDebt = pjSum(Cs, function (r) { return r.debt; }), cTo = pjSum(Cs, function (r) { return r.sg === 'ship' ? r.to : 0; });
    var BG = pjBgRows(A), bgAct = BG.filter(function (b) { return b.s === 'act' || b.s === 'soon'; }), bgSoon = BG.filter(function (b) { return b.s === 'soon'; });
    var kc = function (k, main) { return '<div class="card kpi rise pjl' + (main ? ' main pjacc' : '') + (PJ.blk === k ? ' on' : '') + '" data-pjl="' + k + '" title="Клік — показати на всій сторінці лише ці проєкти">'; };
    var P = plural;
    // ---- KPI (клік — фільтр усієї сторінки)
    h += '<section class="kpis pjk">' +
      kc('work', 1) + '<div class="k">На пропрацюванні</div><div class="v num">' + num(W.length) + '</div><div class="d">' + short(pjSum(W)) + ' ₴ за КП · ' + num(W.filter(function (r) { return r.wip; }).length) + ' з позначкою «на пропрацюванні»</div></div>' +
      kc('cash') + '<div class="k">Гроші, які мають зайти</div><div class="v num">' + short(cDebt + cTo) + ' ₴</div><div class="d">актуально · не оплачено ' + short(cDebt) + ' ₴ · ще відвантажити ' + short(cTo) + ' ₴</div></div>' +
      kc('won') + '<div class="k">Реалізовано й виграно</div><div class="v num">' + short(C.ws) + ' ₴</div><div class="d">' + num(C.w) + ' ' + P(C.w, 'проєкт', 'проєкти', 'проєктів') + '</div></div>' +
      kc('conv') + '<div class="k">Конверсія</div><div class="v num">' + (C.p == null ? '—' : pct(C.p)) + '</div><div class="d">виграно ' + num(C.w) + ' з ' + num(C.w + C.l) + ' завершених · за сумою ' + (C.ws + C.ls ? pct(C.ws / (C.ws + C.ls)) : '—') + '</div></div>' +
      kc('bg') + '<div class="k">Діючі банківські гарантії</div><div class="v num">' + short(pjSum(bgAct, function (b) { return b.r.bg; })) + ' ₴</div><div class="d">' + num(bgAct.length) + ' ' + P(bgAct.length, 'гарантія', 'гарантії', 'гарантій') + (bgSoon.length ? ' · <span class="soon">' + num(bgSoon.length) + ' спливають ≤ 30 дн.</span>' : '') + '</div></div></section>';
    // ---- воронка етапів (клік — фільтр)
    var tot = pjSum(RS) || 1;
    h += '<section class="card ch rise pjfun"><h3>Етапи проєктів<span class="r">клік — фільтр · ширина = сума</span></h3><div class="pjbar">' + PJ_ST.map(function (s) {
        var L = RS.filter(function (r) { return r.sg === s[0]; }), v = pjSum(L); if (!L.length) return '';
        return '<button data-pjs="' + s[0] + '" class="' + (PJ.stage === s[0] ? 'on' : PJ.stage ? 'dim' : '') + '" style="--c:' + s[2] + ';flex:' + Math.max(0.04, v / tot).toFixed(3) + '" title="' + esc(s[1]) + ': ' + num(L.length) + ' · ' + money(v) + '"><b>' + esc(s[1]) + '</b><span>' + num(L.length) + ' · ' + short(v) + ' ₴</span></button>';
      }).join('') + '</div></section>';
    var TOPI = h.length;   // одразу під картками й етапами — регіони, присутність, бренди, пропрацювання
    if (PJ.kind === 'partner') h += pjPartners(R, A);
    // ---- менеджери (лише у вікні — кнопка «Менеджери» біля фільтрів)
    var M = {}, mo = function (k) { return M[k] || (M[k] = { n: 0, w: 0, ws: 0, ww: 0, l: 0, debt: 0, to: 0 }); };
    pjRows('mgr').forEach(function (r) { r.mgrs.forEach(function (mg) { var o = mo(mg); o.n++; if (r.sg === 'work' || r.sg === 'bid') { o.w++; o.ws += r.v; } if (r.sg === 'done' || r.sg === 'ship') { o.ww += r.v; } if (r.sg === 'lost') o.l++; }); });
    pjRows('mgr').forEach(function (r) { if (r.debt > 0 || r.to > 1) r.mgrs.forEach(function (mg) { var o = mo(mg); o.debt += r.debt; o.to += r.to; }); });
    var mk = Object.keys(M).sort(function (a, b) { return M[b].ww + M[b].ws - (M[a].ww + M[a].ws); });
    h += '<section class="card ch tbl pjmg"><h3>Менеджери<span class="r">клік по рядку — фільтр сторінки · гроші — лише актуальні проєкти</span></h3><div style="overflow:auto"><table class="pltbl"><thead><tr><th>Менеджер</th><th style="text-align:right">Проєктів</th><th style="text-align:right">Пропрацювання</th><th style="text-align:right">Виграно / реалізовано</th><th style="text-align:right">Конверсія</th><th style="text-align:right">Ще відвантажити*</th><th style="text-align:right">Не оплачено*</th></tr></thead><tbody>' +
      mk.map(function (k) { var o = M[k], w = pjRows('mgr').filter(function (r) { return r.mgrs.indexOf(k) >= 0; }), cv = pjConv(w);
        return '<tr class="' + (PJ.mgr === k ? 'on' : '') + '" data-pjm="' + esc(k) + '"><td><b>' + esc(k) + '</b></td><td class="n num">' + num(o.n) + '</td><td class="n num">' + (o.w ? num(o.w) + ' · <b>' + short(o.ws) + ' ₴</b>' : '—') + '</td><td class="n num">' + (cv.w ? num(cv.w) + ' · <b>' + short(o.ww) + ' ₴</b>' : '—') + '</td>' +
          '<td class="n num">' + (cv.p == null ? '—' : '<span class="pjcv" style="--p:' + Math.round(cv.p * 100) + '%">' + pct(cv.p) + '</span>') + '</td><td class="n num">' + (o.to > 1 ? short(o.to) + ' ₴' : '—') + '</td><td class="n num">' + (o.debt > 1 ? '<span class="late">' + short(o.debt) + ' ₴</span>' : '—') + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
    // ---- пропрацювання (акцент): на сторінці 10, у вікні — усі
    // «Реалізовано»: статуси 4–8 (підготовка до тендеру … повністю відвантажено), без «Реалізовано ч/з партнера»
    var stNo = function (r) { var m = r.st.match(/^\s*(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : null; };
    var dnP = function (r) { if (/ч\/з партнер/i.test(r.st)) return false;
      if (r.kind === 'direct') { var n = stNo(r); return n != null && n >= 4 && n < 9; }
      return r.sg === 'ship' || r.sg === 'done' || /підготовк|кваліфікац|наша участь|підписання договору/i.test(r.st); };
    var DM = PJ.wmode === 'done', Dn = R.filter(function (r) { return dnP(r) && (!PJ.y || PJ.y === 'all' || !r.y || r.y === PJ.y); }), W0 = DM ? Dn : W;
    var urg = function (r) { var d = pjDays(r.dl); return d == null ? 1e6 : d < 0 ? -1e6 + d : d; };
    var Wl = W0.slice().sort(DM ? function (a, b) { return (b.cd || 0) - (a.cd || 0) || b.acc - a.acc; } : function (a, b) { return (b.wip - a.wip) || urg(a) - urg(b) || b.v - a.v; });
    var stale = DM ? 0 : W.filter(function (r) { return r.dl && r.dl < now; }).length, oldW = DM ? 0 : W.filter(function (r) { return r.y && r.y < CY; }).length;
    var stN = function (r) { return r.st.replace(/^\d+(\.\d+)?\.?\s*/, ''); };
    // клік по клієнту чи менеджеру в рядку — фільтр лише цього блоку
    var lkC = function (r) { var on = PJ.wc === r.cl; return '<button class="pjlk' + (on ? ' on' : '') + '" data-pjwc="' + esc(r.cl) + '" title="' + (on ? 'Прибрати фільтр за клієнтом' : 'Показати в цьому блоці лише проєкти цього клієнта') + '"><b>' + esc(cut(orgShort(r.cl), 70)) + '</b></button>'; };
    var lkM = function (r) { return r.mgrs.map(function (mg) { var on = PJ.wm === mg; return '<button class="pjlk' + (on ? ' on' : '') + '" data-pjwm="' + esc(mg) + '" title="' + (on ? 'Прибрати фільтр за менеджером' : 'Показати в цьому блоці лише проєкти цього менеджера') + '">' + esc(mg) + '</button>'; }).join('<br>'); };
    var cl0 = function (r) { return lkC(r) + '<span class="sm">' + esc((r.reg || r.reg0).replace(' обл.', '')) + '</span>' + (!DM && r.wip ? '<span class="pjtag">на пропрацюванні</span>' : '') + (!DM && r.y && r.y < CY ? '<span class="pjtag old">з ' + esc(r.y) + ' р. — оновіть статус</span>' : '') + (r.pzi ? '<span class="pjtag pz" title="ProZorro: ' + esc(r.pzi.pz + ' → ' + r.pzi.fix) + '">ProZorro: ' + esc(cut(r.pzi.pz, 46)) + '</span>' : ''); };
    var cSum = DM ? ['Акцептована вартість', function (r) { return r.acc ? '<b>' + short(r.acc) + ' ₴</b>' : r.kp ? '<span class="faint" title="Акцептованої вартості ще немає — показано суму КП">КП ' + short(r.kp) + ' ₴</span>' : '<span class="faint">не вказано</span>'; }, 'n num', 'acc']
      : ['Сума КП', function (r) { return r.kp ? '<b>' + short(r.kp) + ' ₴</b>' : '<span class="late">немає КП</span>'; }, 'n num', 'kp'];
    var cDate = DM ? ['Дата підписання договору', function (r) { return r.cd ? dfull(r.cd) : '<span class="faint">' + (r.kind === 'direct' ? 'не вказано' : 'немає в таблиці') + '</span>'; }, 'sm num', 'cd']
      : ['Строк подання', function (r) { return r.dl ? pjWhen(r.dl, 'строк минув') + (r.dl < now ? '<br><small class="late">оновіть статус</small>' : '') : '<span class="faint">не вказано</span>'; }, 'sm num', 'dl'];
    var cW = [['№', function (r) { return '<b>' + esc(r.id) + '</b><br><small class="faint">' + (r.kind === 'direct' ? 'прямий' : 'партнер.') + (r.type ? ' · ' + esc(r.type) : '') + '</small>'; }, 'sm', 'id'],
      ['Клієнт', cl0, 'w', 'cl'], ['Менеджер', lkM, 'sm', 'mgr'], ['Товар', function (r) { return esc(cut(r.br, 30)); }, 'sm', 'br'],
      ['Статус', function (r) { return esc(cut(stN(r), 34)); }, 'sm', 'st'], cSum, cDate,
      ['Коментар', function (r) { return '<span class="sm" title="' + esc(r.note) + '">' + esc(cut(r.note, 90)) + '</span>'; }, '']];
    var cWm = [cW[1], cW[2], DM ? cW[3] : cW[4], cW[5], [DM ? 'Договір' : 'Строк', cW[6][1], cW[6][2], cW[6][3]]];
    // чипи статусів рахуємо з урахуванням фільтра менеджера/клієнта
    var wMC = function (r) { return (!PJ.wm || r.mgrs.indexOf(PJ.wm) >= 0) && (!PJ.wc || r.cl === PJ.wc); };
    var W1 = W0.filter(wMC);
    var SG = {}, SGn = {}; W1.forEach(function (r) { var k = stN(r) || r.st; SG[k] = (SG[k] || 0) + 1; if (SGn[k] == null) SGn[k] = (r.kind === 'direct' ? 0 : 100) + (stNo(r) == null ? 99 : stNo(r)); });
    var oldW1 = DM ? 0 : W1.filter(function (r) { return r.y && r.y < CY; }).length;
    // кілька статусів одночасно: рядок підходить, якщо має будь-який з вибраних; «з минулих років» — додаткова умова (і)
    PJ.wst = PJ.wst.filter(function (k) { return k === '__old' ? oldW1 : SG[k]; });
    var wSt = PJ.wst.filter(function (k) { return k !== '__old'; }), wOld = PJ.wst.indexOf('__old') >= 0;
    var wF = function (r) { return wMC(r) && (!wSt.length || wSt.indexOf(stN(r) || r.st) >= 0) && (!wOld || (r.y && r.y < CY)); };
    var WlF = Wl.filter(wF);
    if (PJ.wsort.k) {   // сортування клікам по заголовку: №, клієнт, менеджер, товар, статус, сума, дата
      var SK = { id: function (r) { return (+r.y || 0) * 1e5 + (parseInt(r.id, 10) || 0); }, kp: function (r) { return r.kp || 0; }, dl: function (r) { return r.dl || 9e15; },
        acc: function (r) { return r.acc || 0; }, cd: function (r) { return r.cd || 0; },
        cl: function (r) { return orgShort(r.cl).toLowerCase(); }, mgr: function (r) { return r.mgr.toLowerCase(); }, br: function (r) { return r.br.toLowerCase(); }, st: function (r) { return stN(r).toLowerCase(); } }[PJ.wsort.k];
      if (SK) WlF = WlF.slice().sort(function (a, b) { var x = SK(a), y = SK(b); return (x < y ? -1 : x > y ? 1 : 0) * PJ.wsort.d; });
    }
    var chip = function (k, t, n, cls) { return '<button class="pjchip' + (cls ? ' ' + cls : '') + ((k ? PJ.wst.indexOf(k) >= 0 : !PJ.wst.length) ? ' on' : '') + '" data-pjws="' + esc(k) + '" title="' + (!k ? 'Показати всі проєкти' : PJ.wst.indexOf(k) >= 0 ? 'Прибрати з вибору' : 'Додати до вибору — можна вибрати кілька') + '">' + esc(cut(t, 40)) + ' <b>' + n + '</b></button>'; };
    var fch = (PJ.wm ? '<button class="pjchip sel" data-pjwm="' + esc(PJ.wm) + '" title="Прибрати фільтр за менеджером">Менеджер: ' + esc(PJ.wm) + ' ✕</button>' : '') +
      (PJ.wc ? '<button class="pjchip sel" data-pjwc="' + esc(PJ.wc) + '" title="Прибрати фільтр за клієнтом">Клієнт: ' + esc(cut(orgShort(PJ.wc), 40)) + ' ✕</button>' : '');
    var sgc = fch + chip('', 'Усі', W1.length, 'all') + Object.keys(SG).sort(DM ? function (a, b) { return SGn[a] - SGn[b]; } : function (a, b) { return SG[b] - SG[a]; }).map(function (k) { return chip(k, k, SG[k]); }).join('') + (oldW1 ? chip('__old', 'з минулих років', oldW1, 'old') : '');
    var hintW = '<div class="pjhint">Статусів можна вибрати кілька · клік по клієнту чи менеджеру в рядку — лише його проєкти в цьому блоці</div>';
    var noneW = pjNone(PJ.wm || PJ.wc ? 'За цим фільтром проєктів немає' : DM ? 'Реалізованих проєктів немає' : 'Проєктів на пропрацюванні немає');
    var wTitle = '<span class="pjwmd"><button class="' + (DM ? '' : 'on') + '" data-pjwmode="">Пропрацювання</button><button class="' + (DM ? 'on' : '') + '" data-pjwmode="done">Реалізовано</button></span>';
    var sumW = '<div class="pjsumln">' + (WlF.length !== W0.length ? num(WlF.length) + ' з ' : '') + num(W0.length) + ' ' + P(W0.length, 'проєкт', 'проєкти', 'проєктів') + ' · ' + short(DM ? pjSum(WlF, function (r) { return r.acc; }) : pjSum(WlF)) + (DM ? ' ₴ акцептовано' : ' ₴ за КП') + (stale ? ' · <span class="late">' + stale + ' зі строком, що минув</span>' : '') + '</div>';
    var WX = DM ? [['Сума КП', 'm', 14, function (r) { return r.kp; }], ['Акцептована вартість', 'm', 16, function (r) { return r.acc; }], ['Дата договору', 'd', 12, function (r) { return r.cd; }], ['Відвантажено', 'm', 14, function (r) { return r.ship; }], ['Оплачено', 'm', 14, function (r) { return r.paid; }]]
      : [['Сума КП', 'm', 14, function (r) { return r.kp; }], ['Строк подання', 'd', 12, function (r) { return r.dl; }], ['Тип процедури', '', 14, function (r) { return r.type; }]];
    PJX.work = function () { pjXlsx(DM ? 'Реалізовано' : 'Пропрацювання', PJXC.concat(WX, PJXE), WlF); };
    var wH = pjBox({ cls: 'pjw' + (DM ? ' pjdm' : ''), blk: DM ? '' : 'work', xl: WlF.length ? 'work' : '', key: 'Пропрацювання', title: wTitle,
      right: '',
      mini: sumW + '<div class="pjchips">' + sgc + '</div>' + hintW + (WlF.length ? '<div class="pjscroll">' + pjTable(WlF, cWm) + '</div>' : noneW),
      more: WlF.length ? 'Розгорнути з коментарями' : '',
      full: sumW + '<div class="pjchips">' + sgc + '</div>' + hintW + (WlF.length ? pjTable(WlF, cW) : noneW) });
    // ---- гроші й гарантії поруч
    h += '<section class="grid pjg pj2c" style="margin-top:12px">' + pjCash(Cs, cDebt, cTo, A.filter(PJ_BLK.old[1])) + pjBgView(BG) + '</section>';
    // ---- присутність у клініках
    // ---- регіони · бренди
    var Bm = {}; pjRows('brand').forEach(function (r) { r.brands.forEach(function (b) { var o = Bm[b] || (Bm[b] = { w: 0, d: 0, n: 0, l: 0, wn: 0 }); var s = r.v / r.brands.length; o.n++; if (r.sg === 'work' || r.sg === 'bid') o.w += s; if (r.sg === 'done' || r.sg === 'ship') { o.d += s; o.wn++; } if (r.sg === 'lost') o.l++; }); });
    var bk = Object.keys(Bm).sort(function (a, b) { return Bm[b].w + Bm[b].d - Bm[a].w - Bm[a].d; }), bmx = bk.length ? d3.max(bk, function (k) { return Bm[k].w + Bm[k].d; }) || 1 : 1;
    var brow = function (k) { var o = Bm[k], on = PJ.brand === k, cv = o.wn + o.l ? o.wn / (o.wn + o.l) : null;
      return '<button class="plbr' + (on ? ' on' : '') + (PJ.brand && !on ? ' dim' : '') + '" data-pjb="' + esc(k) + '"><span class="n">' + esc(k) + '<small>' + num(o.n) + ' ' + P(o.n, 'проєкт', 'проєкти', 'проєктів') + (cv != null ? ' · конверсія ' + pct(cv) : '') + '</small></span><b class="num">' + short(o.d + o.w) + ' ₴</b><span class="bar pj2"><i style="width:' + (o.d / bmx * 100).toFixed(1) + '%;background:#2E9E6B"></i><i style="width:' + (o.w / bmx * 100).toFixed(1) + '%;background:#E08A1E"></i></span></button>'; };
    var regH = '<div class="card ch rise pjreg"><h3>Регіони<span class="r">клік — фільтр</span></h3><div class="hint">Пропрацювання + виграні, без втрачених і перенесених</div><div class="mapw plmap" id="pjmap"><div class="legend">менше<i style="background:var(--q1)"></i><i style="background:var(--q2)"></i><i style="background:var(--q3)"></i><i style="background:var(--q4)"></i><i style="background:var(--q5)"></i><i style="background:var(--q6)"></i>більше</div></div></div>';
    var brH = '<div class="card ch rise pjbr"><h3>Бренди<span class="r">клік — фільтр</span></h3><div class="hint"><i class="pjsw" style="--c:#2E9E6B"></i>виграно / реалізовано <i class="pjsw" style="--c:#E08A1E"></i>пропрацювання</div>' +
      '<div class="pjbody"><div class="pjmini"><div class="plb">' + bk.map(function (k, i) { var x = brow(k); return i < 9 ? x : x.replace('class="plbr', 'class="plbr pjbx'); }).join('') + '</div>' + (bk.length > 9 ? '<div class="pjmore"><button class="f" data-act="cbig">Усі ' + bk.length + ' брендів ↗</button></div>' : '') + '</div><div class="pjfull"><div class="plb">' + bk.map(brow).join('') + '</div></div></div></div>';
    // ---- що потребує дій (компактно)
    var cS = [['', function (r) { return '<b>' + esc(cut(orgShort(r.cl), 48)) + '</b><span class="sm">' + esc(r.id) + ' · ' + esc(r.mgr) + (r.y ? ' · ' + esc(r.y) : '') + '</span>'; }, 'w']];
    var T20 = R.filter(PJ_BLK.i20[1]).sort(function (a, b) { return b.s20 - a.s20; });
    var Doc = R.filter(pjDocP).sort(function (a, b) { return b.v - a.v; });
    var act = function (title, sub, L, cols, empty, blk) {
      return pjBox({ title: title, right: sub, blk: blk, mini: L.length ? pjTable(L, cols, 4, false) : pjNone(empty), more: L.length > 4 ? 'Усі ' + num(L.length) : '', full: L.length ? pjTable(L, cols, 1e9, false) : pjNone(empty) });
    };
    var cMv = [cS[0], ['', function (r) { return esc(cut(stN(r), 30)); }, 'sm'], ['', function (r) { return '<b>' + short(r.v) + ' ₴</b>'; }, 'n num']];
    h += '<section class="grid pjg ' + (T20.length ? 'pj2c' : 'pj3c') + '" style="margin-top:12px">' +
      (T20.length ? act('Намір на +20%, а ДУ ще немає', num(T20.length), T20, [cS[0], ['', function (r) { return r.s20 ? '<b>' + short(r.s20) + ' ₴</b>' : '—'; }, 'n num']], 'Немає', 'i20') : '') +
      act('Немає договору / накладних', num(Doc.length), Doc, [cS[0], ['', function (r) { return '<small>договір: ' + esc(r.docC || '—') + '<br>накладні: ' + esc(r.docN || '—') + '</small>'; }, 'sm']], 'Усі документи на місці', 'doc') +
      (Mv.length ? act('Перенесено', short(pjSum(Mv)) + ' ₴ за КП', Mv.slice().sort(function (a, b) { return b.v - a.v; }), cMv, '', 'move') : '') +
      pjLost(R, cMv) + '</section>';
    // ---- види процедур і роки
    var TY = {}; R.forEach(function (r) { var k = pjType(r); (TY[k] = TY[k] || []).push(r); });
    var YR = {}; pjRows('y').filter(function (r) { return /^20\d\d$/.test(r.y); }).forEach(function (r) { (YR[r.y] = YR[r.y] || []).push(r); });
    var yk = Object.keys(YR).sort(), ymx = d3.max(yk, function (y) { return pjConv(YR[y]).ws; }) || 1;
    var tk = Object.keys(TY).sort(function (a, b) { return TY[b].length - TY[a].length; });
    var trow = function (k) { var L = TY[k], cv = pjConv(L); return '<tr><td><b>' + esc(k) + '</b></td><td class="n num">' + num(L.length) + '</td><td class="n num">' + num(cv.w) + '</td><td class="n num">' + (cv.p == null ? '—' : pct(cv.p)) + '</td><td class="n num">' + short(pjSum(L) / L.length) + ' ₴</td></tr>'; };
    var thd = '<div class="pjtw"><table class="pltbl"><thead><tr><th>Вид</th><th style="text-align:right">Проєктів</th><th style="text-align:right">Виграно</th><th style="text-align:right">Конверсія</th><th style="text-align:right">Середня сума</th></tr></thead><tbody>';
    h += '<section class="grid pjg pj2c" style="margin-top:12px">' +
      pjBox({ title: 'Вид процедури', right: '<span title="ВТ — відкриті торги, ЗПП — запит пропозицій, ПД — прямий договір">ВТ · ЗПП · ПД</span>', mini: thd + tk.slice(0, 4).map(trow).join('') + '</tbody></table></div>', more: tk.length > 4 ? 'Усі ' + tk.length : '', full: thd + tk.map(trow).join('') + '</tbody></table></div>' }) +
      '<div class="card ch rise"><h3>Роки<span class="r">з урахуванням фільтрів</span></h3><div class="hint">Сума виграних і реалізованих · конверсія завершених</div><div class="pjyr">' +
      yk.map(function (y) { var cv = pjConv(YR[y]); return '<button data-pjy="' + y + '" class="' + (PJ.y === y ? 'on' : '') + '"><span class="n">' + y + '</span><span class="b"><i style="width:' + Math.max(1, cv.ws / ymx * 100).toFixed(1) + '%"></i></span><b class="num">' + short(cv.ws) + ' ₴</b><span class="faint num">' + num(YR[y].length) + ' пр. · ' + (cv.p == null ? '—' : pct(cv.p)) + '</span></button>'; }).join('') + '</div></div></section>';
    h = h.slice(0, TOPI) + '<section class="grid pjtop" style="margin-top:12px">' + regH + pjPres(A) + '</section><section class="grid pjtop pjrow2">' + brH + wH + '</section>' + h.slice(TOPI);
    h += pjHotView(XH) + pjPzView(XZ) + pjMissView(XM);
    var mi = function (t, x) { return '<div><b>' + t + '</b>' + x + '</div>'; };
    h += '<div class="method pjmeth">' +
      mi('Звідки дані', 'Аркуші «Проекти прямі» і «Проекти партнерські» з таблиці проєктів (копії й архіви не беруться). Сторінка доступна лише адміністраторам.') +
      mi('Фільтри', 'Рік, прямі/партнерські, етап, менеджер, регіон, бренд, процедура, партнер і пошук діють на всі блоки: картки, гроші, гарантії, присутність, «Що горить», звірку з ProZorro і пропущені тендери. Блоки «Етапи», «Менеджери», «Регіони», «Бренди» й «Роки» самі є перемикачами свого фільтра: у них видно всі варіанти, а вибраний підсвічено. «Партнери за роками» завжди порівнюють роки між собою.') +
      mi('Як читати блоки', 'Кожен блок показано коротко: кнопка ↗ у заголовку відкриває його повністю у вікні, «Лише ці» залишає на всій сторінці лише його проєкти, «Excel» вивантажує таблицю.') +
      mi('Пропрацювання', 'Статуси 1–3: запланований, розробка ТЗ, бронь, МТВ, очікування запуску, «в розвиток». У поточному році показуються й такі проєкти з минулих років — їм варто оновити статус.') +
      mi('Перемикач «Реалізовано»', 'Прямі проєкти зі статусами 4–8; партнерські — на етапі підготовки, кваліфікації, підписання договору чи відвантаження. Лише за вибраний рік.') +
      mi('Не враховуються', 'Партнерські проєкти зі статусом «Наша участь» — ніде на сторінці. Спільні записи менеджерів («Прізвище1/Прізвище2») зараховуються кожному з них.') +
      mi('Етапи й суми', '«Реалізовано» — повністю відвантажено або через партнера; «втрачено» — відмінено або тендер не відбувся. Сума — акцептована вартість для виграних, інакше сума КП. Конверсія — виграні серед завершених.') +
      mi('Гроші, які мають зайти', '«Не оплачено» = відвантажено мінус оплачено; «ще відвантажити» = «Довантажити» у виграних' + (PJ.np.length ? '; роки без позначених оплат (' + esc(PJ.np.map(function (k) { var p = k.split('|'); return (p[0] === 'direct' ? 'прямі ' : 'партнерські ') + p[1]; }).join(', ')) + ') боргом не вважаються' : '') + '.') +
      mi('БГ', 'Колонка «БГ»; гарантія діє до «Подовження договору ДО» або «Договір діє ДО».') +
      mi('Присутність у клініках', 'Клініка × бренд за вибраний рік (або за всі роки).') +
      mi('Партнери', 'Вкладка «Партнерські», колонка «Партнер»; де вона порожня (переважно до 2025 року), береться перший «Учасник». Назви зводяться без форми власності (ТОВ, ФОП, ПП).') +
      mi('Звірка з ProZorro і пропущені тендери', 'Перевіряються лише тендери, які є в базі сайту, тобто за нашими кодами ДК.') +
      '</div>';
    return h;
  }
  function pjFilters(X) {
    X = X || {};
    var opt = function (key, label, fn, name) {
      var o = {}; pjRows(key).forEach(function (r) { [].concat(fn(r)).forEach(function (v) { if (v) o[v] = (o[v] || 0) + 1; }); });
      if (PJ[key] && !o[PJ[key]]) o[PJ[key]] = 0;
      var ks = Object.keys(o).sort(function (a, b) { return o[b] - o[a] || a.localeCompare(b, 'uk'); });
      if (key === 'stage') ks = PJ_ST.map(function (s) { return s[0]; }).filter(function (k) { return k in o; });
      if (!ks.length) return '';
      return '<label class="pjsel' + (PJ[key] ? ' on' : '') + '"><span>' + label + '</span><select data-pjf="' + key + '"><option value="">Усі</option>' +
        ks.map(function (k) { return '<option value="' + esc(k) + '"' + (PJ[key] === k ? ' selected' : '') + '>' + esc(name ? name(k) : k) + ' (' + o[k] + ')</option>'; }).join('') + '</select></label>';
    };
    var any = PJ.mgr || PJ.reg || PJ.brand || PJ.stage || PJ.type || PJ.pt || PJ.blk || PJ.q || PJ.cl;
    var cln = PJ.cl && (PJ.R.filter(function (r) { return pjClKey(r) === PJ.cl; })[0] || {}).cl;
    var xb = '<button class="f pjxb' + (X.hot ? ' hot' : '') + '" data-act="pjopen" data-pk="hot" title="Строки подання, поставки, гарантії й договори на найближчі дні">Що горить' + (X.hot ? ' <i class="pjbadge">' + X.hot + '</i>' : '') + '</button>' +
      '<button class="f pjxb" data-act="pjopen" data-pk="pz" title="Порівняти статуси в таблиці з тим, що зараз у ProZorro">Звірка з ProZorro' + (X.pzA ? ' <i class="pjbadge' + (X.pz ? '' : ' g') + '">' + (X.pz || X.pzA) + '</i>' : '') + '</button>' +
      '<button class="f pjxb" data-act="pjopen" data-pk="miss" title="Тендери у ваших клініках, яких немає в таблиці проєктів">Пропущені тендери' + (X.miss ? ' <i class="pjbadge' + (X.open ? '' : ' g') + '" title="' + (X.open ? X.open + ' ще відкриті' : 'усі вже закриті') + '">' + (X.open || X.miss) + '</i>' : '') + '</button>';
    var mb = '<button class="f pjmb" data-act="pjmgr" title="Відкрити таблицю менеджерів"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="6" cy="5.5" r="2.5"/><path d="M1.5 14c0-2.5 2-4.2 4.5-4.2s4.5 1.7 4.5 4.2"/><path d="M10.5 3.3a2.3 2.3 0 0 1 0 4.4M12 9.9c1.5.5 2.5 2 2.5 4.1"/></svg>Менеджери</button>';
    return '<div class="bar pjf">' +
      opt('stage', 'Етап', function (r) { return r.sg; }, function (k) { return PJ_SN[k][1]; }) +
      opt('mgr', 'Менеджер', function (r) { return r.mgrs; }) +
      opt('reg', 'Регіон', function (r) { return r.reg; }, function (k) { return k.replace(' обл.', ''); }) +
      opt('brand', 'Бренд', function (r) { return r.brands; }) +
      opt('type', 'Процедура', pjType) +
      (PJ.kind !== 'direct' ? opt('pt', 'Партнер', function (r) { return r.ptk; }, function (k) { return PJ.ptn[k] || k; }) : '') +
      (PJ.cl ? '<button class="f on" data-pjx="cl" title="Прибрати фільтр клініки">Клініка: <b>' + esc(cut(orgShort(cln || ''), 40)) + '</b> ✕</button>' : '') +

      (any ? '<button class="f" data-pjx="all">Скинути всі фільтри</button>' : '') + '</div>' +
      '<div class="bar pjf pjf2">' + xb + mb + '</div>' +
      (PJ.blk && PJ_BLK[PJ.blk] ? '<div class="pjban"><span>На всій сторінці зараз лише проєкти блоку <b>«' + esc(PJ_BLK[PJ.blk][0]) + '»</b> — ' + num(pjRows().length) + '. Картки й інші блоки рахують тільки їх.</span><button class="f" data-pjx="blk">Показати всі проєкти ✕</button></div>' : '');
  }
  function pjCash(Cs, cDebt, cTo, Old) {
    var now = new Date(new Date().toDateString()).getTime(), tot = cDebt + cTo;
    var B = [['debt', 'Уже відвантажено', 0, '#D92D20', 0]], bk = {}, nm = new Date(); nm.setDate(1);
    var mk = function (t) { var d = new Date(t); return d.getFullYear() * 12 + d.getMonth(); }, m0 = mk(nm.getTime());
    var due = function (r) { return r.od && r.od >= now ? r.od : r.dTo || r.cTo || r.od; };
    Cs.forEach(function (r) {
      if (r.debt > 0) { B[0][2] += r.debt; B[0][4]++; }
      if (r.sg === 'ship' && r.to > 1) { var t = due(r), k = !t ? 'nod' : t < now ? 'late' : Math.min(mk(t) - m0, 6); (bk[k] = bk[k] || [0, 0]); bk[k][0] += r.to; bk[k][1]++; }
    });
    if (bk.late) B.push(['late', 'Строк поставки минув', bk.late[0], '#E08A1E', bk.late[1]]);
    for (var i = 0; i <= 6; i++) if (bk[i]) { var d = new Date(nm.getFullYear(), nm.getMonth() + i, 1); B.push(['m' + i, i === 6 ? 'Пізніше' : d.toLocaleDateString('uk-UA', { month: 'long' }) + (d.getFullYear() !== nm.getFullYear() ? ' ' + d.getFullYear() : ''), bk[i][0], '#2E90FA', bk[i][1]]); }
    if (bk.nod) B.push(['nod', 'Без строку поставки', bk.nod[0], '#98A2B3', bk.nod[1]]);
    var mx = d3.max(B, function (b) { return b[2]; }) || 1;
    var tw = function (r) { return r.debt + (r.sg === 'ship' ? r.to : 0); };
    var L = Cs.slice().sort(function (a, b) { return tw(b) - tw(a); });
    var cl1 = function (r) { return '<b>' + esc(cut(orgShort(r.cl), 60)) + '</b><span class="sm">' + esc(r.id) + ' · ' + esc(r.mgr) + ' · ' + (r.kind === 'direct' ? 'прямий' : 'партнер.') + (r.y ? ' · ' + esc(r.y) : '') + '</span>'; };
    var cols = [['Клієнт', cl1, 'w'],
      ['Не оплачено', function (r) { return r.debt > 0 ? '<b class="late">' + short(r.debt) + ' ₴</b><br><small class="faint">відвантажено ' + short(r.ship) + '</small>' : '<span class="faint">—</span>'; }, 'n num'],
      ['Ще відвантажити', function (r) { return r.sg === 'ship' && r.to > 1 ? '<b>' + short(r.to) + ' ₴</b>' : '<span class="faint">—</span>'; }, 'n num'],
      ['Строк поставки', function (r) { return r.sg === 'ship' && r.to > 1 ? pjWhen(due(r), 'строк минув') : '<span class="faint">—</span>'; }, 'sm num'],
      ['Разом', function (r) { return '<b>' + short(tw(r)) + ' ₴</b>'; }, 'n num']];
    var cm = [['', function (r) { return '<b>' + esc(cut(orgShort(r.cl), 44)) + '</b><span class="sm">' + esc(r.mgr) + (r.debt > 0 ? ' · <span class="late">не оплачено ' + short(r.debt) + '</span>' : '') + '</span>'; }, 'w'], ['', function (r) { return '<b>' + short(tw(r)) + ' ₴</b>'; }, 'n num']];
    var parts = '<div class="pjct"><div class="pjcv0"><span class="faint">Разом</span><b class="num">' + money(tot) + '</b></div>' +
      '<button class="pjcp' + (PJ.blk === 'debt' ? ' on' : '') + '" data-pjl="debt" style="--c:#D92D20"><span>Відвантажено, не оплачено</span><b class="num">' + short(cDebt) + ' ₴</b><small>' + num(Cs.filter(function (r) { return r.debt > 0; }).length) + ' пр. · гроші вже мали б іти</small></button>' +
      '<button class="pjcp' + (PJ.blk === 'to' ? ' on' : '') + '" data-pjl="to" style="--c:#2E90FA"><span>Виграно, ще відвантажити</span><b class="num">' + short(cTo) + ' ₴</b><small>' + num(Cs.filter(function (r) { return r.sg === 'ship' && r.to > 1; }).length) + ' пр. · оплата після відвантаження</small></button>' +
      '<div class="pjsplit"><i style="flex:' + (cDebt || 0.0001) + ';background:#D92D20"></i><i style="flex:' + (cTo || 0.0001) + ';background:#2E90FA"></i></div></div>';
    var oldB = Old.length ? '<button class="pjold' + (PJ.blk === 'old' ? ' on' : '') + '" data-pjl="old" title="Клік — показати ці проєкти">Не враховано ' + num(Old.length) + ' ' + plural(Old.length, 'старий проєкт', 'старі проєкти', 'старих проєктів') + ' без актуальних дат на ' + short(pjSum(Old, tw)) + ' ₴ — мабуть, статус не оновлено</button>' : '';
    var tl = '<div class="pjtl"><div class="hint">Коли чекати: борг — уже зараз, решта — за орієнтовною датою відвантаження, строком поставки або дії договору</div><div class="pjtlb">' +
      B.map(function (b) { return '<div class="c" title="' + esc(b[1]) + ': ' + money(b[2]) + ' · ' + b[4] + ' пр."><b class="num">' + short(b[2]) + '</b><span class="b"><i style="height:' + Math.max(3, b[2] / mx * 100).toFixed(1) + '%;background:' + b[3] + '"></i></span><small>' + esc(b[1]) + '</small></div>'; }).join('') + '</div></div>';
    var right = 'актуально на ' + dfull(now) + ' · ' + num(Cs.length) + ' пр.';
    PJX.cash = function () { pjXlsx('Гроші, які мають зайти', PJXC.concat([['Акцептована вартість', 'm', 16, function (r) { return r.acc; }], ['Відвантажено', 'm', 14, function (r) { return r.ship; }], ['Оплачено', 'm', 14, function (r) { return r.paid; }],
      ['Не оплачено', 'm', 14, function (r) { return r.debt; }], ['Ще відвантажити', 'm', 15, function (r) { return r.sg === 'ship' ? r.to : 0; }], ['Разом має зайти', 'm', 15, tw], ['Строк поставки', 'd', 12, function (r) { return r.sg === 'ship' && r.to > 1 ? due(r) : ''; }],
      ['Договір діє до', 'd', 12, function (r) { return r.cTo; }]], PJXE), L); };
    if (!Cs.length) return pjBox({ cls: 'pjcash', blk: 'cash', title: 'Гроші, які мають зайти', right: right, mini: pjNone('Усе відвантажено й оплачено') + oldB });
    return pjBox({ cls: 'pjcash', blk: 'cash', xl: 'cash', title: 'Гроші, які мають зайти', right: right,
      mini: '<div class="pjpad">' + parts + '</div>' + pjTable(L, cm, 5, false), more: 'Деталі: коли чекати й усі ' + num(L.length) + ' пр.',
      full: '<div class="pjcs">' + parts + tl + '</div>' + (oldB ? '<div class="pjpad">' + oldB + '</div>' : '') + pjTable(L, cols) });
  }
  function pjBgRows(A) {
    var now = new Date(new Date().toDateString()).getTime();
    return A.filter(function (r) { return r.bgK && r.bgK !== 'none' && r.sg !== 'lost'; }).map(function (r) {
      var s = r.bgK === 'err' ? 'err' : !r.cTo ? 'nod' : r.cTo < now ? 'end' : r.cTo - now <= 30 * DAY ? 'soon' : 'act';
      return { r: r, s: s };
    }).filter(function (b) { return b.s !== 'end' || now - b.r.cTo <= 365 * DAY; });
  }
  function pjBgView(BG) {
    var g = function (s) { return BG.filter(function (b) { return s.indexOf(b.s) >= 0; }); }, act = g(['act', 'soon']), soon = g(['soon']), end = g(['end']), err = g(['err']), nod = g(['nod']);
    var sb = function (L) { return pjSum(L, function (b) { return b.r.bg; }); };
    var rt = BG.filter(function (b) { return b.r.bg > 0 && (b.r.acc || b.r.kp); }).map(function (b) { return b.r.bg / (b.r.acc || b.r.kp); }), avg = rt.length ? d3.median(rt) : null;
    var SN = { soon: ['закінчується ≤ 30 днів', 'soon'], act: ['діє', ''], end: ['договір завершився — закрийте гарантію / поверніть забезпечення', 'late'], err: ['помилка в колонці «БГ» — виправте', 'late'], nod: ['немає дати дії договору', 'soon'] }, ord = { err: 0, soon: 1, end: 2, nod: 3, act: 4 };
    var L = BG.slice().sort(function (a, b) { return ord[a.s] - ord[b.s] || (a.r.cTo || 0) - (b.r.cTo || 0) || b.r.bg - a.r.bg; }).map(function (b) { var r = Object.create(b.r); r._s = b.s; return r; });
    var bgv = function (r) { return r.bg ? '<b>' + short(r.bg) + ' ₴</b>' + (r.bgK === 'pct' ? '<br><small class="faint">' + esc(r.bgT) + '</small>' : '') : '<small class="' + (r.bgK === 'err' ? 'late' : 'faint') + '">' + esc(cut(r.bgT, 40)) + '</small>'; };
    var cols = [['Клієнт', function (r) { return '<b>' + esc(cut(orgShort(r.cl), 60)) + '</b><span class="sm">' + esc(r.id) + ' · ' + esc(r.mgr) + (r.y ? ' · ' + esc(r.y) : '') + '</span>'; }, 'w'],
      ['Сума БГ', bgv, 'n num'],
      ['% від договору', function (r) { return r.bg && (r.acc || r.kp) ? pct(r.bg / (r.acc || r.kp), 1) : '—'; }, 'n num'],
      ['Договір діє до', function (r) { return pjWhen(r.cTo, 'завершився'); }, 'sm num'],
      ['Стан', function (r) { var x = SN[r._s]; return '<small class="' + x[1] + '">' + x[0] + '</small>'; }, 'sm']];
    var cm = [['', function (r) { var x = SN[r._s]; return '<b>' + esc(cut(orgShort(r.cl), 44)) + '</b><span class="sm ' + x[1] + '">' + esc(r._s === 'end' ? 'договір завершився' : r._s === 'err' ? 'помилка в колонці «БГ»' : x[0]) + '</span>'; }, 'w'], ['', bgv, 'n num']];
    var tiles = function (full) {
      return '<div class="pjbs' + (full ? '' : ' sm') + '">' +
        '<div><span class="faint">Діють зараз</span><b class="num">' + short(sb(act)) + ' ₴</b><small>' + num(act.length) + ' ' + plural(act.length, 'гарантія', 'гарантії', 'гарантій') + (full && avg != null ? ' · зазвичай ' + pct(avg, 1) + ' від договору' : '') + '</small></div>' +
        '<div class="' + (soon.length ? 'w' : '') + '"><span class="faint">Спливають ≤ 30 днів</span><b class="num">' + short(sb(soon)) + ' ₴</b><small>' + num(soon.length) + (full ? ' · підготуйте закриття або подовження' : '') + '</small></div>' +
        '<div class="' + (end.length ? 'w' : '') + '"><span class="faint">Договір завершився</span><b class="num">' + short(sb(end)) + ' ₴</b><small>' + num(end.length) + (full ? ' · за останній рік — перевірте, чи гарантію закрито' : ' за рік') + '</small></div>' +
        '<div class="' + (err.length + nod.length ? 'e' : '') + '"><span class="faint">Помилки й пропуски</span><b class="num">' + num(err.length + nod.length) + '</b><small>' + num(err.length) + ' з #REF! / без суми · ' + num(nod.length) + ' без дати</small></div></div>';
    };
    var right = 'колонка «БГ» · актуально';
    if (!BG.length) return pjBox({ cls: 'pjbg', blk: 'bg', title: 'Банківські гарантії', right: right, mini: pjNone('Актуальних банківських гарантій немає') });
    return pjBox({ cls: 'pjbg', blk: 'bg', title: 'Банківські гарантії', right: right,
      mini: '<div class="pjpad">' + tiles(false) + '</div>' + pjTable(L, cm, 5, false), more: 'Усі ' + num(L.length) + ' гарантій',
      full: '<div class="pjpad">' + tiles(true) + '</div>' + pjTable(L, cols) });
  }
  function pjLostWhy(r) {
    var t = (r.note + ' ' + r.st).toLowerCase();
    return /інш\w* (учасник|переможець)|переміг|переможець|програл/.test(t) ? 'Переміг інший учасник' : /вийшов тендер|тендер [a-zа-яіїєґ]{4,}a?\b(?! не)/.test(t) && !/тендер не/.test(t) ? 'Тендер під іншого постачальника' : /не джонсон|не наш|нашого товару немає|інший товар/.test(t) ? 'У ТЗ не наш товар' : /дискв|відхил/.test(t) ? 'Дискваліфікація / відхилення' : /не дійшов/.test(t) ? 'Не дійшов до майданчика' : /кошт|фінанс|бюджет/.test(t) ? 'Немає коштів' : /не відбув/.test(t) ? 'Тендер не відбувся' : /відмін/.test(t) ? 'Відмінено' : 'Інше';
  }
  function pjLost(R, cMv) {
    var L = R.filter(function (r) { return r.sg === 'lost'; }), o = {};
    L.forEach(function (r) { var k = pjLostWhy(r), x = o[k] || (o[k] = { n: 0, s: 0 }); x.n++; x.s += r.v; });
    var ks = Object.keys(o).sort(function (a, b) { return o[b].n - o[a].n; }), mx = ks.length ? o[ks[0]].n : 1;
    var bars = function (n) { return '<div class="pjyr">' + ks.slice(0, n).map(function (k) { return '<div class="pjlr"><span class="n">' + esc(k) + '</span><span class="b"><i style="width:' + (o[k].n / mx * 100).toFixed(1) + '%;background:#D92D20"></i></span><b class="num">' + num(o[k].n) + '</b><span class="faint num">' + short(o[k].s) + ' ₴</span></div>'; }).join('') + '</div>'; };
    var LL = L.slice().sort(function (a, b) { return b.v - a.v; });
    return pjBox({ title: 'Чому втрачаємо', right: num(L.length) + ' · ' + short(pjSum(L)) + ' ₴', blk: 'lost',
      mini: ks.length ? '<div class="pjpad">' + bars(4) + '</div>' : pjNone('Втрачених немає'), more: ks.length ? 'Усі причини й проєкти' : '',
      full: ks.length ? '<div class="pjpad">' + bars(99) + '</div>' + pjTable(LL, [cMv[0], ['Причина', function (r) { return '<small>' + esc(pjLostWhy(r)) + '</small>'; }, 'sm'], ['Сума', cMv[2][1], 'n num']]) : pjNone('Втрачених немає') });
  }
  // ---- партнери (вкладка «Партнерські»)
  function pjPartners(R, A) {
    var CY = String(new Date().getFullYear()), PY = String(+CY - 1), nmF = function (k) { return PJ.ptn[k] || k; };
    var agg = function (L) {
      var o = {};
      L.forEach(function (r) {
        if (!r.ptk) return;
        var x = o[r.ptk] || (o[r.ptk] = { k: r.ptk, n: 0, wn: 0, ws: 0, kn: 0, ks: 0, ln: 0, ship: 0, paid: 0, debt: 0, to: 0, cl: {}, mg: {}, rg: {}, br: {}, ys: {}, old: 0 });
        x.n++; if (r.ptOld) x.old++;
        if (r.sg === 'done' || r.sg === 'ship') { x.wn++; x.ws += r.v; } else if (r.sg === 'work' || r.sg === 'bid') { x.kn++; x.ks += r.v; } else if (r.sg === 'lost') x.ln++;
        x.cl[r.edr || r.cl] = 1; r.mgrs.forEach(function (mg) { x.mg[mg] = 1; }); if (r.reg) x.rg[r.reg.replace(' обл.', '')] = 1; r.brands.forEach(function (b) { x.br[b] = 1; }); if (r.y) x.ys[r.y] = 1;
      });
      return o;
    };
    var P = agg(R), ks = Object.keys(P).sort(function (a, b) { return (P[b].ws + P[b].ks * 0.5) - (P[a].ws + P[a].ks * 0.5); });
    var noP = R.filter(function (r) { return !r.ptk; }).length;
    if (!ks.length) return pjBox({ cls: 'pjptn', title: 'Партнери', mini: pjNone('Немає проєктів із вказаним партнером') });
    var cv = function (x) { return x.wn + x.ln ? x.wn / (x.wn + x.ln) : null; }, nk = function (o) { return Object.keys(o).length; };
    var mx = d3.max(ks, function (k) { return P[k].ws + P[k].ks; }) || 1;
    var row = function (k) { var x = P[k], c = cv(x), on = PJ.pt === k;
      return '<button class="pjpr' + (on ? ' on' : '') + (PJ.pt && !on ? ' dim' : '') + '" data-pjp="' + esc(k) + '"><span class="n"><b>' + esc(cut(nmF(k), 40)) + '</b><small>' + num(x.n) + ' пр. · ' + num(nk(x.cl)) + ' ' + plural(nk(x.cl), 'клієнт', 'клієнти', 'клієнтів') + (c != null ? ' · конверсія ' + pct(c) : '') + '</small></span>' +
        '<b class="num">' + (x.ws ? short(x.ws) + ' ₴' : '—') + (x.ks ? '<small>+ ' + short(x.ks) + ' ₴ у роботі</small>' : '') + '</b><span class="pbar"><i style="width:' + (x.ws / mx * 100).toFixed(1) + '%;background:#2E9E6B"></i><i style="width:' + (x.ks / mx * 100).toFixed(1) + '%;background:#E08A1E"></i></span></button>'; };
    var tot = d3.sum(ks, function (k) { return P[k].ws; }) || 1, top5 = d3.sum(ks.slice(0, 5), function (k) { return P[k].ws; });
    var conc = '<div class="pjconc" title="Частка партнерів у виграних і реалізованих">' + ks.slice(0, 5).map(function (k, i) { return '<i style="flex:' + P[k].ws + ';background:' + ['#2E9E6B', '#47B881', '#6CCB9A', '#94DBB4', '#BCE9CF'][i] + '" title="' + esc(nmF(k) + ': ' + pct(P[k].ws / tot)) + '"></i>'; }).join('') + '<i style="flex:' + Math.max(0, tot - top5) + ';background:var(--line2)" title="Інші"></i></div>';
    var hdr = '<div class="pjps">' +
      '<div><b class="num">' + num(ks.length) + '</b><span>' + plural(ks.length, 'партнер', 'партнери', 'партнерів') + ' у вибраному періоді</span></div>' +
      '<div><b class="num">' + pct(top5 / tot) + '</b><span>частка топ-5 у виграних і реалізованих</span></div>' +
      '<div><b class="num">' + short(tot) + ' ₴</b><span>виграно й реалізовано через партнерів</span></div>' +
      '<div class="' + (noP ? 'w' : '') + '"><b class="num">' + num(noP) + '</b><span>проєктів без вказаного партнера</span></div></div>' + conc;
    var cols = '<thead><tr><th>Партнер</th><th style="text-align:right">Проєктів</th><th style="text-align:right">Клієнтів</th><th style="text-align:right">Виграно / реалізовано</th><th style="text-align:right">Пропрацювання</th><th style="text-align:right">Втрачено</th><th style="text-align:right">Конверсія</th><th>Менеджери</th><th>Регіони</th><th>Бренди</th></tr></thead>';
    var trow = function (k) { var x = P[k], c = cv(x);
      return '<tr class="' + (PJ.pt === k ? 'on' : '') + '" data-pjp="' + esc(k) + '"><td><b>' + esc(nmF(k)) + '</b>' + (x.old === x.n ? '<br><small class="faint">з колонки «Учасник»</small>' : '') + '</td><td class="n num">' + num(x.n) + '</td><td class="n num">' + num(nk(x.cl)) + '</td><td class="n num">' + (x.wn ? num(x.wn) + ' · <b>' + short(x.ws) + ' ₴</b>' : '—') + '</td><td class="n num">' + (x.kn ? num(x.kn) + ' · ' + short(x.ks) + ' ₴' : '—') + '</td><td class="n num">' + (x.ln || '—') + '</td>' +
        '<td class="n num">' + (c == null ? '—' : '<span class="pjcv" style="--p:' + Math.round(c * 100) + '%">' + pct(c) + '</span>') + '</td><td class="sm">' + esc(cut(Object.keys(x.mg).join(', '), 60)) + '</td><td class="sm">' + esc(cut(Object.keys(x.rg).join(', '), 60)) + '</td><td class="sm">' + esc(cut(Object.keys(x.br).join(', '), 60)) + '</td></tr>'; };
    var h = pjBox({ cls: 'pjptn', title: 'Партнери', right: 'клік — фільтр сторінки',
      mini: '<div class="pjpad">' + hdr + '<div class="hint" style="margin-top:8px"><i class="pjsw" style="--c:#2E9E6B"></i>виграно / реалізовано <i class="pjsw" style="--c:#E08A1E"></i>пропрацювання (сума КП)</div><div class="pjprs two">' + ks.slice(0, 10).map(row).join('') + '</div></div>',
      more: 'Таблиця всіх ' + num(ks.length) + ' партнерів',
      full: '<div class="pjpad">' + hdr + '</div><div class="pjtw"><table class="pltbl pjt">' + cols + '<tbody>' + ks.map(trow).join('') + '</tbody></table></div>' });
    // розрахунки: актуально, з урахуванням фільтрів сторінки
    var Q = {}; R.forEach(function (r) {
      if (!r.ptk || !(r.sg === 'done' || r.sg === 'ship') || !pjFresh(r) || r.np) return;
      var x = Q[r.ptk] || (Q[r.ptk] = { ship: 0, paid: 0, debt: 0, to: 0, n: 0 }); x.ship += r.ship; x.paid += Math.min(r.paid, r.ship); x.debt += r.debt; x.to += r.sg === 'ship' ? r.to : 0; x.n++;
    });
    var qk = Object.keys(Q).filter(function (k) { return Q[k].debt > 1 || Q[k].to > 1; }).sort(function (a, b) { return Q[b].debt - Q[a].debt || Q[b].to - Q[a].to; });
    var qmx = d3.max(qk, function (k) { return Q[k].ship + Q[k].to; }) || 1, qd = d3.sum(qk, function (k) { return Q[k].debt; }), qt = d3.sum(qk, function (k) { return Q[k].to; });
    var qrow = function (k) { var x = Q[k];
      return '<button class="pjpr' + (PJ.pt === k ? ' on' : '') + '" data-pjp="' + esc(k) + '"><span class="n"><b>' + esc(cut(nmF(k), 40)) + '</b><small>відвантажено ' + short(x.ship) + ' · оплачено ' + (x.ship ? pct(x.paid / x.ship) : '—') + '</small></span>' +
        '<b class="num' + (x.debt > 1 ? ' late' : '') + '">' + (x.debt > 1 ? short(x.debt) + ' ₴' : '—') + '</b><span class="pbar"><i style="width:' + (x.paid / qmx * 100).toFixed(1) + '%;background:#2E9E6B"></i><i style="width:' + (x.debt / qmx * 100).toFixed(1) + '%;background:#D92D20"></i><i style="width:' + (x.to / qmx * 100).toFixed(1) + '%;background:#2E90FA"></i></span></button>'; };
    var lg = '<div class="hint"><i class="pjsw" style="--c:#2E9E6B"></i>оплачено <i class="pjsw" style="--c:#D92D20"></i>борг <i class="pjsw" style="--c:#2E90FA"></i>ще відвантажити · праворуч — борг</div>';
    var pay = pjBox({ cls: 'pjptq', title: 'Розрахунки з партнерами', right: 'актуально · борг ' + short(qd) + ' ₴',
      mini: qk.length ? '<div class="pjpad">' + lg + '<div class="pjprs">' + qk.slice(0, 7).map(qrow).join('') + '</div></div>' : pjNone('Боргів і невідвантаженого немає'),
      more: qk.length > 7 ? 'Усі ' + num(qk.length) : '',
      full: '<div class="pjpad"><div class="pjps"><div><b class="num late">' + short(qd) + ' ₴</b><span>борг партнерів: відвантажено, не оплачено</span></div><div><b class="num">' + short(qt) + ' ₴</b><span>ще відвантажити партнерам</span></div></div>' + lg + '<div class="pjprs">' + qk.map(qrow).join('') + '</div></div>' });
    // динаміка за роками
    var ys = Object.keys(A.reduce(function (o, r) { if (r.kind === 'partner' && /^20\d\d$/.test(r.y)) o[r.y] = 1; return o; }, {})).sort();
    var Y = {}; A.forEach(function (r) { if (!r.ptk || !/^20\d\d$/.test(r.y)) return; var x = Y[r.ptk] || (Y[r.ptk] = { t: 0, y: {} }), c = x.y[r.y] || (x.y[r.y] = { n: 0, ws: 0 }); c.n++; if (r.sg === 'done' || r.sg === 'ship') { c.ws += r.v; x.t += r.v; } });
    var yk = Object.keys(Y).sort(function (a, b) { return Y[b].t - Y[a].t; }), ymx = d3.max(yk, function (k) { return d3.max(ys, function (y) { return Y[k].y[y] ? Y[k].y[y].ws : 0; }); }) || 1;
    var act = function (y) { return yk.filter(function (k) { return Y[k].y[y]; }); };
    var nowA = act(CY), prevA = act(PY), newP = nowA.filter(function (k) { return !ys.some(function (y) { return y < CY && Y[k].y[y]; }); }), gone = prevA.filter(function (k) { return !Y[k].y[CY]; });
    var yrow = function (k) { var x = Y[k], a = x.y[PY] ? x.y[PY].ws : 0, b = x.y[CY] ? x.y[CY].ws : 0, tr = !x.y[CY] && x.y[PY] ? '<span class="late">не повернувся</span>' : !x.y[PY] && x.y[CY] && newP.indexOf(k) >= 0 ? '<span class="pjnew">новий</span>' : a && b ? (b >= a ? '<span class="up">▲ ' + pct(b / a - 1) + '</span>' : '<span class="late">▼ ' + pct(1 - b / a) + '</span>') : '';
      return '<tr class="' + (PJ.pt === k ? 'on' : '') + '"><td class="cl" data-pjp="' + esc(k) + '"><b>' + esc(cut(nmF(k), 38)) + '</b></td>' + ys.map(function (y) { var c = x.y[y]; if (!c) return '<td class="pjx0"></td>';
        var al = c.ws ? Math.round(22 + 78 * Math.sqrt(c.ws / ymx)) : 0;
        return '<td class="pjx ' + (c.ws ? 'w' : 'k') + (al >= 60 ? ' pjdk' : '') + '" data-pjp="' + esc(k) + '" title="' + esc(nmF(k) + ' · ' + y + '\n' + c.n + ' пр. · виграно ' + money(c.ws)) + '"><i style="--a:' + (al || 100) + '%">' + (c.ws ? short(c.ws) : c.n + ' пр.') + '</i></td>'; }).join('') + '<td class="n">' + tr + '</td></tr>'; };
    var yt = function (L) { return '<div class="pjtw"><table class="pjmx pjym"><thead><tr><th class="cl">Партнер</th>' + ys.map(function (y) { return '<th class="b">' + y + '</th>'; }).join('') + '<th class="n" title="Зміна виграного: ' + PY + ' → ' + CY + '">Зміна</th></tr></thead><tbody>' + L.map(yrow).join('') + '</tbody></table></div>'; };
    var ystat = '<div class="pjps"><div><b class="num">' + num(nowA.length) + '</b><span>активних партнерів у ' + CY + '</span></div><div><b class="num">' + num(newP.length) + '</b><span>нових у ' + CY + ' (раніше не працювали)</span></div><div class="' + (gone.length ? 'w' : '') + '"><b class="num">' + num(gone.length) + '</b><span>були в ' + PY + ', у ' + CY + ' — немає</span></div><div><b class="num">' + num(prevA.length) + '</b><span>активних у ' + PY + '</span></div></div>' +
      '<div class="pjlg"><span><i class="pjx w"></i>виграно / реалізовано — що темніше, то більше</span><span><i class="pjx k"></i>були проєкти без виграшу</span></div>';
    var dyn = pjBox({ cls: 'pjpty', title: 'Партнери за роками', right: 'усі роки · до 2025 — з колонки «Учасник»',
      mini: '<div class="pjpad">' + ystat + '</div>' + yt(yk.slice(0, 10)), more: 'Усі ' + num(yk.length) + ' партнерів',
      full: '<div class="pjpad">' + ystat + (gone.length ? '<div class="hint">Не повернулись у ' + CY + ': ' + esc(gone.map(nmF).join(', ')) + '</div>' : '') + '</div>' + yt(yk) });
    return h + '<section class="grid pjg pj2c" style="margin-top:12px">' + pay + dyn + '</section>';
  }
  // ---- присутність у клініках: клініка × бренд
  function pjClKey(r) { return r.edr || r.cl; }
  function pjPres(A) {
    var Cl = {}, Bt = {};
    A.forEach(function (r) {
      if (r.sg === 'move' || !r.cl) return;
      var k = pjClKey(r), c = Cl[k] || (Cl[k] = { k: k, name: r.cl, reg: (r.reg || r.reg0).replace(' обл.', ''), b: {}, won: 0, work: 0, n: 0, ys: {} });
      c.n++; if (r.y) c.ys[r.y] = 1;
      r.brands.forEach(function (b) {
        var s = r.v / r.brands.length, x = c.b[b] || (c.b[b] = { wn: 0, ws: 0, kn: 0, ks: 0, ln: 0, ys: {} });
        if (r.sg === 'done' || r.sg === 'ship') { x.wn++; x.ws += s; c.won += s; Bt[b] = (Bt[b] || 0) + s; }
        else if (r.sg === 'work' || r.sg === 'bid') { x.kn++; x.ks += s; c.work += s; Bt[b] = (Bt[b] || 0) + s * 0.3; }
        else if (r.sg === 'lost') x.ln++;
        if (r.y) x.ys[r.y] = 1;
      });
    });
    var cs = Object.keys(Cl).map(function (k) { return Cl[k]; }).sort(function (a, b) { return (b.won + b.work * 0.3) - (a.won + a.work * 0.3); });
    var bs = Object.keys(Bt).sort(function (a, b) { return Bt[b] - Bt[a]; });
    if (!cs.length) return '';
    var wonC = cs.filter(function (c) { return c.won > 0; }), one = wonC.filter(function (c) { return Object.keys(c.b).filter(function (b) { return c.b[b].wn; }).length === 1; }),
      newC = cs.filter(function (c) { return !c.won && c.work > 0; }), lostC = cs.filter(function (c) { return !c.won && !c.work; });
    var wmax = d3.max(cs, function (c) { return d3.max(Object.keys(c.b), function (b) { return c.b[b].ws; }); }) || 1;
    var cell = function (c, b, full) {
      var x = c.b[b], t = orgShort(c.name) + ' · ' + b;
      if (!x) return '<td class="pjx0" data-pjc="' + esc(c.k) + '" data-pjcb="' + esc(b) + '" title="' + esc(t + '\nне було проєктів — можливість') + '"></td>';
      var st = x.wn ? 'w' : x.kn ? 'k' : 'l', yr = Object.keys(x.ys).sort();
      t += (x.wn ? '\nпостачаємо: ' + x.wn + ' пр. · ' + money(x.ws) : '') + (x.kn ? '\nу роботі: ' + x.kn + ' пр. · ' + money(x.ks) : '') + (x.ln ? '\nвтрачено: ' + x.ln + ' пр.' : '') + (yr.length ? '\nроки: ' + yr.join(', ') : '');
      var a = st === 'w' ? Math.round(22 + 78 * Math.sqrt(x.ws / wmax)) : 100;
      return '<td class="pjx ' + st + (a >= 60 ? ' pjdk' : '') + (PJ.cl === c.k && PJ.brand === b ? ' on' : '') + '" data-pjc="' + esc(c.k) + '" data-pjcb="' + esc(b) + '" title="' + esc(t) + '"><i style="--a:' + a + '%">' + (full && x.wn ? short(x.ws) : x.kn && !x.wn ? '•' : '') + '</i></td>';
    };
    var grid = function (nC, nB, full) {
      var B = bs.slice(0, nB), C = cs.slice(0, nC);
      return '<div class="pjtw"><table class="pjmx' + (full ? ' full' : '') + '"><thead><tr><th class="cl">Клініка</th>' + B.map(function (b) { return '<th class="b" title="' + esc(b) + '">' + esc(cut(b, full ? 11 : 10)) + '</th>'; }).join('') + '<th class="n">Виграно</th>' + (full ? '<th class="n">Брендів</th>' : '') + '</tr></thead><tbody>' +
        C.map(function (c) { var nb = Object.keys(c.b).filter(function (b) { return c.b[b].wn; }).length;
          return '<tr class="' + (PJ.cl === c.k ? 'on' : '') + '"><td class="cl" data-pjc="' + esc(c.k) + '" title="' + esc(c.name + ' · ' + c.reg + ' · ' + c.n + ' пр. · клік — фільтр') + '"><b>' + esc(cut(orgShort(c.name), full ? 60 : 38)) + '</b><small>' + esc(c.reg) + '</small></td>' +
            B.map(function (b) { return cell(c, b, full); }).join('') + '<td class="n num">' + (c.won ? short(c.won) + ' ₴' : '—') + '</td>' + (full ? '<td class="n num">' + (nb || '—') + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>';
    };
    var lg = '<div class="pjlg"><span><i class="pjx w"></i>постачаємо (темніше — більше)</span><span><i class="pjx k"></i>у роботі</span><span><i class="pjx l"></i>лише втрачені</span><span><i class="pjx0"></i>не було — можливість</span></div>';
    var stat = '<div class="pjps"><div><b class="num">' + num(wonC.length) + '</b><span>клінік, де ми постачаємо</span></div><div><b class="num">' + num(one.length) + '</b><span>з них лише один бренд — потенціал допродажу</span></div><div><b class="num">' + num(newC.length) + '</b><span>нові клініки в роботі (ще не постачали)</span></div><div><b class="num">' + num(lostC.length) + '</b><span>клінік лише з втратами</span></div></div>';
    return pjBox({ cls: 'pjpres', title: 'Присутність у клініках', right: (PJ.y === 'all' ? 'усі роки' : PJ.y + ' р.') + ' · клік по клініці чи клітинці — фільтр',
      mini: '<div class="pjpad">' + stat + lg + '</div>' + grid(9, 6, false), more: 'Усі ' + num(cs.length) + ' клінік × ' + bs.length + ' брендів',
      full: '<div class="pjpad">' + stat + lg + '</div>' + grid(cs.length, Math.min(bs.length, 18), true) });
  }
  var PJMAP = {
    val: function (v) { return Math.max(0, v.sum); },
    lab: function (v) { return short(v.sum); },
    tip: function (v) { return '<span>' + money(v.sum) + '</span><span class="m">' + num(v.n) + ' ' + plural(v.n, 'проєкт', 'проєкти', 'проєктів') + '</span>'; },
    click: function (name) { PJ.reg = PJ.reg === name ? '' : name; render(); }
  };
  function projDraw() {
    var host = document.getElementById('pjmap'); if (!host || PJ.st !== 'ok') return;
    var vals = {}; pjRows('reg').forEach(function (r) { if (r.sg === 'lost' || r.sg === 'move') return; var id = REG_ID[r.reg]; if (!id) return; var o = vals[id] || (vals[id] = { sum: 0, n: 0 }); o.sum += r.v; o.n++; });
    mountMap(host, PJMAP).update(vals, PJ.reg);
    pjFitBr();
  }
  // «Бренди» стоять у ряду з вищим блоком: показуємо стільки брендів, скільки влазить у висоту ряду
  function pjFitBr() {
    var card = document.querySelector('.pjrow2 > .pjbr'), nb = card && card.nextElementSibling;
    if (!card || !nb) return;
    var xs = card.querySelectorAll('.pjmini .plbr.pjbx'), more = card.querySelector('.pjmini .pjmore');
    for (var j = 0; j < xs.length; j++) xs[j].classList.remove('pjfit');
    if (more) more.style.display = '';
    if (getComputedStyle(card.parentNode).gridTemplateColumns.split(' ').length < 2) return;
    card.style.alignSelf = 'start';
    var lim = nb.offsetHeight, i = 0;
    for (; i < xs.length; i++) { xs[i].classList.add('pjfit'); if (card.offsetHeight > lim) { xs[i].classList.remove('pjfit'); break; } }
    if (i === xs.length && more) { more.style.display = 'none'; if (card.offsetHeight > lim) more.style.display = ''; }
    card.style.alignSelf = '';
  }
  var pjFitT; window.addEventListener('resize', function () { if (UI.view !== 'proj') return; clearTimeout(pjFitT); pjFitT = setTimeout(pjFitBr, 200); });

  // ---------- прогноз (оцінка) ----------
  function monthKey(t) { var d = new Date(t); return d.getFullYear() * 12 + d.getMonth(); }
  function monthStart(k) { return new Date(Math.floor(k / 12), k % 12, 1).getTime(); }
  // Коли база почала збирати тендери в нинішньому обсязі: шукаємо різкий стрибок кількості тендерів за робочий день
  // (3 дні після — кожен щонайменше втричі більший за медіану 20 днів до). Дані до стрибка неповні — у прогноз не беруться.
  function fcBreak(from, now) {
    var cnt = {}; D.forEach(function (x) { var p = new Date(x.pub); if (x.pub >= from) { var k = new Date(p.getFullYear(), p.getMonth(), p.getDate()).getTime(); cnt[k] = (cnt[k] || 0) + 1; } });
    var f = new Date(from), t = new Date(now), wd = [];
    for (var d = new Date(f.getFullYear(), f.getMonth(), f.getDate() + 1); d < new Date(t.getFullYear(), t.getMonth(), t.getDate()); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) if (d.getDay() % 6) wd.push({ t: d.getTime(), n: cnt[d.getTime()] || 0 });
    // стрибків може бути кілька (наприклад, коли довантажували історію) — беремо останній: у межах нього день із найбільшим стрибком
    var runs = [], prev = -2;
    for (var j = 20; j + 3 <= wd.length; j++) {
      var b = med(wd.slice(j - 20, j).map(function (o) { return o.n; })), a = Math.min.apply(null, wd.slice(j, j + 3).map(function (o) { return o.n; })), r = a / Math.max(1, b);   // найменше з 3 днів після — щоб не захопити дні перед стрибком
      if (a >= 10 && r >= 3) { if (j !== prev + 1) runs.push([]); prev = j; runs[runs.length - 1].push({ t: wd[j].t, r: r }); }
    }
    // стрибків може бути кілька (наприклад, коли довантажували історію) — беремо останній, а в ньому перший день, де стрибок уже майже повний
    var run = runs[runs.length - 1], best = null;
    if (run) { var mx = d3.max(run, function (o) { return o.r; }); best = run.filter(function (o) { return o.r >= mx * 0.8; })[0].t; }
    return best;
  }
  function fcVolume(L) {   // помісячні суми: повні місяці від початку збору + поточний місяць
    var B = baseStats(), now = Date.now(), from0 = isFinite(B.from) ? B.from : now, brk = fcBreak(from0, now), from = brk ? brk - DAY : from0, cur = monthKey(now), first = monthKey(from) + (new Date(from).getDate() > 1 ? 1 : 0);
    var M = {}; L.forEach(function (x) { var k = monthKey(x.pub); var o = M[k] || (M[k] = { sum: 0, n: 0, cats: {} }); o.sum += x.val; o.n++; o.cats[x.main] = (o.cats[x.main] || 0) + x.val; });
    var full = []; for (var k = Math.max(first, cur - 12); k < cur; k++) full.push({ k: k, v: M[k] || { sum: 0, n: 0, cats: {} } });
    var part = []; for (var k2 = Math.max(cur - 12, Math.min.apply(null, Object.keys(M).map(Number).concat([cur]))); k2 < Math.min(first, cur); k2++) if (M[k2]) part.push({ k: k2, v: M[k2] });   // до початку збору — неповні
    var dIn = new Date(new Date(now).getFullYear(), new Date(now).getMonth() + 1, 0).getDate(), dNow = (now - monthStart(cur)) / DAY;
    var curV = M[cur] || { sum: 0, n: 0, cats: {} };
    var run = dNow >= 5 ? curV.sum / dNow * dIn : null;   // темп поточного місяця (лише після 5 днів)
    var last3 = full.slice(-3), est = last3.length >= 2 ? d3.mean(last3, function (m) { return m.v.sum; }) : null;
    var V = { brk: brk, full: full, part: part, from: from, cur: cur, curV: curV, run: run, dNow: dNow, dIn: dIn, est: est, lo: last3.length >= 2 ? d3.min(last3, function (m) { return m.v.sum; }) : null, hi: last3.length >= 2 ? d3.max(last3, function (m) { return m.v.sum; }) : null, last3: last3 };
    // за днями — щойно в базі є хоча б 10 повних робочих днів
    var days = fcDays(L, from, now), nW = days.filter(function (d) { return !d.we; }).length;
    if (nW >= 10) {
      var td = new Date(now), y = td.getFullYear(), mo = td.getMonth();
      var ns = fcSim(days, fcSpan(new Date(y, mo + 1, 1), new Date(y, mo + 2, 1)), now, 11);
      // сезонність: є повний той самий місяць торік і два місяці перед ним
      var sf = null, m0 = cur + 1 - 12;
      if (m0 - 2 >= first && M[m0] && (M[m0 - 1] || M[m0 - 2])) { var base = d3.mean([M[m0 - 1] ? M[m0 - 1].sum : 0, M[m0 - 2] ? M[m0 - 2].sum : 0]); if (base > 0) sf = Math.max(0.5, Math.min(2, M[m0].sum / base)); }
      var k = sf || 1;
      // поточний місяць: уже оголошене + решта сьогодні (робочий день до 18:00) + дні до кінця місяця
      var hr = td.getHours() + td.getMinutes() / 60, tw = td.getDay() === 0 || td.getDay() === 6, rest = [{ we: tw, f: Math.max(0, Math.min(1, (18 - hr) / 9)) }].concat(fcSpan(new Date(y, mo, td.getDate() + 1), new Date(y, mo + 1, 1)));
      var cs = fcSim(days, rest, now, 23);
      V.days = days; V.nW = nW; V.sf = sf; V.mean = ns.mean * k;
      V.est = ns.med * k; V.lo = ns.lo * k; V.hi = ns.hi * k; V.ncats = ns.cats; V.k = k;
      V.run = curV.sum + cs.med; V.runLo = curV.sum + cs.lo; V.runHi = curV.sum + cs.hi;
    }
    return V;
  }
  // Точніший прогноз за днями (перевірено на історії бази: похибка на тиждень ~13–15% проти 38–68% у простого середнього).
  // Кожен робочий і вихідний день — окремо; останні дні важать більше (вага зменшується вдвічі кожні 14 днів);
  // тисячі варіантів майбутнього місяця складаються з реальних минулих днів → «найімовірніше» (медіана) і діапазон 80%.
  // Коли в базі з'явиться повний минулий рік, враховується й сезонність (той самий місяць торік).
  var FC_HL = 14, FC_N = 2000;
  function fcRnd(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function fcDays(L, from, now) {   // повні дні від початку збору до вчора
    var f = new Date(from), t = new Date(now), d = new Date(f.getFullYear(), f.getMonth(), f.getDate() + 1), end = new Date(t.getFullYear(), t.getMonth(), t.getDate()), idx = {}, out = [];
    for (; d < end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) { var o = { t: d.getTime(), we: d.getDay() === 0 || d.getDay() === 6, v: 0, cats: {} }; idx[d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate()] = o; out.push(o); }
    L.forEach(function (x) { var p = new Date(x.pub), o = idx[p.getFullYear() * 10000 + p.getMonth() * 100 + p.getDate()]; if (o) { o.v += x.val; o.cats[x.main] = (o.cats[x.main] || 0) + x.val; } });
    return out;
  }
  // span: [{we, f}] — майбутні дні (f — частка дня); повертає відсортовані суми й суми за категоріями
  function fcSim(days, span, ref, seed) {
    var W = days.filter(function (d) { return !d.we; }), E = days.filter(function (d) { return d.we; }), cw = [], acc = 0;
    W.forEach(function (d) { acc += Math.pow(0.5, (ref - d.t) / DAY / FC_HL); cw.push(acc); });
    var rnd = fcRnd(seed), tot = [], cat = {};
    for (var s = 0; s < FC_N; s++) {
      var sum = 0, cs = {};
      span.forEach(function (sp) {
        var d;
        if (sp.we && E.length) d = E[(rnd() * E.length) | 0];
        else { var r = rnd() * acc, lo = 0, hi = cw.length - 1; while (lo < hi) { var m = (lo + hi) >> 1; if (cw[m] < r) lo = m + 1; else hi = m; } d = W[lo]; }
        sum += d.v * sp.f; Object.keys(d.cats).forEach(function (c) { cs[c] = (cs[c] || 0) + d.cats[c] * sp.f; });
      });
      tot.push(sum); Object.keys(cs).forEach(function (c) { (cat[c] || (cat[c] = [])).push(cs[c]); });
    }
    tot.sort(function (a, b) { return a - b; });
    var q = function (a, p) { return a[Math.min(a.length - 1, Math.floor(a.length * p))]; };
    var cm = {}; Object.keys(cat).forEach(function (c) { var a = cat[c]; while (a.length < FC_N) a.push(0); a.sort(function (x, y) { return x - y; }); cm[c] = { med: q(a, 0.5), lo: q(a, 0.1), hi: q(a, 0.9), mean: d3.mean(a) }; });
    return { med: q(tot, 0.5), lo: q(tot, 0.1), hi: q(tot, 0.9), mean: d3.mean(tot), cats: cm };
  }
  function fcSpan(a, b) { var out = []; for (var d = new Date(a); d < b; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) out.push({ we: d.getDay() === 0 || d.getDay() === 6, f: 1 }); return out; }
  function fcRepeat(L) {   // ритм закупівель: замовник × категорія
    var g = {}, now = Date.now();
    L.forEach(function (x) { x.cats.forEach(function (c) { var k = x.okey + '|' + c; (g[k] = g[k] || []).push(x); }); });
    var out = [];
    Object.keys(g).forEach(function (k) {
      var a = g[k].slice().sort(function (p, q) { return p.pub - q.pub; }), ev = [];
      a.forEach(function (x) { var l = ev[ev.length - 1]; if (l && x.pub - l.t < 10 * DAY) { l.xs.push(x); } else ev.push({ t: x.pub, xs: [x] }); });   // повтори протягом 10 днів — та сама закупівля
      if (ev.length < 2) return;
      var iv = []; for (var i = 1; i < ev.length; i++) iv.push((ev[i].t - ev[i - 1].t) / DAY);
      var mi = med(iv); if (mi < 14) return;
      var spread = Math.max(7, med(iv.map(function (v) { return Math.abs(v - mi); })) || 0);
      var last = ev[ev.length - 1], next = last.t + mi * DAY;
      if (next < now - 20 * DAY || next > now + 75 * DAY) return;
      var cv = iv.length >= 2 ? d3.deviation(iv) / mi : null;
      var vals = ev.map(function (e) { return d3.sum(e.xs, function (x) { return x.val; }); });
      out.push({ okey: last.xs[0].okey, org: last.xs[0].org, reg: last.xs[0].reg, cat: k.split('|')[1], n: ev.length, mi: mi, next: next, from: next - spread * DAY, to: next + spread * DAY, last: last.xs[last.xs.length - 1], typ: med(vals),
        conf: ev.length >= 4 && cv != null && cv < 0.3 ? 'висока' : ev.length >= 3 && cv != null && cv < 0.5 ? 'середня' : 'низька' });
    });
    return out.sort(function (a, b) { return a.next - b.next; });
  }
  function fcOpen(L) {   // відкриті тендери: очікувана конкуренція й ціна за історією категорії
    var hist = {};
    D.forEach(function (x) {
      if (x.st !== 'complete') return; var s = saving(x.wins);
      [x.main, x.main + '|' + (x.t.pmt || '')].forEach(function (k) { var h = hist[k] || (hist[k] = { np: [], sv: [] }); if (x.ppl.length) h.np.push(x.ppl.length); if (s != null) h.sv.push(s); });
    });
    return L.filter(function (x) { return x.g === 'open'; }).sort(function (a, b) { return b.val - a.val; }).map(function (x) {
      var hm = hist[x.main + '|' + (x.t.pmt || '')], h = hm && hm.np.length >= 5 ? hm : hist[x.main] || { np: [], sv: [] };   // спершу та сама категорія й той самий вид торгів
      return { x: x, np: h.np.length >= 5 ? med(h.np) : null, npN: h.np.length, sv: h.sv.length >= 5 ? med(h.sv) : null, svN: h.sv.length };
    });
  }
  // У прогнозі — лише частина тендеру з товарами ваших категорій:
  // є лоти — сума лотів, де є ваші товари; без лотів, але з чужими позиціями — пропорційно кількості ваших позицій.
  function fcVal(x) {
    var t = x.t, ls = {}, s = 0, any = false;
    x.hit.forEach(function (it) { if (it.lot && x.lots[it.lot]) ls[it.lot] = 1; });
    Object.keys(ls).forEach(function (l) { var v = Number(x.lots[l].val); if (v > 0) { s += v; any = true; } });
    if (any) return Math.min(s, x.val);
    var n = (t.items || []).length + (Number(t.more) || 0) + (Number(t.other) || 0);
    return n > x.hit.length && x.hit.length ? x.val * x.hit.length / n : x.val;
  }
  function fcList(L) { return L.map(function (x) { var v = fcVal(x); return v === x.val ? x : Object.assign({}, x, { val: v, fv0: x.val }); }); }
  function fcView() {
    var L = fcList(list({ period: 1 })), V = fcVolume(L), now = Date.now();
    var h = topbar('Прогноз') + '<div class="fcb"><span class="est">Оцінка</span>Усе на цій сторінці — розрахунок за історією вашої бази, а не факт. Враховуються лише тендери з товарами ваших категорій і лише їхня частина суми (лоти з вашими товарами). Під кожним блоком написано, як саме рахується. Фільтри діють, крім періоду.</div>';
    var curName = MON[new Date(now).getMonth()] + ' ' + new Date(now).getFullYear(), nk = V.cur + 1, nextName = MON[nk % 12] + ' ' + Math.floor(nk / 12);
    h += '<section class="kpis">' +
      '<div class="card kpi main rise"><div class="k">Наступний місяць · ' + esc(nextName) + ' <span class="est">оцінка</span></div><div class="v num">' + (V.est != null ? short(V.est) + ' ₴' : '—') + '</div><div class="d">' + (V.days ? 'найімовірніше · 80%: від ' + short(V.lo) + ' до ' + short(V.hi) + ' ₴' + (V.sf ? ' · з урахуванням сезону' : ' · без урахування сезону') : V.est != null ? 'середнє за ' + V.last3.length + ' ' + plural(V.last3.length, 'повний місяць', 'повні місяці', 'повних місяців') + ' · від ' + short(V.lo) + ' до ' + short(V.hi) : 'потрібно щонайменше 10 робочих днів історії') + '</div></div>' +
      '<div class="card kpi rise"><div class="k">' + esc(curName) + ': уже оголошено</div><div class="v num">' + short(V.curV.sum) + ' ₴</div><div class="d">' + tn(V.curV.n) + ' за ' + Math.floor(V.dNow) + ' ' + plural(Math.floor(V.dNow), 'день', 'дні', 'днів') + '</div></div>' +
      '<div class="card kpi rise"><div class="k">' + esc(curName) + ' за поточним темпом <span class="est">оцінка</span></div><div class="v num">' + (V.run != null ? short(V.run) + ' ₴' : '—') + '</div><div class="d">' + (V.days ? 'оголошене + решта днів місяця · 80%: ' + short(V.runLo) + ' – ' + short(V.runHi) + ' ₴' : V.run != null ? 'оголошене ÷ ' + Math.floor(V.dNow) + ' дн. × ' + V.dIn + ' дн.' : 'рахуємо після 5-го дня місяця') + '</div></div>';
    var RP = fcRepeat(L), soon = RP.filter(function (r) { return r.from <= now + 30 * DAY && r.to >= now; });
    h += '<div class="card kpi rise"><div class="k">Очікувані повторні закупівлі <span class="est">оцінка</span></div><div class="v num">' + soon.length + '</div><div class="d">у найближчі 30 днів · за ритмом замовників</div></div></section>';
    h += '<section class="grid fg"><div class="card ch rise"><h3>Обсяг за місяцями<span class="r">суцільне — факт · штрих — оцінка</span></h3><div class="hint">Сума оголошених тендерів; поточний місяць — оголошене й темп, наступний — найімовірніша сума з діапазоном 80%' + (V.brk ? '. Світлі стовпчики — неповні дані: до ' + dfull(V.brk) + ' база збирала значно менше тендерів' : '') + '</div><div id="fcv" style="height:280px"></div></div>' +
      '<div class="card ch rise"><h3>Категорії: наступний місяць<span class="r">оцінка</span></h3><div class="hint">' + (V.days ? 'Найімовірніша сума (кожен тендер — за основною категорією) · стовпчики — останні 6 тижнів · стрілка — останні 4 тижні проти 4 попередніх' : 'Середнє за останні повні місяці (кожен тендер — за основною категорією) · стрілка — останній місяць проти попередніх') + '</div>' + fcCats(V) + '</div></section>';
    h += '<section class="card tbl rise" style="margin-top:12px"><div class="pager" style="border-bottom:1px solid var(--line)"><span><b>Хто, ймовірно, скоро оголосить закупівлю</b> · ' + RP.length + ' · за ритмом попередніх закупівель тієї ж категорії <span class="est">оцінка</span></span></div>' +
      (RP.length ? '<div style="overflow:auto"><table><thead><tr><th>Очікується</th><th>Замовник</th><th>Категорія</th><th>Ритм</th><th style="text-align:right">Типова сума</th><th>Остання закупівля</th><th>Надійність</th></tr></thead><tbody>' +
        RP.slice(0, 60).map(function (r) {
          var late = r.to < now, inN = Math.round((r.next - now) / DAY);
          return '<tr data-open-org="' + esc(r.okey) + '"><td class="sm num"><b>' + dshort(r.from) + ' – ' + dshort(r.to) + '</b><br><span class="' + (late ? 'hi' : 'faint') + '">' + (late ? 'вже мала б бути' : inN <= 0 ? 'зараз' : 'приблизно через ' + inN + ' дн.') + '</span></td>' +
            '<td class="w"><b>' + esc(cut(orgShort(r.org), 80)) + '</b><span class="sm">' + esc(r.reg) + '</span></td><td class="sm"><span class="st"><span class="dot" style="--c:' + catColor(r.cat) + '"></span>' + esc(CAT[r.cat].name) + '</span></td>' +
            '<td class="sm">кожні ~' + Math.round(r.mi) + ' дн.<br><span class="faint">' + r.n + ' ' + plural(r.n, 'закупівля', 'закупівлі', 'закупівель') + '</span></td><td class="n num">' + short(r.typ) + ' ₴</td>' +
            '<td class="sm"><button class="lnk" data-open-t="' + esc(r.last.id) + '">' + dfull(r.last.pub) + '</button><br><span class="faint">' + esc(F.statusName(r.last.st)) + '</span></td><td class="sm"><span class="cf ' + (r.conf === 'висока' ? 'h' : r.conf === 'середня' ? 'm' : 'l') + '">' + r.conf + '</span></td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="nodata" style="height:160px">Замовників з повторюваним ритмом поки не видно — потрібно щонайменше дві закупівлі тієї ж категорії з інтервалом від 14 днів</div>') + '</section>';
    var OP = fcOpen(fcList(list())).slice(0, 25);
    h += '<section class="card tbl rise" style="margin-top:12px"><div class="pager" style="border-bottom:1px solid var(--line)"><span><b>Відкриті тендери: чого чекати</b> · за історією завершених тендерів тієї ж категорії <span class="est">оцінка</span></span></div>' +
      (OP.length ? '<div style="overflow:auto"><table><thead><tr><th>Подання до</th><th>Що купують</th><th style="text-align:right" title="Лише лоти з товарами ваших категорій">Очікувана вартість ваших товарів</th><th style="text-align:right">Типово учасників</th><th style="text-align:right">Типове зниження</th><th style="text-align:right">Ймовірна ціна перемоги</th></tr></thead><tbody data-navset>' +
        OP.map(function (o) {
          var x = o.x;
          return '<tr data-open-t="' + esc(x.id) + '"><td class="sm num">' + (x.end ? dfull(x.end) : '') + '</td><td class="w"><b>' + esc(cut(x.what, 120)) + '</b><span class="sm"><span class="dot" style="--c:' + catColor(x.main) + '"></span> ' + esc(cut(orgShort(x.org), 60)) + '</span></td><td class="n num">' + money(x.val) + '</td>' +
            '<td class="n num">' + (o.np != null ? String(Math.round(o.np * 10) / 10).replace('.', ',') : '—') + '<br><span class="faint sm">' + o.npN + ' в історії</span></td><td class="n num">' + (o.sv != null ? savingTxt(o.sv) : '—') + '<br><span class="faint sm">' + o.svN + ' в історії</span></td>' +
            '<td class="n num"><b>' + (o.sv != null ? '≈ ' + money(x.val * (1 - o.sv)) : '—') + '</b></td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="nodata" style="height:140px">Відкритих тендерів за цими умовами немає</div>') + '</section>';
    h += '<p class="method">Як рахується. <b>Які тендери</b> — лише ті, де є товари ваших категорій; сума — тільки лоти з вашими товарами, а якщо тендер без лотів і в ньому є чужі позиції — частка, пропорційна кількості ваших позицій (приблизно). <b>Наступний місяць</b> — модель за днями: кожен майбутній робочий і вихідний день «складається» з реальних минулих днів бази (свіжіші дні важать більше: вага зменшується вдвічі кожні 14 днів), так 2000 разів; показуємо найімовірнішу суму (медіану) і межі, в які сума потрапляє у 80% варіантів. Так великі разові тендери не роздувають оцінку. Перевірка на історії бази: похибка на тиждень — близько 13–15%, діапазон справджувався приблизно у 3 з 4 випадків. Коли в базі буде повний минулий рік, додатково враховується сезонність (як змінювався той самий місяць торік). Дні до початку збору бази не враховуємо. <b>Поточний місяць</b> — уже оголошене плюс так само змодельовані решта днів місяця (сьогодні — до 18:00). <b>Повторні закупівлі</b> — замовник уже купував цю категорію щонайменше двічі; беремо медіану інтервалу між закупівлями (закупівлі з різницею до 10 днів вважаємо однією) і відкладаємо її від останньої; надійність вища, коли закупівель більше й інтервали рівні. <b>Відкриті тендери</b> — медіани кількості учасників і зниження ціни в завершених тендерах тієї ж основної категорії (щонайменше 5 у базі).</p>';
    UI.fcV = V;
    return h;
  }
  function fcCats(V) {
    if (V.days) {
      var dd = V.days, nwk = Math.min(6, Math.floor(dd.length / 7)), wk = [];
      for (var w = nwk; w >= 1; w--) { var o = {}; dd.slice(dd.length - w * 7, dd.length - (w - 1) * 7).forEach(function (d) { Object.keys(d.cats).forEach(function (c) { o[c] = (o[c] || 0) + d.cats[c]; }); }); wk.push(o); }
      var per = function (a, b) { var o = {}; dd.slice(Math.max(0, dd.length - b), dd.length - a).forEach(function (d) { Object.keys(d.cats).forEach(function (c) { o[c] = (o[c] || 0) + d.cats[c]; }); }); return o; }, r4 = per(0, 28), p4 = dd.length >= 56 ? per(28, 56) : null;
      var rs = Object.keys(V.ncats).map(function (c) { var q = V.ncats[c]; return { c: c, e: q.med * V.k, lo: q.lo * V.k, hi: q.hi * V.k, mean: q.mean * V.k, a: wk.map(function (o) { return o[c] || 0; }), tr: p4 && p4[c] ? (r4[c] || 0) / p4[c] - 1 : null }; })
        .sort(function (a, b) { return b.mean - a.mean; }).slice(0, 9);
      var mx1 = d3.max(rs, function (r) { return d3.max(r.a); }) || 1;
      return '<div class="fcc">' + rs.map(function (r) {
        return '<div class="fr" title="80%: від ' + short(r.lo) + ' до ' + short(r.hi) + ' ₴ · у середньому ' + short(r.mean) + ' ₴"><span class="n"><span class="dot" style="--c:' + catColor(r.c) + '"></span>' + esc(CAT[r.c].name) + '</span><span class="mb3">' + r.a.map(function (v, i) { return '<i title="Тиждень ' + (i + 1) + ' з ' + r.a.length + ': ' + short(v) + ' ₴" style="height:' + Math.max(2, v / mx1 * 26).toFixed(1) + 'px;background:' + catColor(r.c) + '"></i>'; }).join('') + '</span><b class="num">' + short(r.e) + ' ₴</b><span class="tr ' + (r.tr == null ? '' : r.tr > 0.1 ? 'up' : r.tr < -0.1 ? 'dn' : '') + '">' + (r.tr == null ? '' : r.tr > 0.1 ? '↑' : r.tr < -0.1 ? '↓' : '→') + '</span></div>';
      }).join('') + '</div>';
    }
    if (V.last3.length < 2) {
      var cc = V.curV.cats, ck = Object.keys(cc).sort(function (a, b) { return cc[b] - cc[a]; }).slice(0, 9), k = V.dNow >= 5 ? V.dIn / V.dNow : null, mx0 = ck.length ? cc[ck[0]] : 1;
      return '<div class="fcnote">Для оцінки наступного місяця потрібно щонайменше 2 повні місяці історії (збір бази почався ' + dfull(V.from) + '). Поки що — поточний місяць:</div>' +
        (ck.length ? '<div class="fcc">' + ck.map(function (c) { return '<div class="fr f2"><span class="n"><span class="dot" style="--c:' + catColor(c) + '"></span>' + esc(CAT[c].name) + '</span><span class="hb1"><i style="width:' + (cc[c] / mx0 * 100).toFixed(1) + '%;background:' + catColor(c) + '"></i></span><b class="num">' + short(cc[c]) + ' ₴</b><span class="faint num">' + (k ? '≈ ' + short(cc[c] * k) : '') + '</span></div>'; }).join('') + '</div><div class="fcnote">Ліворуч — оголошено, праворуч — за поточним темпом до кінця місяця (оцінка)</div>' : '<div class="nodata">Цього місяця ще немає тендерів</div>');
    }
    var ks = {}; V.last3.forEach(function (m) { Object.keys(m.v.cats).forEach(function (c) { ks[c] = 1; }); });
    var rows = Object.keys(ks).map(function (c) { var a = V.last3.map(function (m) { return m.v.cats[c] || 0; }); var e = d3.mean(a), last = a[a.length - 1], prev = d3.mean(a.slice(0, -1)); return { c: c, a: a, e: e, tr: prev ? last / prev - 1 : null }; }).sort(function (a, b) { return b.e - a.e; }).slice(0, 9);
    var mx = d3.max(rows, function (r) { return d3.max(r.a); }) || 1;
    return '<div class="fcc">' + rows.map(function (r) {
      return '<div class="fr"><span class="n"><span class="dot" style="--c:' + catColor(r.c) + '"></span>' + esc(CAT[r.c].name) + '</span><span class="mb3">' + r.a.map(function (v, i) { return '<i title="' + MON[V.last3[i].k % 12] + ': ' + short(v) + ' ₴" style="height:' + Math.max(2, v / mx * 26).toFixed(1) + 'px;background:' + catColor(r.c) + '"></i>'; }).join('') + '</span><b class="num">' + short(r.e) + ' ₴</b><span class="tr ' + (r.tr == null ? '' : r.tr > 0.1 ? 'up' : r.tr < -0.1 ? 'dn' : '') + '">' + (r.tr == null ? '' : r.tr > 0.1 ? '↑' : r.tr < -0.1 ? '↓' : '→') + '</span></div>';
    }).join('') + '</div>';
  }
  function fcChart(host, V, w, h) {
    var bars = V.part.map(function (m) { return { k: m.k, v: m.v.sum, kind: 'part' }; }).concat(V.full.map(function (m) { return { k: m.k, v: m.v.sum, kind: 'fact' }; }));
    bars.push({ k: V.cur, v: V.curV.sum, run: V.run, kind: 'cur' });
    if (V.est != null) bars.push({ k: V.cur + 1, v: V.est, lo: V.lo, hi: V.hi, kind: 'est' });
    var ml = 54, mr = 10, mt = 14, mb = 24, max = d3.max(bars, function (b) { return Math.max(b.v, b.run || 0, b.hi || 0); }) || 1;
    var x = d3.scaleBand().domain(bars.map(function (b) { return b.k; })).range([ml, w - mr]).padding(0.28), y = d3.scaleLinear().domain([0, max]).nice(4).range([h - mb, mt]);
    var svg = d3.select(host).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).attr('class', 'fcv');
    y.ticks(4).forEach(function (t) { svg.append('line').attr('class', 'gl').attr('x1', ml).attr('x2', w - mr).attr('y1', y(t)).attr('y2', y(t)); svg.append('text').attr('class', 'ax').attr('x', ml - 8).attr('y', y(t)).attr('dy', '0.32em').attr('text-anchor', 'end').text(axisShort(t)); });
    bars.forEach(function (b, i) {
      var bx = x(b.k), bw = x.bandwidth(), lab = MON[b.k % 12] + (b.k % 12 === 0 ? ' ' + Math.floor(b.k / 12) : '');
      svg.append('text').attr('class', 'ax').attr('x', bx + bw / 2).attr('y', h - 6).attr('text-anchor', 'middle').text(lab);
      var g = svg.append('g').on('mousemove', function (ev) {
        showTip('<b>' + MON[b.k % 12] + ' ' + Math.floor(b.k / 12) + (b.kind === 'est' ? ' · оцінка' : b.kind === 'cur' ? ' · поточний' : '') + '</b><span>' + (b.kind === 'est' ? '≈ ' : '') + money(b.v) + '</span>' +
          (b.kind === 'part' ? '<span class="m">' + (V.brk ? 'Неповні дані: до ' + dfull(V.brk) + ' база збирала значно менше тендерів, ніж зараз; порівнювати з новими місяцями не можна, у прогнозі не враховано' : 'Неповні дані: збір бази почався ' + dfull(V.from) + '; у прогнозі не враховано') + '</span>' : '') +
          (b.kind === 'cur' && b.run ? '<span class="m">За темпом до кінця місяця ≈ ' + short(b.run) + ' ₴</span>' : '') + (b.kind === 'est' ? '<span class="m">Діапазон ' + short(b.lo) + ' – ' + short(b.hi) + ' ₴</span>' : ''), ev);
      }).on('mouseleave', hideTip);
      g.append('rect').attr('class', 'hitb').attr('x', bx - 4).attr('y', mt).attr('width', bw + 8).attr('height', h - mb - mt);
      if (b.kind === 'cur' && b.run && b.run > b.v) g.append('rect').attr('class', 'fb est').attr('x', bx).attr('y', y(b.run)).attr('width', bw).attr('height', y(b.v) - y(b.run)).attr('rx', 4);
      if (b.kind === 'est') { g.append('rect').attr('class', 'fb est').attr('x', bx).attr('y', y(b.v)).attr('width', bw).attr('height', Math.max(0, h - mb - y(b.v))).attr('rx', 4); g.append('line').attr('class', 'whisk').attr('x1', bx + bw / 2).attr('x2', bx + bw / 2).attr('y1', y(b.hi)).attr('y2', y(b.lo)); [b.hi, b.lo].forEach(function (v) { g.append('line').attr('class', 'whisk').attr('x1', bx + bw * 0.3).attr('x2', bx + bw * 0.7).attr('y1', y(v)).attr('y2', y(v)); }); }
      else { var r = g.append('rect').attr('class', 'fb' + (b.kind === 'cur' ? ' cur' : b.kind === 'part' ? ' part' : '')).attr('x', bx).attr('width', bw).attr('rx', 4); if (calm()) r.attr('y', y(b.v)).attr('height', Math.max(0, h - mb - y(b.v))); else r.attr('y', h - mb).attr('height', 0).transition().duration(600).delay(i * 40).attr('y', y(b.v)).attr('height', Math.max(0, h - mb - y(b.v))); }
      var top = b.kind === 'cur' && b.run ? Math.max(b.v, b.run) : b.kind === 'est' ? b.hi : b.v;
      svg.append('text').attr('class', 'tv' + (b.kind === 'est' || b.kind === 'cur' ? ' e' : b.kind === 'part' ? ' p' : '')).attr('x', bx + bw / 2).attr('y', y(top) - 6).attr('text-anchor', 'middle').text((b.kind === 'est' || (b.kind === 'cur' && b.run) ? '≈ ' : '') + short(b.kind === 'cur' && b.run ? Math.max(b.v, b.run) : b.v));
    });
  }

  // ---------- події ----------
  // Shift+клік відкриває досьє: не даємо браузеру виділяти текст від попереднього кліку
  // «Категорії»: наведення на підпис підсвічує частину смуги, і навпаки
  document.addEventListener('mouseover', function (e) {
    var b = e.target.closest && e.target.closest('.mix [data-cat1]'), mix = b ? b.closest('.mix') : document.querySelector('.mix.hv');
    if (!mix) return;
    var k = b ? b.getAttribute('data-cat1') : '';
    if (mix._hv === k) return; mix._hv = k;
    mix.classList.toggle('hv', !!k);
    mix.querySelectorAll('[data-cat1]').forEach(function (x) { x.classList.toggle('hot', !!k && x.getAttribute('data-cat1') === k); });
  });
  document.addEventListener('mousedown', function (e) {
    if (!e.shiftKey || e.target.closest('input,textarea,select,[contenteditable]')) return;
    e.preventDefault(); var sel = window.getSelection && window.getSelection(); if (sel && sel.removeAllRanges) sel.removeAllRanges();
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest('a[href]')) return;
    if (PAL) { var pi = e.target.closest('[data-pi]'); if (pi) return palRun(+pi.dataset.pi); if (e.target.closest('[data-palx]')) return closePal(); if (e.target.closest('.pal')) return; }
    var ad = e.target.closest('[data-adm-u],[data-adm-on],[data-adm-off],[data-adm-hide],[data-adm-plan]');
    if (ad) {
      var add = ad.dataset;
      if (add.admU != null) { UI.admU = UI.admU === add.admU ? '' : add.admU; render(); }
      else if (add.admHide) { var hu = ADM.users.filter(function (u) { return u.email === add.admHide; })[0]; P.admHide = P.admHide || {}; P.admHide[add.admHide] = hu ? hu.denied : 1; saveP(); render(); toast('Відхилено. Якщо ' + add.admHide + ' спробує увійти знову, з’явиться тут ще раз'); }
      else if (add.admPlan) { if (add.plon === '1' || confirm('Закрити План для ' + add.admPlan + '?')) admAccess(add.admPlan, add.plon === '1', 'planAccess'); }
      else if (add.admOn) admAccess(add.admOn, true);
      else if (add.admOff && confirm('Прибрати доступ для ' + add.admOff + '? Людина не зможе відкрити сайт, доки ви не дозволите знову.')) admAccess(add.admOff, false);
      return;
    }
    // кабінети у «Моє»
    var oo = e.target.closest('[data-open-org]'); if (oo && oo.closest('.cdrw,.cfull,.cdash')) { UI.drw = ''; UI.full = ''; UI.dash = false; }   // перехід у досьє закриває панелі
    var cb = e.target.closest('[data-mycl],[data-myas],[data-cabmode],[data-cper],[data-coff],[data-cday],[data-ctd],[data-ctdel],[data-ctmv],[data-cnedit],[data-cndel],[data-drwx],[data-dtab],[data-full],[data-hopen],[data-hf],[data-hs],[data-hx],[data-tst],[data-tfound],[data-tsrt],[data-tday],[data-tzok],[data-copy],[data-remind],[data-call],[data-tpl],[data-jumpc]');
    if (cb && !cb.disabled) {
      var cd = cb.dataset, A0 = myAs();
      if (cd.copy) { (navigator.clipboard ? navigator.clipboard.writeText(cd.copy) : Promise.reject()).then(function () { toast('Скопійовано: ' + cd.copy); }, function () { prompt('Номер', cd.copy); }); }
      else if (cd.drwx != null) { UI.drw = ''; cabRender(); }
      else if (cd.mycl != null) { if (!cd.mycl || (UI.drw === cd.mycl && cb.classList.contains('ctile'))) UI.drw = ''; else { UI.drw = cd.mycl; UI.drwN = cd.mycln || ''; UI.drwTab = 'o'; } cabRender(); }
      else if (cd.dtab) { UI.drwTab = cd.dtab; cabRender(); var db = document.querySelector('.cdrw-b'); if (db) db.scrollTop = 0; }
      else if (cd.myas != null) { var sf0 = meMgr(); UI.myAs = cd.myas; UI.slm = sf0 && sf0.email === cd.myas ? 'me' : cd.myas; UI.drw = ''; if (UI.dash) UI.anim = true; render(); if (!UI.dash) window.scrollTo(0, 0); }
      else if (cd.cabmode) { P.cab = cd.cabmode; saveP(); UI.dash = false; UI.full = ''; UI.drw = ''; render(); }
      else if (cd.hopen) { UI.full = 'hist'; UI.hf = cd.hopen; UI.hx = ''; cabRender(); var fb = document.querySelector('.cfull-b'); if (fb) fb.scrollTop = 0; }
      else if (cd.full != null) { UI.full = cd.full; if (cd.tday != null) { UI.tday = cd.tday; UI.tst = ''; UI.tfound = false; UI.tq = ''; UI.tm = ''; } else if (cd.full) UI.tday = ''; cabRender(); var fb0 = document.querySelector('.cfull-b'); if (fb0) fb0.scrollTop = 0; }
      else if (cd.tday != null) { UI.tday = cd.tday; cabRender(); }
      else if (cd.hf) { UI.hf = cd.hf; UI.hx = ''; cabRender(); }
      else if (cd.hs) { UI.hs = cd.hs; cabRender(); }
      else if (cd.hx) { UI.hx = UI.hx === cd.hx ? '' : cd.hx; cabRender(); }
      else if (cd.tst != null) { UI.tst = cd.tst; cabRender(); }
      else if (cd.tfound != null) { UI.tfound = cd.tfound === '1'; cabRender(); }
      else if (cd.tsrt) { UI.tsrt = cd.tsrt; cabRender(); }
      else if (cd.tzok) { var tt0 = pzIdx().m[cd.tzok]; if (tt0) { P.tzSeen = P.tzSeen || {}; P.tzSeen[cd.tzok] = tt0.st; saveP(); } cabRender(); }
      else if (cd.remind) cabQuick('Нагадати про оплату' + (+cd.v > 0 ? ': ' + money(+cd.v) : ''), cd.remind, cd.n, '', A0);
      else if (cd.call) cabQuick('Дзвінок клієнту', cd.call, cd.n, '', A0);
      else if (cd.tpl) { var tin = document.getElementById('ctt'); if (tin) { tin.value = cd.tpl + (cd.tpl === 'Нагадати про оплату' ? '' : ': '); tin.focus(); } }
      else if (cd.jumpc) { UI.dash = false; render(); var je0 = document.getElementById(cd.jumpc); if (je0) je0.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }); }
      else if (cd.cper) { UI.cabPer = cd.cper; UI.cabOff = 0; cabRender(); }
      else if (cd.coff != null) { UI.cabOff = cd.coff === '0' ? 0 : (UI.cabOff || 0) + (+cd.coff); cabRender(); }
      else if (cd.cday) { UI.cabDay = UI.cabDay === cd.cday && UI.cabPer !== 'm' ? '' : cd.cday; cabRender(); var ti = document.getElementById('ctt'); if (ti) ti.focus({ preventScroll: true }); }
      else if (cd.ctd) cabSave({ kind: 'task', op: 'done', id: cd.ctd, done: cd.on }, cd.on === '1' ? 'Виконано ✓' : '');
      else if (cd.ctmv) { var tk = CAB.tasks.filter(function (t) { return t.id === cd.ctmv; })[0]; if (tk) cabSave({ kind: 'task', op: 'edit', id: tk.id, t: tk.t, d: isoDay(Date.now()) }, 'Перенесено на сьогодні'); }
      else if (cd.ctdel) { if (confirm('Видалити задачу?')) cabSave({ kind: 'task', op: 'del', id: cd.ctdel }, 'Задачу видалено'); }
      else if (cd.cnedit) { var no = CAB.notes.filter(function (n) { return n.id === cd.cnedit; })[0]; if (no) { var nt = prompt('Нотатка', no.t); if (nt != null && nt.trim() && nt !== no.t) cabSave({ kind: 'note', op: 'edit', id: no.id, t: nt.trim() }, 'Нотатку змінено'); } }
      else if (cd.cndel) { if (confirm('Видалити нотатку?')) cabSave({ kind: 'note', op: 'del', id: cd.cndel }, 'Нотатку видалено'); }
      return;
    }
    if (e.target.classList && (e.target.classList.contains('cdash') || e.target.classList.contains('cfull'))) { if (e.target.classList.contains('cfull')) UI.full = ''; else UI.dash = false; cabRender(); return; }
    var jp = e.target.closest('[data-jump]'); if (jp) { var je = document.getElementById(jp.dataset.jump); if (je) je.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    var my = e.target.closest('[data-fav],[data-watch],[data-wseen],[data-wdel],[data-wset],[data-setwatch],[data-onote]');
    if (my) {
      var md = my.dataset;
      if (md.fav) { P.fav = P.fav || {}; if (P.fav[md.fav]) delete P.fav[md.fav]; else { P.fav[md.fav] = Date.now(); toast('Додано в обране'); } saveP(); renderDrawer(); if (UI.view === 'my' || UI.view === 'list') render(); }
      else if (md.watch) { var wp = md.watch.split('|'); toggleWatch(wp[0], wp.slice(1).join('|'), md.wname); renderDrawer(); render(); }
      else if (md.wseen) { P.watch[+md.wseen].seen = Date.now(); saveP(); render(); }
      else if (md.wdel) { P.watch.splice(+md.wdel, 1); saveP(); render(); }
      else if (md.wset) { var w = P.watch[+md.wset]; FL = Object.assign(defF(), w.f || {}, { period: 'all' }); UI.view = 'list'; changed(); }
      else if (md.setwatch) { var st = P.sets[+md.setwatch]; toggleWatch('set', st.name, st.name, st.f); render(); }
      else if (md.onote) openNoteTarget(md.onote);
      return;
    }
    var pkb = e.target.closest('[data-pmkk],[data-pmkg],[data-pmkf],[data-pmko],[data-pmka],[data-pmkr],[data-pmkscan]');
    if (pkb) {
      var kd = pkb.dataset;
      if (kd.pmkk != null) { PMK.og = -2; PMK.f = kd.pmkk; PMK.sub = ''; PMK.gq = ''; PMK.open = ''; render(); var km = mainEl.querySelector('.pjhid[data-pk="pmk"]'); if (km) openCBig(km, true); return; }
      if (kd.pmkg != null) { PMK.og = +kd.pmkg; PMK.f = ''; PMK.sub = ''; PMK.gq = ''; PMK.open = ''; render(); var gm = mainEl.querySelector('.pjhid[data-pk="pmk"]'); if (gm) openCBig(gm, true); return; }
      if (kd.pmkf != null) { PMK.f = kd.pmkf; PMK.open = ''; }
      else if (kd.pmko != null) PMK.open = PMK.open === kd.pmko ? '' : kd.pmko;
      else if (kd.pmka != null) { PMK.q = kd.pmka; render(); var qi = document.getElementById('pmkq'); if (qi) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); } window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      else if (kd.pmkr) { PMK.find = {}; pmkPull(true); return; }
      else if (kd.pmkscan) { pmkScanNow(); return; }
      render(); return;
    }
    var pjb = e.target.closest('[data-pjy],[data-pjk],[data-pjx],[data-pjs],[data-pjm],[data-pjb],[data-pjo],[data-pja],[data-pjr],[data-pje],[data-pjl],[data-pjc],[data-pjp],[data-pjws],[data-pjsort],[data-pjwmode],[data-pjwm],[data-pjwc],[data-pjxl],[data-pjzk],[data-pjmk]');
    if (pjb && !e.target.closest('a[href]')) {
      var jd = pjb.dataset;
      if (jd.pjxl) { if (PJX[jd.pjxl]) PJX[jd.pjxl](); return; }
      if (jd.pjy) PJ.y = jd.pjy;
      else if (jd.pjk != null) PJ.kind = jd.pjk;
      else if (jd.pjx === 'all') ['mgr', 'reg', 'brand', 'stage', 'type', 'pt', 'blk', 'q', 'cl', 'wm', 'wc'].forEach(function (k) { PJ[k] = ''; });
      else if (jd.pjx) PJ[jd.pjx] = '';
      else if (jd.pjl) PJ.blk = PJ.blk === jd.pjl ? '' : jd.pjl;
      else if (jd.pjsort) { var sk0 = jd.pjsort; var d0 = /^(kp|acc|cd)$/.test(sk0) ? -1 : 1; PJ.wsort = PJ.wsort.k === sk0 ? (PJ.wsort.d === d0 ? { k: sk0, d: -PJ.wsort.d } : { k: '', d: 1 }) : { k: sk0, d: d0 }; }
      else if (jd.pjwmode != null) { if (PJ.wmode !== jd.pjwmode) { PJ.wmode = jd.pjwmode; PJ.wst = []; PJ.wsort = { k: '', d: 1 }; } }
      else if (jd.pjwm != null) PJ.wm = PJ.wm === jd.pjwm ? '' : jd.pjwm;
      else if (jd.pjwc != null) PJ.wc = PJ.wc === jd.pjwc ? '' : jd.pjwc;
      else if (jd.pjzk != null) PJ.pzk = jd.pjzk;
      else if (jd.pjmk != null) PJ.msk = jd.pjmk;
      else if (jd.pjws != null) { var wi = PJ.wst.indexOf(jd.pjws); if (!jd.pjws) PJ.wst = []; else if (wi >= 0) PJ.wst.splice(wi, 1); else PJ.wst.push(jd.pjws); }
      else if (jd.pjp != null) { PJ.pt = PJ.pt === jd.pjp ? '' : jd.pjp; if (CBIG) closeCBig(); }
      else if (jd.pjc != null) { if (jd.pjcb) { var tog = PJ.cl === jd.pjc && PJ.brand === jd.pjcb; PJ.cl = tog ? '' : jd.pjc; PJ.brand = tog ? '' : jd.pjcb; } else PJ.cl = PJ.cl === jd.pjc ? '' : jd.pjc; if (CBIG) closeCBig(); }
      else if (jd.pjs) PJ.stage = PJ.stage === jd.pjs ? '' : jd.pjs;
      else if (jd.pjm != null) { PJ.mgr = PJ.mgr === jd.pjm ? '' : jd.pjm; if (CBIG) closeCBig(); }
      else if (jd.pjb != null) PJ.brand = PJ.brand === jd.pjb ? '' : jd.pjb;
      else if (jd.pjo != null) PJ.open = PJ.open === jd.pjo ? '' : jd.pjo;
      else if (jd.pja) PJ.all = !PJ.all;
      else if (jd.pje) PJ.ex[jd.pje] = !PJ.ex[jd.pje];
      else if (jd.pjr) { pjPull(true); return; }
      render(); return;
    }
    var plb = e.target.closest('[data-ply],[data-plx],[data-plb],[data-plc],[data-pls],[data-plp],[data-plr]');
    if (plb) {
      var pd = plb.dataset;
      if (pd.ply) PL.y = pd.ply;
      else if (pd.plx) PL[pd.plx] = '';
      else if (pd.plb != null) PL.brand = PL.brand === pd.plb ? '' : pd.plb;
      else if (pd.plc != null) PL.cons = PL.cons === pd.plc ? '' : pd.plc;
      else if (pd.pls) PL.sort = pd.pls;
      else if (pd.plp) { PL.page = Math.max(0, PL.page + Number(pd.plp)); render(); window.scrollTo(0, 0); return; }
      else if (pd.plr) { planPull(true); return; }
      if (!pd.plp) PL.page = 0;
      render(); return;
    }
    var slb = e.target.closest('[data-slq],[data-sltl],[data-slcsv]');
    if (slb) {
      var sd = slb.dataset;
      if (sd.slq) { P.slq = +sd.slq; saveP(); render(); }
      else if (sd.sltl) { var sr = (UI.slRows || []).filter(function (r) { return r.k === sd.sltl; })[0]; if (sr) openTL(orgShort(sr.name) + ' · куплено в конкурентів за ' + sr.q + ' міс.', sr.lostIds, myKeys()); }
      else if (sd.slcsv != null) sleepCsv();
      return;
    }
    var epb = e.target.closest('[data-empie]');
    if (epb) { P.emPie = epb.dataset.empie; saveP(); render(); return; }
    var em = e.target.closest('[data-emsel],[data-empick],[data-empick-clear],[data-emflt],[data-myadd],[data-myrem],[data-gnew],[data-gren],[data-gdel],[data-gflt],[data-gmain],[data-grem],[data-gadd],[data-tlc],[data-tlo],[data-tlb],[data-tlp],[data-pt],[data-ptm],[data-supgrp],[data-mytog]');
    if (em) {
      var ed = em.dataset;
      if (ed.emsel != null) { UI.pop = ''; if (ed.emsel === 'all') { P.emPick = []; P.emG = ''; } else { P.emPick = []; P.emG = ed.emsel.slice(2); } saveP(); render(); }
      else if (ed.empick != null) { var pi = P.emPick.indexOf(ed.empick); if (pi >= 0) P.emPick.splice(pi, 1); else P.emPick.push(ed.empick); saveP(); render(); }
      else if (ed.empickClear != null) { P.emPick = []; saveP(); render(); }
      else if (ed.emflt) {
        var es = emSel();
        if (es.kind === 'all') FL.pt = 'my'; else if (es.kind === 'g') FL.pt = 'g:' + P.emG;
        else if (Object.keys(es.keys).length === 1) FL.pt = Object.keys(es.keys)[0];
        else { var gid = newGid(); P.groups.push({ id: gid, name: 'Вибрані ' + new Date().toLocaleDateString('uk-UA'), main: Object.keys(es.keys)[0], members: [] }); Object.keys(es.keys).forEach(function (k) { addToGroup(gid, k); }); FL.pt = 'g:' + gid; toast('Створено групу з вибраних — її можна перейменувати нижче'); }
        FL.ptm = 'part'; changed(); toast('Фільтр «Учасник»: ' + ptName(FL.pt));
      }
      else if (ed.myadd) { if (!isMy(ed.myadd)) P.my.push({ k: ed.myadd, n: kName(ed.myadd) }); UI.myq = ''; groupsChanged(); rebuild(); render(); toast('Додано до моїх: ' + orgShort(kName(ed.myadd))); }
      else if (ed.myrem) { if (confirm('Прибрати «' + orgShort(kName(ed.myrem)) + '» зі списку ваших контрагентів?')) { P.my = P.my.filter(function (m) { return m.k !== ed.myrem; }); P.emPick = P.emPick.filter(function (k) { return k !== ed.myrem; }); groupsChanged(); rebuild(); render(); } }
      else if (ed.mytog) { if (isMy(ed.mytog)) P.my = P.my.filter(function (m) { return m.k !== ed.mytog; }); else P.my.push({ k: ed.mytog, n: kName(ed.mytog) }); groupsChanged(); rebuild(); render(); renderDrawer(); }
      else if (ed.gnew) { var nm = prompt('Назва нової групи (наприклад, за назвою основного контрагента):', ''); if (nm && nm.trim()) { var ng = { id: newGid(), name: nm.trim(), main: '', members: [] }; P.groups.push(ng); UI.gq = { id: ng.id, q: '' }; groupsChanged(); render(); setTimeout(function () { var gi = document.getElementById('gq-' + ng.id); if (gi) { gi.focus(); gi.scrollIntoView({ block: 'center' }); } }, 60); } }
      else if (ed.gren) { var g1 = grpById(ed.gren), nn = g1 && prompt('Нова назва групи:', g1.name); if (nn && nn.trim()) { g1.name = nn.trim(); groupsChanged(); render(); } }
      else if (ed.gdel) { var g2 = grpById(ed.gdel); if (g2 && confirm('Видалити групу «' + g2.name + '»? Самі контрагенти лишаться в базі.')) { P.groups = P.groups.filter(function (g) { return g !== g2; }); if (P.emG === g2.id) P.emG = ''; if (FL.pt === 'g:' + g2.id) FL.pt = ''; groupsChanged(); changed(); } }
      else if (ed.gflt) { FL.pt = 'g:' + ed.gflt; FL.ptm = 'part'; changed(); toast('Фільтр «Учасник»: ' + ptName(FL.pt)); }
      else if (ed.gmain) { var gm = ed.gmain.split('|'), g3 = grpById(gm[0]); if (g3) { g3.main = gm[1]; groupsChanged(); render(); } }
      else if (ed.grem) { var gr = ed.grem.split('|'); removeFromGroup(gr[0], gr[1]); render(); }
      else if (ed.gadd) { var ga = ed.gadd.split('|'); addToGroup(ga[0], ga[1]); UI.gq = { id: ga[0], q: '' }; render(); var gi2 = document.getElementById('gq-' + ga[0]); if (gi2) gi2.focus(); }
      else if (ed.tlc) { var c1 = UI.emC[ed.tlc]; if (c1) openTL('Спільні торги: ' + UI.emLabel + ' і ' + orgShort(kName(ed.tlc)), c1.ids, UI.emSelKeys); }
      else if (ed.tlo) { var o1 = UI.emCU[ed.tlo]; if (o1) openTL(orgShort(o1.name) + ' · торги з участю: ' + UI.emLabel, o1.ids, UI.emSelKeys); }
      else if (ed.tlb) { var b1 = UI.emB[ed.tlb]; if (b1) openTL('Виграв ' + orgShort(kName(ed.tlb)) + ', коли ми програли', b1.ids, UI.emSelKeys); }
      else if (ed.tlp != null) { var p1 = UI.emOwn[+ed.tlp]; if (p1) { var pk2 = {}; pk2[p1.a] = 1; pk2[p1.b] = 1; openTL('Разом: ' + orgShort(kName(p1.a)) + ' і ' + orgShort(kName(p1.b)), p1.ids, pk2); } }
      else if (ed.pt != null) { FL.pt = ed.pt; UI.pop = ''; UI.ptq = ''; changed(); }
      else if (ed.ptm) { FL.ptm = ed.ptm; changed(); }
      else if (ed.supgrp) { P.supGroups = !P.supGroups; UI.page = 0; saveP(); render(); }
      return;
    }
    var o = e.target.closest('[data-open-t],[data-open-org],[data-open-sup],[data-open-pair],[data-dw],[data-copy],[data-dscope],[data-filter-org],[data-filter-sup]');
    if (o) {
      var od = o.dataset;
      if (od.openT) {
        var ns = o.closest('[data-navset]'), nav = ns ? Array.prototype.map.call(ns.querySelectorAll('[data-open-t]'), function (n) { return n.dataset.openT; }) : null;
        var top = UI.stack[UI.stack.length - 1];
        if (top && top.k === 't' && o.closest('.dw')) { openD('t', od.openT, nav); } else openD('t', od.openT, nav);
      }
      else if (od.openOrg) openD('org', od.openOrg);
      else if (od.openSup) openD('sup', od.openSup);
      else if (od.openPair) openD('pair', od.openPair);
      else if (od.dw === 'all') closeD(true);
      else if (od.dw === 'back') closeD();
      else if (od.dw === 'prev' || od.dw === 'next') step(od.dw === 'next' ? 1 : -1);
      else if (od.copy) { (navigator.clipboard ? navigator.clipboard.writeText(od.copy) : Promise.reject()).then(function () { toast('Номер скопійовано'); }, function () { toast(od.copy); }); }
      else if (od.dscope) { UI.dscope = od.dscope; renderDrawer(); }
      else if (od.filterOrg || od.filterSup) {
        var k = od.filterOrg ? 'org' : 'sup', v = od.filterOrg || od.filterSup;
        FL[k] = v; FL[k + 'Name'] = k === 'org' ? ((D.filter(function (x) { return x.okey === v; })[0] || {}).org || '') : NAMES[v] || '';
        UI.view = 'over'; closeD(true); changed(); window.scrollTo(0, 0);
      }
      return;
    }
    var sg = e.target.closest('[data-sigt]');
    if (sg) { P.sigOff = P.sigOff || {}; var k = sg.dataset.sigt; if (P.sigOff[k]) delete P.sigOff[k]; else P.sigOff[k] = 1; saveP(); render(); return; }
    var pqb = e.target.closest('[data-pq],[data-pu]');
    if (pqb) { if (pqb.dataset.pu != null) UI.pu = pqb.dataset.pu; else UI.pq = pqb.dataset.pq; UI.page = 0; render(); if (pqb.dataset.pq != null) window.scrollTo(0, 0); return; }
    var bgb = e.target.closest('[data-bg]');
    if (bgb) { P.bubGroup = bgb.dataset.bg === '1'; saveP(); bgb.parentNode.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b === bgb); }); ['bub', 'bub2'].forEach(function (id) { var bh = document.getElementById(id); if (bh && bh._bub) bh._bub.regroup(); }); return; }
    var fx = e.target.closest('[data-exp],[data-flow]');
    if (fx) { if (fx.dataset.exp) { UI.pop = ''; render(); doExport(fx.dataset.exp); } else { P.flowShare = fx.dataset.flow === '1'; saveP(); var fh = document.getElementById('flow'); if (fh) { fh.innerHTML = ''; flow(fh, list({ period: 1 }), fh.clientWidth, fh.clientHeight || 300); } fx.parentNode.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b === fx); }); } return; }
    var el = e.target.closest('[data-pop],[data-period],[data-cat],[data-cat1],[data-region],[data-status],[data-pmt],[data-min],[data-act],[data-view],[data-unpick],[data-set],[data-delset],[data-sort],[data-page]');
    if (!el) { if (UI.pop && !e.target.closest('[data-stop]')) { UI.pop = ''; render(); } return; }
    var d = el.dataset;
    if (d.pop != null && !e.target.closest('[data-stop]')) { UI.pop = UI.pop === d.pop ? '' : d.pop; render(); return; }
    if (d.period != null) { FL.period = d.period; UI.pop = ''; return changed(); }
    if (d.cat != null) { if (!d.cat) FL.cats = []; else { var i = FL.cats.indexOf(d.cat); if (i >= 0) FL.cats.splice(i, 1); else FL.cats.push(d.cat); } return changed(); }
    if (d.cat1 != null) { hideTip(); FL.cats = FL.cats.length === 1 && FL.cats[0] === d.cat1 ? [] : [d.cat1]; return changed(); }
    if (d.region != null) { FL.region = d.region; UI.pop = ''; return changed(); }
    if (d.status != null) { FL.status = d.status; UI.pop = ''; return changed(); }
    if (d.pmt != null) { FL.pmt = d.pmt; UI.pop = ''; return changed(); }
    if (d.min != null) { FL.min = Number(d.min); UI.pop = ''; return changed(); }
    if (d.view) { if (d.vsort) UI.sorts.list = d.vsort; UI.view = d.view; UI.page = 0; UI.pop = ''; render(); window.scrollTo(0, 0); if (d.view === 'em') gsMaybe(); return; }
    if (d.sort) { UI.sorts[UI.view] = d.sort; UI.page = 0; render(); return; }
    if (d.page) { UI.page = Math.max(0, UI.page + Number(d.page)); render(); window.scrollTo(0, 0); return; }
    if (d.unpick) {
      var u = d.unpick;
      if (u === 'all') { var keep = { period: FL.period, from: FL.from, to: FL.to, min: FL.min }; FL = Object.assign(defF(), keep); }
      else if (u.indexOf('cat:') === 0) FL.cats.splice(FL.cats.indexOf(u.slice(4)), 1);
      else if (u === 'cats') FL.cats = [];
      else if (u === 'org' || u === 'sup') { FL[u] = ''; FL[u + 'Name'] = ''; }
      else FL[u] = '';
      return changed();
    }
    if (d.set != null) { var s = P.sets[+d.set]; if (s) { FL = Object.assign(defF(), s.f); UI.view = 'over'; changed(); toast('Застосовано: ' + s.name); } return; }
    if (d.delset != null) { P.sets.splice(+d.delset, 1); saveP(); render(); return; }
    var act = d.act;
    if (act === 'theme') { P.theme = P.theme === 'dark' ? 'light' : 'dark'; saveP(); applyTheme(); render(); }
    else if (act === 'zcp') { P.zcp = !P.zcp; saveP(); render(); if (P.zcp) window.scrollTo(0, 0); }
    else if (act === 'calm') { P.calm = !P.calm; saveP(); applyTheme(); render(); toast(P.calm ? 'Анімації вимкнено' : 'Анімації увімкнено'); }
    else if (act === 'sync') sync();
    else if (act === 'cabdash') { UI.dash = !UI.dash; UI.anim = UI.dash; if (!UI.dash) UI.drw = ''; cabRender(); }
    else if (act === 'cabrep') cabReport(myAs());
    else if (act === 'cdall') { UI.cdAll = !UI.cdAll; render(); }
    else if (act === 'tzseen') { tzSeenAll(); render(); toast('Позначено переглянутим'); }
    else if (act === 'authout') { if (confirm('Вийти? Збережені на цьому комп’ютері тендери буде стерто, після входу вони завантажаться знову.')) { F.authOut(); F.wipe().then(function () { rebuild(); UI.auth = 'AUTH'; UI.err = ''; render(); }); } }
    else if (act === 'authurl') { F.S.authCid = ''; F.S.authUrl = ''; F.save(); UI.auth = ''; UI.err = ''; render(); }
    else if (act === 'pal') openPal();
    else if (act === 'supbig') openBig();
    else if (act === 'supclose') closeBig();
    else if (act === 'cbig') { var cc = e.target.closest('.card.ch'); if (cc) openCBig(cc, true); }
    else if (act === 'cclose') closeCBig();
    else if (act === 'pjmgr') { var pm = mainEl.querySelector('.pjmg'); if (pm) openCBig(pm, true); }
    else if (act === 'pjopen') { var px = mainEl.querySelector('.pjhid[data-pk="' + d.pk + '"]'); if (px) openCBig(px, true); }
    else if (act === 'emlist') { var ml = mainEl.querySelector('.card[data-xk="em|' + (P.emG && grpById(P.emG) ? 'grp' : 'my') + '"]'); if (ml) openCBig(ml, true); }
    else if (act === 'pres') { UI.pop = ''; render(); openPres(); }
    else if (act === 'printdw') printDrawer();
    else if (act === 'xlsx') exportXlsx();
    else if (act === 'admrefresh') admPull(true);
    else if (act === 'wseenall') { var tn0 = Date.now(); (P.watch || []).forEach(function (w) { w.seen = tn0; }); saveP(); render(); }
    else if (act === 'backup') backup();
    else if (act === 'restore') document.getElementById('restoref').click();
    else if (act === 'notify') { if (window.Notification) Notification.requestPermission().then(function () { render(); }); }
    else if (act === 'sigmore') { UI.sigLim = (UI.sigLim || 120) + 200; render(); }
    else if (act === 'csv') csv();
    else if (act === 'custom') { FL.period = 'custom'; FL.from = document.getElementById('pfrom').value; FL.to = document.getElementById('pto').value; UI.pop = ''; changed(); }
    else if (act === 'catalog') { var co = el.getAttribute('aria-expanded') !== 'true'; if (['list', 'org', 'sup'].indexOf(UI.view) >= 0) UI.catShut = !co; else { P.catOpen = co; UI.catShut = false; } saveP(); render(); }
    else if (act === 'invite') {
      // У посиланні лише короткий код (…#em), адресу скрипта сайт бере з clients.json
      var invBase = location.origin + location.pathname.replace(/pc\.html$/, el.dataset.mob ? '' : 'pc.html');
      F.codeByUrl(F.S.url).then(function (code) {
        if (!code) { window.alert('Для цього скрипта ще немає короткого коду, тому посилання не створено.\n\nДодайте у файл clients.json на сайті рядок з кодом і адресою скрипта, наприклад:\n"em": "' + F.normUrl(F.S.url) + '"'); return; }
        var inv = invBase + '#' + code;
        (navigator.clipboard ? navigator.clipboard.writeText(inv) : Promise.reject()).then(function () { toast('Посилання скопійовано. Надішліть його співробітнику'); }, function () { window.prompt('Скопіюйте посилання для співробітника:', inv); });
      });
    }
    else if (act === 'saveset') {
      var parts = [];
      if (FL.cats.length) parts.push(FL.cats.length === 1 ? CAT[FL.cats[0]].name : FL.cats.length + ' категорії');
      if (FL.region) parts.push(FL.region.replace(' обл.', ''));
      if (FL.org) parts.push(cut(orgShort(FL.orgName), 20));
      if (FL.sup) parts.push(cut(orgShort(FL.supName), 20));
      if (FL.status) parts.push(GROUPS.filter(function (g) { return g[0] === FL.status; })[0][1].toLowerCase());
      if (FL.pmt) parts.push(F.typeName(FL.pmt).toLowerCase());
      if (FL.min !== MIN_SUM) parts.push(MINS.filter(function (m) { return m[0] === FL.min; })[0][1]);
      parts.push(periodName());
      P.sets.unshift({ name: parts.join(' · '), f: Object.assign({}, FL, { q: '' }) }); P.sets = P.sets.slice(0, 12); saveP(); render(); toast('Набір збережено');
    }
  });
  document.addEventListener('mousemove', function (e) {
    var bc = e.target.closest && e.target.closest('[data-ct]');
    if (bc) { showTip('<span class="ct">' + esc(bc.dataset.ct) + '</span>', e); return; }
    var b2 = e.target.closest && e.target.closest('[data-tip2]');
    if (b2) { var q = b2.dataset.tip2.split('|'); showTip('<b>' + esc(q[0]) + '</b><span>' + esc(q[1]) + '</span><span class="m">' + esc(q[2]) + '</span><span class="h">Клік — досьє</span>', e); return; }
    var b = e.target.closest && e.target.closest('[data-tip]');
    if (!b) return; var p = b.dataset.tip.split('|');
    showTip('<b>' + esc(p[0]) + '</b><span>' + esc(p[1]) + '</span><span class="m">' + esc(p[2]) + '</span><span class="h">Клік — лише ця категорія</span>', e);
  });
  document.addEventListener('mouseout', function (e) { if (e.target.closest && e.target.closest('[data-tip],[data-tip2],[data-ct]')) hideTip(); });
  var qT;
  document.addEventListener('change', function (e) {
    if (e.target.id === 'restoref' && e.target.files[0]) restore(e.target.files[0]);
    if (e.target.id === 'slm') { UI.slm = e.target.value; render(); return; }
    if (e.target.dataset && e.target.dataset.pmksub != null) { PMK.sub = e.target.value; PMK.open = ''; render(); return; }
    if (e.target.dataset && e.target.dataset.pjf) { PJ[e.target.dataset.pjf] = e.target.value; render(); return; }
    if (e.target.id === 'cdef') { P.cabDef = +e.target.value; saveP(); cabRender(); return; }
    if (e.target.id === 'ctm') { UI.tm = e.target.value; cabRender(); return; }
    if (e.target.id === 'myas') { var sf = meMgr(), v = e.target.value; UI.myAs = v; UI.slm = v === '*' ? '' : sf && sf.email === v ? 'me' : v; render(); return; }
    if (e.target.dataset && e.target.dataset.mgr != null) { teamSet(e.target.dataset.mgr, e.target.dataset.mgrn || '', e.target.value); return; }
    if (e.target.dataset && e.target.dataset.gsel != null) {
      var k = e.target.dataset.gsel, v = e.target.value, old = grpOf(k);
      if (v === '+') { var nm = prompt('Назва нової групи:', orgShort(kName(k))); if (nm && nm.trim()) { var g = { id: newGid(), name: nm.trim(), main: k, members: [] }; P.groups.push(g); addToGroup(g.id, k); } }
      else if (v) addToGroup(v, k); else if (old) removeFromGroup(old.id, k);
      render(); renderDrawer();
    }
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'palq' && PAL) { PAL.q = e.target.value; PAL.sel = 0; palDraw(); return; }
    if (e.target.dataset && e.target.dataset.note != null) { saveNote(e.target); return; }
    if (e.target.id === 'chq' || e.target.id === 'ctq') {   // пошук у банерах кабінету: перемальовуємо й повертаємо курсор
      clearTimeout(qT); var cid = e.target.id, cv = e.target.value;
      qT = setTimeout(function () { if (cid === 'chq') UI.hq = cv; else UI.tq = cv; cabRender(); var ni = document.getElementById(cid); if (ni) { ni.focus(); ni.setSelectionRange(cv.length, cv.length); } }, 220);
      return;
    }
    if (e.target.id === 'myq' || e.target.id === 'ptq' || (e.target.dataset && e.target.dataset.gq != null)) {
      clearTimeout(qT); var tv = e.target.value, tg = e.target;
      qT = setTimeout(function () { if (tg.id === 'myq') UI.myq = tv.trim(); else if (tg.id === 'ptq') UI.ptq = tv.trim(); else UI.gq = { id: tg.dataset.gq, q: tv.trim() }; render(); }, 220); return;
    }
    if (e.target.id === 'pmkq') { clearTimeout(qT); var kv = e.target.value; qT = setTimeout(function () { PMK.q = kv.trim(); render(); }, 250); return; }
    if (e.target.id === 'pmkgq') { clearTimeout(qT); var gv2 = e.target.value; qT = setTimeout(function () { PMK.gq = gv2.trim(); PMK.open = ''; render(); }, 220); return; }
    if (e.target.id === 'pjq') { clearTimeout(qT); var jv = e.target.value; qT = setTimeout(function () { PJ.q = jv.trim(); render(); }, 220); return; }
    if (e.target.id === 'plq') { clearTimeout(qT); var lv = e.target.value; qT = setTimeout(function () { PL.q = lv.trim(); PL.page = 0; render(); }, 220); return; }
    if (e.target.id === 'pq') { clearTimeout(qT); var pv = e.target.value; qT = setTimeout(function () { UI.pq = pv.trim(); UI.page = 0; render(); }, 260); return; }
    if (e.target.id !== 'q') return; clearTimeout(qT); var v = e.target.value; qT = setTimeout(function () { FL.q = v; render(); }, 220); });
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.hasAttribute('data-cab-task')) {
      e.preventDefault();
      var tt = String(document.getElementById('ctt').value || '').trim(); if (!tt) { toast('Напишіть, що зробити'); return; }
      var ks = document.getElementById('ctk'), kv = ks ? ks.value : '', ff = document.getElementById('ctf');
      cabSave({ kind: 'task', op: 'add', t: tt, d: document.getElementById('ctd').value, per: document.getElementById('ctp').value, k: kv, cn: kv && ks ? ks.options[ks.selectedIndex].text : '', fr: ff ? ff.value : '' }, 'Задачу додано');
      return;
    }
    if (f.hasAttribute('data-cab-quick')) {
      e.preventDefault();
      var qt = String(f.elements.dqt.value || '').trim(); if (!qt) { toast('Напишіть, що зробити'); return; }
      cabQuick(qt, f.dataset.k, f.dataset.n, isoDay(Date.now() + (+(f.elements.dqd && f.elements.dqd.value) || 0) * DAY), myAs());
      return;
    }
    if (f.hasAttribute('data-cab-note')) {
      e.preventDefault();
      var nt = String(document.getElementById('cnt').value || '').trim(); if (!nt) { toast('Нотатка порожня'); return; }
      cabSave({ kind: 'note', op: 'add', t: nt, k: f.dataset.k, cn: f.dataset.n }, 'Нотатку збережено');
    }
  });
  document.addEventListener('submit', function (e) {
    if (!e.target.hasAttribute('data-adm-form')) return;
    e.preventDefault();
    var v = String(document.getElementById('admmail').value || '').trim().toLowerCase();
    if (!/^([a-z0-9._%+-]+)?@[a-z0-9.-]+\.[a-z]{2,}$/.test(v)) { toast('Вкажіть пошту, наприклад olena@firma.ua, або домен @firma.ua'); return; }
    admAccess(v, true);
  });
  document.addEventListener('submit', function (e) { if (e.target.id !== 'cf') return; e.preventDefault(); var u = document.getElementById('url').value; if (!F.validUrl(u)) { UI.err = 'Потрібна адреса, що починається з https://script.google.com/'; render(); return; } sync(u); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !PAL && !PRES && UI.view === 'my' && !document.querySelector('.dw-root.on, .dw.on') && cabClose()) { e.preventDefault(); cabRender(); return; }
    if (PRES) {
      var k = e.key;
      if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' || k === 'Enter') { e.preventDefault(); presGo(1); }
      else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace') { e.preventDefault(); presGo(-1); }
      else if (k === 'Home' || k === 'End') { e.preventDefault(); presGo(k === 'Home' ? -99 : 99); }
      else if (k === 'Escape') { e.preventDefault(); closePres(); }
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.classList && e.target.classList.contains('pmk-kf')) { e.preventDefault(); e.target.click(); return; }
    if (e.key === 'Enter' && e.target && e.target.id === 'pmkq') { e.preventDefault(); clearTimeout(qT); PMK.q = e.target.value.trim(); render(); return; }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K' || e.code === 'KeyK')) { e.preventDefault(); openPal(); }
    else if (PAL) {
      if (e.key === 'Escape') { e.preventDefault(); closePal(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); var n = PAL.items.length; if (n) { PAL.sel = (PAL.sel + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; palDraw(); } }
      else if (e.key === 'Enter') { e.preventDefault(); palRun(PAL.sel); }
    }
    else if (e.key === '/' && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) { var q = document.getElementById('q'); if (q) { e.preventDefault(); q.focus(); q.select(); } }
    else if (e.key === 'Escape' && UI.stack.length && !UI.pop) { closeD(); }
    else if (e.key === 'Escape' && BIG) { e.preventDefault(); closeBig(); }
    else if (e.key === 'Escape' && CBIG) { e.preventDefault(); closeCBig(); }
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && UI.stack.length && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) { step(e.key === 'ArrowRight' ? 1 : -1); }
    else if (e.key === 'Escape') { if (UI.pop) { UI.pop = ''; render(); } else if (document.activeElement && document.activeElement.id === 'q' && FL.q) { FL.q = ''; render(); } }
  });
  var rT, lastW = 0;
  new ResizeObserver(function () { var w = innerWidth; if (Math.abs(w - lastW) < 8) return; lastW = w; clearTimeout(rT); rT = setTimeout(function () { if (UI.view === 'over' && mainEl) { MAP = null; render(); } else if (CBIG) redrawIn(CBIG.card); }, 160); }).observe(document.body);

  // Посилання від адміністратора: pc.html#код (адреса скрипта береться з clients.json) — адреса підставляється сама, вводити її не треба.
  // Старі посилання pc.html#s=<адреса скрипта> теж працюють. Ручне введення адреси скрипта — лише для адміністратора: pc.html#admin
  var ADMF = /^#admin$/.test(location.hash);
  var INV = ''; try { var hm = /[#&]s=([^&]+)/.exec(location.hash); if (hm) INV = decodeURIComponent(hm[1]); } catch (e) { INV = ''; }
  var INVC = F.codeFromHash(location.hash);
  if (location.hash && (/[#&]s=/.test(location.hash) || INVC)) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* не страшно */ }
  F.init().then(function () {
    if (!INVC) return null;
    return F.urlByCode(INVC).then(function (u) {
      if (u) INV = u;
      else if (!F.S.url) toast('Посилання не спрацювало: код «' + INVC + '» не знайдено. Попросіть адміністратора надіслати нове.');
    });
  }).then(function () {
    if (INV && F.validUrl(INV) && F.normUrl(INV) !== F.S.url) { UI.inv = true; rebuild(); render(); sync(INV); window.addEventListener('focus', gsMaybe); return; }
    var a0 = F.authState(); if (a0.need && !a0.ok && !F.S.url && a0.url) UI.auth = 'AUTH';
    rebuild(); visitStart(); if (D.length) visitStore();
    render();
    if (F.S.url) { sync(); gsPull(); teamPull(true); }
    window.addEventListener('focus', gsMaybe);
    setInterval(function () { if (document.visibilityState === 'visible') gsMaybe(); }, 120000);
  });
})();
