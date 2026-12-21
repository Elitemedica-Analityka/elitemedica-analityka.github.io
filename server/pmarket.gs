/**
 * TenderBase · Прозоро-маркет (вкладка «Прозоро-маркет» на сайті для комп'ютера).
 *
 * Доступ: лише адміністратори (AUTH_ADMINS у файлі auth) — і вкладка на сайті, і всі запити нижче.
 *
 * Що робить:
 *  · action=pmarket — віддає сайту аркуші груп товарів з таблиці Прозоро-маркету (артикул, назва в е-каталозі,
 *    посилання, профіль…) і ціни, за якими ці товари продавались на Прозоро-маркеті;
 *  · action=pmFind&q=… — шукає текст у повному списку товарів Prozorro Market (аркуш, вивантажений з zakupivli.pro,
 *    з колонками «Назва товару», «ID товару», «Посилання»), коли артикулу немає в жодній групі;
 *  · action=pmScan — (лише адміністратори) запускає збір цін зараз, на ~40 секунд;
 *  · pmScan() — збір цін у фоні (щогодинний запуск створює pmSetup).
 *
 * Звідки ціни. У «Запиті ціни (електронний каталог)» переможна пропозиція містить кожен товар з каталогу з його точною
 * назвою і ціною за одиницю. pmScan бере з бази тендерів головного скрипта (той самий список, що й сайт) завершені
 * запити ціни з переможцем, один раз завантажує кожен такий тендер з ProZorro і записує позиції переможної пропозиції
 * в аркуш «ПМ продажі» окремої таблиці «Прозоро-маркет · ціни (TenderBase)» — скрипт створює її сам на вашому Диску
 * (ідентифікатор — у властивості PM_DATA_ID; щоб почати збір наново, видаліть цю властивість). Сайт зіставляє назви з «Назвою в е-каталозі» (а також шукає артикул
 * у назві) і показує ціну або діапазон цін для кожного артикула.
 *
 * Як підключити (один раз):
 *  1. Apps Script: «Файли» → «+» → «Скрипт», назва pmarket. Вставте сюди весь цей файл.
 *  2. Замініть файл auth на новий auth.gs з цього ж репозиторію (у ньому додано action=pmarket, pmFind, pmScan).
 *  3. «Налаштування проєкту» → «Властивості скрипта» → додайте
 *        PM_SHEET_ID   ідентифікатор таблиці Прозоро-маркету (частина посилання між /d/ і /edit),
 *                      таблиця має бути доступна власнику скрипта.
 *  4. «Розгорнути» → «Керувати розгортаннями» → олівець → «Нова версія» → «Розгорнути».
 *  5. Ціни: у редакторі виберіть функцію pmSetup і натисніть ▶ (дозвольте доступ). Вона створить щогодинний запуск pmScan.
 *     Перший збір іде порціями кілька годин (за раз — до PM_PER_RUN тендерів і не довше PM_MAX_MS), далі щогодини докачуються лише нові.
 *
 * Аркуші таблиці Прозоро-маркету: кожен аркуш з колонками «Артикул» і «Посилання…» — це група товарів (банер на сайті).
 * Службові аркуші (Робочий, Контроль профілів, Списки на додавання, Штрих коди…) групами не вважаються; «Штрих коди шовний»
 * сайт використовує лише як додаткові назви товарів для пошуку цін. Великі аркуші (понад PM_BIG рядків) — це повний список
 * товарів маркету: сайту вони не віддаються, по них шукає pmFind.
 */

var PM_PER_RUN = 300;          // скільки тендерів завантажувати з ProZorro за один запуск (ліміт UrlFetch — 20 000 на добу для звичайного акаунта Google)
var PM_MAX_MS = 60000;         // найдовше триває один запуск за розкладом: 1 хв × 24 = до 24 хв на добу з 90 хв, які Google дає всім запускам за розкладом
                               // звичайного акаунта (у Workspace — 6 год); решта лишається головному скрипту (Код.gs), що запускається кожні 30 хв
var PM_BIG = 6000;             // аркуш, довший за це, вважаємо повним списком товарів маркету
var PM_API = 'https://public-api.prozorro.gov.ua/api/2.5/tenders/';
var PM_SALES = 'ПМ продажі', PM_SEEN = 'ПМ перевірено';
var PM_SALES_HEAD = ['Тендер (id)', 'Номер', 'Дата', 'Замовник', 'ЄДРПОУ замовника', 'Регіон', 'Переможець', 'ЄДРПОУ переможця', 'ID товару', 'Назва товару', 'Ціна за од.', 'ПДВ у ціні', 'Кількість', 'Одиниця', 'Статус тендеру'];
var PM_SEEN_HEAD = ['Тендер (id)', 'Статус', 'Перевірено', 'Позицій'];
// Тендери, де всі позиції — шприци, голки, системи забору крові або рукавички: на маркеті їх тисячі, а в групах таких товарів немає
var PM_SKIP_CODE = /^(331413|33141420)/;

