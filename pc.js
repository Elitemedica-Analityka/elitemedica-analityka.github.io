/* Аналітика для комп’ютера. Дані, категорії та фільтри беруться з core.js, тож відбір такий самий, як у додатку. */
(function () {
  'use strict';
  var F = window.MT, root = document.getElementById('root'), SIZE = 20;
  var year = new Date().getFullYear();
  var st = { from: year + '-01-01', to: year + '-12-31', cats: [], region: '', type: '', status: '', min: '30000', q: '',
    win: '', winName: '', month: '', monthName: '', tg: '', tgName: '', org: '', orgName: '', by: 'sum', page: 0, msg: '', busy: false, open: false };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function num(v) { return Math.round(v).toLocaleString('uk-UA'); }
  function money(v) { return num(v) + ' ₴'; }
  function short(v) { return v >= 1e9 ? (v / 1e9).toFixed(1) + ' млрд' : v >= 1e6 ? (v / 1e6).toFixed(1) + ' млн' : v >= 1e3 ? Math.round(v / 1e3) + ' тис.' : num(v); }
  function fmt(v) { return st.by === 'sum' ? money(v) : num(v); }
  var MAIN = { aboveThreshold: '--s1', belowThreshold: '--s2', priceQuotation: '--s3', reporting: '--s4' };
  function typeKey(t) { return MAIN[t.pmt] ? t.pmt : 'x'; }
  function monthKey(t) { var d = new Date(F.pubMs(t)); return d.getFullYear() * 12 + d.getMonth(); }
  function uah(t) { return (t.cur || 'UAH') === 'UAH'; }
  function winners(t) { return (t.win || []).filter(function (w) { return w && w.n && (!st.win || F.winnerKey(w) === st.win); }); }
  // Сума тендеру: для обраного конкурента його переможні пропозиції, інакше очікувана вартість
  function amount(t) {
    if (!uah(t)) return 0;
    if (st.win) return winners(t).reduce(function (a, w) { return a + (w.a || 0); }, 0);
    return t.val || 0;
  }
  function list() {
    var f = { cats: st.cats, period: 'custom', from: st.from, to: st.to, region: st.region, type: st.type, status: st.status, min: st.min, q: st.q, sort: 'new' };
    return F.query(f).filter(function (t) {
      return (!st.win || winners(t).length) && (!st.org || F.orgKey(t) === st.org) &&
        (!st.tg || typeKey(t) === st.tg) && (!st.month || String(monthKey(t)) === st.month);
    });
  }
  function group(items) { // [{k,name,v}] -> підсумки за ключем, від більшого
    var m = {};
    items.forEach(function (x) { if (!m[x.k]) m[x.k] = { k: x.k, name: x.name, v: 0 }; m[x.k].v += x.v; });
    return Object.keys(m).map(function (k) { return m[k]; }).filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.v - a.v; });
  }
  function w1(t) { return st.by === 'sum' ? amount(t) : 1; }

  function options(all, cur, items) {
    return '<option value="">' + all + '</option>' + items.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === cur ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('');
  }
  function picked() {
    var p = [];
    if (st.month) p.push(['month', 'Місяць: ' + st.monthName]);
    if (st.tg) p.push(['tg', 'Вид торгів: ' + st.tgName]);
    if (st.status) p.push(['status', 'Статус: ' + F.GROUPS.filter(function (g) { return g.id === st.status; })[0].name]);
    if (st.cats.length) p.push(['cats', 'Категорії: ' + st.cats.map(function (c) { return (F.CAT_BY[c] || F.OTHER).name; }).join(', ')]);
    if (st.region) p.push(['region', st.region]);
    if (st.win) p.push(['win', 'Конкурент: ' + st.winName]);
    if (st.org) p.push(['org', 'Замовник: ' + st.orgName]);
    return p;
  }
  function active(kind, k) { return kind === 'cat' ? st.cats.length === 1 && st.cats[0] === k : st[kind] === k; }
  function clearPick(k) { if (k === 'cats') st.cats = []; else st[k] = ''; }
  function attrs(kind, k, name) { return ' data-pick="' + kind + '" data-k="' + esc(k) + '" data-n="' + esc(name) + '"'; }
  function filters() {
    var h = '<div class="card"><div class="bar">' +
      '<label>З <input type="date" data-f="from" value="' + st.from + '"></label><label>по <input type="date" data-f="to" value="' + st.to + '"></label>' +
      '<details data-cats' + (st.open ? ' open' : '') + '><summary>Категорії' + (st.cats.length ? ': ' + st.cats.length : ': усі мої') + '</summary><div class="drop">' +
      F.CATS.concat([F.OTHER]).map(function (c) { return '<label><input type="checkbox" data-cat="' + c.id + '"' + (st.cats.indexOf(c.id) >= 0 ? ' checked' : '') + '>' + esc(c.name) + '</label>'; }).join('') + '</div></details>' +
      '<select data-f="region" aria-label="Регіон">' + options('Усі регіони', st.region, F.regionList().map(function (r) { return [r, r]; })) + '</select>' +
      '<select data-f="type" aria-label="Вид торгів">' + options('Усі види торгів', st.type, F.typeList().map(function (p) { return [p, F.typeName(p)]; })) + '</select>' +
      '<select data-f="status" aria-label="Статус">' + options('Усі статуси', st.status, F.GROUPS.map(function (g) { return [g.id, g.name]; })) + '</select>' +
      '<select data-f="min" aria-label="Мінімальна сума">' + F.MIN_OPTS.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === st.min ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
      '<input type="search" data-f="q" placeholder="Пошук: товар, замовник, номер" value="' + esc(st.q) + '">' +
      '<button class="btn' + (st.by === 'sum' ? ' on' : '') + '" data-by="sum">За сумою</button><button class="btn' + (st.by === 'n' ? ' on' : '') + '" data-by="n">За кількістю</button>' +
      '</div>';
    var chips = picked().map(function (p) { return '<button class="chip" data-clear="' + p[0] + '">' + esc(p[1]) + ' ✕</button>'; });
    if (chips.length) h += '<div class="chips">' + chips.join('') + (chips.length > 1 ? '<button class="btn" data-clear="all">Скинути все</button>' : '') + '</div>';
    else h += '<p class="muted">Натисніть на колір, стовпчик або рядок у списку, і всі графіки перерахуються. Повторне натискання знімає вибір.</p>';
    return h + '</div>';
  }
  function kpis(L) {
    var done = L.filter(function (t) { return F.statusGroup(t.st) === 'done'; }).length;
    var open = L.filter(function (t) { return F.statusGroup(t.st) === 'open'; }).length;
    var total = L.reduce(function (a, t) { return a + amount(t); }, 0);
    var won = 0; L.forEach(function (t) { if (uah(t)) winners(t).forEach(function (w) { won += w.a || 0; }); });
    var k = [[num(L.length), 'тендерів'], [num(done), 'завершені'], [num(open), 'приймають пропозиції'],
      [short(total) + ' ₴', st.win ? 'сума його перемог' : 'очікувана вартість']];
    if (!st.win) k.push([short(won) + ' ₴', 'сума переможних пропозицій']);
    return '<div class="card kpis">' + k.map(function (x) { return '<div><b>' + x[0] + '</b><span class="muted">' + x[1] + '</span></div>'; }).join('') + '</div>';
  }
  function months(L) {
    var m = {}, names = ['січ', 'лют', 'бер', 'квіт', 'трав', 'черв', 'лип', 'серп', 'вер', 'жовт', 'лист', 'груд'];
    L.forEach(function (t) { var k = monthKey(t); m[k] = (m[k] || 0) + w1(t); });
    var keys = Object.keys(m).map(Number).sort(function (a, b) { return a - b; });
    if (!keys.length) return '';
    var all = []; for (var k = keys[0]; k <= keys[keys.length - 1]; k++) all.push(k);
    var max = Math.max.apply(null, all.map(function (k) { return m[k] || 0; })) || 1;
    return '<div class="card"><h2>Динаміка за місяцями</h2><div class="months">' + all.map(function (k) {
      var v = m[k] || 0, label = names[k % 12] + (all.length > 12 ? ' ' + String(Math.floor(k / 12)).slice(2) : '');
      return '<button class="month" title="' + label + ': ' + fmt(v) + '"' + attrs('month', String(k), label) + '><span>' + (v ? short(v) : '') + '</span><i style="height:' + (v / max * 80) + '%"></i><span>' + label + '</span></button>';
    }).join('') + '</div></div>';
  }
  function donut(title, kind, parts) {
    var total = parts.reduce(function (a, p) { return a + p.v; }, 0);
    if (!total) return '<div class="card"><h2>' + title + '</h2><p class="muted">Немає даних.</p></div>';
    var off = 25, arcs = '', leg = '';
    parts.forEach(function (p) {
      if (!p.v) return;
      var pc = p.v / total * 100, tip = esc(p.name) + ': ' + fmt(p.v) + ' (' + pc.toFixed(1) + '%)';
      arcs += '<circle' + attrs(kind, p.k, p.name) + ' cx="60" cy="60" r="47" fill="none" stroke="var(' + p.c + ')" stroke-width="18" pathLength="100" stroke-dasharray="' + Math.max(pc - 0.6, 0.3) + ' ' + (100 - Math.max(pc - 0.6, 0.3)) + '" stroke-dashoffset="' + off + '"><title>' + tip + '</title></circle>';
      off -= pc;
      leg += '<button' + attrs(kind, p.k, p.name) + '><i style="background:var(' + p.c + ')"></i><span>' + esc(p.name) + '<br><span class="muted">' + fmt(p.v) + ' (' + pc.toFixed(1) + '%)</span></span></button>';
    });
    return '<div class="card"><h2>' + title + '</h2><div class="donut"><svg viewBox="0 0 120 120" role="img" aria-label="' + title + '">' + arcs +
      '<text x="60" y="64">' + short(total) + '</text></svg><div class="legend">' + leg + '</div></div></div>';
  }
  function types(L) { // колір закріплений за видом торгів
    var g = group(L.map(function (t) { var k = typeKey(t); return { k: k, name: k === 'x' ? 'Інші види' : F.typeName(k), v: w1(t) }; }));
    return donut('Види торгів', 'tg', g.map(function (p) { p.c = MAIN[p.k] || '--s0'; return p; }));
  }
  function statuses(L) {
    var c = { open: '--s1', review: '--s4', done: '--s3', fail: '--s2' };
    return donut('Статуси тендерів', 'status', F.GROUPS.map(function (g) {
      return { k: g.id, name: g.name, c: c[g.id], v: L.reduce(function (a, t) { return a + (F.statusGroup(t.st) === g.id ? w1(t) : 0); }, 0) };
    }));
  }
  function bars(title, g, pick, note) {
    var max = g.length ? g[0].v : 1, total = g.reduce(function (a, x) { return a + x.v; }, 0);
    return '<div class="card"><h2>' + title + '</h2>' + (note ? '<p class="muted">' + note + '</p>' : '') + '<div class="scroll">' + (g.slice(0, 100).map(function (x) {
      return '<button class="row"' + attrs(pick, x.k, x.name) + '><div><span>' + esc(x.name) + '</span><span>' + fmt(x.v) + ' · ' + (x.v / total * 100).toFixed(1) + '%</span></div><i style="width:' + (x.v / max * 100) + '%"></i></button>';
    }).join('') || '<p class="muted">Немає даних.</p>') + '</div></div>';
  }
  function breakdowns(L) {
    var cats = [], regs = [], wins = [], orgs = [];
    L.forEach(function (t) {
      var i = F.info(t), cl = i.catList.length ? i.catList : ['other'];
      if (st.cats.length) cl = cl.filter(function (c) { return st.cats.indexOf(c) >= 0; });
      cl.forEach(function (c) { cats.push({ k: c, name: (F.CAT_BY[c] || F.OTHER).name, v: st.by === 'sum' ? amount(t) / cl.length : 1 }); });
      regs.push({ k: i.region, name: i.region, v: w1(t) });
      if (t.org) orgs.push({ k: F.orgKey(t), name: t.org, v: w1(t) });
      var seen = {};
      winners(t).forEach(function (w) {
        var k = F.winnerKey(w);
        wins.push({ k: k, name: w.n, v: st.by === 'sum' ? (uah(t) ? w.a || 0 : 0) : seen[k] ? 0 : 1 }); seen[k] = 1;
      });
    });
    return '<div class="two">' + bars('Категорії товарів', group(cats), 'cat', st.by === 'sum' ? 'Суму тендеру з кількома категоріями поділено між ними порівну.' : '') +
      bars('Регіони', group(regs), 'region') + bars('Переможці', group(wins), 'win') + bars('Замовники', group(orgs), 'org') + '</div>';
  }
  function row(t) {
    var names = []; winners(t).forEach(function (w) { if (names.indexOf(w.n) < 0) names.push(w.n); });
    return [t.tid || t.id, (F.pubMs(t) ? new Date(F.pubMs(t)).toLocaleDateString('uk-UA') : ''), F.statusName(t.st), t.org || '', names.join('; '), t.t || '', t.val == null ? '' : Math.round(t.val), Math.round(winners(t).reduce(function (a, w) { return a + (w.a || 0); }, 0)) || '', t.cur || 'UAH'];
  }
  var HEAD = ['Номер тендера', 'Дата', 'Статус', 'Замовник', 'Переможець', 'Предмет закупівлі', 'Очікувана вартість', 'Сума перемоги', 'Валюта'];
  function table(L) {
    var pages = Math.max(1, Math.ceil(L.length / SIZE)); st.page = Math.min(st.page, pages - 1);
    return '<div class="card"><div class="head"><h2>Тендери</h2><button class="btn" data-csv>Вивантажити для Excel (CSV)</button></div><div class="tbl"><table><tr>' +
      HEAD.slice(0, 8).map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr>' +
      L.slice(st.page * SIZE, (st.page + 1) * SIZE).map(function (t) {
        var r = row(t);
        return '<tr><td><a href="' + esc(F.prozorroUrl(t)) + '" target="_blank" rel="noopener">' + esc(r[0]) + '</a></td><td>' + r[1] + '</td><td>' + esc(r[2]) + '</td><td>' + esc(r[3]) + '</td><td>' + esc(r[4]) + '</td><td>' + esc(r[5]) + '</td><td class="n">' + (r[6] === '' ? '' : num(r[6])) + '</td><td class="n">' + (r[7] ? num(r[7]) : '') + '</td></tr>';
      }).join('') + '</table></div><div class="pages"><button class="btn" data-page="-1">←</button><span>' + (st.page + 1) + ' з ' + pages + '</span><button class="btn" data-page="1">→</button></div></div>';
  }
  function csv() {
    var cell = function (v) { v = String(v); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    var text = '﻿' + [HEAD].concat(list().map(row)).map(function (r) { return r.map(cell).join(';'); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })); a.download = 'medtenders.csv'; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  function render() {
    var S = F.S, head = '<div class="head"><div><h1>Медтендери · Аналітика</h1><span class="muted">' +
      (S.lastSync ? 'Оновлено ' + new Date(S.lastSync).toLocaleString('uk-UA') + ' · у базі ' + num(F.all().length) + ' тендерів' : 'Дані ще не завантажені') +
      (st.msg ? ' · ' + esc(st.msg) : '') + '</span></div>' + (S.url ? '<button class="btn" data-sync>' + (st.busy ? 'Оновлюю…' : 'Оновити') + '</button>' : '') + '</div>';
    if (!S.url && !F.all().length) {
      root.innerHTML = head + '<form class="card"><h2>Підключіть ваш Google-скрипт</h2><p class="muted">Та сама адреса, що вказана в налаштуваннях «Медтендерів» на телефоні. Зберігається лише в цьому браузері.</p><div class="bar"><input id="url" size="70" placeholder="https://script.google.com/macros/s/…/exec"><button class="btn on">Підключити</button></div></form>';
      return;
    }
    var L = list();
    root.innerHTML = head + filters() + (L.length ? kpis(L) + months(L) + '<div class="two">' + types(L) + statuses(L) + '</div>' + breakdowns(L) + table(L) : '<div class="card">За цими умовами тендерів немає.</div>');
  }
  function sync(url) {
    st.busy = true; st.msg = ''; render();
    F.sync(url ? { url: url } : {}).then(function () { st.busy = false; render(); }, function (e) { st.busy = false; st.msg = F.errText(e); render(); });
  }
  root.addEventListener('submit', function (e) { e.preventDefault(); sync(document.getElementById('url').value); });
  root.addEventListener('change', function (e) {
    var el = e.target, k = el.getAttribute('data-f'), c = el.getAttribute('data-cat');
    if (k) st[k] = el.value;
    else if (c) { if (el.checked) st.cats.push(c); else st.cats.splice(st.cats.indexOf(c), 1); }
    else return;
    st.page = 0; render();
  });
  root.addEventListener('click', function (e) {
    var el = e.target.closest('[data-pick],button,summary'); if (!el) return;
    if (el.tagName === 'SUMMARY') { st.open = !el.parentNode.open; return; }
    if (el.hasAttribute('data-sync')) return sync();
    if (el.hasAttribute('data-csv')) return csv();
    var pick = el.getAttribute('data-pick'), clear = el.getAttribute('data-clear');
    if (el.hasAttribute('data-by')) st.by = el.getAttribute('data-by');
    else if (el.hasAttribute('data-page')) st.page = Math.max(0, st.page + Number(el.getAttribute('data-page')));
    else if (pick) {
      var k = el.getAttribute('data-k'), name = el.getAttribute('data-n');
      if (active(pick, k)) clearPick(pick === 'cat' ? 'cats' : pick);
      else if (pick === 'cat') st.cats = [k];
      else { st[pick] = k; if (pick + 'Name' in st) st[pick + 'Name'] = name; }
      st.page = 0;
    }
    else if (clear) { (clear === 'all' ? picked().map(function (p) { return p[0]; }) : [clear]).forEach(clearPick); st.page = 0; }
    else return;
    var y = window.scrollY; render(); window.scrollTo(0, y); // лишаємося на тому ж місці сторінки
  });
  F.init().then(function () { render(); if (F.S.url) sync(); });
})();
