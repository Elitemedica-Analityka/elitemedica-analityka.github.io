# Архітектура ПК-версії (pc/vNN/app.js)

Один IIFE без збирача й залежностей, крім d3 (`pc/vendor/`). Номери рядків змінюються — шукай за назвою функції (`grep -n "function назва"`).

## Потік даних

1. `core.js` (`window.MT`, у ПК-коді — `F`) тягне тендери з Apps Script (`?action=export`), зберігає їх локально (`F.S` — стан: `url`, `lastSync`, `authEmail`, пропуск тощо) і віддає сирі тендери.
2. `prep(t)` перетворює сирий тендер на об’єкт аналітики (або `null`, якщо тендер не про наші категорії / перемовна / не в гривні / менший за `MIN_SUM`). Кешується за `t.mod`.
3. `rebuild()` складає `D` (масив готових тендерів), `BYID` (id → тендер), `NAMES` (ключ → назва).
4. `list(skip)` — `D` після фільтрів `FL` (`passF`). `agg(L)`, `suppliers(L)`, `customers(L)` рахують зведення.
5. `render()` малює бічне меню й поточну вкладку `UI.view` у `mainEl.innerHTML` рядком HTML.

## Сирий тендер (із сервера)

`{ id, tid:'UA-…', t:назва, org, edr:ЄДРПОУ замовника, reg, val, cur, pmt:тип процедури, pub, cr, end, st:статус ProZorro, items:[{c:ДК, d:опис, q:кількість, u:одиниця, up:ціна переможця за одиницю, lot}], win:[{n,e:код,a:сума,lot}], ppl:[учасники], lots:[{id,val}], mod }`

`up` є лише для позицій у категоріях користувача — рахує приватна серверна функція з пропозиції переможця.

## Готовий тендер x (після prep)

`{ t:сирий, id, val, pub(ms), end(ms), reg, rid, g:'open'|'review'|'done'|'fail', st, cats:[ключі категорій], main, hit:[позиції в категоріях], what:опис для людей, org, okey:'e:ЄДРПОУ'|'n:назва', np, ppl, wins:[{n,e,a,lot,k:ключ переможця,base}], items:[{it, cats}], lots, hay:текст для пошуку }`

Відкритий тендер з живим строком: `x.g === 'open' && x.end > Date.now()`. Строк для людей: `F.deadline(x.t)` → `{text:'Ще 2 дні', level:'soon'|'hot'|'past'|…}`.

## Глобальні змінні

| Змінна | Що це |
|---|---|
| `P` | особисті налаштування в `localStorage['mt_pc_v1']`: `theme`, `calm`, `sets` (збережені набори фільтрів), `f` (фільтри), `fav` {id:1}, `notes` {'t:id'|'org:key'|'sup:key': {t, at, name}}, `watch` [{k:'org'|'sup'|'set', key, name, seen, at}], `recent`, `my` (контрагенти «ЕМ»), `groups`, `slq` (3/6 міс.), `zcp` (режим ЗЦП). Зберігати: `saveP()` |
| `FL` | поточні фільтри: `period, from, to, cats[], region, status, min, q, org, sup, pt, ptm`. Зміна → `changed()` |
| `UI` | стан інтерфейсу без збереження: `view, pop, sorts, page, stack, slm` (фільтр менеджера у «Сплячих»), `myAs` (чий робочий стіл у «Моє») |
| `TEAM` | `{st:''|'ok'|'old'|'err', managers:[{name,email}], assign:{okey:{m:email, n:назва, at}}}` — з таблиці через `?action=team` |
| `GS` | синхронізація груп «ЕМ» з таблицею (`?action=groups`, POST `saveGroups`) |
| `D, BYID, NAMES` | готові тендери й довідники |

## Вкладки (UI.view) і їхні функції

