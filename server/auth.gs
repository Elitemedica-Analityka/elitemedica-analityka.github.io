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
 * аркуш «Закріплення клінік» — хто за яким замовником закріплений (заповнює сайт, можна правити й вручну).
 * Обидва аркуші створюються самі при першому зверненні сайту.
 */

function doGet(e) {
  var p = (e && e.parameter) || {};
  var who = authCheck_(p.idt);
  if (!who.ok) return authOut_(who);
  if (p.action === 'login') return authLogin_(who, p.idt);
  if (p.action === 'team') return authJson_(teamGet_(who));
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

function teamSheet_(name, head) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}
function teamRows_(sh, n) { var last = sh.getLastRow(); return last < 2 ? [] : sh.getRange(2, 1, last - 1, n).getValues(); }
// Ключ замовника на сайті: «e:<ЄДРПОУ>» (або «n:<назва>», якщо коду немає). У таблиці — просто код, щоб було зручно читати.
function teamKeyOut_(k) { return /^e:\d+$/.test(k) ? k.slice(2) : k; }
function teamKeyIn_(v) { v = String(v).trim(); return /^\d+$/.test(v) ? 'e:' + v : v; }
function teamManagers_() {
  return teamRows_(teamSheet_(TEAM_M, TEAM_M_H), 2).map(function (r) { return { name: String(r[0]).trim(), email: String(r[1]).trim().toLowerCase() }; })
    .filter(function (m) { return m.email && m.name; });
}
function teamGet_(who) {
  var assign = {};
  teamRows_(teamSheet_(TEAM_A, TEAM_A_H), 6).forEach(function (r) {
    var k = teamKeyIn_(r[0]), m = String(r[2]).trim().toLowerCase();
    if (k && m) assign[k] = { m: m, n: String(r[1]), at: r[4] instanceof Date ? r[4].getTime() : 0, by: String(r[5] || '') };
  });
  return { ok: true, app: 'medtender', action: 'team', managers: teamManagers_(), assign: assign, me: who && who.email || '' };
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
      var row = [kv, String(body.name || '').slice(0, 300), m, man.name, new Date(), who && who.email || ''];
      var r = at > 0 ? at : sh.getLastRow() + 1;
      sh.getRange(r, 1).setNumberFormat('@');                       // код як текст: нулі на початку не губляться
      sh.getRange(r, 1, 1, 6).setValues([row]);
    }
  } finally { lock.releaseLock(); }
  return teamGet_(who);
}
