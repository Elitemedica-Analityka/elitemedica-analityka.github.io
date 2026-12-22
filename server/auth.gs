/**
 * TenderBase · вхід через Google (захист даних скрипта).
 *
 * Що робить: віддає тендери, групи й усе інше ЛИШЕ тим, хто увійшов на сайті через Google
 * і чия пошта є у списку дозволених. Решта отримує відмову без жодних даних.
 *
 * Як підключити (один раз):
 *  1. У редакторі Apps Script: «Файли» → «+» → «Скрипт», назва auth. Вставте сюди весь цей файл.
 *  2. У головному файлі (medtender.gs) перейменуйте
 *        function doGet(e)   →  function doGetMain_(e)
 *        function doPost(e)  →  function doPostMain_(e)      (якщо doPost там є)
 *     Більше нічого в ньому не міняйте.
 *  3. «Налаштування проєкту» (шестерня) → «Властивості скрипта» → додайте дві властивості:
 *        AUTH_CLIENT_ID   ідентифікатор клієнта з Google Cloud (…apps.googleusercontent.com)
 *        AUTH_EMAILS      дозволені пошти через кому, напр.: ivan@gmail.com, olena@firma.ua
 *                         Можна дозволити весь домен: @firma.ua
 *  4. «Розгорнути» → «Керувати розгортаннями» → олівець → «Нова версія» → «Розгорнути».
 *     Адреса /exec лишається та сама, доступ — «Усі» (перевіряє цей код, а не Google).
 *
 * Список пошт можна міняти будь-коли у «Властивостях скрипта» — нова версія розгортання для цього не потрібна,
 * зміна діє за хвилину. Щоб тимчасово вимкнути захист, видаліть властивість AUTH_CLIENT_ID.
 *
 * Вхід раз на місяць: після входу через Google скрипт видає сайту пропуск на AUTH_DAYS днів (за замовчуванням 30),
 * підписаний секретом AUTH_SECRET (створюється сам у «Властивостях скрипта», нікому його не показуйте).
 * Пошта з пропуску щоразу звіряється зі списком AUTH_EMAILS: прибрана пошта втрачає доступ одразу.
 * Щоб змусити всіх увійти заново, видаліть властивість AUTH_SECRET.
 *
 * Менеджери клінік: аркуш «Менеджери» (ПІБ | Пошта) — список, з якого на сайті вибирають відповідального;
 * Інші співробітники: аркуш «Співробітники» (ПІБ | Пошта | Посада) — ім'я й посада у вкладці «Адмін» (за клініками їх не закріплюють).
 * аркуш «Закріплення клінік» — хто за яким замовником закріплений (заповнює сайт, можна правити й вручну).
 * Обидва аркуші створюються самі при першому зверненні сайту.
 *
 * Прибрані й додані товари: аркуші «Прибрані товари» і «Додані товари» — позиції, які співробітники в додатку на телефоні
 * прибрали з категорії або додали в категорію (з причиною, коментарем, хто й коли). Позиція з такою самою назвою
 * прибирається з категорії / додається в неї в усіх тендерах і для всіх. Скасувати може той, хто це зробив, або адміністратор
 * (у додатку чи просто видаливши рядок). Аркуші створюються самі.
 *
 * Адміністратор: властивість AUTH_ADMINS — пошти адміністраторів через кому (вони мають бути й в AUTH_EMAILS).
 * Адміністратор бачить на сайті вкладку «Адмін»: хто й коли заходив, з якого пристрою, хто намагався увійти без доступу,
 * і може сам надавати або прибирати доступ (сайт змінює AUTH_EMAILS). Відвідування пишуться в аркуші
 * «Користувачі сайту» (підсумок по кожній пошті) і «Журнал відвідувань» (останні ~5000 подій); вони створюються самі.
 *
 * План (вкладка «План» на сайті): звіт продажів з окремої Google-таблиці — ієрархія Регіон → Бренд → Контрагент → Номенклатура
 * і сума в другому стовпці; кожен аркуш — окремий рік (назва аркуша = назва року). Сайт отримує лише регіон, бренд,
 * кінцевого споживача (контрагента) й суму; номенклатура й решта до сайту не потрапляють.
 *   PLAN_SHEET_ID  ідентифікатор таблиці (частина посилання між /d/ і /edit)
 *   PROJ_SHEET_ID  таблиця тендерних проєктів (вкладка «Проєкти» — адміністратори; у «Моє» — керівник відділу,
 *                  тендерний відділ і менеджери: кожен менеджер отримує лише свої рядки)
 *   PM_SHEET_ID    таблиця Прозоро-маркету (вкладка «Прозоро-маркет»; потрібен також файл pmarket.gs — інструкція в ньому)
 *   PLAN_EMAILS    хто, крім адміністраторів, бачить План (пошти через кому; порожньо — лише адміністратори).
 *                  Зручніше вмикати на сайті: вкладка «Адмін» → стовпець «План».
 *
 * Кабінети у «Моє»: роль за аркушем «Співробітники» (посада «керівник відділу» / «тендерний відділ») і «Менеджери».
 * Аркуші «Нотатки клієнтів», «План роботи» і «Виконання плану» створюються самі. «Виконання плану» заповнюєте ви
 * (Пошта менеджера | Місяць РРРР-ММ | План | Факт); поки він порожній, сайт показує демо-дані.
 */

