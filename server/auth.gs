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
 */

function doGet(e) {
  var p = (e && e.parameter) || {};
  var who = authCheck_(p.idt);
  if (!who.ok) return authOut_(who);
  return doGetMain_(e);
}

function doPost(e) {
  var idt = '';
  try { idt = JSON.parse((e && e.postData && e.postData.contents) || '{}').idt || ''; } catch (err) { /* не JSON */ }
  var who = authCheck_(idt);
  if (!who.ok) return authOut_(who);
  if (typeof doPostMain_ !== 'function') return authOut_({ error: 'NO_POST', message: 'У скрипті немає doPost.' });
  return doPostMain_(e);
}

function authCfg_() {
  var pr = PropertiesService.getScriptProperties();
  var list = String(pr.getProperty('AUTH_EMAILS') || '').toLowerCase().split(/[\s,;]+/).filter(String);
  return { cid: String(pr.getProperty('AUTH_CLIENT_ID') || '').trim(), list: list };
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
  return { ok: true, email: email };
}

function authOut_(who) {
  var o = { ok: false, app: 'medtender', error: who.error, message: who.message || '' };
  if (who.cid) o.auth = { clientId: who.cid };
  if (who.email) o.email = who.email;
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
