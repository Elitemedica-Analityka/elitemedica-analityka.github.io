/* Медтендери: інтерфейс */
(function () {
  'use strict';
  var F = window.MT;
  var app = document.getElementById('app'), tabsEl = document.getElementById('tabs'), sheetRoot = document.getElementById('sheet-root'), toastEl = document.getElementById('toast');
  var ui = { tab: 'list', views: [], shown: 60, sheet: null, busy: false, msg: null, urlMsg: null, syncErr: '' };
  var STEP = 60;

  // ---------- Перший запуск: спочатку іконка на головному екрані, потім адреса скрипта ----------
  var ONB_KEY = 'medtender-skip-install';
  try { ui.skipInstall = window.localStorage.getItem(ONB_KEY) === '1'; } catch (e) { ui.skipInstall = false; }
  function standalone() {
    try { if (window.navigator.standalone === true) return true; } catch (e) { /* ignore */ }
    return !!(window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: minimal-ui)').matches));
  }
  function onboarding() { return !F.S.url && !F.all().length; }
  function installStage() { return !standalone() && !ui.skipInstall; }
  function tap(icon, label) { return '<span class="tap">' + (icon ? ic(icon, 'sm') : '') + esc(label) + '</span>'; }

  function installGuide() {
    return '<ol class="steps big">' +
      '<li>Відкрийте цей сайт у <b>Safari</b>.</li>' +
      '<li>Натисніть ' + tap('share', 'Поділитися') + ' (квадрат зі стрілкою вгору). Якщо цієї кнопки не видно, спершу натисніть ' + tap('more', '') + ' біля адресного рядка.</li>' +
      '<li>Прокрутіть список і виберіть ' + tap('addsq', 'На початковий екран') + ' (англійською «Add to Home Screen»).</li>' +
      '<li>Якщо є перемикач «Відкривати як веб-додаток», залиште його ввімкненим. Натисніть «Додати».</li>' +
      '<li>Закрийте Safari й відкрийте <b>TenderBase</b> з іконки на головному екрані. Далі працюйте тільки в ній: там з’явиться другий крок.</li></ol>';
  }

  function urlForm(label) {
    var S = F.S;
    var h = '<form class="urlrow" data-form="url"><input type="text" id="url" name="url" value="' + esc(ui.urlDraft != null ? ui.urlDraft : S.url) + '" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="URL скрипта">' +
      '<button class="btn" type="submit"' + (ui.busy ? ' disabled' : '') + '>' + label + '</button></form>';
    if (ui.urlMsg) h += '<p class="msg ' + (ui.urlMsg.ok ? 'ok' : 'bad') + '">' + ic(ui.urlMsg.ok ? 'check' : 'alert', 'sm') + esc(ui.urlMsg.text) + '</p>';
    return h;
  }
  function keyForm() {
    var S = F.S;
    var h = '<form class="urlrow" data-form="key"><input type="password" id="key" name="key" value="' + esc(ui.keyDraft != null ? ui.keyDraft : (S.key || '')) + '" placeholder="Ключ для вивантаження" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="Ключ для вивантаження">' +
      '<button class="btn" type="submit">Зберегти ключ</button></form>';
    if (ui.keyMsg) h += '<p class="msg ' + (ui.keyMsg.ok ? 'ok' : 'bad') + '">' + ic(ui.keyMsg.ok ? 'check' : 'alert', 'sm') + esc(ui.keyMsg.text) + '</p>';
    return h;
  }
  function progress(stage) {
    return '<ol class="prog" aria-label="Етапи налаштування">' +
      '<li class="' + (stage === 1 ? 'on' : 'done') + '"' + (stage === 1 ? ' aria-current="step"' : '') + '><span>1. Додаток на телефоні</span></li>' +
      '<li class="' + (stage === 2 ? 'on' : '') + '"' + (stage === 2 ? ' aria-current="step"' : '') + '><span>2. Вхід</span></li></ol>';
  }
  function onboardPage() {
    var h;
    if (installStage()) {
      return '<header class="top"><div><h1>Встановіть додаток</h1><p class="sync">Зробіть з сайту додаток на головному екрані телефону.</p></div></header><div class="narrow">' +
        progress(1) + '<section class="panel">' + installGuide() + '</section>' +
        '<div class="btns end"><button class="btn ghost sm" data-act="skip-install">Пропустити</button></div></div>';
    }
    return '<header class="top"><div><h1>Вхід</h1><p class="sync">Лишився один крок.</p></div></header><div class="narrow">' +
      progress(2) +
      '<section class="panel"><p class="sub">Відкрийте на цьому телефоні <b>посилання для входу</b>, яке вам надіслав адміністратор.</p>' + (ADMF ? '<p class="sub" style="margin-top:12px">Адміністратор: адреса скрипта</p>' + urlForm('Підключити') : '') + '</section>' +
      (standalone() ? '' : '<div class="btns"><button class="btn ghost sm" data-act="show-install">Показати, як встановити додаток</button></div>') + '</div>';
  }


  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ic(n, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
  function toast(t) { toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { toastEl.classList.remove('on'); }, 2600); }
  function ago(ms) {
    if (!ms) return 'ще не оновлювалось';
    var m = Math.round((Date.now() - ms) / 60000);
    if (m < 1) return 'щойно';
    if (m < 60) return m + ' хв тому';
    var h = Math.round(m / 60); if (h < 24) return h + ' год тому';
    return F.fmtDate(new Date(ms).toISOString(), true);
  }
  var PERIODS = [['today', 'Сьогодні'], ['yesterday', 'Вчора'], ['7', '7 днів'], ['30', '30 днів'], ['90', '90 днів'], ['all', 'Усі'], ['custom', 'Свій період']];
  var SORTS = [['new', 'Нові'], ['deadline', 'За строком'], ['value', 'Дорожчі']];
  function periodLabel(f) {
    if (f.period === 'custom') return (f.from ? 'з ' + F.fmtDate(f.from) : '') + (f.from && f.to ? ' ' : '') + (f.to ? 'до ' + F.fmtDate(f.to) : '') || 'Свій період';
    for (var i = 0; i < PERIODS.length; i++) if (PERIODS[i][0] === f.period) return PERIODS[i][1];
    return '';
  }

  // ---------- Каркас ----------
  // Під час набору в пошуку лишаємо те саме поле на місці (інакше телефон скидає клавіатуру з цифр на літери після кожного символу)
  function keepSearchBar(h) {
    var liveBar = app.querySelector('.searchbar'), inp = liveBar && liveBar.querySelector('input');
    if (!inp || document.activeElement !== inp) return false;
    var tmp = document.createElement('div'); tmp.innerHTML = h;
    var newBar = tmp.querySelector('.searchbar'); if (!newBar) return false;
    var a = liveBar, b = newBar;
    while (a !== app) {
      var pa = a.parentNode, pb = b.parentNode;
      while (a.previousSibling) pa.removeChild(a.previousSibling);
      while (a.nextSibling) pa.removeChild(a.nextSibling);
      var bs = Array.prototype.slice.call(pb.childNodes), idx = bs.indexOf(b);
      bs.slice(0, idx).forEach(function (n) { pa.insertBefore(n, a); });
      bs.slice(idx + 1).forEach(function (n) { pa.appendChild(n); });
      a = pa; b = pb;
    }
    return true;
  }

  // ---------- Вхід через Google (коли скрипт захищено) ----------
  function isAuthErr(e) { return /^AUTH/.test(e && e.code || ''); }
  function authMsg() {
    if (ui.auth === 'AUTH') return 'Увійдіть своїм Google-акаунтом — доступ відкриється, якщо ваша пошта є у списку.';
    return ui.authErr || '';
  }
  function authPage() {
    return '<header class="top"><div><h1>Вхід</h1><p class="sync">Доступ мають лише працівники зі списку.</p></div></header><div class="narrow">' +
      '<section class="panel"><p class="sub">' + esc(authMsg()) + '</p><div class="gbtn"></div>' + (ui.busy ? '<p class="sub" style="margin-top:12px">Завантажую тендери…</p>' : '') + '</section>' +
      (!F.S.url && ADMF ? '<div class="btns"><button class="btn ghost sm" data-act="auth-url">Інша адреса скрипта</button></div>' : '') + '</div>';
  }
  function authPanel() { return '<section class="panel authp"><h2>' + (ui.auth === 'AUTH_DENIED' ? 'Немає доступу' : 'Увійдіть, щоб оновити') + '</h2><p class="sub">' + esc(authMsg()) + '</p><div class="gbtn"></div></section>'; }
  function gbtns() { app.querySelectorAll('.gbtn').forEach(function (el) { if (!el.dataset.on) { el.dataset.on = '1'; F.authButton(el, Math.min(320, (el.clientWidth || 300))); } }); }
  function authFail(e) { ui.auth = e.code; ui.authErr = F.errText(e); }
  F.onAuth = function () {
    ui.auth = ''; ui.authErr = ''; ui.syncErr = '';
    var a = F.authState();
    if (!F.S.url && a.url) {
      ui.busy = true; render();
      F.sync({ url: a.url }).then(function (r) { ui.busy = false; admCheck(); render(); toast('Підключено. Отримано тендерів: ' + (r.added + r.updated)); },
        function (e) { ui.busy = false; if (isAuthErr(e)) authFail(e); else ui.urlMsg = { ok: false, text: F.errText(e) }; render(); });
    } else doSync(false);
  };
  F.onWipe = function () { render(); };

  function render() {
    // Потрібен вхід (ніхто не увійшов, минув місяць, доступ відкликано): завжди лише екран входу, збережені тендери не показуємо
    var a = F.authState(), lk = a.lock || '';
    if (lk && (!ui.auth || lk === 'AUTH_DENIED')) { ui.auth = lk; if (lk === 'AUTH_DENIED') ui.authErr = F.errText({ code: lk, detail: a.denied }); }
    if (ui.tab === 'pm' && !pmOn()) ui.tab = 'list';
    var h = '', au = !!ui.auth, onb = !au && onboarding();
    if (au) h = authPage();
    else if (onb) h = onboardPage();
    else if (ui.tab === 'settings') h = settingsPage();
    else if (ui.tab === 'pm' && pmOn()) h = pmPage();
    else if (ui.views.length) h = viewPage();
    else h = listPage(ui.tab === 'star');
    // Колонка фільтрів зліва (на широкому екрані) малюється заново разом зі списком: не даємо їй стрибати вгору
    var side = app.querySelector('.side'), sideTop = side ? side.scrollTop : 0;
    if (!(ui.keepSearch && keepSearchBar(h))) app.innerHTML = h;
    app.className = onb || au || ui.tab === 'settings' || ui.tab === 'pm' ? 'is-settings' : 'is-list';
    tabsEl.style.display = onb || au ? 'none' : '';
    if (sideTop) { var side2 = app.querySelector('.side'); if (side2) side2.scrollTop = sideTop; }
    if (ui.auth && !au && !app.querySelector('.authp')) { var hd = app.querySelector('header.top'); if (hd) hd.insertAdjacentHTML('afterend', '<div class="narrow">' + authPanel() + '</div>'); }
    if (ui.auth) gbtns();
    if (!onb && !au) renderTabs();
  }
  function renderTabs() {
    var n = Object.keys(F.S.starred).length;
    var t = [['list', 'list', 'Тендери'], ['star', 'star', 'Обрані']].concat(pmOn() ? [['pm', 'shop', 'Маркет']] : [], [['settings', 'gear', 'Ще']]);
    tabsEl.innerHTML = t.map(function (x) {
      return '<button data-act="tab" data-tab="' + x[0] + '"' + (ui.tab === x[0] ? ' aria-current="page"' : '') + '>' + ic(x[1]) + '<span>' + x[2] + '</span>' + (x[0] === 'star' && n ? '<b class="cnt">' + n + '</b>' : '') + '</button>';
    }).join('');
  }

  // ---------- Список ----------
  function isOffline() { return typeof navigator.onLine === 'boolean' && !navigator.onLine; }
  function syncLine() {
    var S = F.S;
    if (ui.busy) return '<span class="pulse"></span>Оновлюю список…';
    if (isOffline()) return '<span class="warn">' + ic('alert', 'sm') + 'Без інтернету. Показую збережене' + (S.lastSync ? ' (' + esc(ago(S.lastSync)) + ')' : '') + '</span>';
    if (ui.syncErr) return '<span class="warn">' + ic('alert', 'sm') + esc(ui.syncErr) + '</span>';
    return 'Оновлено ' + esc(ago(S.lastSync));
  }
  function header(starred) {
    return '<header class="top"><div><h1>' + (starred ? 'Обрані' : 'TenderBase') + '</h1><p class="sync" id="syncline">' + syncLine() + '</p></div>' +
      '<button class="icon-btn" data-act="sync" aria-label="Оновити список"' + (ui.busy ? ' disabled' : '') + '>' + ic('refresh', ui.busy ? 'spin' : '') + '</button></header>';
  }
  function welcome() {
    return '<section class="welcome"><h2>Підключіть збір тендерів</h2>' +
      '<p>Тендери з ProZorro збирає ваш власний Google-скрипт: раз на 10 хвилин він переглядає всі нові закупівлі й відбирає ті, де є позиції з кодами ДК 3314 і 3316. Встановлюється один раз, займає 5–10 хвилин.</p>' +
      '<button class="btn" data-act="tab" data-tab="settings">Як підключити</button></section>';
  }
  function catChips(fc) {
    var f = F.S.f, sel = f.cats;
    var h = '<div class="cats" role="group" aria-label="Товари">';
    h += '<button class="cat" data-act="cat" data-cat="" aria-pressed="' + (!sel.length) + '">Усі мої товари</button>';
    F.CATS.concat([F.OTHER]).forEach(function (c) {
      var n = fc.cats[c.id] || 0, on = sel.indexOf(c.id) >= 0;
      h += '<button class="cat' + (c.id === 'other' ? ' other' : '') + '" data-act="cat" data-cat="' + c.id + '" aria-pressed="' + on + '"' + (!n && !on ? ' data-zero="1"' : '') + '>' + esc(c.name) + '<b>' + n + '</b></button>';
    });
    return h + '</div>';
  }
  function filterForm(fc, pre) {
    pre = pre || 'f';
    var f = F.S.f, h = '<div class="ff">';
    h += '<fieldset class="catsin"><legend>Товари <small>можна обрати кілька</small></legend>' + catChips(fc) + '</fieldset>';
    h += '<fieldset><legend>Дата оголошення</legend><div class="pills">' + PERIODS.map(function (p) { return '<button data-act="period" data-v="' + p[0] + '" aria-pressed="' + (f.period === p[0]) + '">' + p[1] + '</button>'; }).join('') + '</div>';
    if (f.period === 'custom') h += '<div class="dates"><label>З<input type="date" data-change="from" value="' + esc(f.from) + '"></label><label>По<input type="date" data-change="to" value="' + esc(f.to) + '"></label></div>';
    h += '</fieldset>';
    h += '<fieldset><legend>Статус</legend><div class="pills"><button data-act="status" data-v="" aria-pressed="' + (!f.status) + '">Усі</button>' +
      F.GROUPS.map(function (g) { return '<button data-act="status" data-v="' + g.id + '" aria-pressed="' + (f.status === g.id) + '">' + g.name + ' <b>' + (fc.status[g.id] || 0) + '</b></button>'; }).join('') + '</div></fieldset>';
    var regs = F.regionList(fc.region);
    if (f.region && regs.indexOf(f.region) < 0) regs.unshift(f.region);
    h += '<label class="fl" for="' + pre + '-region">Регіон замовника</label><select id="' + pre + '-region" data-change="region"><option value="">Уся Україна</option>' +
      regs.map(function (r) { return '<option value="' + esc(r) + '"' + (f.region === r ? ' selected' : '') + '>' + esc(r) + (fc.region[r] ? ' (' + fc.region[r] + ')' : '') + '</option>'; }).join('') + '</select>';
    var types = F.typeList(fc.type);
    if (f.type && types.indexOf(f.type) < 0) types.unshift(f.type);
    h += '<label class="fl" for="' + pre + '-type">Вид закупівлі</label><select id="' + pre + '-type" data-change="type"><option value="">Усі види</option>' +
      types.map(function (t) { return '<option value="' + esc(t) + '"' + (f.type === t ? ' selected' : '') + '>' + esc(F.typeName(t)) + (fc.type[t] ? ' (' + fc.type[t] + ')' : '') + '</option>'; }).join('') + '</select>';
    h += '<label class="fl" for="' + pre + '-min">Сума закупівлі</label><select id="' + pre + '-min" data-change="min">' +
      F.MIN_OPTS.map(function (o) { return '<option value="' + o[0] + '"' + ((f.min || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
    if (F.activeCount()) h += '<button class="btn ghost sm reset" data-act="reset">Скинути фільтри</button>';
    return h + '</div>';
  }
  function activePills() {
    var f = F.S.f, p = [];
    if (f.period !== '30') p.push(['period', periodLabel(f)]);
    if (f.status) p.push(['status', F.GROUPS.filter(function (g) { return g.id === f.status; })[0].name]);
    if (f.region) p.push(['region', f.region]);
    if (f.type) p.push(['type', F.typeName(f.type)]);
    if ((f.min || '') !== F.DEF_MIN) p.push(['min', (F.MIN_OPTS.filter(function (o) { return o[0] === (f.min || ''); })[0] || ['', 'Сума'])[1]]);
    if (!p.length) return '';
    return '<div class="active">' + p.map(function (x) { return '<button data-act="unf" data-k="' + x[0] + '" aria-label="Прибрати фільтр ' + esc(x[1]) + '">' + esc(x[1]) + ic('x', 'sm') + '</button>'; }).join('') + '</div>';
  }
  function winLine(t) {
    var w = (t.win || []).filter(function (x) { return x && x.n; });
    if (!w.length) return '';
    var names = []; w.forEach(function (x) { if (names.indexOf(x.n) < 0) names.push(x.n); });
    var sum = w.reduce(function (a, x) { return a + (x.a || 0); }, 0);
    return '<span class="win">' + ic('trophy', 'sm') + '<span><b>' + esc(names[0]) + '</b>' + (names.length > 1 ? ' та ще ' + (names.length - 1) : '') + (sum ? '<i>' + esc(F.fmtMoney(sum, t.cur)) + '</i>' : '') + '</span></span>';
  }
  function card(t) {
    var i = F.info(t), dl = F.deadline(t), star = !!F.S.starred[t.id];
    var g = i.group;
    var tags = F.CATS.filter(function (c) { return i.cats[c.id]; }).map(function (c) { return '<span class="tag">' + esc(c.name) + (i.items.length > 1 ? '<b>' + i.cats[c.id] + '</b>' : '') + '</span>'; }).join('');
    if (!tags) tags = '<span class="tag other">Інше в 3314/3316</span>';
    return '<article class="tc g-' + g + (dl ? ' l-' + dl.level : '') + '">' +
      '<i class="rail" aria-hidden="true" style="--f:' + (dl ? dl.frac.toFixed(3) : 0) + '"></i>' +
      '<button class="tc-open" data-act="open" data-id="' + esc(t.id) + '">' +
      '<span class="tc-top"><span class="st">' + esc(F.statusName(t.st)) + '</span>' + (dl ? '<span class="dl">' + esc(dl.text) + '</span>' : '') + (F.isNew(t) ? '<span class="new">Нове</span>' : '') + '</span>' +
      '<span class="tt">' + esc(t.t || 'Без назви') + '</span>' +
      '<span class="org">' + esc(t.org) + '</span>' +
      '<span class="where">' + esc(i.region) + '<span class="sep"></span>' + esc(F.typeName(t.pmt)) + '</span>' +
      '<span class="tags">' + tags + '</span>' +
      winLine(t) +
      '<span class="tc-foot"><span class="sum">' + (t.val != null ? esc(F.fmtMoney(t.val, t.cur)) : 'Сума не вказана') + '</span><span class="date">' + esc(F.fmtDate(t.pub)) + '</span></span>' +
      '</button>' +
      '<button class="star" data-act="star" data-id="' + esc(t.id) + '" aria-pressed="' + star + '" aria-label="' + (star ? 'Прибрати з обраних' : 'Додати в обрані') + '">' + ic('star') + '</button>' +
      '</article>';
  }
  function listPage(starred) {
    var S = F.S;
    var h = header(starred);
    if (!S.url && !F.all().length) return h + welcome();
    var fc = F.facets(S.f, { starred: starred });
    var list = F.query(S.f, { starred: starred });
    h += '<div class="layout"><aside class="side" aria-label="Фільтри">' + filterForm(fc) + '</aside><div class="main">';
    h += '<div class="searchbar">' + ic('search') + '<input type="search" id="q" data-input="q" value="' + esc(S.f.q) + '" placeholder="Назва, замовник, ЄДРПОУ, товар" aria-label="Пошук" autocomplete="off"></div>';
    h += catChips(fc);
    var n = F.activeCount() - (S.f.cats.length ? 1 : 0);
    h += '<div class="bar"><button class="btn ghost sm fbtn" data-act="filters">' + ic('filter', 'sm') + 'Фільтри' + (n ? '<b>' + n + '</b>' : '') + '</button>' +
      '<p class="count">' + list.length + ' ' + F.plural(list.length, 'тендер', 'тендери', 'тендерів') + '</p>' +
      '<label class="sort"><span class="vh">Сортування</span><select data-change="sort">' + SORTS.map(function (s) { return '<option value="' + s[0] + '"' + (S.f.sort === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></label></div>';
    h += activePills();
    if (!list.length) {
      var why = starred && !Object.keys(S.starred).length ? 'Позначайте зірочкою тендери, які хочете відстежувати, і вони збиратимуться тут.'
        : !F.all().length ? 'Скрипт ще не передав жодного тендеру. Перший збір займає до години: ProZorro публікує тисячі закупівель на день, і скрипт переглядає кожну.'
        : 'Під ці фільтри нічого немає. Спробуйте ширший період або інші товари.';
      h += '<div class="empty"><p>' + why + '</p>' + (F.activeCount() && F.all().length ? '<button class="btn ghost sm" data-act="reset">Скинути фільтри</button>' : '') + '</div>';
    } else {
      h += '<div class="list">' + list.slice(0, ui.shown).map(card).join('') + '</div>';
      if (list.length > ui.shown) h += '<button class="btn ghost block more" data-act="more">Показати ще ' + Math.min(STEP, list.length - ui.shown) + '</button>';
    }
    return h + '</div></div>';
  }

  // ---------- Тендери переможця чи замовника ----------
  function viewPage() {
    var v = ui.views[ui.views.length - 1], isW = v.kind === 'winner';
    var list = isW ? F.ofWinner(v.key, { sort: v.sort, mine: v.mine }) : F.ofOrg(v.key, { sort: v.sort, mine: v.mine });
    var tot = F.totals(list, isW ? v.key : null);
    var h = '<header class="top vtop"><button class="icon-btn" data-act="vback" aria-label="Назад">' + ic('left') + '</button>' +
      '<div class="vhead"><p class="vkind">' + (isW ? 'Переможець' : 'Замовник') + '</p><h1>' + esc(v.name) + '</h1>' +
      (v.edr ? '<p class="sync">ЄДРПОУ ' + esc(v.edr) + '</p>' : '') + '</div></header><div class="vmain">';
    h += '<section class="vsum"><span class="vsum-l">Загальна сума тендерів на сторінці</span><b class="vsum-n">' + esc(F.fmtTotal(tot.val)) + '</b>' +
      '<dl><div><dt>Тендерів</dt><dd>' + list.length + '</dd></div>' +
      (tot.hasWon ? '<div><dt>' + (isW ? 'Переможні пропозиції контрагента' : 'Переможні пропозиції') + '</dt><dd>' + esc(F.fmtTotal(tot.won)) + '</dd></div>' : '') + '</dl>' +
      (tot.noVal ? '<p class="fine">У ' + tot.noVal + ' ' + F.plural(tot.noVal, 'тендері', 'тендерах', 'тендерах') + ' суму не вказано, вони в загальну суму не входять.</p>' : '') +
      '</section>';
    h += '<div class="vbar"><div class="pills"><button data-act="vmine" aria-pressed="' + (!!v.mine) + '">Лише мої товари</button></div>' +
      '<label class="sort"><span class="vh">Сортування</span><select data-vsort>' + SORTS.map(function (x) { return '<option value="' + x[0] + '"' + (v.sort === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label></div>';
    if (!list.length) {
      h += '<div class="empty"><p>' + (v.mine ? 'Тендерів з вашими товарами немає. Вимкніть «Лише мої товари», щоб побачити всі тендери 3314/3316.' : 'Тендерів 3314/3316 цього контрагента в додатку немає.') + '</p></div>';
    } else {
      h += '<div class="list">' + list.slice(0, ui.shown).map(card).join('') + '</div>';
      if (list.length > ui.shown) h += '<button class="btn ghost block more" data-act="more">Показати ще ' + Math.min(STEP, list.length - ui.shown) + '</button>';
    }
    return h + '</div>';
  }
  function openView(kind, tid, wi) {
    var t = F.byId(tid); if (!t) return;
    var key, name, edr = '';
    if (kind === 'winner') {
      var w = (t.win || [])[wi]; if (!w || !w.n) return;
      key = F.winnerKey(w); name = w.n;
    } else {
      if (!t.org) return;
      key = F.orgKey(t); name = t.org; edr = t.edr || '';
    }
    var top = ui.views[ui.views.length - 1];
    if (top && top.kind === kind && top.key === key) { ui.sheet = null; renderSheet(); return; }
    ui.views.push({ kind: kind, key: key, name: name, edr: edr, from: tid, y: window.scrollY, sort: 'new', mine: false });
    ui.sheet = null; ui.shown = STEP; renderSheet(); render(); window.scrollTo(0, 0);
  }

  // ---------- Картка тендеру ----------
  function tenderSheet(t) {
    var i = F.info(t), dl = F.deadline(t), star = !!F.S.starred[t.id];
    var h = '<div class="sh-top"><button class="icon-btn" data-act="close" aria-label="Назад">' + ic('left') + '</button>' +
      '<button class="icon-btn star" data-act="star" data-id="' + esc(t.id) + '" aria-pressed="' + star + '" aria-label="' + (star ? 'Прибрати з обраних' : 'Додати в обрані') + '">' + ic('star') + '</button></div>';
    h += '<div class="td g-' + i.group + (dl ? ' l-' + dl.level : '') + '">';
    h += '<p class="td-st"><span class="st">' + esc(F.statusName(t.st)) + '</span>' + (dl ? '<span class="dl">' + esc(dl.text) + '</span>' : '') + '</p>';
    h += '<h2 class="td-t">' + esc(t.t || 'Без назви') + '</h2>';
    h += '<button class="tid" data-act="copy" data-v="' + esc(t.tid) + '">' + esc(t.tid) + ic('copy', 'sm') + '</button>';
    h += '<dl class="facts">' +
      '<div><dt>Замовник</dt><dd>' + (t.org ? '<button class="lnk" data-act="org" data-id="' + esc(t.id) + '">' + esc(t.org) + ic('right', 'sm') + '</button>' : '') + (t.edr ? '<small>ЄДРПОУ ' + esc(t.edr) + '</small>' : '') + '</dd></div>' +
      '<div><dt>Регіон</dt><dd>' + esc(i.region) + (t.loc ? '<small>' + esc(t.loc) + '</small>' : '') + '</dd></div>' +
      '<div><dt>Очікувана вартість</dt><dd class="num">' + (t.val != null ? esc(F.fmtMoney(t.val, t.cur)) + '<small>' + (t.vat ? 'з ПДВ' : 'без ПДВ') + '</small>' : 'Не вказана') + '</dd></div>' +
      '<div><dt>Вид закупівлі</dt><dd>' + esc(F.typeName(t.pmt)) + '</dd></div>' +
      '<div><dt>Оголошено</dt><dd>' + esc(F.fmtDate(t.pub, true)) + '</dd></div>' +
      (t.enq ? '<div><dt>Питання до</dt><dd>' + esc(F.fmtDate(t.enq, true)) + '</dd></div>' : '') +
      (t.end ? '<div><dt>Подання пропозицій до</dt><dd>' + esc(F.fmtDate(t.end, true)) + '</dd></div>' : '') +
      '</dl>';
    var mine = i.items.filter(function (x) { return x.cats.length; }), rest = i.items.filter(function (x) { return !x.cats.length; });
    function rows(arr) {
      return '<ol class="items">' + arr.map(function (x) {
        var it = x.it, xi = i.items.indexOf(x);
        return '<li><p class="it-d">' + esc(it.d) + '</p><p class="it-m">' + (it.q != null ? '<b>' + esc(F.fmtQty(it.q)) + ' ' + esc(it.u) + '</b>' : '') +
          '<span>' + esc(it.c) + (it.cd ? ' ' + esc(it.cd) : '') + '</span></p>' +
          (x.cats.length ? '<p class="it-c">' + x.cats.map(function (c) { return '<span class="tag">' + esc(F.CAT_BY[c].name) + '</span>'; }).join('') + '</p>' : '') +
          (x.plus ? x.plus.map(function (e) { return rmNote(e, t.id, xi); }).join('') : '') +
          (x.rm ? x.rm.map(function (e) { return rmNote(e, t.id, xi); }).join('') : '') +
          itemBtns(x, t.id, xi) + '</li>';
      }).join('') + '</ol>';
    }
    if (mine.length) h += '<h3>Ваші товари <span>' + mine.length + '</span></h3>' + rows(mine);
    if (rest.length) h += '<h3>Інші позиції 3314/3316 <span>' + rest.length + '</span></h3>' + rows(rest);
    if (t.more || t.other) h += '<p class="note">' + (t.more ? 'Ще ' + t.more + ' ' + F.plural(t.more, 'позиція', 'позиції', 'позицій') + ' 3314/3316 не вмістилися. ' : '') +
      (t.other ? 'У тендері також ' + t.other + ' ' + F.plural(t.other, 'позиція', 'позиції', 'позицій') + ' з інших кодів ДК. ' : '') + 'Повний перелік є на ProZorro.</p>';
    if (t.win && t.win.length) {
      var lots = {}; (t.lots || []).forEach(function (l) { lots[l.id] = l.t; });
      h += '<h3>Переможці</h3><ul class="wins">' + t.win.map(function (w, wi) {
        return '<li>' + ic('trophy', 'sm') + '<span>' + (w.n ? '<button class="lnk" data-act="winner" data-id="' + esc(t.id) + '" data-i="' + wi + '">' + esc(w.n) + ic('right', 'sm') + '</button>' : '<b>Учасник</b>') + (w.lot && lots[w.lot] ? '<small>' + esc(lots[w.lot]) + '</small>' : '') + '</span><span class="num">' + (w.a != null ? esc(F.fmtMoney(w.a, t.cur)) : '') + '</span></li>';
      }).join('') + '</ul><p class="note">Натисніть на переможця чи замовника, щоб побачити всі його тендери 3314/3316.</p>';
    }
    h += '<a class="btn block go" href="' + esc(F.prozorroUrl(t)) + '" target="_blank" rel="noopener">Відкрити на ProZorro' + ic('ext', 'sm') + '</a>';
    return h + '</div>';
  }
  function filtersSheet() {
    var fc = F.facets(F.S.f, { starred: ui.tab === 'star' });
    var n = F.query(F.S.f, { starred: ui.tab === 'star' }).length;
    return '<div class="sh-top"><h2>Фільтри</h2><button class="icon-btn" data-act="close" aria-label="Закрити">' + ic('x') + '</button></div>' +
      filterForm(fc, 's') + '<button class="btn block show" data-act="close">Показати ' + n + ' ' + F.plural(n, 'тендер', 'тендери', 'тендерів') + '</button>';
  }
  function renderSheet() {
    if (!ui.sheet) { sheetRoot.innerHTML = ''; ui.sheetKind = null; document.body.classList.remove('locked'); return; }
    var inner = '';
    if (ui.sheet === 'filters') inner = filtersSheet();
    else { var t = F.byId(ui.sheet); if (!t) { ui.sheet = null; return renderSheet(); } inner = tenderSheet(t); }
    // Та сама шторка вже відкрита (змінили фільтр, додали в обрані…): оновлюємо вміст на місці, без нового малювання й анімації,
    // тож прокрутка лишається там, де була, і шторка не смикається
    var cur = sheetRoot.querySelector('.sheet');
    if (cur && ui.sheetKind === ui.sheet) { var t0 = cur.scrollTop; cur.innerHTML = inner; cur.scrollTop = t0; ui.sheetSame = false; document.body.classList.add('locked'); return; }
    ui.sheetKind = ui.sheet;
    var keep = sheetRoot.querySelector('.sheet'); var top = keep ? keep.scrollTop : 0;
    sheetRoot.innerHTML = '<div class="scrim" data-act="close"></div><div class="sheet ' + (ui.sheet === 'filters' ? 'fs' : 'ts') + '" role="dialog" aria-modal="true" aria-label="' + (ui.sheet === 'filters' ? 'Фільтри' : 'Тендер') + '">' + inner + '</div>';
    if (keep && ui.sheetSame) sheetRoot.querySelector('.sheet').scrollTop = top;
    ui.sheetSame = false;
    document.body.classList.add('locked');
  }

  // ---------- Налаштування ----------
  function settingsPage() {
    var S = F.S, sv = S.server;
    var h = '<header class="top"><div><h1>Налаштування</h1></div></header><div class="narrow">';
    if (S.url && !isAdm()) {   // співробітник: лише вхід і стан даних, без адреси скрипта й ключів
      var au0 = F.authState();
      h += '<section class="panel"><h2>Обліковий запис</h2>' + (au0.email ? '<p class="sub">Ви увійшли як <b>' + esc(au0.email) + '</b>.' + (au0.until ? ' Вхід дійсний до ' + new Date(au0.until).toLocaleDateString('uk-UA') + '.' : '') + '</p><div class="btns"><button class="btn ghost sm" data-act="auth-out">Вийти</button></div>' : '') +
        '<dl class="stat"><div><dt>У додатку</dt><dd>' + F.all().length + ' ' + F.plural(F.all().length, 'тендер', 'тендери', 'тендерів') + '</dd></div><div><dt>Оновлено</dt><dd>' + esc(ago(S.lastSync)) + '</dd></div></dl></section>';
    } else {
    h += '<section class="panel"><h2>Google-скрипт</h2><p class="sub">Вставте «URL веб-додатка», який Google показав після розгортання скрипта (або який надав адміністратор).</p>' +
      urlForm(S.url ? 'Зберегти' : 'Підключити');
    var au = F.authState();
    if (au.need && au.email) h += '<p class="sub" style="margin-top:12px">Ви увійшли як <b>' + esc(au.email) + '</b>.' + (au.until ? ' Вхід дійсний до ' + new Date(au.until).toLocaleDateString('uk-UA') + '.' : '') + '</p><div class="btns"><button class="btn ghost sm" data-act="auth-out">Вийти</button></div>';
    if (S.url) {
      h += '<dl class="stat">' +
        '<div><dt>У додатку</dt><dd>' + F.all().length + ' ' + F.plural(F.all().length, 'тендер', 'тендери', 'тендерів') + '</dd></div>' +
        '<div><dt>Оновлено</dt><dd>' + esc(ago(S.lastSync)) + '</dd></div>';
      if (sv) {
        h += '<div><dt>Скрипт збирав</dt><dd>' + esc(sv.lastRun ? ago(sv.lastRun) : 'ще не запускався') + '</dd></div>' +
          '<div><dt>Перший збір</dt><dd>' + (sv.backDone ? 'завершено, тендери з ' + esc(F.fmtDate(sv.horizon)) : 'триває' + (sv.backAt ? ', дійшов до ' + esc(F.fmtDate(sv.backAt, true)) : '')) + '</dd></div>' +
          '<div><dt>Запитів сьогодні</dt><dd>' + (sv.today || 0) + ' з 17 000</dd></div>';
      }
      h += '</dl>';
      if (sv && sv.lastError) h += '<p class="msg bad">' + ic('alert', 'sm') + 'Остання помилка скрипта: ' + esc(sv.lastError) + '</p>';
      // Статус скрипта лежить у кеші з минулого відкриття: порівнюємо не з «зараз», а з моментом,
      // коли додаток його отримав, і лише якщо цей статус свіжий (щойно оновлений, не під час завантаження).
      var svFresh = !ui.busy && S.lastSync && Date.now() - S.lastSync < 15 * 60e3;
      if (sv && sv.lastRun && svFresh && S.lastSync - sv.lastRun > 3 * 3600e3) h +='<p class="msg bad">' + ic('alert', 'sm') + 'Скрипт не запускався понад 3 години. Відкрийте Apps Script → Тригери й перевірте, що є тригер «sync» кожні 10 хвилин.</p>';
    }
    h += '</section>';
    if (S.url && isAdm()) {
      var ex = S.exp;
      h += '<section class="panel"><h2>Вивантаження в Google-таблицю</h2>';
      if (!ex) h += '<p class="sub">Вставте новий файл <b>medtender.gs</b> у скрипт (кроки нижче), і тут з’явиться стан вивантаження.</p>';
      else if (!ex.on) h += '<p class="sub">Вивантаження вимкнене: у коді скрипта в рядок <b>EXPORT_SHEET_URL</b> ще не вставлено посилання на таблицю.</p>';
      else {
        h += '<p class="sub">Щодня з понеділка по п’ятницю близько ' + (ex.hour || 8) + ':00 скрипт дописує нові тендери зверху аркуша «Розробка». Дані за п’ятницю, суботу й неділю потрапляють у понеділок.</p>' +
          '<dl class="stat"><div><dt>Останнє вивантаження</dt><dd>' + esc(ex.at ? ago(ex.at) : 'ще не було') + '</dd></div>' +
          '<div><dt>Додано рядків</dt><dd>' + (ex.added || 0) + '</dd></div>' +
          '<div><dt>Дописано переможців</dt><dd>' + (ex.winners || 0) + '</dd></div></dl>';
        if (ex.err) h += '<p class="msg bad">' + ic('alert', 'sm') + esc(ex.err) + '</p>';
        if (ui.expMsg) h += '<p class="msg ' + (ui.expMsg.ok ? 'ok' : 'bad') + '">' + ic(ui.expMsg.ok ? 'check' : 'alert', 'sm') + esc(ui.expMsg.text) + '</p>';
        h += keyForm();
        if (ex.key === false) h += '<p class="msg bad">' + ic('alert', 'sm') + 'У скрипті ще немає ключа: запустіть у редакторі функцію makeKey і скопіюйте ключ із журналу сюди.</p>';
        h += '<div class="btns"><button class="btn sm" data-act="export"' + (ui.exporting || !S.key ? ' disabled' : '') + '>' + ic('refresh', ui.exporting ? 'spin' : 'sm') + (ui.exporting ? 'Вивантажую…' : 'Вивантажити зараз') + '</button></div>' +
          '<p class="fine">Кнопка додає все, що з’явилося після попереднього вивантаження, і нічого не дублює. Рядки, які ви вже внесли, скрипт не змінює: лише дописує переможця в порожню клітинку.</p>';
      }
      h += '</section>';
    }
    }
    if (!standalone()) h += '<section class="panel"><h2>Додаток на головному екрані</h2>' + installGuide() + '</section>';
    h += '<section class="panel"><h2>Додаток</h2><div class="btns"><button class="btn ghost sm" data-act="hardupd">' + ic('refresh', 'sm') + 'Оновити додаток</button>' +
      '<button class="btn ghost sm danger" data-act="wipe">Стерти тендери з телефону</button></div>' +
      '<p class="fine">«Стерти» прибирає лише копію в цьому телефоні: таблиця Google не зміниться, і при наступному оновленні список завантажиться наново. Обрані лишаються.</p>' +
      '<p class="fine">Версія додатка: medtender-' + F.VERSION + '. Дані: <a href="https://prozorro.gov.ua" target="_blank" rel="noopener">ProZorro</a>, публічний API. Товари визначаються за кодом ДК і словами в описі позиції, тож зрідка трапляються зайві або пропущені позиції.</p></section>';
    return h + '</div>';
  }

  // ---------- Прозоро-маркет: пошук за артикулом (лише адміністратор; без банерів груп, як на ПК) ----------
  // Розбір таблиці й зіставлення продажів — спільні з версією для комп’ютера (pm.js)
  var PM = window.MTPM;
  var pm = { st: '', busy: false, err: '', t: 0, M: null, q: '', find: {}, all: {} };
  function pmOn() { return !!(PM && F.S.url && isAdm()); }
  function pmUrl() { var u = F.S.url ? F.normUrl(F.S.url) : ''; return u && F.validUrl(u) ? u : ''; }
  function pmGet(q) { var u = pmUrl(); return F.authReady().then(function () { return F.fetch(u + '?' + q + '&limit=1' + F.authQ(), { redirect: 'follow', cache: 'no-store' }); }).then(function (r) { return r.json(); }); }
  function pmRe() { if (ui.tab === 'pm' && !ui.auth) render(); }
  function pmPull(force, inRender) {   // inRender: викликано під час малювання сторінки — не перемальовуємо її звідси
    if (!pmUrl() || pm.busy) return;
    if (!force && pm.st === 'ok' && Date.now() - pm.t < 10 * 60000) return;
    if (isOffline()) { if (pm.st !== 'ok') { pm.st = 'err'; pm.err = 'Немає інтернету. Таблиця Прозоро-маркету завантажиться, коли зв’язок з’явиться.'; } if (!inRender) pmRe(); return; }
    pm.busy = true; pm.err = ''; if (!inRender) pmRe();
    pmGet('action=pmarket').then(function (j) {
      pm.busy = false;
      if (!j || j.app !== 'medtender') throw new Error('x');
      if (j.error) { pm.st = 'no'; pm.err = j.message || j.error; if (/^AUTH/.test(j.error)) { authFail({ code: j.error }); render(); return; } }
      else if (j.action !== 'pmarket') pm.st = 'old';
      else { pm.st = 'ok'; pm.t = Date.now(); pm.M = PM.build(j); pm.find = {}; }
      pmRe();
    }).catch(function () { pm.busy = false; if (pm.st !== 'ok') { pm.st = 'err'; pm.err = 'Не вдалося отримати дані Прозоро-маркету. Перевірте інтернет і спробуйте ще раз.'; } pmRe(); });
  }
  // артикула немає в таблиці — шукаємо в повному списку товарів Prozorro Market (аркуш на сервері)
  function pmRemote(q) {
    var k = PM.key(q); if (pm.find[k]) return;
    pm.find[k] = { st: 'busy' };
    pmGet('action=pmFind&q=' + encodeURIComponent(q)).then(function (j) {
      pm.find[k] = j && j.action === 'pmFind' ? { st: 'ok', found: j.found || [] } : { st: 'err', msg: (j && j.message) || '' };
      if (PM.key(pm.q) === k) pmRe();
    }).catch(function () { pm.find[k] = { st: 'err' }; if (PM.key(pm.q) === k) pmRe(); });
  }
  function pmOrg(s) {
    return String(s || '').replace(/\s+/g, ' ').replace(/комунальне некомерційне підприємство/i, 'КНП').replace(/товариство з обмеженою відповідальністю/i, 'ТОВ')
      .replace(/фізична особа[- ]підприємець/i, 'ФОП').replace(/приватне підприємство/i, 'ПП').replace(/державне підприємство/i, 'ДП').trim();
  }
  function pmCut(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; }
  function pmMiss(t) { return '<span class="pm-miss">' + ic('alert', 'sm') + t + '</span>'; }
  function pmPill(it) { return it.link ? '<span class="pm-pill on">На маркеті</span>' : '<span class="pm-pill off">Не додано</span>'; }
  function pmSale(s) {
    return '<li><a href="https://prozorro.gov.ua/tender/' + esc(s.tid || s.id) + '" target="_blank" rel="noopener">' +
      '<span class="pm-sp"><b>' + esc(PM.money(s.p)) + '</b><small>' + (s.vat ? 'з ПДВ' : 'без ПДВ') + (s.q ? ' · ' + esc(F.fmtQty(s.q)) + ' ' + esc(pmCut(s.u || 'од.', 10)) : '') + '</small></span>' +
      '<span class="pm-sb">' + esc(pmCut(pmOrg(s.buyer), 70)) + '</span>' +
      '<span class="pm-sm">' + esc(F.fmtDate(s.d) || '—') + (s.reg ? ' · ' + esc(s.reg.replace(' область', ' обл.')) : '') + ' · переможець ' + esc(pmCut(pmOrg(s.sup), 40)) + (s.st !== 'complete' ? ' · без договору' : '') + '</span></a></li>';
  }
  function pmPrice(it) {
    var pr = it.pr, sc = pm.M && pm.M.scan;
    if (!pr) return '<div class="pm-pr none"><span>Ціна на маркеті</span><b>—</b><small>' + (!sc || !sc.at ? 'Ціни ще не збиралися.' : it.link ? 'Продажів цього товару в «Запитах ціни» поки не знайдено.' : 'Товару немає на маркеті, тож і продажів немає.') + '</small></div>';
    var same = it.S[0].its.length > 1 ? it.S[0].its.filter(function (x) { return x !== it; }).map(function (x) { return x.a; }) : [];
    var all = pm.all[it.g + ':' + it.a], lim = all ? 1e9 : 3;
    return '<div class="pm-pr"><span>' + (pr.min === pr.max ? 'Ціна на маркеті' : 'Діапазон цін на маркеті') + '</span><b>' + esc(PM.range(pr)) + '</b>' +
      '<small>за одиницю, ' + pr.vat + ' · ' + pr.n + ' ' + F.plural(pr.n, 'продаж', 'продажі', 'продажів') + (pr.n > 2 ? ' · медіана ' + esc(PM.money(pr.med)) : '') + (pr.q ? ' · продано ' + esc(F.fmtQty(pr.q)) + ' од.' : '') + '</small>' +
      (same.length ? '<small class="pm-note">Той самий товар у каталозі, що й ' + esc(same.slice(0, 4).join(', ')) + ', тож ціни спільні.</small>' : '') + '</div>' +
      '<ul class="pm-sales">' + it.S.slice(0, lim).map(pmSale).join('') + '</ul>' +
      (it.S.length > 3 ? '<button class="btn ghost sm block" data-act="pm-all" data-k="' + esc(it.g + ':' + it.a) + '">' + (all ? 'Згорнути' : 'Усі продажі · ' + it.S.length) + '</button>' : '');
  }
  function pmCard(it) {
    var g = pm.M.G[it.g], P = PM.problems(it);
    var row = function (k, v) { return '<div class="pm-row"><dt>' + k + '</dt><dd>' + v + '</dd></div>'; };
    return '<article class="pm-card' + (P.length ? ' warn' : '') + '">' +
      '<div class="pm-h"><b class="pm-a">' + esc(it.a) + '</b>' + pmPill(it) + '</div>' +
      '<p class="pm-g">' + esc(g.label) + (it.sub ? ' · ' + esc(it.sub) : '') + (g.code ? ' · ДК ' + esc(g.code) : '') + '</p>' +
      (it.pr ? '<p class="pm-q">Ціна на маркеті: <b>' + esc(PM.range(it.pr)) + '</b> · ' + it.pr.n + ' ' + F.plural(it.pr.n, 'продаж', 'продажі', 'продажів') + '</p>' : '') +
      (P.length ? '<p class="pm-w">' + ic('alert', 'sm') + 'Не заповнено: ' + P.join(', ') + '</p>' : '<p class="pm-ok">' + ic('check', 'sm') + 'Усе заповнено</p>') +
      '<dl>' +
      row('Назва в е-каталозі', it.mkt ? '<b>' + esc(it.mkt) + '</b>' : pmMiss('немає назви в е-каталозі')) +
      row('Посилання', it.link ? '<a href="' + esc(it.link) + '" target="_blank" rel="noopener">Відкрити товар на маркеті' + ic('ext', 'sm') + '</a>' : pmMiss('немає посилання: товар не додано') + (it.linkTxt ? '<small>У клітинці: «' + esc(pmCut(it.linkTxt, 60)) + '»</small>' : '')) +
      row('Профіль', it.prof ? '<a href="' + esc(it.prof) + '" target="_blank" rel="noopener">Відкрити профіль' + ic('ext', 'sm') + '</a>' + (it.profT ? '<small>' + esc(it.profT) + '</small>' : '') : pmMiss('немає профілю')) +
      (it.full ? row('Повне найменування', esc(it.full)) : '') +
      (it.eP ? row('Помилка в профілі', '<span class="pm-bad">' + esc(it.eP) + '</span>') : '') +
      (it.eL ? row('Помилка в посиланні', '<span class="pm-bad">' + esc(it.eL) + '</span>') : '') +
      (it.note ? row('Коментар', esc(it.note)) : '') +
      '</dl>' + pmPrice(it) + '</article>';
  }
  function pmResults() {
    var q = pm.q.trim();
    if (!q) {
      var sc = pm.M.scan, n = 0; pm.M.G.forEach(function (g) { n += g.items.length; });
      return '<div class="empty"><p>Введіть артикул, наприклад <b>' + esc((pm.M.G[0] && pm.M.G[0].items[0] && pm.M.G[0].items[0].a) || 'W3201') + '</b>. Покажу назву в е-каталозі, посилання, профіль і ціни продажів на Прозоро-маркеті.</p>' +
        '<p class="fine">У таблиці ' + n + ' ' + F.plural(n, 'артикул', 'артикули', 'артикулів') + '. ' + (sc && sc.at ? 'Ціни зібрано ' + esc(ago(sc.at)) + (sc.wait ? ', у черзі ще ' + sc.wait + ' ' + F.plural(sc.wait, 'тендер', 'тендери', 'тендерів') : '') + '.' : 'Ціни ще не збиралися.') + '</p></div>';
    }
    var r = PM.find(pm.M, q), h = '';
    if (r.exact.length) return (r.exact.length > 1 ? '<p class="pm-rh">Артикул є в ' + r.exact.length + ' ' + F.plural(r.exact.length, 'групі', 'групах', 'групах') + '</p>' : '') + r.exact.map(pmCard).join('');
    h += '<div class="pm-none">' + ic('alert') + '<div><b>Артикулу «' + esc(q) + '» немає на Прозоро-маркеті</b><span>Його немає в жодній групі таблиці Прозоро-маркету' + (r.part.length ? ', але є схожі позиції нижче.' : '.') + '</span></div></div>';
    if (r.part.length) h += '<p class="pm-rh">Схожі артикули й назви · ' + r.part.length + '</p><div class="pm-sim">' + r.part.slice(0, 12).map(function (it) {
      return '<button data-act="pm-pick" data-v="' + esc(it.a) + '"><span class="pm-h"><b class="pm-a">' + esc(it.a) + '</b>' + pmPill(it) + '</span><span class="pm-sn">' + esc(pmCut(it.mkt || it.full, 110)) + '</span><small>' + esc(pm.M.G[it.g].label) + (it.pr ? ' · ' + esc(PM.range(it.pr)) : '') + '</small></button>'; }).join('') + '</div>';
    if (q.length >= 3) {
      var f = pm.find[r.k]; if (!f) { pmRemote(q); f = pm.find[r.k]; }
      h += '<p class="pm-rh">Повний список товарів Prozorro Market (усі постачальники)</p>' + (f.st === 'busy' ? '<p class="fine">Шукаю «' + esc(q) + '» у повному списку…</p>' : f.st === 'err' ? '<p class="fine">Не вдалося перевірити повний список' + (f.msg ? ': ' + esc(f.msg) : '') + '.</p>' :
        !f.found.length ? '<p class="fine">У повному списку товарів маркету «' + esc(q) + '» теж немає.</p>' :
        '<div class="pm-sim">' + f.found.map(function (x) { var u = PM.url(x.link); return '<div class="pm-ext"><b>' + esc(pmCut(x.name, 140)) + '</b><small>' + esc([x.brand, x.cpv, x.ean ? 'EAN ' + x.ean : ''].filter(Boolean).join(' · ')) + '</small>' + (u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">Відкрити на маркеті' + ic('ext', 'sm') + '</a>' : '') + '</div>'; }).join('') + '</div>');
    }
    return h;
  }
  function pmPage() {
    pmPull(false, true);
    var line = pm.busy ? '<span class="pulse"></span>Завантажую таблицю…' : pm.st === 'ok' ? 'Таблиця оновлена ' + esc(ago(pm.t)) : 'Пошук за артикулом';
    var h = '<header class="top"><div><h1>Прозоро-маркет</h1><p class="sync">' + line + '</p></div>' +
      '<button class="icon-btn" data-act="pm-sync" aria-label="Оновити таблицю Прозоро-маркету"' + (pm.busy ? ' disabled' : '') + '>' + ic('refresh', pm.busy ? 'spin' : '') + '</button></header><div class="narrow pm">';
    h += '<div class="searchbar">' + ic('search') + '<input type="search" id="pmq" data-input="pmq" value="' + esc(pm.q) + '" placeholder="Введіть артикул" aria-label="Артикул" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="search"></div>';
    if (pm.st === 'ok') h += pmResults();
    else if (pm.busy || !pm.st) h += '<div class="empty"><p>Завантажую таблицю Прозоро-маркету…</p></div>';
    else if (pm.st === 'old') h += '<section class="panel"><h2>Потрібне оновлення скрипта</h2><p class="sub">Google-скрипт ще не вміє віддавати дані Прозоро-маркету: додайте в нього файл pmarket і зробіть нову версію розгортання.</p></section>';
    else h += '<section class="panel"><h2>' + (pm.st === 'no' ? 'Прозоро-маркет недоступний' : 'Немає даних') + '</h2><p class="sub">' + esc(pm.err) + '</p><button class="btn ghost sm" data-act="pm-sync">Спробувати ще раз</button></section>';
    return h + '</div>';
  }

  // ---------- Прибрати позицію з категорії або додати в категорію (з підтвердженням і причиною).
  // Список спільний: аркуші «Прибрані товари» й «Додані товари» в Google-скрипті ----------
  var RM_WHY = ['Товар з іншої категорії', 'Обладнання чи апарат, а не інструмент або витратний матеріал', 'Одноразовий виріб, такі не постачаємо',
    'Такого товару немає в нашому асортименті', 'Лікарський засіб, реактив чи розчин', 'Інше'];
  var ADD_WHY = ['Наш товар, а автоматичний розбір його пропустив', 'Товар є в нашому асортименті під іншою назвою', 'Аналог або замінник нашого товару',
    'Хочемо відстежувати такі закупівлі', 'Інше'];
  var dlgRoot = document.createElement('div'); dlgRoot.id = 'dlg-root'; document.body.appendChild(dlgRoot);
  function rmCan() { return Array.isArray(F.S.rm) && !!F.S.url; }   // скрипт уже вміє прибирати й додавати (віддав список)
  function rmMine(e) { var me = String(F.authState().email || '').toLowerCase(); return isAdm() || (!!me && e.by === me); }
  function catName(c) { return F.CAT_BY[c] ? F.CAT_BY[c].name : c; }
  function rmNote(e, tid, xi) {
    var plus = !!e.plus;
    return '<div class="it-rm' + (plus ? ' plus' : '') + '">' + ic(plus ? 'check' : 'x', 'sm') + '<p>' + (plus ? 'Додано в категорію «' : 'Прибрано з категорії «') + esc(catName(e.c)) + '»: <b>' + esc(e.r) + '</b>' + (e.n ? '. ' + esc(e.n) : '') +
      '<small>' + esc(e.by || '') + (e.at ? ', ' + esc(F.fmtDate(new Date(e.at).toISOString())) : '') + '</small></p>' +
      (rmMine(e) ? '<button class="btn ghost sm" data-act="rm-undo" data-id="' + esc(tid) + '" data-i="' + xi + '" data-c="' + esc(e.c) + '"' + (plus ? ' data-plus="1"' : '') + '>' + (plus ? 'Прибрати' : 'Повернути') + '</button>' : '') + '</div>';
  }
  // Категорії позиції, визначені автоматично (без доданих вручну), і ті, куди її ще можна додати
  function natCats(x) { var pl = (x.plus || []).map(function (e) { return e.c; }); return x.cats.filter(function (c) { return pl.indexOf(c) < 0; }); }
  function addCats(x) { var rm = (x.rm || []).map(function (e) { return e.c; }); return F.CATS.map(function (c) { return c.id; }).filter(function (c) { return x.cats.indexOf(c) < 0 && rm.indexOf(c) < 0; }); }
  function itemBtns(x, tid, xi) {
    if (!rmCan()) return '';
    var nat = natCats(x), add = addCats(x), b = '';
    if (nat.length) b += '<button class="it-x" data-act="rm-ask" data-id="' + esc(tid) + '" data-i="' + xi + '">' + ic('x', 'sm') + 'Прибрати з категорії</button>';
    if (add.length) b += '<button class="it-x add" data-act="add-ask" data-id="' + esc(tid) + '" data-i="' + xi + '">' + ic('addsq', 'sm') + (x.cats.length ? 'Додати ще в категорію' : 'Додати в категорію') + '</button>';
    return b ? '<div class="it-b">' + b + '</div>' : '';
  }
  function rmItem(tid, xi) { var t = F.byId(tid); if (!t) return null; var x = F.info(t).items[xi]; return x ? { t: t, x: x } : null; }
  function rmValid() { var d = ui.rm; return !!d && d.sel.length > 0 && !!d.r && (d.r !== 'Інше' || !!d.n.trim()); }
  function renderDlg() {
    var d = ui.rm;
    if (!d) { dlgRoot.innerHTML = ''; return; }
    var x = rmItem(d.tid, d.i); if (!x) { ui.rm = null; dlgRoot.innerHTML = ''; return; }
    var plus = d.plus, WHY = plus ? ADD_WHY : RM_WHY;
    var h = '<div class="scrim dlg-s" data-act="rm-cancel"></div><div class="dlg" role="dialog" aria-modal="true" aria-labelledby="rmh">' +
      '<h2 id="rmh">' + (plus ? 'Додати позицію в категорію?' : 'Прибрати позицію з категорії?') + '</h2><p class="dlg-d">' + esc(x.x.it.d.length > 220 ? x.x.it.d.slice(0, 219) + '…' : x.x.it.d) + '</p>';
    if (plus) h += '<fieldset class="dlg-f"><legend>У яку категорію <small>обов’язково</small></legend>' + d.all.map(function (c) {
      return '<label class="dlg-o"><input type="radio" name="rma" data-rma="' + esc(c) + '"' + (d.sel[0] === c ? ' checked' : '') + '><span>' + esc(catName(c)) + '</span></label>'; }).join('') + '</fieldset>';
    else if (d.all.length > 1) h += '<fieldset class="dlg-f"><legend>З якої категорії</legend>' + d.all.map(function (c) {
      return '<label class="dlg-o"><input type="checkbox" data-rmc="' + esc(c) + '"' + (d.sel.indexOf(c) >= 0 ? ' checked' : '') + '><span>' + esc(catName(c)) + '</span></label>'; }).join('') + '</fieldset>';
    else h += '<p class="dlg-cat">Категорія: <span class="tag">' + esc(catName(d.all[0])) + '</span></p>';
    h += '<fieldset class="dlg-f"><legend>Причина <small>обов’язково</small></legend>' + WHY.map(function (w, k) {
      return '<label class="dlg-o"><input type="radio" name="rmr" data-rmr="' + k + '"' + (d.r === w ? ' checked' : '') + '><span>' + esc(w) + '</span></label>'; }).join('') + '</fieldset>' +
      '<label class="fl" for="rmn">Коментар' + (d.r === 'Інше' ? ' <small class="req">обов’язково для «Інше»</small>' : ' <small>за бажанням</small>') + '</label>' +
      '<textarea id="rmn" rows="2" maxlength="200" placeholder="' + (plus ? 'Наприклад: це наш затискач, у назві інше слово' : 'Наприклад: це апарат, ми його не постачаємо') + '">' + esc(d.n) + '</textarea>' +
      '<p class="fine">' + (plus ? 'Позиції з такою самою назвою з’являться в цій категорії в усіх тендерах, у всіх колег і на сайті для комп’ютера. Прибрати назад зможете ви або адміністратор.'
        : 'Позиції з такою самою назвою зникнуть з цієї категорії в усіх тендерах, у всіх колег і на сайті для комп’ютера. Повернути зможете ви або адміністратор.') + '</p>' +
      '<div class="dlg-b">' + (d.err ? '<p class="msg bad">' + ic('alert', 'sm') + esc(d.err) + '</p>' : '') + '<button class="btn ghost" data-act="rm-cancel">Скасувати</button><button class="btn' + (plus ? '' : ' warnb') + '" data-act="rm-go"' + (rmValid() && !d.busy ? '' : ' disabled') + '>' +
      (d.busy ? (plus ? 'Додаю…' : 'Прибираю…') : (plus ? 'Так, додати' : 'Так, прибрати')) + '</button></div></div>';
    dlgRoot.innerHTML = h;
  }
  function rmBtn() { var b = dlgRoot.querySelector('[data-act="rm-go"]'); if (b) b.disabled = !rmValid() || ui.rm.busy; }
  // Запит — звичайне посилання (GET). Якщо повний запит не дійшов (немає відповіді взагалі), один раз повторюємо коротким:
  // без назви позиції, замовника й коментаря (qMin); якщо й він не пройшов — rmWhy з’ясовує причину
  // Категорія йде параметром cat: імена c і sid Google резервує для себе й такий запит до скрипта не пропускає
  function rmGet(q) {
    var u = F.normUrl(F.S.url) + '?action=rmSave' + q + F.authQ();
    return F.fetch(u, { redirect: 'follow', cache: 'no-store' }).then(function (r) {
      return r.text().then(function (tx) { try { return JSON.parse(tx); } catch (e) { throw new Error('Скрипт не відповів' + (r.status && r.status !== 200 ? ' (код ' + r.status + ')' : '') + '. Спробуйте ще раз за хвилину.'); } });
    }, function () { var e = new Error('net'); e.net = true; e.len = u.length; throw e; });
  }
  function rmCall(q, qMin) {
    var len = 0;
    return F.authReady().then(function () { return rmGet(q); })
      .catch(function (e) { if (!e.net) throw e; len = e.len; if (!qMin) throw e; return rmGet(qMin); })
      .catch(function (e) { if (!e.net) throw e; return rmWhy(len || e.len, e.len).then(function (m) { throw new Error(m); }); })
      .then(function (j) {
        if (!j || j.app !== 'medtender') throw new Error('Скрипт відповів незрозуміло. Спробуйте ще раз.');
        if (j.error) throw new Error(j.message || j.error);
        if (j.action !== 'rmSave') throw new Error('Google-скрипт ще не вміє змінювати категорії: оновіть у ньому файл auth.');
        F.setRm(j.rm); return j;
      });
  }
  // Запит змінити категорію не отримав відповіді. Перевіряємо по черзі:
  // 1) пробний запит на зміну без жодного тексту (скрипт відповідає «невідома категорія», нічого не записуючи):
  //    відповів — скрипт такі запити приймає, і не пройшов саме наш запит;
  // 2) інакше звичайний запит: не відповідає й він — немає зв’язку; відповідає без списку змін — старе розгортання;
  //    відповідає зі списком — скрипт не віддає відповідь саме на зміну категорії
  function rmWhy(len, len2) {
    var tail = ' (версія ' + F.VERSION + ', запит ' + len + (len2 && len2 !== len ? '/' + len2 : '') + ' симв.)';
    var team = function () {
      return F.fetch(F.normUrl(F.S.url) + '?action=team' + F.authQ(), { redirect: 'follow', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || j.app !== 'medtender') return 'Скрипт відповів незрозуміло. Спробуйте ще раз.' + tail;
        if (!('rm' in j)) return 'На сервері працює стара версія Google-скрипта. В Apps Script: «Розгорнути» → «Керувати розгортаннями» → олівець → «Версія: нова версія» → «Розгорнути».' + tail;
        return 'Скрипт працює, але на запит змінити категорію відповідь до телефона не дійшла, і нічого не записано. Надішліть цей знімок розробнику.' + tail;
      }, function () { return 'Немає зв’язку зі скриптом. Перевірте інтернет і спробуйте ще раз.' + tail; });
    };
    return rmGet('&op=add&k=probe&cat=zz9').then(function (j) {
      if (j && j.app === 'medtender' && j.error === 'RM_BAD') return 'Скрипт приймає зміни категорій, але саме цей запит Google не пропустив. Надішліть цей знімок розробнику.' + tail;
      return team();
    }, team);
  }
  function rmAfter() { render(); if (ui.sheet) { ui.sheetSame = true; renderSheet(); } }
  function rmOpen(tid, xi, plus) {
    var rx = rmItem(tid, xi); if (!rx) return;
    var all = plus ? addCats(rx.x) : natCats(rx.x); if (!all.length) return;
    ui.rm = { tid: tid, i: xi, plus: plus, all: all, sel: plus ? (all.length === 1 ? all.slice() : []) : all.slice(), r: '', n: '', busy: false, err: '' };
    renderDlg();
  }
  function rmGo() {
    var d = ui.rm; if (!rmValid() || d.busy) return;
    if (isOffline()) { d.err = 'Немає інтернету. Змінити категорію можна, коли зв’язок з’явиться.'; renderDlg(); return; }
    var x = rmItem(d.tid, d.i); if (!x) return;
    d.busy = true; d.err = ''; renderDlg();
    // Запит — звичайне посилання (GET), а Google не приймає задовгих посилань: назву позиції й замовника передаємо скорочено,
    // а позицію впізнаємо за коротким відбитком повної назви
    var short = function (v, n) { v = String(v || '').replace(/\s+/g, ' ').trim(); return v.length > n ? v.slice(0, n - 1) + '…' : v; };
    var base = '&op=add' + (d.plus ? '&kind=plus' : '') + '&k=' + encodeURIComponent(F.rmKey(x.x.it.d)) + '&d=' + encodeURIComponent(short(x.x.it.d, 120)) + '&cd=' + encodeURIComponent(x.x.it.c || '') +
      '&r=' + encodeURIComponent(d.r) + '&n=' + encodeURIComponent(short(d.n, 200)) + '&tid=' + encodeURIComponent(x.t.tid || '') + '&org=' + encodeURIComponent(short(x.t.org, 60));
    var sel = d.sel.slice(), plus = d.plus, names = sel.map(function (c) { return '«' + catName(c) + '»'; }).join(', ');
    var bMin = '&op=add' + (d.plus ? '&kind=plus' : '') + '&k=' + encodeURIComponent(F.rmKey(x.x.it.d)) + '&cd=' + encodeURIComponent(x.x.it.c || '') + '&r=' + encodeURIComponent(d.r) + '&tid=' + encodeURIComponent(x.t.tid || '');
    sel.reduce(function (p, c) { return p.then(function () { return rmCall(base + '&cat=' + encodeURIComponent(c), bMin + '&cat=' + encodeURIComponent(c)); }); }, Promise.resolve()).then(function () {
      ui.rm = null; renderDlg(); rmAfter(); toast(plus ? 'Додано в категорію ' + names : 'Прибрано з ' + (sel.length > 1 ? 'категорій ' : 'категорії ') + names);
    }, function (e) { d.busy = false; d.err = e.message; renderDlg(); toast(e.message); });
  }
  function rmUndo(tid, xi, c, plus) {
    var x = rmItem(tid, xi); if (!x) return;
    var cat = catName(c);
    if (!window.confirm(plus ? 'Прибрати позицію з категорії «' + cat + '», куди її додали вручну? Вона зникне з цієї категорії в усіх тендерах і в усіх колег.'
      : 'Повернути позицію в категорію «' + cat + '»? Вона знову з’явиться в цій категорії в усіх тендерах і в усіх колег.')) return;
    if (isOffline()) { toast('Немає інтернету.'); return; }
    rmCall('&op=del' + (plus ? '&kind=plus' : '') + '&cat=' + encodeURIComponent(c) + '&k=' + encodeURIComponent(F.rmKey(x.x.it.d)))
      .then(function () { rmAfter(); toast(plus ? 'Позицію прибрано з «' + cat + '»' : 'Позицію повернуто в «' + cat + '»'); }, function (e) { toast(e.message); });
  }

  // ---------- Адміністратор ----------
  // Технічне (адреса скрипта, стан скрипта, вивантаження й ключ) бачить лише адміністратор (AUTH_ADMINS у скрипті).
  // Якщо скрипт не захищено входом, адміністраторів немає — тоді технічне видно, як раніше.
  function isAdm() { return !F.authState().need || !!F.S.admin; }
  function admCheck() {
    if (!F.S.url || !F.authState().need) return;
    fetch(F.normUrl(F.S.url) + '?action=team' + F.authQ(), { redirect: 'follow', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || j.app !== 'medtender' || !j.ok) return;
      var a = !!j.admin, ch = false; if (a !== !!F.S.admin) { F.S.admin = a; F.save(); ch = true; }
      if (Array.isArray(j.rm) && JSON.stringify(j.rm) !== JSON.stringify(F.S.rm)) { F.setRm(j.rm); ch = true; }   // прибрані з категорій позиції (спільний список)
      if (ch) { render(); if (ui.sheet) { ui.sheetSame = true; renderSheet(); } }
    }).catch(function () { /* не страшно: перевіримо наступного разу */ });
  }

  // ---------- Дії ----------
  function doSync(silent) {
    if (!F.S.url || ui.busy) return Promise.resolve();
    if (isOffline()) { if (!silent) toast('Немає інтернету. Показую збережені тендери.'); refreshHead(); return Promise.resolve(); }
    ui.busy = true; ui.syncErr = ''; refreshHead();
    return F.sync().then(function (r) {
      ui.busy = false; admCheck();
      if (!silent || r.added) toast(r.added ? 'Нових тендерів: ' + r.added : r.updated ? 'Оновлено тендерів: ' + r.updated : 'Нових тендерів немає');
      render(); if (ui.sheet) renderSheet();
    }, function (e) { ui.busy = false; if (isAuthErr(e)) { authFail(e); ui.syncErr = ''; } else ui.syncErr = (silent && e && e.code === 'NETWORK') ? '' : F.errText(e); render(); });
  }
  function refreshHead() {
    var s = document.getElementById('syncline'); if (s) s.innerHTML = syncLine();
    var b = app.querySelector('[data-act="sync"]'); if (b) { b.disabled = ui.busy; b.innerHTML = ic('refresh', ui.busy ? 'spin' : ''); }
  }
  function rerenderList() { ui.shown = STEP; render(); if (ui.sheet === 'filters') renderSheet(); }

  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-act]'); if (!el) return;
    var a = el.getAttribute('data-act'), id = el.getAttribute('data-id');
    switch (a) {
      case 'tab': ui.tab = el.getAttribute('data-tab'); ui.views = []; ui.shown = STEP; ui.urlMsg = null; ui.urlDraft = null; ui.sheet = null; renderSheet(); render(); window.scrollTo(0, 0); break;
      case 'sync': doSync(false); break;
      case 'pm-sync': pmPull(true); break;
      case 'rm-ask': rmOpen(id, +el.getAttribute('data-i'), false); break;
      case 'add-ask': rmOpen(id, +el.getAttribute('data-i'), true); break;
      case 'rm-cancel': if (!ui.rm || !ui.rm.busy) { ui.rm = null; renderDlg(); } break;
      case 'rm-go': rmGo(); break;
      case 'rm-undo': rmUndo(id, +el.getAttribute('data-i'), el.getAttribute('data-c'), el.getAttribute('data-plus') === '1'); break;
      case 'pm-pick': pm.q = el.getAttribute('data-v'); render(); window.scrollTo(0, 0); break;
      case 'pm-all': { var pk = el.getAttribute('data-k'); pm.all[pk] = !pm.all[pk]; var py = window.scrollY; render(); window.scrollTo(0, py); break; }
      case 'auth-url': F.S.authCid = ''; F.S.authUrl = ''; F.save(); ui.auth = ''; ui.authErr = ''; render(); break;
      case 'auth-out': if (confirm('Вийти? Збережені на телефоні тендери буде стерто, після входу вони завантажаться знову.')) { F.authOut(); F.wipe().then(function () { ui.auth = 'AUTH'; ui.tab = 'list'; render(); }); } break;
      case 'skip-install': ui.skipInstall = true; try { window.localStorage.setItem(ONB_KEY, '1'); } catch (e) { /* ignore */ } render(); window.scrollTo(0, 0); break;
      case 'show-install': ui.skipInstall = false; try { window.localStorage.removeItem(ONB_KEY); } catch (e) { /* ignore */ } render(); window.scrollTo(0, 0); break;
      case 'cat': {
        var c = el.getAttribute('data-cat'), cur = F.S.f.cats.slice();
        if (!c) cur = []; else if (cur.indexOf(c) >= 0) cur.splice(cur.indexOf(c), 1); else cur.push(c);
        F.setF({ cats: cur }); rerenderList(); break;
      }
      case 'period': F.setF({ period: el.getAttribute('data-v') }); rerenderList(); break;
      case 'status': F.setF({ status: el.getAttribute('data-v') }); rerenderList(); break;
      case 'unf': { var k = el.getAttribute('data-k'), p = {}; p[k] = k === 'period' ? '30' : k === 'min' ? F.DEF_MIN : ''; F.setF(p); rerenderList(); break; }
      case 'reset': F.resetF(); rerenderList(); break;
      case 'filters': ui.sheet = 'filters'; renderSheet(); break;
      case 'more': ui.shown += STEP; render(); break;
      case 'open': ui.sheet = id; renderSheet(); break;
      case 'winner': openView('winner', id, parseInt(el.getAttribute('data-i'), 10)); break;
      case 'org': openView('org', id); break;
      case 'vback': {
        var pv = ui.views.pop(); ui.shown = STEP; render(); window.scrollTo(0, (pv && pv.y) || 0);
        if (pv && pv.from && F.byId(pv.from)) { ui.sheet = pv.from; renderSheet(); }
        break;
      }
      case 'vmine': { var cv = ui.views[ui.views.length - 1]; if (cv) { cv.mine = !cv.mine; ui.shown = STEP; render(); } break; }
      case 'close': ui.sheet = null; ui.rm = null; renderDlg(); renderSheet(); break;
      case 'star': {
        var on = F.toggleStar(id); toast(on ? 'Додано в обрані' : 'Прибрано з обраних');
        var y = window.scrollY; render(); window.scrollTo(0, y); if (ui.sheet && ui.sheet !== 'filters') { ui.sheetSame = true; renderSheet(); }
        break;
      }
      case 'copy': {
        var v = el.getAttribute('data-v');
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(function () { toast('Номер скопійовано'); }, function () { toast(v); });
        else toast(v);
        break;
      }
      case 'export':
        if (ui.exporting) break;
        ui.exporting = true; ui.expMsg = null; render();
        F.exportNow().then(function (r) {
          ui.exporting = false;
          ui.expMsg = { ok: true, text: r.skipped ? 'Сьогодні вихідний, нічого не додано.' : (r.added ? 'Додано рядків: ' + r.added : 'Нових тендерів для таблиці немає') + (r.winners ? '; переможців: ' + r.winners : '') + '.' };
          render();
        }, function (e) { ui.exporting = false; ui.expMsg = { ok: false, text: F.errText(e) }; render(); });
        break;
      case 'wipe':
        if (!window.confirm('Стерти тендери з цього телефону? Таблиця Google не зміниться.')) break;
        F.wipe().then(function () { toast('Стерто. Завантажую наново…'); render(); doSync(true); });
        break;
      case 'hardupd': {
        toast('Оновлюю додаток…');
        var done = function () { try { window.location.reload(); } catch (e) { /* ignore */ } };
        var p1 = navigator.serviceWorker && navigator.serviceWorker.getRegistration ? navigator.serviceWorker.getRegistration().then(function (r) { return r && r.update(); }).catch(function () {}) : Promise.resolve();
        var p2 = window.caches ? caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }).catch(function () {}) : Promise.resolve();
        Promise.all([p1, p2]).then(done, done);
        break;
      }
    }
  });
  document.addEventListener('change', function (ev) {
    if (ui.rm && dlgRoot.contains(ev.target)) {
      var rc = ev.target.getAttribute('data-rmc'), rr = ev.target.getAttribute('data-rmr'), ra = ev.target.getAttribute('data-rma');
      if (ra) { ui.rm.sel = [ra]; rmBtn(); }
      if (rc) { var si = ui.rm.sel.indexOf(rc); if (ev.target.checked && si < 0) ui.rm.sel.push(rc); if (!ev.target.checked && si >= 0) ui.rm.sel.splice(si, 1); rmBtn(); }
      if (rr != null) { var was = ui.rm.r === 'Інше'; ui.rm.r = (ui.rm.plus ? ADD_WHY : RM_WHY)[+rr]; if (was !== (ui.rm.r === 'Інше')) { renderDlg(); if (ui.rm.r === 'Інше') { var ta = document.getElementById('rmn'); if (ta) ta.focus(); } } else rmBtn(); }
      return;
    }
    var vs = ev.target.closest('[data-vsort]');
    if (vs) { var cv = ui.views[ui.views.length - 1]; if (cv) { cv.sort = vs.value; ui.shown = STEP; render(); } return; }
    var el = ev.target.closest('[data-change]'); if (!el) return;
    var k = el.getAttribute('data-change'), p = {}; p[k] = el.value; F.setF(p); rerenderList();
  });
  var qT = null;
  document.addEventListener('input', function (ev) {
    if (ui.rm && ev.target.id === 'rmn') { ui.rm.n = ev.target.value; rmBtn(); return; }
    var el = ev.target.closest('[data-input="q"],[data-input="pmq"]'); if (!el) return;
    var isPm = el.getAttribute('data-input') === 'pmq';
    clearTimeout(qT);
    qT = setTimeout(function () {
      if (isPm) pm.q = el.value; else { F.setF({ q: el.value }); ui.shown = STEP; }
      var pos = el.selectionStart; ui.keepSearch = true;
      try { render(); } finally { ui.keepSearch = false; }
      var q = document.getElementById(isPm ? 'pmq' : 'q'); if (q && document.activeElement !== q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch (e) { /* ignore */ } }
    }, isPm ? 300 : 250);
  });
  document.addEventListener('submit', function (ev) {
    var kf = ev.target.closest('[data-form="key"]');
    if (kf) {
      ev.preventDefault();
      var k = String(kf.querySelector('#key').value || '').replace(/\s+/g, '');
      F.S.key = k; F.save(); ui.keyDraft = null;
      ui.keyMsg = k ? { ok: true, text: 'Ключ збережено на цьому телефоні.' } : { ok: false, text: 'Ключ порожній, вивантаження вимкнено.' };
      ui.expMsg = null; render(); return;
    }
    var form = ev.target.closest('[data-form="url"]'); if (!form) return;
    ev.preventDefault();
    var url = F.normUrl(form.querySelector('#url').value);
    ui.urlDraft = url;
    if (!F.validUrl(url)) { ui.urlMsg = { ok: false, text: F.errText({ code: 'NO_URL' }) }; render(); return; }
    var wasOnb = onboarding();
    ui.busy = true; ui.urlMsg = { ok: true, text: 'Перевіряю…' }; render();
    F.sync({ url: url }).then(function (r) {
      ui.busy = false; ui.syncErr = ''; ui.urlDraft = null;
      ui.urlMsg = { ok: true, text: 'Підключено. Отримано тендерів: ' + (r.added + r.updated) + '.' + (r.added + r.updated ? '' : ' Скрипт ще збирає перші дані, загляньте за пів години.') };
      render();
      if (wasOnb) toast('Підключено. Отримано тендерів: ' + (r.added + r.updated));
    }, function (e) { ui.busy = false; if (isAuthErr(e)) { authFail(e); ui.urlMsg = null; } else ui.urlMsg = { ok: false, text: F.errText(e) }; render(); });
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && ui.rm) { if (!ui.rm.busy) { ui.rm = null; renderDlg(); } return; }
    if (ev.key === 'Escape' && ui.sheet) { ui.sheet = null; renderSheet(); }
    if (ev.key === 'Enter' && ev.target && ev.target.id === 'pmq') { ev.preventDefault(); clearTimeout(qT); pm.q = ev.target.value; ev.target.blur(); render(); }   // «Пошук» на клавіатурі: ховаємо клавіатуру й показуємо результат
  });
  window.addEventListener('popstate', function () { if (ui.rm && !ui.rm.busy) { ui.rm = null; renderDlg(); } if (ui.sheet) { ui.sheet = null; renderSheet(); } });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && Date.now() - (F.S.lastSync || 0) > 5 * 60e3) doSync(true); });
  window.addEventListener('online', function () { toast('Інтернет з’явився'); doSync(true); });
  window.addEventListener('offline', function () { refreshHead(); toast('Немає інтернету. Додаток працює зі збережених даних.'); });
  // Посилання на ProZorro потребують мережі: без неї пояснюємо замість порожньої сторінки
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href^="http"]');
    if (a && isOffline()) { ev.preventDefault(); toast('Немає інтернету, сайт ProZorro не відкриється.'); }
  }, true);
  // Просимо браузер не чистити збережені тендери, коли бракує місця
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* ignore */ }
  setInterval(function () { if (document.visibilityState === 'visible') doSync(true); }, 10 * 60e3);

  // Посилання від адміністратора: …#код (адреса скрипта береться з clients.json) — адреса підставляється сама.
  // Старі посилання …#s=<адреса скрипта> теж працюють.
  var ADMF = /^#admin$/.test(location.hash);   // ручне введення адреси скрипта — лише для адміністратора: …/#admin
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
    if (INV && F.validUrl(INV) && F.normUrl(INV) !== F.S.url) {
      ui.inv = true; ui.skipInstall = true; ui.busy = true; render();
      F.sync({ url: INV }).then(function (r) { ui.busy = false; admCheck(); render(); toast('Підключено. Отримано тендерів: ' + (r.added + r.updated)); },
        function (e) { ui.busy = false; if (isAuthErr(e)) authFail(e); else ui.urlMsg = { ok: false, text: F.errText(e) }; render(); });
      return;
    }
    var a0 = F.authState(); if (a0.need && !a0.ok && !F.S.url && a0.url) ui.auth = 'AUTH';
    render();
    if (F.S.url) doSync(true);
  });
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
    // Встановлений додаток (особливо на iPhone) може днями не перезапускатися й лишатися на старій версії.
    // Тому при кожному поверненні в додаток питаємо про нову версію, а щойно вона встановилась — перезавантажуємось,
    // але не посеред роботи: відкритий діалог чи поле введення чекають, доки додаток сховають.
    var swHad = !!navigator.serviceWorker.controller, swNew = false, swLast = 0;
    var swIdle = function () { var a = document.activeElement; return !ui.rm && !(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); };
    var swReload = function () { swNew = false; try { window.location.reload(); } catch (e) { /* ignore */ } };
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!swHad) { swHad = true; return; }   // перше встановлення — сторінка вже свіжа
      swNew = true; if (document.visibilityState === 'visible' && swIdle()) swReload();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') { if (swNew) swReload(); return; }
      if (swNew && swIdle()) { swReload(); return; }
      if (Date.now() - swLast < 60e3 || !navigator.serviceWorker.getRegistration) return;
      swLast = Date.now();
      navigator.serviceWorker.getRegistration().then(function (r) { if (r) r.update(); }).catch(function () {});
    });
  }
  window.MTUI = { ui: ui, render: render, renderSheet: renderSheet };
})();