function doGet(e) {
  var p = (e && e.parameter) || {}, t0 = Date.now();
  console.log('doGet: ' + (p.action || 'тендери') + (p.cl ? ' · ' + p.cl : ''));   // видно в «Виконаннях» Apps Script: клацніть рядок
  var who = authCheck_(p.idt);
  if (!who.ok) { if (who.error === 'AUTH_DENIED') logVisit_(who.email, 'відмова', p.cl); return authOut_(who); }
  if (who.email) logVisit_(who.email, p.action === 'login' && who.google ? 'вхід' : 'візит', p.cl);
  if (p.action === 'login') return authLogin_(who, p.idt);
  if (p.action === 'team') return authJson_(teamGet_(who));
  if (p.action === 'users') return authJson_(adminUsers_(who));
  if (p.action === 'access') return authJson_(adminAccess_(who, p));
  if (p.action === 'plan') return authJson_(planGet_(who));
  if (p.action === 'planAccess') return authJson_(planAccess_(who, p));
  if (p.action === 'projects') return authJson_(projGet_(who));
  if (p.action === 'cab') return authJson_(cabGet_(who));
  if (p.action === 'cabSave') return authJson_(cabSave_(who, p));
  if (p.action === 'pmarket' || p.action === 'pmFind' || p.action === 'pmScan') {   // вкладка «Прозоро-маркет»: файл pmarket.gs
    if (typeof pmGet_ !== 'function') return authJson_({ ok: false, app: 'medtender', error: 'PM_NO_FILE', message: 'У проєкті Apps Script немає файлу pmarket (pmarket.gs).' });
    return authJson_(p.action === 'pmFind' ? pmFind_(who, p.q) : p.action === 'pmScan' ? pmScanNow_(who) : pmGet_(who));
  }
  if (p.action === 'rmSave') {   // прибрати позицію з категорії / повернути
    var rs = rmSave_(who, p);
    console.log('rmSave ' + (p.op || '') + (p.kind ? ' ' + p.kind : '') + ' ' + (p.cat || '') + ': ' + (rs.error ? rs.error + ' ' + (rs.message || '') : 'записано') + ' · ' + (Date.now() - t0) + ' мс');
    return authJson_(rs);
  }
  if (p.action === 'saveTeam') return authJson_(teamSave_(who, p));   // через GET: POST може загубити вміст при кількох акаунтах Google
  return doGetMain_(e);
}

// Обмін входу Google (діє 1 годину) на пропуск сайту (AUTH_DAYS днів)
function authLogin_(who, idt) {
  var o = { ok: true, app: 'medtender', action: 'login' };
  if (who.open) { o.open = true; return authJson_(o); }
  o.email = who.email;
  if (who.google) { var s = authIssue_(who.email); o.sess = s.sess; o.exp = s.exp; }
  else { o.sess = idt; o.exp = who.exp; }                           // уже пропуск: віддаємо той самий
  return authJson_(o);
}

function doPost(e) {
  var idt = '', body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}') || {}; idt = body.idt || ''; } catch (err) { /* не JSON */ }
  if (!idt && e && e.parameter && e.parameter.idt) idt = e.parameter.idt;   // запасний шлях: пропуск в адресі
  var who = authCheck_(idt);
  if (!who.ok) return authOut_(who);
  if (body.action === 'saveTeam') return authJson_(teamSave_(who, body));
  if (typeof doPostMain_ !== 'function') return authOut_({ error: 'NO_POST', message: 'У скрипті немає doPost.' });
  return doPostMain_(e);
}

function authCfg_() {
  var pr = PropertiesService.getScriptProperties();
  var list = String(pr.getProperty('AUTH_EMAILS') || '').toLowerCase().split(/[\s,;]+/).filter(String);
  var days = Number(pr.getProperty('AUTH_DAYS')) || 30;
  return { cid: String(pr.getProperty('AUTH_CLIENT_ID') || '').trim(), list: list, days: Math.max(1, Math.min(days, 366)) };
}

// ---------- пропуск сайту: s1.<пошта>.<до (сек)>.<підпис> ----------
function authB64_(x) { return Utilities.base64EncodeWebSafe(x).replace(/=+$/, ''); }
function authSecret_(create) {
  var pr = PropertiesService.getScriptProperties();
  var k = pr.getProperty('AUTH_SECRET');
  if (k || !create) return k || '';
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    k = pr.getProperty('AUTH_SECRET');
    if (!k) { k = Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid(); pr.setProperty('AUTH_SECRET', k); }
    return k;
  } finally { lock.releaseLock(); }
}
function authSign_(body, key) { return authB64_(Utilities.computeHmacSha256Signature(body, key)); }
function authIssue_(email) {
  var exp = Math.floor(Date.now() / 1000) + authCfg_().days * 86400;
  var body = 's1.' + authB64_(Utilities.newBlob(email).getBytes()) + '.' + exp;
  return { sess: body + '.' + authSign_(body, authSecret_(true)), exp: exp };
}
function authSess_(t) {
  var p = String(t).split('.');
  if (p.length !== 4) return null;
  var key = authSecret_(false); if (!key) return null;
  var want = authSign_(p[0] + '.' + p[1] + '.' + p[2], key), got = p[3], diff = want.length === got.length ? 0 : 1;
  for (var i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ (got.charCodeAt(i) || 0);
  if (diff) return null;
  var b = p[1] + '==='.slice((p[1].length + 3) % 4);
  return { email: Utilities.newBlob(Utilities.base64DecodeWebSafe(b)).getDataAsString().toLowerCase(), exp: Number(p[2]) || 0 };
}

function authAllowed_(email, list) {
  email = String(email || '').toLowerCase();
  for (var i = 0; i < list.length; i++) {
    var x = list[i];
    if (x === email) return true;
    if (x.charAt(0) === '@' && email.slice(-x.length) === x) return true;
  }
  return false;
}

// Перевіряє токен Google: підпис і строк (через сервіс Google), для кого виданий (CLIENT_ID), чи підтверджена пошта
function authCheck_(idt) {
  var cfg = authCfg_();
  if (!cfg.cid) return { ok: true, open: true };                       // захист вимкнено
  if (!idt) return { error: 'AUTH_REQUIRED', cid: cfg.cid, message: 'Потрібно увійти через Google.' };
  if (/^s1\./.test(idt)) {                                            // пропуск сайту
    var ss = authSess_(idt);
    if (!ss) return { error: 'AUTH_REQUIRED', cid: cfg.cid, message: 'Пропуск недійсний, увійдіть ще раз.' };
    if (ss.exp * 1000 < Date.now()) return { error: 'AUTH_REQUIRED', cid: cfg.cid, message: 'Минув місяць від входу, увійдіть ще раз.' };
    if (!authAllowed_(ss.email, cfg.list)) return { error: 'AUTH_DENIED', cid: cfg.cid, email: ss.email, message: 'Пошта ' + ss.email + ' не має доступу.' };
    return { ok: true, email: ss.email, exp: ss.exp };
  }
  var cache = CacheService.getScriptCache();
  var ck = 'idt_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, idt)).slice(0, 43);
  var email = cache.get(ck);
  if (!email) {
    var r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idt), { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return { error: 'AUTH_REQUIRED', cid: cfg.cid, message: 'Вхід застарів, увійдіть ще раз.' };
    var t = JSON.parse(r.getContentText());
    var exp = Number(t.exp || 0) * 1000;
    if (t.aud !== cfg.cid) return { error: 'AUTH_INVALID', cid: cfg.cid, message: 'Токен виданий для іншого CLIENT_ID.' };
    if (!/^(https:\/\/)?accounts\.google\.com$/.test(t.iss || '')) return { error: 'AUTH_INVALID', cid: cfg.cid, message: 'Токен видав не Google.' };
    if (String(t.email_verified) !== 'true') return { error: 'AUTH_INVALID', cid: cfg.cid, message: 'Пошта акаунта не підтверджена.' };
    if (exp < Date.now()) return { error: 'AUTH_REQUIRED', cid: cfg.cid, message: 'Вхід застарів, увійдіть ще раз.' };
    email = String(t.email || '').toLowerCase();
    var ttl = Math.floor((exp - Date.now()) / 1000);
    if (ttl > 5) cache.put(ck, email, Math.min(ttl, 3600));
  }
  // список перевіряємо щоразу: вилучена пошта втрачає доступ одразу
  if (!authAllowed_(email, cfg.list)) return { error: 'AUTH_DENIED', cid: cfg.cid, email: email, message: 'Пошта ' + email + ' не має доступу.' };
  return { ok: true, email: email, google: true };
}

function authOut_(who) {
  var o = { ok: false, app: 'medtender', error: who.error, message: who.message || '' };
  if (who.cid) o.auth = { clientId: who.cid };
  if (who.email) o.email = who.email;
  return authJson_(o);
}
function authJson_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }


// ---------------------------------------------------------------------------
// Менеджери клінік (замовників): хто відповідальний за кого. Спільне для всіх співробітників.
// ---------------------------------------------------------------------------
var TEAM_M = 'Менеджери', TEAM_M_H = ['ПІБ', 'Пошта'];
var TEAM_A = 'Закріплення клінік', TEAM_A_H = ['ЄДРПОУ замовника', 'Замовник', 'Менеджер (пошта)', 'Менеджер', 'Змінено', 'Ким змінено'];
// Співробітники, які не закріплюються за клініками (керівник, бренд-менеджери, тендерний відділ): ім'я й посада для вкладки «Адмін»
var TEAM_S = 'Співробітники', TEAM_S_H = ['ПІБ', 'Пошта', 'Посада'];

// Аркуш з заголовком. Стійко до одночасних запитів: якщо аркуш щойно створив інший запит — беремо його;
// якщо аркуш є, але порожній (заголовок не встиг записатися) — дописуємо заголовок.
function teamSheet_(name, head) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(name);
  if (!sh) {
    try { sh = ss.insertSheet(name); }
    catch (err) { SpreadsheetApp.flush(); sh = ss.getSheetByName(name); if (!sh) throw err; }
  }
  if (sh.getLastRow() === 0) { sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}
// Текст із запиту в клітинку — завжди як текст: рядок, що починається з = + - @, таблиця інакше виконала б як формулу
function cellText_(v) { v = String(v == null ? '' : v); return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }
function teamRows_(sh, n) { var last = sh.getLastRow(); return last < 2 ? [] : sh.getRange(2, 1, last - 1, n).getValues(); }
// Ключ замовника на сайті: «e:<ЄДРПОУ>» (або «n:<назва>», якщо коду немає). У таблиці — просто код, щоб було зручно читати.
function teamKeyOut_(k) { return /^e:\d+$/.test(k) ? k.slice(2) : k; }
function teamKeyIn_(v) { v = String(v).trim(); return /^\d+$/.test(v) ? 'e:' + v : v; }
function teamManagers_() {
  return teamRows_(teamSheet_(TEAM_M, TEAM_M_H), 2).map(function (r) { return { name: String(r[0]).trim(), email: String(r[1]).trim().toLowerCase() }; })
    .filter(function (m) { return m.email && m.name; });
}
function teamStaff_() {
  return teamRows_(teamSheet_(TEAM_S, TEAM_S_H), 3).map(function (r) { return { name: String(r[0]).trim(), email: String(r[1]).trim().toLowerCase(), role: String(r[2] || '').trim() }; })
    .filter(function (m) { return m.email; });
}
function teamGet_(who) {
  var assign = {};
  teamRows_(teamSheet_(TEAM_A, TEAM_A_H), 6).forEach(function (r) {
    var k = teamKeyIn_(r[0]), m = String(r[2]).trim().toLowerCase();
    if (k && m) assign[k] = { m: m, n: String(r[1]), at: r[4] instanceof Date ? r[4].getTime() : 0, by: String(r[5] || '') };
  });
  var o = { ok: true, app: 'medtender', action: 'team', managers: teamManagers_(), assign: assign, me: who && who.email || '', admin: authIsAdmin_(who && who.email), role: staffRole_(who && who.email), plan: planCan_(who), rm: rmListSafe_() };
  // хто увійшов: ПІБ і посада для кабінету; співробітники — щоб у задачах і нотатках показувати імена
  var me = staffMe_(who && who.email); if (me.name) { o.name = me.name; o.pos = me.pos; }
  if (o.role) o.staff = teamStaff_().map(function (m) { return { name: m.name, email: m.email, pos: m.role }; });
  return o;
}
function staffMe_(email) {
  email = String(email || '').toLowerCase(); if (!email) return {};
  var st = teamStaff_().filter(function (m) { return m.email === email; })[0]; if (st && st.name) return { name: st.name, pos: st.role };
  var mg = teamManagers_().filter(function (m) { return m.email === email; })[0]; if (mg && mg.name) return { name: mg.name, pos: 'менеджер' };
  return {};
}
// body: { org: ключ замовника, name: назва, m: пошта менеджера або '' (зняти) }
function teamSave_(who, body) {
  var k = String(body.org || '').slice(0, 220), m = String(body.m || '').trim().toLowerCase();
  if (!/^(e:\d{5,12}|n:.+)$/.test(k)) return { ok: false, app: 'medtender', error: 'BAD_ORG', message: 'Невідомий замовник.' };
  var ms = teamManagers_(), man = ms.filter(function (x) { return x.email === m; })[0];
  if (m && !man) return { ok: false, app: 'medtender', error: 'BAD_MANAGER', message: 'Такого менеджера немає в аркуші «' + TEAM_M + '».' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, app: 'medtender', error: 'BUSY', message: 'Скрипт зайнятий, спробуйте за хвилину.' };
  try {
    var sh = teamSheet_(TEAM_A, TEAM_A_H), rows = teamRows_(sh, 1), at = -1, kv = teamKeyOut_(k);
    for (var i = 0; i < rows.length; i++) if (teamKeyIn_(rows[i][0]) === k) { at = i + 2; break; }
    if (!m) { if (at > 0) sh.deleteRow(at); }
    else {
      var row = [kv, cellText_(String(body.name || '').slice(0, 300)), m, cellText_(man.name), new Date(), who && who.email || ''];
      var r = at > 0 ? at : sh.getLastRow() + 1;
      sh.getRange(r, 1).setNumberFormat('@');                       // код як текст: нулі на початку не губляться
      sh.getRange(r, 1, 1, 6).setValues([row]);
    }
  } finally { lock.releaseLock(); }
  return teamGet_(who);
}


