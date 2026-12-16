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
    var h = '', au = !!ui.auth, onb = !au && onboarding();
    if (au) h = authPage();
    else if (onb) h = onboardPage();
    else if (ui.tab === 'settings') h = settingsPage();
    else if (ui.views.length) h = viewPage();
    else h = listPage(ui.tab === 'star');
    // Колонка фільтрів зліва (на широкому екрані) малюється заново разом зі списком: не даємо їй стрибати вгору
    var side = app.querySelector('.side'), sideTop = side ? side.scrollTop : 0;
    if (!(ui.keepSearch && keepSearchBar(h))) app.innerHTML = h;
    app.className = onb || au || ui.tab === 'settings' ? 'is-settings' : 'is-list';
    tabsEl.style.display = onb || au ? 'none' : '';
    if (sideTop) { var side2 = app.querySelector('.side'); if (side2) side2.scrollTop = sideTop; }
    if (ui.auth && !au && !app.querySelector('.authp')) { var hd = app.querySelector('header.top'); if (hd) hd.insertAdjacentHTML('afterend', '<div class="narrow">' + authPanel() + '</div>'); }
    if (ui.auth) gbtns();
    if (!onb && !au) renderTabs();
  }
  function renderTabs() {
    var n = Object.keys(F.S.starred).length;
    var t = [['list', 'list', 'Тендери'], ['star', 'star', 'Обрані'], ['settings', 'gear', 'Ще']];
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
        var it = x.it;
        return '<li><p class="it-d">' + esc(it.d) + '</p><p class="it-m">' + (it.q != null ? '<b>' + esc(F.fmtQty(it.q)) + ' ' + esc(it.u) + '</b>' : '') +
          '<span>' + esc(it.c) + (it.cd ? ' ' + esc(it.cd) : '') + '</span></p>' +
          (x.cats.length ? '<p class="it-c">' + x.cats.map(function (c) { return '<span class="tag">' + esc(F.CAT_BY[c].name) + '</span>'; }).join('') + '</p>' : '') + '</li>';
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

  // ---------- Адміністратор ----------
  // Технічне (адреса скрипта, стан скрипта, вивантаження й ключ) бачить лише адміністратор (AUTH_ADMINS у скрипті).
  // Якщо скрипт не захищено входом, адміністраторів немає — тоді технічне видно, як раніше.
  function isAdm() { return !F.authState().need || !!F.S.admin; }
  function admCheck() {
    if (!F.S.url || !F.authState().need) return;
    fetch(F.normUrl(F.S.url) + '?action=team' + F.authQ(), { redirect: 'follow', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || j.app !== 'medtender' || !j.ok) return;
      var a = !!j.admin; if (a !== !!F.S.admin) { F.S.admin = a; F.save(); if (ui.tab === 'settings') render(); }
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
      case 'close': ui.sheet = null; renderSheet(); break;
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
    var vs = ev.target.closest('[data-vsort]');
    if (vs) { var cv = ui.views[ui.views.length - 1]; if (cv) { cv.sort = vs.value; ui.shown = STEP; render(); } return; }
    var el = ev.target.closest('[data-change]'); if (!el) return;
    var k = el.getAttribute('data-change'), p = {}; p[k] = el.value; F.setF(p); rerenderList();
  });
  var qT = null;
  document.addEventListener('input', function (ev) {
    var el = ev.target.closest('[data-input="q"]'); if (!el) return;
    clearTimeout(qT);
    qT = setTimeout(function () {
      F.setF({ q: el.value }); ui.shown = STEP;
      var pos = el.selectionStart; ui.keepSearch = true;
      try { render(); } finally { ui.keepSearch = false; }
      var q = document.getElementById('q'); if (q && document.activeElement !== q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch (e) { /* ignore */ } }
    }, 250);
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
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && ui.sheet) { ui.sheet = null; renderSheet(); } });
  window.addEventListener('popstate', function () { if (ui.sheet) { ui.sheet = null; renderSheet(); } });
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

  // Посилання від адміністратора: …#s=<адреса скрипта> — адреса підставляється сама
  var ADMF = /^#admin$/.test(location.hash);   // ручне введення адреси скрипта — лише для адміністратора: …/#admin
  var INV = ''; try { var hm = /[#&]s=([^&]+)/.exec(location.hash); if (hm) INV = decodeURIComponent(hm[1]); } catch (e) { INV = ''; }
  if (location.hash && /[#&]s=/.test(location.hash)) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* не страшно */ }
  F.init().then(function () {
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
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) { window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); }); }
  window.MTUI = { ui: ui, render: render, renderSheet: renderSheet };
})();
