/* Прозоро-маркет: розбір таблиці товарів і зіставлення продажів з ProZorro.
   Спільне для версії для комп’ютера (pc/…/app.js) і для телефона (ui.js). */
(function (root) {
  'use strict';
  var PMK_SVC = /робоч|контрол|списк|штрих|^sheet|^аркуш\s*\d|^пм /i;
  // артикул для порівняння: великі літери, без пробілів; кириличні літери-«двійники» — латиницею (Н→H, Е→E…)
  var PMK_LAT = { 'А': 'A', 'В': 'B', 'Е': 'E', 'К': 'K', 'М': 'M', 'Н': 'H', 'О': 'O', 'Р': 'P', 'С': 'C', 'Т': 'T', 'Х': 'X', 'І': 'I', 'У': 'Y' };
  function pmkKey(s) { return String(s == null ? '' : s).toUpperCase().replace(/\s+/g, '').replace(/[АВЕКМНОРСТХІУ]/g, function (c) { return PMK_LAT[c]; }); }
  function pmkNm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[’ʼ'`ʹ"«»“”„]/g, '').replace(/ё/g, 'е').replace(/\s+/g, ' ').replace(/[\s.,;]+$/, '').trim(); }
  function pmkUrl(s) { var m = String(s || '').match(/https?:\/\/\S+/); return m ? m[0].replace(/[),.;]+$/, '') : ''; }
  function pmkCodeOk(k) { return k.length >= 4 && /\d/.test(k) && (/\D/.test(k) || k.length >= 5); }
  function pmkSheet(sh, gi) {
    var H = (sh.head || []).map(function (h) { return String(h || '').replace(/\s+/g, ' ').trim(); });
    var c = function (re, not) { for (var i = 0; i < H.length; i++) if (re.test(H[i]) && !(not && not.test(H[i]))) return i; return -1; };
    var all = function (re, not) { var o = []; H.forEach(function (h, i) { if (re.test(h) && !(not && not.test(h))) o.push(i); }); return o; };
    var ix = { a: c(/^(артикул|ариткул|арт\.?|код товару|код)$/i), mkt: c(/назва в е-?каталоз|найменування на маркет|назва на маркет/i), full: c(/повне найменування|торгова назва|^назва товару|^найменування/i),
      links: all(/посилання/i, /профіл|помилк/i), profs: all(/профіл/i, /помилк/i), cat: c(/^категорія/i), brand: c(/^(виробник|бренд|а|a)$/i), excl: c(/ексклюзив/i),
      eP: c(/помилка в статичному профіл/i), eL: c(/помилка в посиланні/i), note: c(/^(коментар|опис)/i), feat: c(/^х-ки|характеристик/i), names: all(/назва|найменування/i) };
    var isGroup = ix.a >= 0 && ix.links.length > 0 && !PMK_SVC.test(sh.name);
    var code = (String(sh.name).match(/\d{8}-\d/) || [''])[0];
    var g = { i: gi, name: sh.name, label: String(sh.name).replace(/\d{8}-\d/, '').replace(/\s+/g, ' ').trim() || sh.name, code: code, isGroup: isGroup, ix: ix, items: [], dup: 0, hasMkt: ix.mkt >= 0, fullH: ix.full >= 0 ? H[ix.full] : '' };
    if (ix.a < 0) return g;
    var gv = function (r, i) { return i >= 0 ? String(r[i] == null ? '' : r[i]).replace(/\s+/g, ' ').trim() : ''; };
    var seen = {};
    (sh.rows || []).forEach(function (r, ri) {
      var a = gv(r, ix.a), full = gv(r, ix.full), mkt = ix.mkt >= 0 ? gv(r, ix.mkt) : full;
      if (!a && !mkt && !full) return;
      if (!a && !(ix.links.some(function (i) { return gv(r, i); }))) return;   // рядок-підзаголовок (категорія без товару)
      var link = '', linkTxt = '', prof = '', profT = '';
      ix.links.forEach(function (i) { var v = gv(r, i), u = pmkUrl(v); if (u && !link) link = u; else if (v && !u && !linkTxt) linkTxt = v; });
      ix.profs.forEach(function (i) { var u = pmkUrl(gv(r, i)); if (u && !prof) prof = u; });
      r.forEach(function (v) { var m = String(v || '').match(/^([\s\S]{10,}?)\s+-\s+(https?:\/\/\S*\/list\/\S+)\s*$/); if (m) { if (!profT) profT = m[1].trim(); if (!prof) prof = m[2]; } });
      var it = { g: gi, a: a || '—', ak: pmkKey(a), mkt: mkt, full: full !== mkt ? full : '', link: link, linkTxt: linkTxt, prof: prof, profT: profT,
        cat: gv(r, ix.cat), brand: gv(r, ix.brand), excl: gv(r, ix.excl), eP: gv(r, ix.eP), eL: gv(r, ix.eL), note: gv(r, ix.note), feat: gv(r, ix.feat), row: ri + 2, S: [],
        names: ix.names.map(function (i) { return gv(r, i); }).filter(Boolean) };
      it.sub = it.brand || it.cat;
      if (it.ak && seen[it.ak]) {   // той самий артикул ще раз: лишаємо рядок, де більше даних
        var o = seen[it.ak]; g.dup++;
        if ((!o.link && it.link) || (!o.prof && it.prof && !!o.link === !!it.link) || (!o.mkt && it.mkt && !o.link)) { g.items[g.items.indexOf(o)] = it; seen[it.ak] = it; }
        return;
      }
      if (it.ak) seen[it.ak] = it;
      g.items.push(it);
    });
    return g;
  }
  function pmkBuild(j) {
    var G = (j.sheets || []).map(pmkSheet), A = {}, alias = {}, byName = {}, codes = [], M = {};
    M.G = G.filter(function (g) { return g.isGroup; });
    M.G.forEach(function (g, i) { g.i = i; g.items.forEach(function (it) { it.g = i; }); });
    // службові аркуші з артикулом і назвою (Штрих коди…) — додаткові назви товару на маркеті
    G.filter(function (g) { return !g.isGroup; }).forEach(function (g) { g.items.forEach(function (it) { if (it.ak) { var a = alias[it.ak] || (alias[it.ak] = []); it.names.forEach(function (n) { if (a.indexOf(n) < 0) a.push(n); }); } }); });
    M.G.forEach(function (g) { g.items.forEach(function (it) {
      if (it.ak) (A[it.ak] || (A[it.ak] = [])).push(it);
      [it.mkt].concat(it.names, alias[it.ak] || []).forEach(function (n) { var k = pmkNm(n); if (k.length >= 6) { var L = byName[k] || (byName[k] = []); if (L.indexOf(it) < 0) L.push(it); } });
      var ck = it.ak.replace(/[^0-9A-ZА-ЯІЇЄҐ]/g, ''); if (pmkCodeOk(ck)) codes.push([ck, it]);
    }); });
    M.A = A; M.alias = alias;
    // продажі → товари: точна назва з каталогу; інакше артикул у назві; далі — той самий ID товару
    var byCode = {}; codes.forEach(function (p) { (byCode[p[0]] || (byCode[p[0]] = [])).push(p[1]); });
    var sales = (j.sales || []).map(function (r) { return { id: r[0], tid: r[1], d: r[2], buyer: r[3], bEdr: r[4], reg: r[5], sup: r[6], sEdr: r[7], prod: r[8], name: r[9], p: +r[10] || 0, vat: !!r[11], q: +r[12] || 0, u: r[13], st: r[14], ms: Date.parse(r[2]) || 0 }; });
    var prodIt = {};
    sales.forEach(function (s) {
      var its = byName[pmkNm(s.name)] || [];
      if (!its.length) {
        var tk = {};
        String(s.name).toUpperCase().split(/[^0-9A-ZА-ЯІЇЄҐ\-\/.]+/).forEach(function (t, i, arr) { t = pmkKey(t); if (t) { tk[t.replace(/[^0-9A-ZА-ЯІЇЄҐ]/g, '')] = 1; if (arr[i + 1]) tk[(t + pmkKey(arr[i + 1])).replace(/[^0-9A-ZА-ЯІЇЄҐ]/g, '')] = 1; } });
        Object.keys(tk).forEach(function (t) { (byCode[t] || []).forEach(function (it) { if (its.indexOf(it) < 0) its.push(it); }); });
      }
      s.its = its;
      if (its.length && s.prod) { var P = prodIt[s.prod] || (prodIt[s.prod] = []); its.forEach(function (it) { if (P.indexOf(it) < 0) P.push(it); }); }
    });
    sales.forEach(function (s) { if (!s.its.length && s.prod && prodIt[s.prod]) s.its = prodIt[s.prod]; s.its.forEach(function (it) { it.S.push(s); }); });
    M.G.forEach(function (g) { g.items.forEach(function (it) { it.S.sort(function (a, b) { return b.ms - a.ms; }); it.pr = pmkPrice(it.S); }); });
    M.sales = sales.filter(function (s) { return s.its.length; }); M.salesN = j.salesN || 0; M.scan = j.scan || null;
    return M;
  }
  function pmkPrice(S) {
    if (!S.length) return null;
    var P = S.map(function (s) { return s.p; }).sort(function (a, b) { return a - b; }), v = S.filter(function (s) { return s.vat; }).length;
    return { min: P[0], max: P[P.length - 1], med: P[Math.floor((P.length - 1) / 2)], n: S.length, last: S[0], q: S.reduce(function (a, s) { return a + s.q; }, 0), vat: v === S.length ? 'з ПДВ' : v ? 'з ПДВ і без' : 'без ПДВ' };
  }
  var pf2 = new Intl.NumberFormat('uk-UA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function pmkMoney(v) { return pf2.format(v) + ' ₴'; }
  function pmkRange(pr) { return !pr ? '' : pr.min === pr.max ? pmkMoney(pr.min) : pf2.format(pr.min) + ' – ' + pmkMoney(pr.max); }
  // Пошук артикулу: точний збіг (exact), а коли його немає — схожі артикули й назви (part)
  function pmkFind(M, q) {
    var k = pmkKey(q), exact = M.A[k] || [], nq = pmkNm(q), part = [];
    if (!exact.length) M.G.forEach(function (g) { g.items.forEach(function (it) { if ((k.length >= 2 && it.ak.indexOf(k) >= 0) || (nq.length >= 3 && (pmkNm(it.mkt).indexOf(nq) >= 0 || pmkNm(it.full).indexOf(nq) >= 0))) part.push(it); }); });
    return { k: k, exact: exact, part: part };
  }
  function pmkProblems(it) { var o = []; if (!it.mkt) o.push('назва'); if (!it.link) o.push('посилання'); if (!it.prof) o.push('профіль'); return o; }
  root.MTPM = { SVC: PMK_SVC, key: pmkKey, nm: pmkNm, url: pmkUrl, codeOk: pmkCodeOk, sheet: pmkSheet, build: pmkBuild, price: pmkPrice, money: pmkMoney, range: pmkRange, find: pmkFind, problems: pmkProblems };
})(typeof window !== 'undefined' ? window : globalThis);