// ---------------------------------------------------------------------------
// Адміністратор: хто користується сайтом, керування доступом
// ---------------------------------------------------------------------------
var LOG_U = 'Користувачі сайту', LOG_U_H = ['Пошта', 'Перший вхід', 'Останній візит', 'Візитів', 'Пристрій', 'Спроб без доступу'];
var LOG_J = 'Журнал відвідувань', LOG_J_H = ['Час', 'Пошта', 'Подія', 'Пристрій'];
var LOG_GAP = 30 * 60;      // секунд: звернення частіше, ніж раз на 30 хв, — той самий візит
var LOG_MAX = 5000;         // скільки подій тримати в журналі

function authAdmins_() {
  return String(PropertiesService.getScriptProperties().getProperty('AUTH_ADMINS') || '').toLowerCase().split(/[\s,;]+/).filter(String);
}
function authIsAdmin_(email) { return !!email && authAllowed_(email, authAdmins_()); }
function logDev_(cl) { return cl === 'pc' ? 'комп’ютер' : cl === 'mob' ? 'телефон' : ''; }

// Записати відвідування. Ніколи не заважає основному запиту: помилки й зайнятість просто пропускаються.
function logVisit_(email, ev, cl) {
  try {
    email = String(email || '').toLowerCase(); if (!email) return;
    var cache = CacheService.getScriptCache(), ck = 'lv_' + (ev === 'відмова' ? 'd' : 'v') + '_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, email)).slice(0, 40);
    if (ev !== 'вхід' && cache.get(ck)) return;
    cache.put(ck, '1', LOG_GAP);
    var lock = LockService.getScriptLock(); if (!lock.tryLock(3000)) return;
    try {
      var now = new Date(), dev = logDev_(cl);
      var su = teamSheet_(LOG_U, LOG_U_H), rows = teamRows_(su, 6), at = -1;
      for (var i = 0; i < rows.length; i++) if (String(rows[i][0]).toLowerCase() === email) { at = i; break; }
      var r = at >= 0 ? rows[at] : [email, now, '', 0, '', 0];
      if (ev === 'відмова') r[5] = (Number(r[5]) || 0) + 1;
      else { r[2] = now; r[3] = (Number(r[3]) || 0) + 1; if (dev) r[4] = dev; }
      su.getRange(at >= 0 ? at + 2 : su.getLastRow() + 1, 1, 1, 6).setValues([r]);
      var sj = teamSheet_(LOG_J, LOG_J_H);
      sj.appendRow([now, email, ev, dev]);
      var n = sj.getLastRow() - 1;
      if (n > LOG_MAX + 500) sj.deleteRows(2, n - LOG_MAX);
    } finally { lock.releaseLock(); }
  } catch (err) { /* журнал не обов’язковий */ }
}

function adminNo_() { return { ok: false, app: 'medtender', error: 'NOT_ADMIN', message: 'Ця дія доступна лише адміністратору.' }; }
function adminMs_(v) { return v instanceof Date ? v.getTime() : 0; }