`over` огляд (`tenders()`), `list` тендери, `org` замовники (`orgTable`), `sup` постачальники (`supTable`), `comp` конкуренти (`compView`), `em` контрагенти (`emView`), `sleep` сплячі клієнти (`sleepView`), `sigs` сигнали (`sigView`), `my` моє (`myView`), `price` ціни (`priceView`), `fc` прогноз (`fcView`). Пункти меню — масив `nav` у функції бічного меню (`['sleep', 'Сплячі клієнти', ICON.zz, лічильник]`).

Шапка вкладки з фільтрами: `topbar(title)` + `picks()` (чіпи фільтрів). Бокова шухляда: `openD(kind, key, nav)`; список тендерів у шухляді: `openTL(title, ids)`.

## Допоміжні функції

- Форматування: `money`, `short` (13,5 млн), `num`, `pct`, `plural(n,'один','два','п’ять')`, `tn(n)` («19 тендерів»), `dfull` (05.12.2026), `dshort` (5 груд), `ago` («6 дн тому»), `sod` (початок дня), `esc` (екранування HTML — завжди для даних!), `cut(s,n)`, `orgShort` (КНП/ТОВ/ФОП), `kName(key)`, `edr`.
- Категорії: `CAT[key].name`, `CATS`, `catColor(key)`.
- Контрагенти «ЕМ»: `myKeys()`, `isMy(key)`, `MYL`.
- Команда: `meMgr()` (менеджер за поштою входу або null), `mgrName(email)`, `gsUrl()`, `teamShow()`, `teamSet(key, name, email)`.
- Стеження: `watchNews(w)` → `{nw:[нові], ch:[змінені]}`, `watchMatch(w, x)`, `modMs(x)`.
- Сплячі: `sleepRows(q)` (кеш `SLC`), `sleepMgr(okey)`, `sleepMyNote(email, other)`.
- ЗЦП: `zOn()`, `zcpD()` — похідні тендери з сумою за цінами переможців.
- Пошук за кодом постачальника: `qSup()`.
- Іконки: `ICON.over/list/org/sup/comp/em/zz/sig/star/price/fc/find/bell/dl/…` (рядки SVG).

## Події

Один обробник `click` на `document` з делегуванням. Порядок має значення: перші збіги перехоплюють клік. Основні групи атрибутів:

- `data-open-t="id"`, `data-open-org="okey"`, `data-open-sup="key"` — відкрити шухляду. Обгортка `data-navset` дає стрілки «наступний/попередній» у шухляді.
- `data-view="sleep"` — перейти на вкладку.
- `data-act="назва"` — дія (гілки `else if (act === '…')`: `pal`, `backup`, `restore`, `notify`, `zcp`, `wseenall`, …).
- `data-fav`, `data-watch`, `data-wseen`, `data-wdel`, `data-wset`, `data-onote` — обране, стеження, нотатки.
- `data-jump="id"` — прокрутити до елемента.
- `data-pop`, `data-period`, `data-cat`, `data-region`, `data-min`, `data-sort`, `data-page` — фільтри й таблиці.

Окремо `change`: `#slm` (менеджер у «Сплячих»), `#myas` (чий стіл у «Моє»), `.mgrsel` (призначення менеджера), `#restoref`.

## Стилі (app.css)

Змінні тем на початку файлу; темна тема — `:root[data-theme="dark"]`. Базові класи: `.card` (білий блок з тінню), `.f` (кнопка-фільтр), `.tag`, `.dl` (+ `.l-soon/.l-hot/.l-past`), `.note`, `.empty`, `.rise` (поява з анімацією; затримка — `style="animation-delay:.05s"`). Нові блоки дописуй у кінець файлу з коментарем-заголовком розділу й унікальним префіксом класів.

## Мобільний додаток

`index.html` + `ui.js` + `styles.css` використовують той самий `core.js`. Після змін у `core.js` перевір і мобільну версію (вхід, завантаження даних), підніми `?v=` у `pc.html` і `VERSION` у `core.js` та `sw.js` (`bump.sh --core`).