function pmJ_(o) { o.ok = o.ok !== false; o.app = 'medtender'; return o; }
function pmErr_(code, msg) { return { ok: false, app: 'medtender', error: code, message: msg }; }
function pmNorm_(s) { return String(s == null ? '' : s).toLowerCase().replace(/[’ʼ'`ʹ"«»“”„]/g, '').replace(/ё/g, 'е').replace(/\s+/g, ' ').replace(/[\s.,;]+$/, '').trim(); }
function pmBook_() {
  var id = String(PropertiesService.getScriptProperties().getProperty('PM_SHEET_ID') || '').trim();
  if (!id) return { err: pmErr_('PM_NO_SHEET', 'У скрипті не вказано таблицю Прозоро-маркету (властивість PM_SHEET_ID).') };
  try { return { ss: SpreadsheetApp.openById(id) }; }
  catch (e) { return { err: pmErr_('PM_OPEN', 'Скрипт не відкрив таблицю Прозоро-маркету: перевірте PM_SHEET_ID і що таблиця доступна власнику скрипта.') }; }
}

// ---------- action=pmarket ----------
// Вкладку бачать лише адміністратори (властивість AUTH_ADMINS у файлі auth)
function pmAdmin_(who) { return typeof authIsAdmin_ !== 'function' || authIsAdmin_(who && who.email); }
function pmGet_(who) {
  if (!pmAdmin_(who)) return pmErr_('PM_DENIED', 'Прозоро-маркет бачать лише адміністратори.');
  var b = pmBook_(); if (b.err) return b.err;
  var out = [], cells = {}, codes = {};
  b.ss.getSheets().forEach(function (sh) {
    var n = sh.getName(); if (/^ПМ /.test(n)) return;
    var last = sh.getLastRow(), lc = sh.getLastColumn(); if (last < 2 || lc < 2 || last > PM_BIG) return;
    var v = sh.getRange(1, 1, last, Math.min(lc, 40)).getDisplayValues(), rows = [];
    for (var i = 1; i < v.length; i++) {
      var r = v[i], k = r.length; while (k > 0 && !String(r[k - 1]).trim()) k--;
      if (!k) { rows.push([]); continue; }
      r = r.slice(0, k); rows.push(r);
      r.forEach(function (c) {
        var s = pmNorm_(c); if (s.length >= 6) cells[s] = 1;
        if (s.length >= 3 && s.length <= 24 && /\d/.test(s) && !/\s{2}|https?:/.test(s)) codes[s.replace(/\s+/g, '')] = 1;
      });
    }
    while (rows.length && !rows[rows.length - 1].length) rows.pop();
    out.push({ name: n, head: v[0], rows: rows });
  });
  var sales = pmSalesFor_(cells, codes), st = PropertiesService.getScriptProperties();
  return pmJ_({ action: 'pmarket', sheets: out, sales: sales.rows, salesN: sales.total, scan: { at: Number(st.getProperty('PM_SCAN_AT')) || 0, seen: Number(st.getProperty('PM_SEEN_N')) || 0, wait: Number(st.getProperty('PM_WAIT_N')) || 0, note: st.getProperty('PM_SCAN_NOTE') || '' }, at: Date.now() });
}

// Продажі, що стосуються товарів з таблиці: назва товару збігається з будь-якою клітинкою аркушів груп,
// або в назві є код, схожий на артикул; плюс усі продажі того самого товару (ID товару) — сайт уточнює зіставлення сам
function pmSalesFor_(cells, codes) {
  if (!PropertiesService.getScriptProperties().getProperty('PM_DATA_ID')) return { rows: [], total: 0 };
  var sh = pmSheet_(PM_SALES, PM_SALES_HEAD, true);
  if (!sh || sh.getLastRow() < 2) return { rows: [], total: 0 };
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, PM_SALES_HEAD.length).getValues(), hit = {}, prod = {}, rows = [];
  var tok = function (s) { return String(s).toLowerCase().split(/[^0-9a-zа-яіїєґ\-\/]+/i).filter(function (x) { return x.length >= 3; }); };
  v.forEach(function (r, i) {
    var d = pmNorm_(r[9]), ok = !!cells[d];
    if (!ok) { var t = tok(r[9]); for (var j = 0; j < t.length && !ok; j++) if (codes[t[j]] || codes[t[j].replace(/[\-\/]/g, '')]) ok = true; }
    if (ok) { hit[i] = 1; if (r[8]) prod[r[8]] = 1; }
  });
  v.forEach(function (r, i) {
    if (!hit[i] && !(r[8] && prod[r[8]])) return;
    var dt = r[2] instanceof Date ? Utilities.formatDate(r[2], 'Europe/Kiev', 'yyyy-MM-dd') : String(r[2] || '').slice(0, 10);
    rows.push([String(r[0]), String(r[1]), dt, String(r[3]), String(r[4]), String(r[5]), String(r[6]), String(r[7]), String(r[8]), String(r[9]), Number(r[10]) || 0, r[11] === true || /^так|true/i.test(String(r[11])) ? 1 : 0, Number(r[12]) || 0, String(r[13]), String(r[14])]);
  });
  return { rows: rows, total: v.length };
}

// ---------- action=pmFind: пошук у повному списку товарів Prozorro Market ----------
function pmFind_(who, q) {
  if (!pmAdmin_(who)) return pmErr_('PM_DENIED', 'Прозоро-маркет бачать лише адміністратори.');
  q = String(q || '').trim(); if (q.length < 3) return pmJ_({ action: 'pmFind', q: q, found: [] });
  var b = pmBook_(); if (b.err) return b.err;
  var found = [], seen = {};
  b.ss.getSheets().forEach(function (sh) {
    if (found.length >= 30) return;
    var last = sh.getLastRow(), lc = Math.min(sh.getLastColumn(), 20); if (last < 2 || lc < 2) return;
    var top = sh.getRange(1, 1, Math.min(10, last), lc).getDisplayValues(), hr = -1, H = null;
    for (var i = 0; i < top.length; i++) if (top[i].some(function (c) { return /^назва товару$/i.test(String(c).trim()); }) && top[i].some(function (c) { return /^id товару$|^посилання$/i.test(String(c).trim()); })) { hr = i; H = top[i]; break; }
    if (hr < 0 || last <= hr + 1) return;
    var col = function (re) { for (var j = 0; j < H.length; j++) if (re.test(String(H[j]).trim())) return j; return -1; };
    var cN = col(/^назва товару$/i), cL = col(/^посилання$/i), cB = col(/^бренд$/i), cE = col(/ean|штрих/i), cC = col(/^код cpv$/i), cP = col(/^профіл/i), cI = col(/^id товару$/i);
    var rng = sh.getRange(hr + 2, 1, last - hr - 1, lc);
    rng.createTextFinder(q).matchCase(false).matchEntireCell(false).findAll().slice(0, 60).forEach(function (cell) {
      if (found.length >= 30) return;
      var r = sh.getRange(cell.getRow(), 1, 1, lc).getDisplayValues()[0], key = (cI >= 0 && r[cI]) || r[cN];
      if (!r[cN] || seen[key]) return; seen[key] = 1;
      found.push({ name: r[cN], link: cL >= 0 ? r[cL] : '', brand: cB >= 0 ? r[cB] : '', ean: cE >= 0 ? r[cE] : '', cpv: cC >= 0 ? r[cC] : '', profile: cP >= 0 ? r[cP] : '', sheet: sh.getName() });
    });
  });
  return pmJ_({ action: 'pmFind', q: q, found: found });
}

// ---------- збір цін ----------
// Один раз запустіть у редакторі: створює щогодинний запуск pmScan (старий, якщо є, замінює)
function pmSetup() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'pmScan') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('pmScan').timeBased().everyHours(1).create();
  pmScan();
}