function adminUsers_(who) {
  if (!authIsAdmin_(who && who.email)) return adminNo_();
  var cfg = authCfg_(), admins = authAdmins_(), plist = planList_(), names = {};
  teamManagers_().forEach(function (m) { names[m.email] = m.name; });
  var roles = {};
  teamStaff_().forEach(function (m) { if (m.name) names[m.email] = m.name; if (m.role) roles[m.email] = m.role; });
  var seen = {}, users = [];
  teamRows_(teamSheet_(LOG_U, LOG_U_H), 6).forEach(function (r) {
    var e = String(r[0]).toLowerCase(); if (!e || seen[e]) return; seen[e] = 1;
    users.push({ email: e, first: adminMs_(r[1]), last: adminMs_(r[2]), visits: Number(r[3]) || 0, dev: String(r[4] || ''), denied: Number(r[5]) || 0 });
  });
  cfg.list.forEach(function (e) { if (e.charAt(0) !== '@' && !seen[e]) { seen[e] = 1; users.push({ email: e, first: 0, last: 0, visits: 0, dev: '', denied: 0 }); } });
  users.forEach(function (u) {
    u.name = names[u.email] || ''; u.role = roles[u.email] || ''; u.admin = authAllowed_(u.email, admins); u.allowed = authAllowed_(u.email, cfg.list);
    u.exact = cfg.list.indexOf(u.email) >= 0;
    u.plan = u.admin || authAllowed_(u.email, plist);                 // бачить вкладку «План»                  // доступ саме за цією поштою (а не за доменом)
  });
  var sj = teamSheet_(LOG_J, LOG_J_H), last = sj.getLastRow(), from = Math.max(2, last - 799), journal = [];
  if (last >= 2) sj.getRange(from, 1, last - from + 1, 4).getValues().forEach(function (r) {
    journal.push({ at: adminMs_(r[0]), email: String(r[1]).toLowerCase(), ev: String(r[2]), dev: String(r[3] || '') });
  });
  journal.reverse();
  return { ok: true, app: 'medtender', action: 'users', users: users, journal: journal, domains: cfg.list.filter(function (e) { return e.charAt(0) === '@'; }), me: who.email, open: !cfg.cid };
}

// p: { email: пошта або @домен, on: '1' — надати доступ, '0' — прибрати }
function adminAccess_(who, p) {
  if (!authIsAdmin_(who && who.email)) return adminNo_();
  var e = String(p.email || '').trim().toLowerCase(), on = String(p.on) === '1';
  if (!/^([a-z0-9._%+-]+)?@[a-z0-9.-]+\.[a-z]{2,}$/.test(e)) return { ok: false, app: 'medtender', error: 'BAD_EMAIL', message: 'Схоже, це не пошта: ' + e };
  if (!on && authAllowed_(e, authAdmins_())) return { ok: false, app: 'medtender', error: 'IS_ADMIN', message: 'Це адміністратор. Спершу приберіть пошту з властивості AUTH_ADMINS у скрипті.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, app: 'medtender', error: 'BUSY', message: 'Скрипт зайнятий, спробуйте за хвилину.' };
  try {
    var pr = PropertiesService.getScriptProperties();
    var list = String(pr.getProperty('AUTH_EMAILS') || '').split(/[\s,;]+/).filter(String);
    var has = list.some(function (x) { return x.toLowerCase() === e; });
    if (on && !has) list.push(e);
    if (!on) list = list.filter(function (x) { return x.toLowerCase() !== e; });
    pr.setProperty('AUTH_EMAILS', list.join(', '));
  } finally { lock.releaseLock(); }
  return adminUsers_(who);
}


// ---------------------------------------------------------------------------
// План: звіт продажів з окремої таблиці (властивість PLAN_SHEET_ID). Бачать адміністратори й пошти з PLAN_EMAILS.
// ---------------------------------------------------------------------------
function planCan_(who) {
  var e = who && who.email; if (!e) return false;               // без входу через Google План не віддаємо ніколи
  if (authIsAdmin_(e)) return true;
  return authAllowed_(e, planList_());
}
function planList_() { return String(PropertiesService.getScriptProperties().getProperty('PLAN_EMAILS') || '').toLowerCase().split(/[\s,;]+/).filter(String); }
// Адміністратор вмикає або вимикає План для пошти (сайт, вкладка «Адмін»; змінює PLAN_EMAILS)
function planAccess_(who, p) {
  if (!authIsAdmin_(who && who.email)) return adminNo_();
  var e = String(p.email || '').trim().toLowerCase(), on = String(p.on) === '1';
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(e)) return { ok: false, app: 'medtender', error: 'BAD_EMAIL', message: 'Схоже, це не пошта: ' + e };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, app: 'medtender', error: 'BUSY', message: 'Скрипт зайнятий, спробуйте за хвилину.' };
  try {
    var list = planList_().filter(function (x) { return x !== e; });
    if (on) list.push(e);
    PropertiesService.getScriptProperties().setProperty('PLAN_EMAILS', list.join(', '));
  } finally { lock.releaseLock(); }
  return adminUsers_(who);
}
// Сума з клітинки: число або текст «2 354 529,75» → копійки (ціле), інакше null
function planNum_(v) {
  if (typeof v === 'number') return Math.round(v * 100);
  v = String(v == null ? '' : v).replace(/[\s\u00a0]/g, '').replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(v) ? Math.round(parseFloat(v) * 100) : null;
}
// Ієрархію розпізнаємо за сумами: сума рядка дорівнює сумі рядків рівнем нижче (так 1С будує звіт)
function planParse_(rows) {
  var i = 0;
  while (i < rows.length && planNum_(rows[i][1]) === null) i++;   // шапка звіту
  function take(level, target) {
    var acc = 0, nodes = [];
    while (i < rows.length) {
      var name = String(rows[i][0] == null ? '' : rows[i][0]).trim(), v = planNum_(rows[i][1]);
      i++;
      if (v === null) continue;
      var node = { n: name, v: v };
      if (level < 2) node.c = take(level + 1, v);
      else if (level === 2) take(3, v);                          // номенклатуру пропускаємо
      if (level < 3) nodes.push(node);
      acc += v;
      if (target !== undefined && acc === target) break;
    }
    return nodes;
  }
  return take(0);
}
function planGet_(who) {
  if (!planCan_(who)) return { ok: false, app: 'medtender', error: 'PLAN_DENIED', message: 'План бачать лише адміністратори й люди зі списку PLAN_EMAILS у скрипті.' };
  var id = String(PropertiesService.getScriptProperties().getProperty('PLAN_SHEET_ID') || '').trim();
  if (!id) return { ok: false, app: 'medtender', error: 'PLAN_NO_SHEET', message: 'У скрипті не вказано таблицю Плану (властивість PLAN_SHEET_ID).' };
  var ss; try { ss = SpreadsheetApp.openById(id); } catch (err) { return { ok: false, app: 'medtender', error: 'PLAN_OPEN', message: 'Скрипт не відкрив таблицю Плану: перевірте PLAN_SHEET_ID і що таблиця доступна власнику скрипта.' }; }
  var years = [];
  ss.getSheets().forEach(function (sh) {
    var last = sh.getLastRow(); if (last < 2 || sh.getLastColumn() < 2) return;
    var rows = sh.getRange(1, 1, last, 2).getValues(), recs = [];
    planParse_(rows).forEach(function (r) {
      if (/^(разом|итого|всього|усього|total)$/i.test(r.n)) return;
      (r.c || []).forEach(function (b) { (b.c || []).forEach(function (c) { recs.push([r.n, b.n, c.n, c.v / 100]); }); });
    });
    if (recs.length) years.push({ name: sh.getName(), rows: recs });
  });
  return { ok: true, app: 'medtender', action: 'plan', years: years, at: Date.now() };
}


