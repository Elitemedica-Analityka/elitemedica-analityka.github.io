#!/usr/bin/env node
// Вигадані тендери для перевірки сайту (жодних реальних даних).
// Використання: node mkdata.js [вихідний.json] [кількість=600]
// «Наша компанія» — ТОВ НАША КОМПАНІЯ, код 39999999 (shot.js додає її в контрагенти «ЕМ»).
// Частина тендерів відкрита зі строком у майбутньому, частина — запити ціни пропозицій (ЗЦП) з цінами за одиницю.
const fs = require('fs'), path = require('path');
const out = process.argv[2] || 'data.json', N = +process.argv[3] || 600;
const descs = [['33141110', 'Бинт марлевий медичний стерильний'], ['33141121', 'Нитка хірургічна атравматична шовна 3/0'], ['33141113', 'Пластир медичний на нетканій основі'], ['33141123', 'Губка гемостатична колагенова'], ['33169000', 'Скальпель хірургічний багаторазовий'], ['33141220', 'Сітка хірургічна поліпропіленова'], ['33162000', 'Касета до ендоскопічного зшивального апарата']];
const regs = ['Київська', 'Львівська', 'Харківська', 'Одеська', 'Дніпропетровська', 'Вінницька', 'Полтавська', 'м. Київ', 'Волинська', 'Запорізька'];
const OUR = { n: 'ТОВ НАША КОМПАНІЯ', e: '39999999' };
const sups = [OUR].concat([...Array(29)].map((_, i) => ({ n: 'ТОВ ПОСТАЧАЛЬНИК ' + ['АЛЬФА', 'БЕТА', 'ГАММА', 'ДЕЛЬТА', 'ОМЕГА', 'СИГМА', 'ТЕТА', 'КАППА', 'ЛЯМБДА', 'ЗЕТА'][i % 10] + ' ' + (i + 2), e: String(30000000 + i * 1111) })));
const orgs = [...Array(40)].map((_, i) => ({ n: 'КНП «Лікарня №' + (i + 1) + '»', e: String(10000000 + i * 777) }));
let r = 1; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
const now = Date.now(), iso = ms => new Date(ms).toISOString(), list = [];
for (let i = 0; i < N; i++) {
  const d = descs[Math.floor(rnd() * descs.length)], o = orgs[Math.floor(rnd() * orgs.length)];
  const open = i < 40 && i % 3 === 0;                       // ~14 відкритих, строк — найближчі дні
  const pubMs = open ? now - (i + 1) * 20 * 36e5 : now - rnd() * 330 * 864e5;
  const val = Math.round(50000 + rnd() * rnd() * 3e6), q = 10 + Math.floor(rnd() * 90);
  const st = open ? 'active.tendering' : rnd() < 0.75 ? 'complete' : rnd() < 0.5 ? 'unsuccessful' : 'active.qualification';
  const w = sups[Math.floor(rnd() * rnd() * sups.length)], done = st === 'complete';
  const ppl = [w.n, sups[Math.floor(rnd() * 30)].n, sups[Math.floor(rnd() * 30)].n];
  const a = Math.round(val * (0.8 + rnd() * 0.18));
  list.push({
    id: 't' + i, tid: 'UA-2026-' + String(i).padStart(6, '0'), t: d[1], org: o.n, edr: o.e, reg: regs[i % regs.length], val, cur: 'UAH',
    pmt: i % 5 === 0 ? 'priceQuotation' : 'belowThreshold', pub: iso(pubMs), cr: iso(pubMs),
    end: iso(open ? now + (i + 1) * 9 * 36e5 : pubMs + 10 * 864e5), st,
    items: [{ c: d[0] + '-1', d: d[1], q, u: 'шт', up: done ? Math.round(a / q * 100) / 100 : undefined }],
    win: done ? [{ n: w.n, e: w.e, a }] : [], ppl: st === 'active.tendering' ? [] : ppl, mod: iso(pubMs)
  });
}
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ ok: true, app: 'medtender', v: 2, tenders: list, more: false, total: list.length }));
console.log('записано', list.length, 'тендерів →', out);