// Адміністратор на сайті: «Оновити ціни зараз» — коротка порція, щоб сторінка не чекала довго
function pmScanNow_(who) {
  if (!pmAdmin_(who)) return pmErr_('PM_DENIED', 'Запускати збір цін можуть лише адміністратори.');
  var r = pmScan(40000);
  return pmJ_({ action: 'pmScan', res: r });
}

function pmScan(maxMs) {
  maxMs = typeof maxMs === 'number' ? maxMs : PM_MAX_MS;
  var t0 = Date.now(), lock = LockService.getScriptLock();
  if (!lock.tryLock(2000)) return { busy: true };
  var pr = PropertiesService.getScriptProperties(), res = { found: 0, fetched: 0, lines: 0, wait: 0, note: '' };
  try {
    var seenSh = pmSheet_(PM_SEEN, PM_SEEN_HEAD), salesSh = pmSheet_(PM_SALES, PM_SALES_HEAD);
    if (pr.getProperty('PM_FMT') !== '1') {   // коди ЄДРПОУ з нулем попереду, ID товарів і дати — як текст, щоб таблиця їх не перетворювала
      salesSh.getRange(1, 1, salesSh.getMaxRows(), 10).setNumberFormat('@'); salesSh.getRange(1, 14, salesSh.getMaxRows(), 2).setNumberFormat('@');
      seenSh.getRange(1, 1, seenSh.getMaxRows(), 2).setNumberFormat('@'); pr.setProperty('PM_FMT', '1');
    }
    var seenV = seenSh.getLastRow() > 1 ? seenSh.getRange(2, 1, seenSh.getLastRow() - 1, PM_SEEN_HEAD.length).getValues() : [];
    var seen = {}; seenV.forEach(function (r) { if (r[0]) seen[String(r[0])] = { st: String(r[1] || ''), at: r[2] ? Number(r[2]) || new Date(r[2]).getTime() || 1 : 0, n: Number(r[3]) || 0 }; });
    var dirty = false;

    // 1) нові й змінені запити ціни з бази тендерів головного скрипта
    if (typeof doGetMain_ === 'function') {
      var since = pr.getProperty('PM_SINCE') || '', guard = 0;
      while (guard++ < 80 && Date.now() - t0 < maxMs * 0.45) {
        var j;
        try { j = JSON.parse(doGetMain_({ parameter: { limit: '1500', since: since } }).getContent()); }
        catch (e) { res.note = 'База тендерів не відповіла: ' + e; break; }
        if (!j || j.ok === false || !j.tenders) { res.note = 'База тендерів не віддала список' + (j && j.message ? ': ' + j.message : ''); break; }
        j.tenders.forEach(function (t) {
          if (!t || !t.id || t.pmt !== 'priceQuotation') return;
          var its = t.items || [];
          if (its.length && its.every(function (it) { return PM_SKIP_CODE.test(String(it.c || '').replace(/\D/g, '')); })) return;
          var hasWin = (t.win || []).some(function (w) { return w && (w.n || w.e); });
          var s0 = seen[t.id];
          if (t.st === 'complete' || t.st === 'active.awarded') {
            if (!hasWin && t.st !== 'complete') return;
            if (!s0) { seen[t.id] = { st: t.st, at: 0, n: 0 }; res.found++; dirty = true; }
            else if (s0.at && s0.st !== t.st && s0.st !== 'complete') { s0.st = t.st; s0.at = 0; dirty = true; }
          } else if ((t.st === 'cancelled' || t.st === 'unsuccessful') && s0 && s0.n) { s0.st = t.st; s0.at = 0; dirty = true; }   // продаж зірвався — перевірити й прибрати
        });
        since = j.next || since; pr.setProperty('PM_SINCE', since);
        if (!j.more) break;
      }
    } else res.note = 'У проєкті немає doGetMain_ (головного скрипта бази тендерів) — нових тендерів для цін не шукаю.';

    // 2) завантажуємо з ProZorro тендери, які ще не перевіряли
    var wait = Object.keys(seen).filter(function (id) { return !seen[id].at; });
    res.wait = wait.length;
    var salesV = salesSh.getLastRow() > 1 ? salesSh.getRange(2, 1, salesSh.getLastRow() - 1, PM_SALES_HEAD.length).getValues() : [];
    var had = {}; salesV.forEach(function (r) { had[String(r[0])] = 1; });
    var add = [], drop = {}, n = 0;
    for (var i = 0; i < wait.length && n < PM_PER_RUN && Date.now() - t0 < maxMs * 0.92; i += 10) {
      var ids = wait.slice(i, i + 10), rs;
      try { rs = UrlFetchApp.fetchAll(ids.map(function (id) { return { url: PM_API + id, muteHttpExceptions: true }; })); }
      catch (e) { res.note = 'ProZorro не відповів: ' + e; break; }
      var stop = false;
      rs.forEach(function (r, k) {
        var id = ids[k], code = r.getResponseCode();
        if (code === 429 || code >= 500) { stop = true; return; }
        n++; res.fetched++;
        var lines = [];
        if (code === 200) { try { lines = pmLines_(JSON.parse(r.getContentText()).data); } catch (e) { lines = []; } }
        if (had[id]) drop[id] = 1;
        lines.forEach(function (l) { add.push(l); });
        res.lines += lines.length;
        seen[id] = { st: lines.length ? lines[0][14] : (seen[id] ? seen[id].st : ''), at: Date.now(), n: lines.length };
        dirty = true;
      });
      if (stop) { res.note = 'ProZorro просить зачекати — продовжу наступного запуску.'; break; }
    }

    // 3) записуємо
    if (Object.keys(drop).length) {
      var keep = salesV.filter(function (r) { return !drop[String(r[0])]; }).concat(add);
      salesSh.getRange(2, 1, Math.max(salesSh.getLastRow() - 1, 1), PM_SALES_HEAD.length).clearContent();
      if (keep.length) salesSh.getRange(2, 1, keep.length, PM_SALES_HEAD.length).setValues(keep);
    } else if (add.length) salesSh.getRange(salesSh.getLastRow() + 1, 1, add.length, PM_SALES_HEAD.length).setValues(add);
    if (dirty) {
      var ids2 = Object.keys(seen), rows = ids2.map(function (id) { var s = seen[id]; return [id, s.st, s.at || '', s.n || 0]; });
      if (seenSh.getLastRow() > 1) seenSh.getRange(2, 1, seenSh.getLastRow() - 1, PM_SEEN_HEAD.length).clearContent();
      if (rows.length) seenSh.getRange(2, 1, rows.length, PM_SEEN_HEAD.length).setValues(rows);
    }
    var waitN = Object.keys(seen).filter(function (id) { return !seen[id].at; }).length;
    res.wait = waitN;
    pr.setProperties({ PM_SCAN_AT: String(Date.now()), PM_SEEN_N: String(Object.keys(seen).length - waitN), PM_WAIT_N: String(waitN), PM_SCAN_NOTE: res.note || '' });
    return res;
  } finally { lock.releaseLock(); }
}