// ---------------------------------------------------------------------------
// Проєкти: таблиця тендерних проєктів (властивість PROJ_SHEET_ID). Бачать лише адміністратори.
// Беремо аркуші «Проекти прямі» і «Проекти партнерські» (без копій і архівів) — як текст, як його видно в таблиці.
// ---------------------------------------------------------------------------
function projGet_(who) {
  var role = staffRole_(who && who.email);
  if (!role) return { ok: false, app: 'medtender', error: 'PROJ_DENIED', message: 'Проєкти бачать адміністратори, керівник відділу, тендерний відділ і менеджери (свої).' };
  var sur = role === 'manager' ? staffSurname_(who.email) : '';    // менеджер отримує лише рядки, де він у стовпці «Менеджер»
  if (role === 'manager' && !sur) return { ok: true, app: 'medtender', action: 'projects', sheets: [], mine: true, at: Date.now() };
  var id = String(PropertiesService.getScriptProperties().getProperty('PROJ_SHEET_ID') || '').trim();
  if (!id) return { ok: false, app: 'medtender', error: 'PROJ_NO_SHEET', message: 'У скрипті не вказано таблицю проєктів (властивість PROJ_SHEET_ID).' };
  var ss; try { ss = SpreadsheetApp.openById(id); } catch (err) { return { ok: false, app: 'medtender', error: 'PROJ_OPEN', message: 'Скрипт не відкрив таблицю проєктів: перевірте PROJ_SHEET_ID і що таблиця доступна власнику скрипта.' }; }
  var out = [];
  ss.getSheets().forEach(function (sh) {
    var n = sh.getName(), kind = /^проекти\s+прям/i.test(n) ? 'direct' : /^проекти\s+партнер/i.test(n) ? 'partner' : '';
    if (!kind) return;
    var last = sh.getLastRow(), lc = sh.getLastColumn(); if (last < 2 || lc < 2) return;
    var v = sh.getRange(1, 1, last, lc).getDisplayValues();
    var rows = v.slice(1).filter(function (r) { return String(r[0] || '').trim() && r.some(function (c, i) { return i > 0 && String(c).trim(); }); });
    if (sur) {
      var mc = -1; v[0].forEach(function (h, i) { if (mc < 0 && /менеджер$/i.test(String(h || '').replace(/\s+/g, ' ').trim())) mc = i; });
      rows = mc < 0 ? [] : rows.filter(function (r) { return String(r[mc] || '').toLowerCase().indexOf(sur) >= 0; });
    }
    out.push({ kind: kind, name: n, head: v[0], rows: rows });
  });
  return { ok: true, app: 'medtender', action: 'projects', sheets: out, mine: !!sur, at: Date.now() };
}


// ---------------------------------------------------------------------------
// Кабінети у вкладці «Моє»: ролі, нотатки під клієнта, план роботи, виконання плану.
// Роль: адміністратор (AUTH_ADMINS) → 'admin'; аркуш «Співробітники», посада з «керівник» → 'head',
// посада з «тендер» → 'tender'; пошта в аркуші «Менеджери» → 'manager'; інакше роль порожня.
// Нотатки й задачі бачать автор (і той, для кого задача), керівник відділу й адміністратор.
// ---------------------------------------------------------------------------
var CAB_N = 'Нотатки клієнтів', CAB_N_H = ['ID', 'Ключ клієнта', 'Клієнт', 'Нотатка', 'Автор', 'Створено', 'Змінено'];
var CAB_T = 'План роботи', CAB_T_H = ['ID', 'Дата', 'Період', 'Задача', 'Ключ клієнта', 'Клієнт', 'Виконано', 'Для (пошта)', 'Автор', 'Створено'];
var CAB_P = 'Виконання плану', CAB_P_H = ['Пошта менеджера', 'Місяць (РРРР-ММ)', 'План, грн', 'Факт, грн'];
var CAB_MAX = 1000;   // символів у нотатці чи задачі