// Рядки «ПМ продажі» з одного тендеру: позиції пропозицій-переможців (активне рішення про визначення переможця)
function pmLines_(t) {
  if (!t || t.procurementMethodType !== 'priceQuotation') return [];
  if (t.status === 'cancelled' || t.status === 'unsuccessful') return [];
  var bids = {}; (t.bids || []).forEach(function (b) { bids[b.id] = b; });
  var pe = t.procuringEntity || {}, buyer = pe.name || (pe.identifier && pe.identifier.legalName) || '', bEdr = (pe.identifier && pe.identifier.id) || '', reg = (pe.address && pe.address.region) || '';
  var out = [];
  (t.awards || []).forEach(function (a) {
    if (a.status !== 'active') return;
    var b = bids[a.bid_id]; if (!b) return;
    var sup = (a.suppliers || b.tenderers || [])[0] || {}, sEdr = (sup.identifier && sup.identifier.id) || '';
    var con = (t.contracts || []).filter(function (c) { return c.awardID === a.id && c.status === 'active'; })[0];
    var date = String((con && (con.dateSigned || con.date)) || a.date || t.dateModified || '').slice(0, 10);
    var items = b.items || [], tot = b.value && b.value.amount, vat = !!(b.value && b.value.valueAddedTaxIncluded);
    items.forEach(function (it) {
      var d = String(it.description || '').trim(); if (!d) return;
      var uv = it.unit && it.unit.value, price = uv && uv.amount != null ? Number(uv.amount) : (items.length === 1 && tot && it.quantity ? tot / it.quantity : 0);
      if (!(price > 0)) return;
      out.push([t.id, t.tenderID || '', date, buyer, bEdr, reg, sup.name || '', sEdr, it.product || '', pmCell_(d), price, uv && uv.valueAddedTaxIncluded != null ? !!uv.valueAddedTaxIncluded : vat, Number(it.quantity) || 0, (it.unit && it.unit.name) || '', t.status]);
    });
  });
  return out;
}
function pmCell_(v) { v = String(v == null ? '' : v); return /^[=+\-@]/.test(v) ? "'" + v : v; }
// Окрема невелика таблиця для цін («Прозоро-маркет · ціни»): скрипт створює її сам при першому запуску й запам'ятовує
// у властивості PM_DATA_ID. Велику таблицю бази тендерів не чіпаємо: Google не встигає її відкрити, поки там пише головний скрипт.
function pmData_() {
  var pr = PropertiesService.getScriptProperties(), id = String(pr.getProperty('PM_DATA_ID') || '').trim(), ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { if (!/not found|не найден|не знайден|access|доступ/i.test(String(e))) throw e; ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('Прозоро-маркет · ціни (TenderBase)');
    pr.setProperty('PM_DATA_ID', ss.getId()); pr.deleteProperty('PM_FMT');
    var first = ss.getSheets()[0]; first.setName(PM_SALES);
  }
  return ss;
}
function pmSheet_(name, head, noCreate) {
  var ss = pmData_(), sh = ss.getSheetByName(name);
  if (!sh) { if (noCreate) return null; sh = ss.insertSheet(name); }
  if (sh.getLastRow() === 0) { sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}