function staffRole_(email) {
  email = String(email || '').toLowerCase(); if (!email) return '';
  if (authIsAdmin_(email)) return 'admin';
  var st = teamStaff_().filter(function (m) { return m.email === email; })[0];
  if (st && /керівник/i.test(st.role)) return 'head';
  if (st && /тендер/i.test(st.role)) return 'tender';
  if (teamManagers_().some(function (m) { return m.email === email; })) return 'manager';
  return '';
}
// Прізвище менеджера (перше слово ПІБ) — так він записаний у таблиці проєктів
function staffSurname_(email) {
  var m = teamManagers_().filter(function (x) { return x.email === String(email || '').toLowerCase(); })[0];
  var s = m ? String(m.name).trim().split(/\s+/)[0].toLowerCase() : '';
  return s.length > 2 ? s : '';
}
function cabIsDate_(v) { return Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime()); }
function cabMs_(v) { return cabIsDate_(v) ? v.getTime() : (v ? Date.parse(v) || 0 : 0); }
function cabDay_(v) {
  if (cabIsDate_(v)) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || '')); return m ? m[0] : '';
}
function cabMonth_(v) {
  if (cabIsDate_(v)) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM');
  v = String(v || '').trim(); var m = /^(\d{4})[-.\/](\d{1,2})/.exec(v) || /^(\d{1,2})[-.\/](\d{4})$/.exec(v);
  if (!m) return '';
  return m[1].length === 4 ? m[1] + '-' + ('0' + m[2]).slice(-2) : m[2] + '-' + ('0' + m[1]).slice(-2);
}
function cabGet_(who) {
  var e = String(who && who.email || '').toLowerCase(), role = staffRole_(e);
  if (!role) return { ok: false, app: 'medtender', error: 'CAB_DENIED', message: 'Кабінет доступний менеджерам, керівнику відділу, тендерному відділу й адміністраторам.' };
  var all = role === 'admin' || role === 'head';
  var notes = teamRows_(teamSheet_(CAB_N, CAB_N_H), 7).map(function (r) {
    return { id: String(r[0]), k: String(r[1]), cl: String(r[2]), t: String(r[3]), by: String(r[4]).toLowerCase(), at: cabMs_(r[5]), up: cabMs_(r[6]) };
  }).filter(function (n) { return n.id && (all || n.by === e); });
  var tasks = teamRows_(teamSheet_(CAB_T, CAB_T_H), 10).map(function (r) {
    return { id: String(r[0]), d: cabDay_(r[1]), per: String(r[2] || 'd'), t: String(r[3]), k: String(r[4]), cl: String(r[5]), done: r[6] === true || /^(так|1|true|✓)$/i.test(String(r[6])), fr: String(r[7] || '').toLowerCase(), by: String(r[8]).toLowerCase(), at: cabMs_(r[9]) };
  }).filter(function (t) { return t.id && (all || t.by === e || t.fr === e); });
  var plan = role === 'tender' ? [] : teamRows_(teamSheet_(CAB_P, CAB_P_H), 4).map(function (r) {
    return { e: String(r[0]).trim().toLowerCase(), m: cabMonth_(r[1]), p: Number(String(r[2]).replace(/[\s\u00a0]/g, '').replace(',', '.')) || 0, f: Number(String(r[3]).replace(/[\s\u00a0]/g, '').replace(',', '.')) || 0 };
  }).filter(function (x) { return x.e && x.m && (all || x.e === e); });
  return { ok: true, app: 'medtender', action: 'cab', role: role, me: e, notes: notes, tasks: tasks, plan: plan, at: Date.now() };
}
// p.kind: note | task; p.op: add | edit | del | done
function cabSave_(who, p) {
  var e = String(who && who.email || '').toLowerCase(), role = staffRole_(e);
  if (!role) return { ok: false, app: 'medtender', error: 'CAB_DENIED', message: 'Кабінет доступний менеджерам, керівнику відділу, тендерному відділу й адміністраторам.' };
  var boss = role === 'admin' || role === 'head', kind = p.kind === 'task' ? 'task' : p.kind === 'note' ? 'note' : '', op = String(p.op || '');
  if (!kind || ['add', 'edit', 'del', 'done'].indexOf(op) < 0) return { ok: false, app: 'medtender', error: 'BAD_REQ', message: 'Невідома дія.' };
  var text = String(p.t || '').trim().slice(0, CAB_MAX);
  if ((op === 'add' || op === 'edit') && !text) return { ok: false, app: 'medtender', error: 'EMPTY', message: 'Порожній текст.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, app: 'medtender', error: 'BUSY', message: 'Скрипт зайнятий, спробуйте за хвилину.' };
  try {
    var sh = kind === 'note' ? teamSheet_(CAB_N, CAB_N_H) : teamSheet_(CAB_T, CAB_T_H), n = kind === 'note' ? 7 : 10, now = new Date();
    var k = String(p.k || '').slice(0, 220), cl = String(p.cn || '').slice(0, 300);   // cn: назва клієнта (cl зайнятий типом пристрою)
    if (op === 'add') {
      var id = Utilities.getUuid().slice(0, 8);
      if (kind === 'note') sh.appendRow([id, cellText_(teamKeyOut_(k)), cellText_(cl), cellText_(text), e, now, now]);
      else {
        var d = cabDay_(p.d) || cabDay_(now), per = /^[dwm]$/.test(p.per) ? p.per : 'd', fr = String(p.fr || '').trim().toLowerCase();
        if (fr && !boss && fr !== e) fr = e;                      // задачу іншому ставлять лише керівник відділу й адміністратор
        sh.appendRow([id, d, per, cellText_(text), cellText_(teamKeyOut_(k)), cellText_(cl), false, fr || e, e, now]);
        sh.getRange(sh.getLastRow(), 2).setNumberFormat('@');      // дата як текст РРРР-ММ-ДД
        sh.getRange(sh.getLastRow(), 2).setValue(d);
      }
    } else {
      var rows = teamRows_(sh, n), at = -1;
      for (var i = 0; i < rows.length; i++) if (String(rows[i][0]) === String(p.id || '')) { at = i; break; }
      if (at < 0) return { ok: false, app: 'medtender', error: 'NOT_FOUND', message: 'Запис не знайдено — можливо, його вже видалили.' };
      var r = rows[at], by = String(r[kind === 'note' ? 4 : 8]).toLowerCase(), fr2 = kind === 'task' ? String(r[7] || '').toLowerCase() : '';
      var can = boss || by === e || (op === 'done' && fr2 === e);
      if (!can) return { ok: false, app: 'medtender', error: 'NOT_YOURS', message: 'Змінювати можна лише свої записи.' };
      var row = at + 2;
      if (op === 'del') sh.deleteRow(row);
      else if (op === 'done') sh.getRange(row, 7).setValue(String(p.done) === '1');
      else if (kind === 'note') { sh.getRange(row, 4).setValue(cellText_(text)); sh.getRange(row, 7).setValue(now); }
      else {
        sh.getRange(row, 4).setValue(cellText_(text));
        if (cabDay_(p.d)) { sh.getRange(row, 2).setNumberFormat('@'); sh.getRange(row, 2).setValue(cabDay_(p.d)); }
        if (/^[dwm]$/.test(p.per)) sh.getRange(row, 3).setValue(p.per);
      }
    }
  } finally { lock.releaseLock(); }
  return cabGet_(who);
}


// ---------------------------------------------------------------------------
// Прибрані й додані товари: позиція (за назвою) не належить до категорії або, навпаки, належить. Спільне для всіх співробітників.
// ---------------------------------------------------------------------------
var RM_S = 'Прибрані товари', RM_H = ['Ключ позиції', 'Позиція', 'Код ДК', 'Категорія', 'Причина', 'Коментар', 'Тендер', 'Замовник', 'Ким прибрано', 'Коли'];
var RA_S = 'Додані товари', RA_H = ['Ключ позиції', 'Позиція', 'Код ДК', 'Категорія', 'Причина', 'Коментар', 'Тендер', 'Замовник', 'Ким додано', 'Коли'];
function rmRead_(name, head, plus) {
  return teamRows_(teamSheet_(name, head), head.length).filter(function (r) { return String(r[0]).trim() && String(r[3]).trim(); }).map(function (r) {
    var o = { k: String(r[0]).trim(), d: String(r[1]), cd: String(r[2]), c: String(r[3]).trim(), r: String(r[4]), n: String(r[5]), tid: String(r[6]), org: String(r[7]), by: String(r[8]).trim().toLowerCase(), at: r[9] instanceof Date ? r[9].getTime() : 0 };
    if (plus) o.plus = 1;
    return o;
  });
}
function rmList_() { return rmRead_(RM_S, RM_H, false).concat(rmRead_(RA_S, RA_H, true)); }
function rmListSafe_() { try { return rmList_(); } catch (e) { return null; } }   // таблиця не відповіла — сайт лишить свій список
function rmFind_(sh, k, c) { var rows = teamRows_(sh, 4); for (var i = 0; i < rows.length; i++) if (String(rows[i][0]).trim() === k && String(rows[i][3]).trim() === c) return i + 2; return -1; }
// p: op ('add' | 'del'), kind ('plus' — додати в категорію; інакше прибрати), k (ключ позиції — відбиток назви), cat (категорія; не «c»: c і sid Google резервує й такого запиту до скрипта не пропускає), d, cd, r (причина), n (коментар), tid, org
function rmSave_(who, p) {
  try { return rmSaveRun_(who, p); }
  catch (e) { return { ok: false, app: 'medtender', error: 'RM_FAIL', message: 'Таблиця не відповіла (' + String(e && e.message || e).slice(0, 160) + '). Спробуйте ще раз за хвилину.' }; }
}
function rmSaveRun_(who, p) {
  var t0 = Date.now(), step = function (t) { console.log('rmSave: ' + t + ' · ' + (Date.now() - t0) + ' мс'); };
  var me = String(who && who.email || '').toLowerCase(), op = p.op === 'del' ? 'del' : 'add', plus = p.kind === 'plus';
  var k = String(p.k || '').replace(/\s+/g, ' ').trim().slice(0, 300), c = String(p.cat || '').trim(), r = String(p.r || '').trim().slice(0, 120), n = String(p.n || '').trim().slice(0, 500);
  if (!k || !/^[a-z]{2,12}$/.test(c)) return { ok: false, app: 'medtender', error: 'RM_BAD', message: 'Невідома позиція чи категорія.' };
  if (op === 'add' && !r) return { ok: false, app: 'medtender', error: 'RM_REASON', message: 'Вкажіть причину.' };
  // Блокування лише для цього користувача: спільне блокування скрипта надовго займає збір тендерів, і запис чекав би його хвилинами
  var lock = LockService.getUserLock();
  step('чекаю блокування');
  if (!lock.tryLock(15000)) return { ok: false, app: 'medtender', error: 'BUSY', message: 'Попередня зміна ще записується, спробуйте за хвилину.' };
  try {
    step('блокування є, відкриваю аркуш');
    var sh = plus ? teamSheet_(RA_S, RA_H) : teamSheet_(RM_S, RM_H), at = rmFind_(sh, k, c);
    step('аркуш відкрито, рядок ' + at);
    if (op === 'del') {
      if (at > 0) {
        var by = String(sh.getRange(at, 9).getValue()).trim().toLowerCase();
        if (me !== by && !authIsAdmin_(me)) return { ok: false, app: 'medtender', error: 'RM_DENIED', message: (plus ? 'Прибрати додану позицію' : 'Повернути позицію') + ' може той, хто це зробив, або адміністратор.' };
        sh.deleteRow(at);
      }
    } else {
      var row = [cellText_(k), cellText_(String(p.d || '').slice(0, 1000)), cellText_(String(p.cd || '').slice(0, 40)), c, cellText_(r), cellText_(n), cellText_(String(p.tid || '').slice(0, 40)), cellText_(String(p.org || '').slice(0, 300)), me, new Date()];
      if (at > 0) sh.getRange(at, 1, 1, row.length).setValues([row]); else sh.appendRow(row);
      step('рядок додано');
      // протилежний запис про ту саму позицію й категорію більше не діє
      var other = plus ? teamSheet_(RM_S, RM_H) : teamSheet_(RA_S, RA_H), oa = rmFind_(other, k, c);
      if (oa > 0) other.deleteRow(oa);
    }
    SpreadsheetApp.flush();
    step('збережено');
  } finally { lock.releaseLock(); }
  var list = rmList_();
  step('список прочитано, готово');
  return { ok: true, app: 'medtender', action: 'rmSave', rm: list };
}
