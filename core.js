/* Медтендери: логіка. Тендери збирає ваш Google-скрипт зі стрічки ProZorro,
   додаток лише завантажує готовий список, зберігає його в телефоні й фільтрує. */
(function (root) {
  'use strict';
  var VERSION = 'v49';
  var KEY = 'mt_state_v1';
  var PAGE = 1500;

  // @@srv-begin
  // ---------- Категорії товарів ----------
  // codes: позиції з таким кодом ДК (початок коду) потрапляють у категорію одразу.
  // re: слова в описі позиції (опис спершу переводиться в нижній регістр, апострофи прибираються).
  var CATS = [
    { id: 'suture', name: 'Шовний матеріал', codes: ['33141121', '33141125', '33141126', '33141128'], fallback: ['33141120'],
      re: /шовн|нитк\S*\s+(хірург|медичн|стерил)|хірург\S*\s+нитк|нит[ьи]\s+хирург|хирург\S*\s+нит|лігатур|лигатур|кетгут|атравмат\S*\s+(голк|нит|шов)|голк\S*\s+атравмат|vicryl|вікрил|викрил|prolene|пролен|monocryl|монокрил|\bpds\b|ethilon|етилон|mersilene|safil|сафіл|surgipro|polysorb|полісорб|biosyn|caprosyn|monosyn|моносин|dafilon|premilene|optilene|polyglactin|поліглактин|полиглактин|полігліколев|полигликол|поліпропіленов\S*\s+нит|полипропиленов\S*\s+нит|капроаг|шовк\S*\s+(хірург|плетен)|шелк\S*\s+хирург/, not: /(сітк|сетк|\bmesh\b)/ },
    { id: 'instr', name: 'Хірургічний інструмент', codes: ['33141122', '33141410', '33141411', '33162200', '33169'], fallback: ['33162000'],
      re: /інструмент|инструмент|скальпел|затискач|зажим|пінцет|пинцет|ножиц|ножниц|ретрактор|ранорозшир|ранорасшир|голкотрим|иглодерж|корнцанг|кюретк|распатор|долото|кусачк|степлер|зшивальн\S*\s+апарат|сшивающ|кліпатор|клипатор|дисектор|диссектор|гачок\s+хірург|крючок\s+хирург|ложк\S*\s+(хірург|кістков|гінек)|дзеркал\S*\s+(гінек|вагін|носов|вушн|стоматолог)|зонд\S*\s+стоматолог|зонд\S*\s+артроскоп|артроскоп\S*\s+зонд|викусувач|артроскоп\S*\s+(викусувач|кусачк|ножиц|щипц|пінцет|гачок|кюрет|рашпил|долот|остеотом|елеватор)|екскаватор|экскаватор|гладилк|штопфер|елеватор|элеватор|щипц\S*\s+(для\s+видал|стоматолог|хірург|хирург)|скоб\S*\s+(хірург|шкірн|для\s+степлер)|касет\S*\s+(до|для)\s+(степлер|зшив)/, not: /помп|інфузійн|инфузион|магістрал|катетер/ },
    { id: 'plaster', name: 'Пластирі', codes: ['33141111', '33141112'],
      re: /пластир|пластыр|л\/пласт|plaster|tegaderm|cosmopor|omniplast|omnifix|hypafix|mefix/ },
    { id: 'dressing', name: 'Пов’язки', codes: ['33141110', '33141113', '33141114', '33141116', '33141118', '33141119'],
      re: /повязк|перевязувальн|перевязочн|бинт|марл|серветк\S*\s+(марл|стерил|ранов|перевяз|медичн)|салфетк\S*\s+(марл|стерил|ранев)|ранов\S*\s+покрит|раневое\s+покрыт|гідроколоїд|гидроколлоид|альгінат|альгинат|hydrocolloid/ },
    { id: 'clothes', name: 'Хірургічний одяг', codes: [],
      re: /халат/ },
    { id: 'kit', name: 'Комплекти покриттів', codes: [],
      re: /(комплект|набір|набор|пакет)\S*[^.;]{0,40}(покрит|покрыт|простирадл|простин|простын|білизн|бiлизн|белье|драп|операційн|операционн|хірургічн\S*\s+(білизн|одяг))/ },
    { id: 'drape', name: 'Покриття', codes: [],
      re: /покритт|покрыти|простирадл|простин|простын|драп|drape|покривал|ізоляційн\S*\s+плівк|інцизійн|инцизионн|incise|ioban|іобан|(хірургічн|антимікробн|операційн|разрезн)\S*\s+плівк|чохол|чехол/, not: /ранов|раневое|гідрофіл|гидрофил|покриттям|лікувальн\S*\s+покрит|стент|катетер|провідник|інтродюсер|интродьюсер/ },
    { id: 'wax', name: 'Хірургічний віск', codes: [],
      re: /віск(?!оз)|воск(?!оз)|wax/ },
    { id: 'glue', name: 'Хірургічний клей', codes: [],
      re: /клей(?!к)|клею|клея(?!щ)|клеєм|адгезив([^н]|$)|адгезів|dermabond|дермабонд|гістоакрил|гистоакрил|histoacryl|ціаноакрил|цианоакрил|bioglue|tissucol|тісукол|фібринов\S*\s+клей|фибринов\S*\s+кле|evicel|liquiband|glubran|глубран|leukosan/,
      // адгезивна стрічка, клейкий край покриття, адгезія покриття до шкіри — це не клей
      not: /стрічк|лент[аиуі]|смуг|кра[їєй]|краю|покритт|покрыти|простирадл|простын|плівк|пленк|пластир|пластыр|повязк|самоклею|клейов\S*\s+(основ|шар|смуг|кра)|адгези\S*\s+(стрічк|лент|кра|шар|смуг|основ|покритт|властив)|адгезі[яїє]|adhesive\s+(tape|strip|drape)/,
      strong: /дермабонд|dermabond|гістоакрил|гистоакрил|histoacryl|ціаноакрил|цианоакрил|bioglue|tissucol|тісукол|фібринов\S*\s+клей|фибринов\S*\s+кле|evicel|liquiband|glubran|глубран|leukosan|(хірургічн|тканинн|медичн|хирургическ|тканев)\S*\s+(біо)?(клей|кле[ий])|клей\S*\s+(хірургічн|тканинн|медичн|хирургическ|тканев)/ },
    { id: 'hemo', name: 'Гемостатичні матеріали', codes: ['33141127'],
      re: /гемостат|гемостаз|кровоспин|кровоостан|surgicel|сурджісел|сурджисел|tachocomb|тахокомб|tachosil|тахосіл|тахосил|spongostan|спонгостан|желатинов\S*\s+губк|колагенов\S*\s+губк|коллагенов\S*\s+губк|окиснен\S*\s+(регенерован\S*\s+)?целюлоз|окисленн\S*\s+(регенерированн\S*\s+)?целлюлоз|floseal|флосіл|surgiflo|hemopatch|гемопатч|arista|celox|целокс|quikclot|гемоблок|lyostypt|traumastem|травмастем/, not: /затискач|зажим|пінцет|пинцет|ножиц|інструмент|инструмент|клапан|інтродюсер|интродьюсер|катетер/ },
    { id: 'blake', name: 'Дренажі Блейк', codes: [], re: /блейк(?!с)|blake(?!s)/ },   // «Вейл-Блейкслей» (кісткові кусачки) — не дренаж
    { id: 'mesh', name: 'Сітки хірургічні', codes: [],
      re: /(сітк|сетк)\S*[^.;]{0,40}(хірург|хирург|герніо|грижов|гриж|грыж|поліпропілен|полипропилен|поліестер|полиэстер|імплант|имплант|ендопротез|ендопротез|пвдф|pvdf|титан)|(хірург|хирург|герніо|гриж|грыж|поліпропілен|полипропилен|поліестер|полиэстер|імплант|имплант|ендопротез)\S*[^.;]{0,30}(сітк|сетк)|\bmesh\b|ultrapro|parietex|physiomesh|dynamesh|ventralight|vypro|prolene\s*mesh/,
      not: /бинт|пов.язк|повязк|трубчаст|еластичн|захисн|москітн|москитн|фільтр|фильтр|катетер|стент/ },
    { id: 'clip', name: 'Кліпси хірургічні', codes: [],
      // лише за матеріалом: титанові або полімерні (відомі полімерні/титанові системи теж)
      re: /(титан|полімер|полимер)\S*[^.;]{0,30}(кліпс|клипс|\bclips?\b)|(кліпс|клипс|\bclips?\b)\S*[^.;]{0,30}(титан|полімер|полимер)|гемолок|hem-?o-?lok|ligaclip|лігакліп|лигаклип|(картридж|касет|магазин)\S*\s+(з|зі|із|с|со)\s+(\S+\s+){0,2}(кліпс|клипс|\bclips?\b)|(кліпс|клипс)\S*\s+(в|у)\s+(картридж|касет)|(кліпс|клипс)\S*\s+(для|до)\s+(лапароскоп|ендоскоп|ендохірург)|(лапароскоп|ендоскоп)\S*\s+(кліпс|клипс)|скоб\S*[^.;]{0,80}(лігув|лигиров)\S*[^.;]{0,20}судин|скоб\S*[^.;]{0,50}титан\S*[^.;]{0,50}судин/,      // не носові (назальні), не в складі набору, не побутові/електродні
      not: /назал|носов|для\s+носа|nasal|набір|набор|комплект|(у|в)\s+складі|(у|в)\s+наборі|електрод|екг|кабел|пульсоксиметр|волос/ },
    { id: 'usgen', name: 'Генератор Gen11 (ультразвуковий, радіочастотний)', codes: [], re: /генератор\S*[^.;]{0,40}(ультразвук|радіочастот|радиочастот)|(ультразвук|радіочастот|радиочастот)\S*[^.;]{0,40}генератор|ultrasonic\s+generator|generator\s+ultrasonic|radio-?frequency\s+generator|generator\s+radio-?frequency/ },
    { id: 'lap', name: 'Лапароскопічне обладнання', codes: [],
      re: /(лапароскоп|артроскоп)\S*[^.;]{0,30}(стійк|стойк)|(стійк|стойк)\S*[^.;]{0,30}(лапароскоп|артроскоп)|(лапароскоп|артроскоп)\S*\s+(систем|комплекс|башт|веж)/ },
    { id: 'retr', name: 'Ретракторні системи', codes: [],
      // багаторазові; одноразові ретракторні системи — як усі одноразові інструменти, не цікавлять
      re: /ретракторн|ретракційн\S*\s+систем|систем\S*\s+ретракц/, not: /одноразов|disposable|single-?use/ },
    { id: 'endo', name: 'Ендо', codes: [],
      // касети (картриджі) для хірургічних ендо-апаратів, зшиваючих і шовних апаратів; стерильні/одноразові касети й касети з розміром у мм теж; тестові й лабораторні — ні
      re: /касет\S*[^.;]{0,60}(зшив|сшив|степлер|ендо|шовн|лінійн|кругов|циркуляр|апарат|gia|stapl|стерил|одноразов|\d\s*мм)|(стерил|одноразов)\S*\s+касет|(зшив|сшив|степлер|ендо)\S*[^.;]{0,50}касет|картридж\S*[^.;]{0,40}(зшив|сшив|степлер)|(зшив|сшив|степлер)\S*[^.;]{0,40}картридж|endo\s*gia|echelon|ендо\s*гіа|tri-?staple|ендостеплер|перезарядн\S*\s+(блок|касет|заряд)|зшиваюч\S*\s*[-–]?\s*ріжуч|ріжуч\S*\s*[-–]?\s*зшиваюч|сшивающ\S*\s*[-–]?\s*режущ|режущ\S*\s*[-–]?\s*сшивающ|(змінн|сменн)\S*\s+(касет|картридж)\S*\s+(зі?|із|с|со)\s+скоб|касет\S*\s+(зі?|із|со?)\s+скоб|троакар|трокар|trocar|(лігуюч|лигующ)\S*[^.;]{0,40}(лапароскоп|ендоскоп)|(лапароскоп|ендоскоп)\S*[^.;]{0,40}(лігуюч|лигующ)|лігуюч\S*\s+інструмент|інструмент\S*\s+лігуюч|(степлер|зшивальн\S*\s+апарат)\S*[^.;]{0,40}шкірн|шкірн\S*[^.;]{0,40}(степлер|зшивальн\S*\s+апарат)|(степлер|зшивальн\S*\s+апарат)\S*[^.;]{0,60}(ендоскоп|ендохірург|лапароскоп)|(ендоскоп|ендохірург|лапароскоп)\S*[^.;]{0,60}(степлер|зшивальн\S*\s+апарат)|(лапароскоп|ендоскоп|ендохірург)\S*\s+(рукоятк|ручк)|(рукоятк|ручк)\S*\s+(лапароскоп|ендоскоп|ендохірург)|ультразвуков\S*\s+(ручк|рукоятк)|(ручк|рукоятк)\S*\s+ультразвуков|лапаросон|lapasonic|lapa-?sonic|ножиц\S*[^.;]{0,30}ультразвук|ультразвук\S*[^.;]{0,30}ножиц|(ножн|ніжн)\S*\s+привід|привід\S*\s+(ножн|ніжн)|(ножн|ніжн)\S*\s+(перемикач|вимикач|педал)|(перемикач|вимикач|педал)\S*\s+(ножн|ніжн)|foot\s*(switch|pedal)|(циркуляр|кругов|circular)\S*[^.;]{0,50}(зшив|сшив|степлер|stapl)|(зшив|сшив|степлер|stapl)\S*[^.;]{0,50}(циркуляр|кругов|circular)|ендоскопічн(?!\S*\s+(стійк|систем|комплекс|башт|веж))|(коагуляц|коагулюван)\S*[^.;]{0,40}(розріз|розсіка)|запаюван\S*[^.;]{0,40}суд/,
      // ультразвукові ножиці й ножний привід — Ендо, навіть якщо в описі є «кров» (коагуляція судин)
      strong: /зшиваюч\S*\s*[-–]?\s*ріжуч|ріжуч\S*\s*[-–]?\s*зшиваюч|сшивающ\S*\s*[-–]?\s*режущ|режущ\S*\s*[-–]?\s*сшивающ|(змінн|сменн)\S*\s+(касет|картридж)\S*\s+(зі?|із|с|со)\s+скоб|касет\S*\s+(зі?|із|со?)\s+скоб|троакар|трокар|trocar|(лігуюч|лигующ)\S*[^.;]{0,40}(лапароскоп|ендоскоп)|(лапароскоп|ендоскоп)\S*[^.;]{0,40}(лігуюч|лигующ)|лігуюч\S*\s+інструмент|інструмент\S*\s+лігуюч|(степлер|зшивальн\S*\s+апарат)\S*[^.;]{0,40}шкірн|шкірн\S*[^.;]{0,40}(степлер|зшивальн\S*\s+апарат)|(степлер|зшивальн\S*\s+апарат)\S*[^.;]{0,60}(ендоскоп|ендохірург|лапароскоп)|(ендоскоп|ендохірург|лапароскоп)\S*[^.;]{0,60}(степлер|зшивальн\S*\s+апарат)|(лапароскоп|ендоскоп|ендохірург)\S*\s+(рукоятк|ручк)|(рукоятк|ручк)\S*\s+(лапароскоп|ендоскоп|ендохірург)|ультразвуков\S*\s+(ручк|рукоятк)|(ручк|рукоятк)\S*\s+ультразвуков|лапаросон|lapasonic|lapa-?sonic|ножиц\S*[^.;]{0,30}ультразвук|ультразвук\S*[^.;]{0,30}ножиц|(ножн|ніжн)\S*\s+привід|привід\S*\s+(ножн|ніжн)|(ножн|ніжн)\S*\s+(перемикач|вимикач|педал)|(перемикач|вимикач|педал)\S*\s+(ножн|ніжн)|foot\s*(switch|pedal)|(циркуляр|кругов|circular)\S*[^.;]{0,50}(зшив|сшив|степлер|stapl)|(зшив|сшив|степлер|stapl)\S*[^.;]{0,50}(циркуляр|кругов|circular)|ендоскопічн(?!\S*\s+(стійк|систем|комплекс|башт|веж))|(коагуляц|коагулюван)\S*[^.;]{0,40}(розріз|розсіка)|запаюван\S*[^.;]{0,40}суд/,
      not: /тест|експрес|гістолог|рентген|імунохромат|кров|глюкоз|мікроскоп|парафін|штучн|вентиляц|швл|діаліз|аналізатор|коагулометр|інфуз|помп|ліжк|кардіограф/ },
    { id: 'electro', name: 'Електрохірургія', codes: [],
      // електрохірургічні інструменти й електроди (в т. ч. одноразові): самостійна категорія, правило про одноразові інструменти її не стосується
      re: /електрохірург|электрохирург|електрокоагул|электрокоагул|електрокаутер|электрокаутер|електроліг|электролиг|електроріз|електродисекц|діатерм|диатерм|diatherm|electrosurg|jackknife|(^|[^а-яіїєґ])вч[\s-]+(інструмент|электрод|електрод|ручк|затискач|ножиц|пінцет|кабел)|високочастотн\S*\s+(інструмент|електрод|коагулят|хірург|затискач|пінцет|ножиц)|електрод[-\s]*(петл|кульк|голк|ніж|лопатк|шпател|гачк|розсікаюч)|електрододержател|заварюва|vessel\s*seal|ligasure|лігашур|лигашур|біполярн\S*\s+(пінцет|затискач|коагулят|щипц|ножиц|електрод|інструмент)|монополярн\S*\s+(електрод|інструмент|ручк|пінцет)|аргон\S*\s*плазм/,
      not: /екг|ектг|еег|кардіограф|дефібрил|дефибрил|нейростимул|електростимул|електроміограф|електрокардіо|електроенцефало|пульсоксиметр/ }
  ];
  var CAT_BY = {}; CATS.forEach(function (c) { CAT_BY[c.id] = c; });
  var BLADE = /(^|[^а-яіїєґ])лез(о|а|ом|ам|ами|у|и)(?=[^а-яіїєґ]|$)(\s+(для|до)\s+скальпел\S*)?|(^|[^а-яіїєґ])(леза|лезо)\s+(хірург|скальпел)\S*/;
  // Хірургічний інструмент — лише те, чим працюють безпосередньо під час втручання.
  // Комплектуючі, запчастини, обслуговування й приладдя для інших інструментів не рахуються.
  var ACC_G = /(^|[^а-яіїєґ])(комплектуюч|запчаст|запасн|ремонт|обслуговув|сервіс|змащ|мастил|чистк|очищенн|стерилізац|контейнер|лоток|футляр|кейс|ящик|коробк|рукоятк|ручк|тримач|насадк|наконечник|кабел|акумулятор|батаре|педал|адаптер|заточ|підставк|стійк|штатив|сумк|органайзер|гвинт|пружин|кришк|втулк|прокладк|ущільн|ключ)\S*/g;
  var FORINSTR_G = /(для|до|під)\s+(\S+\s+){0,2}(скальпел|інструмент|ножиц|ножниц|затискач|пінцет|степлер|кліпатор|апарат|електрод|троакар|ретрактор|коагулятор)\S*/g;
  // «однораз.» (скорочено), «одноразовий», «разового використання» тощо
  var DISPOSABLE = /однораз|одн\.?\s*раз|разов\S*\s+використ|однократн|disposable|single-?use/;
  // Набір для лігування — не шовний матеріал
  // Лігатурні кліпси — це кліпси, а не шовний матеріал
  var LIGCLIP = /(лігатурн|лигатурн)\S*\s+(кліпс|клипс)|(кліпс|клипс)\S*\s+(лігатурн|лигатурн)/;
  // «Картридж (касета) з кліпсами» — це кліпси, а не інструмент і не ендо
  var CLIPCART = /(картридж|касет|магазин)\S*\s+(з|зі|із|с|со)\s+(\S+\s+){0,2}(кліпс|клипс|\bclips?\b)/;
  // Кліпсонакладач — це інструмент, а не кліпси (а «кліпси для кліпсонакладача» лишаються кліпсами)
  var CLIPAPPL = /кліпсонаклад|клипсонаклад|кліпсаплікатор|аплікатор\S*\s+(для\s+)?(кліпс|клипс)|clip\s*appl/;
  var CLIPAPPL_G = /(для|до|під)\s+(\S+\s+){0,2}(кліпсонаклад|клипсонаклад|кліпатор|клипатор|аплікатор)\S*/g;
  // Репозиційний гемостатичний кліпуючий пристрій (багаторазовий, нерж. сталь) — це інструмент, а не гемостатик
  var CLIPWORD = /кліпс|клипс|\bclips?\b|кліпатор|клипатор|кліпуюч|клипующ/;
  var CLIPDEV = /кліпуюч\S*\s+пристр|клипующ\S*\s+устр|репозиційн\S*[^.;]{0,30}кліп|кліп\S*[^.;]{0,30}репозиц/;
  // Ріжуча петля й нейтральний електрод — не хірургічний інструмент (навіть якщо код ДК «інструментальний»)
  var NOT_INSTR = /(ріжуч|режущ|різальн)\S*[^.;]{0,25}петл|петл\S*[^.;]{0,25}(ріжуч|режущ|різальн)|нейтральн\S*[^.;]{0,15}(електрод|электрод)|(електрод|электрод)\S*[^.;]{0,15}нейтральн/;
  var NOT_INSTR_G = new RegExp(NOT_INSTR.source, 'g');
  var LIGSET = /(набір|набор|комплект)\S*\s+(для\s+)?(лігув|лигиров)|(лігув|лигиров)\S*\s+(набір|набор|комплект)/;
  var DRAIN = /дренаж\S*|дренув\S*|дренір\S*|дренирован\S*|\bdrain\S*/;
  var DRAIN_G = new RegExp(DRAIN.source, 'g');
  var BLADE_G = new RegExp(BLADE.source, 'g');
  // Ознаки ниток/шва в описі (опис уже в нижньому регістрі без апострофів)
  var SUT_DESC = /нитк|нитей|нит[иь]([^а-яіїєґ]|$)|шовн|лігатур|лигатур|кетгут|атравмат\S*\s+(голк|нит|шов)|голк\S*\s+атравмат|\busp\b|(^|[^\d])\d{1,2}\/0([^\d]|$)|vicryl|вікрил|викрил|prolene|пролен|monocryl|монокрил|\bpds\b|ethilon|етилон|mersilene|safil|сафіл|surgipro|polysorb|полісорб|biosyn|caprosyn|monosyn|моносин|dafilon|premilene|optilene|поліглактин|полиглактин|полігліколев|полигликол/;
  var OTHER = { id: 'other', name: 'Інше в 3314/3316' };

  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[’ʼ'`ʹ]/g, '').replace(/ё/g, 'е').replace(/\s+/g, ' '); }
  function digits(code) { return String(code || '').split('-')[0]; }

  function catsOfItem(it, keepDisposable) {
    var code = digits(it.c), d = norm(it.d), out = [];
    CATS.forEach(function (c) {
      var hit = c.codes.some(function (p) { return code.indexOf(p) === 0; }) || c.re.test(d);
      if (hit && c.not && c.not.test(d) && !(c.strong && c.strong.test(d)) && !c.codes.some(function (p) { return code.indexOf(p) === 0; })) hit = false;
      if (hit) out.push(c.id);
    });
    // Кліпсонакладач — інструмент (не кліпси, не ендо)
    if (CLIPAPPL.test(d.replace(CLIPAPPL_G, ' ')) || CLIPDEV.test(d)) { out = out.filter(function (x) { return x !== 'clip' && x !== 'endo' && x !== 'hemo'; }); if (out.indexOf('instr') < 0) out.push('instr'); }
    var notInstr = NOT_INSTR.test(d);
    // Нитки часто публікують під кодом перев’язувального матеріалу (33141110 та сусідні): це шовний матеріал, а не пов’язки.
    // Код сам по собі пов’язку не робить, якщо в описі явно нитки/шов; власні слова пов’язки (бинт, марля…) діють як і раніше.
    if (SUT_DESC.test(d)) {
      if (code.indexOf('3314') === 0 && out.indexOf('suture') < 0 && !/сітк|сетк|\bmesh\b/.test(d)) out.push('suture');
      out = out.filter(function (x) {
        if (x !== 'dressing' && x !== 'plaster') return true;
        return CAT_BY[x].re.test(d.replace(/перевязувальн\S*|перевязочн\S*/g, ' ')); // «перев’язувальний матеріал» — це лише назва коду
      });
    }
    var ligset = LIGSET.test(d);
    if (ligset) out = out.filter(function (x) { return x !== 'suture'; });
    // Леза (в тому числі одноразові для скальпеля) — не інструмент, навіть якщо код ДК «інструментальний».
    // Скальпель чи інший інструмент у тому ж описі лишається інструментом.
    if (out.indexOf('instr') >= 0 && BLADE.test(d) && !CAT_BY.instr.re.test(d.replace(BLADE_G, ' '))) out = out.filter(function (x) { return x !== 'instr'; });
    if (out.indexOf('instr') >= 0 && (new RegExp(ACC_G.source).test(d) || new RegExp(FORINSTR_G.source).test(d)) &&
        !CAT_BY.instr.re.test(d.replace(FORINSTR_G, ' ').replace(ACC_G, ' '))) out = out.filter(function (x) { return x !== 'instr'; });
    // Одноразові хірургічні інструменти не цікавлять (одноразові касети, халати, покриття, шовний тощо цього правила не стосується)
    if (!keepDisposable && out.indexOf('instr') >= 0 && DISPOSABLE.test(d)) out = out.filter(function (x) { return x !== 'instr'; });
    // Код 3314* (одноразові/витратні матеріали): інструмент під цим кодом — одноразовий, не цікавить (напр. гінекологічне дзеркало 33141000-0).
    // Виняток: усе, де в описі кліпси/кліпатор — лишається як було.
    if (!keepDisposable && code.indexOf('3314') === 0 && out.indexOf('instr') >= 0 && !CLIPWORD.test(d)) out = out.filter(function (x) { return x !== 'instr'; });
    // Системи дренування — не інструмент (ні за кодом, ні за словами), якщо в описі немає власне інструмента.
    if (out.indexOf('instr') >= 0 && DRAIN.test(d) && !CAT_BY.instr.re.test(d.replace(DRAIN_G, ' '))) out = out.filter(function (x) { return x !== 'instr'; });
    if (out.indexOf('instr') >= 0 && notInstr && !CAT_BY.instr.re.test(d.replace(NOT_INSTR_G, ' '))) out = out.filter(function (x) { return x !== 'instr'; });
    if (out.indexOf('kit') >= 0) out = out.filter(function (x) { return x !== 'drape'; });
    // Ендо (касети для апаратів і шовних апаратів) і сітки — самостійні категорії: без інструмента, покриттів, шовного тощо.
    if (out.indexOf('clip') >= 0 && (LIGCLIP.test(d) || CLIPCART.test(d) || (out.indexOf('instr') >= 0 && !CAT_BY.instr.re.test(d)))) out = ['clip'];   // кліпси з «інструментальним» кодом ДК — усе одно кліпси
    else if (out.indexOf('endo') >= 0) out = ['endo'];
    else if (out.indexOf('usgen') >= 0) out = ['usgen'];
    else if (out.indexOf('electro') >= 0) out = ['electro'];
    else if (out.indexOf('lap') >= 0) out = ['lap'];
    else if (out.indexOf('retr') >= 0) out = ['retr'];
    else if (out.indexOf('mesh') >= 0) out = ['mesh'];
    // Шовний матеріал і гемостатики — самостійні: позиція з них не потрапляє в інші категорії.
    if (out.indexOf('suture') >= 0 || out.indexOf('hemo') >= 0) out = out.filter(function (x) { return x === 'suture' || x === 'hemo'; });
    else if (out.indexOf('glue') >= 0) out = ['glue'];   // хірургічний клей — лише клей, без пов’язок і покриттів
    if (!out.length) CATS.forEach(function (c) { if ((c.fallback || []).some(function (p) { return code.indexOf(p) === 0; }) && !(ligset && c.id === 'suture') && !(notInstr && c.id === 'instr')) out.push(c.id); });
    return out;
  }

  // Розбір тендеру (кешується, бо фільтри перераховуються часто)
  // Товари, які не цікавлять: позиції з ними не рахуються, а тендер лише з ними прихований
  var EXCL_ITEM = /рукавич|рукавиц|перчат|маск[аиоу]?([^а-яіїєґ]|$)|маски|масок|відріз\S*\s+марл|отрез\S*\s+марл|бахіл|бахил|шапочк|шапк|ковпак|колпак|берет|костюм|нарукавник|фартух|фартук|комбінезон|комбинезон|сорочк|рубашк|штани|брюки|одяг|одежд|джгут|жгут/;
  // Дренажі не цікавлять, крім Блейк (окрема категорія)
  // Ортопедичний інструмент (набори для еластичних стрижнів, направляючі дроти, остеосинтез) не цікавить
  var ORTHO = /еластичн\S*\s+(стрижн|стержн)|(стрижн|стержн)\S*\s+еластичн|(інтрамедулярн|інтрамедуллярн)\S*\s+(стрижн|стержн|цвях|гвозд)|направляюч\S*\s+дріт|направляющ\S*\s+проволок|остеосинтез|кіршнер|кишнер/;
  var DRAIN_SYS = /систем\S*\s+(для\s+)?дренув|систем\S*\s+дренаж|дренажн\S*\s+систем|дренувальн\S*\s+систем|drainage\s+system/;
  // Халати — ваш товар, навіть якщо в описі є інший одяг (напр. «комплект: халат, шапочка»)
  // Вата, гіпсові й марлеві бинти, клейонка, пелюшки не цікавлять
  var EXCL_ITEM2 = /(^|[^а-яіїєґ])ват(а|и|і|у|ою|н|ян)\S*|(бинт|бінт)\S*[^.;]{0,40}(гіпс|гипс|марлев)|(гіпс|гипс)\S*[^.;]{0,40}(бинт|бінт)|марлев\S*[^.;]{0,40}(бинт|бінт)|клейонк|клеёнк|клеенк|пелюшк|пеленк|підгузк|подгузк|підгузн/;
  // Катетери (нелатон, фолея й усі інші) та дренажі (редон й усі інші, крім Блейк) не цікавлять;
  // виняток: покриття з дренажною кишенею чи пакетом (власні слова покриттів)
  var CATH = /катетер|cathet|нелатон|nelaton|foley|(^|[^а-яіїєґ])фол{1,2}е(я|ї|ю|єм)(?=[^а-яіїєґ]|$)/;
  var REDON = /редон|redon/;
  var DRAPE_WORDS = /покритт|покрыти|простирадл|простын|плівк|пленк|драп|drape/;
  // Марля в будь-якому вигляді (відрізи, серветки, бинти, тампони, кульки) не цікавить
  var GAUZE = /марл|gauze/;
  // Мішки для екстракції й відсмоктувачі не цікавлять
  var BAG_EXTR = /(мішок|мішк|мешок|мешк)\S*[^.;]{0,30}(екстракц|экстракц|витяг|извлеч)|(екстракц|экстракц)\S*[^.;]{0,30}(мішок|мішк|мешок|мешк)|ендомішк|endobag|endo\s*bag|specimen\s*(retrieval|bag)/;
  var SUCTION = /відсмоктувач|отсасывател/;
  // Вакуумні насоси, електроди будь-якого виду й пакети з буферним сольовим розчином не цікавлять
  var VACPUMP = /(насос|помп)\S*\s+вакуум|вакуум\S*\s+(насос|помп)/;
  var ELECTRODE = /(електрод|электрод)(а|и|ів|у|ом|ами|ах|і|ові|ов|ы)?(?![а-яіїєґ])/;
  // Світильники й насоси (помпи) будь-якого виду не цікавлять
  var LIGHTPUMP = /світильн|светильн|(^|[^а-яіїєґ])(насос|помп)/;
  // Ендоскопічні електрохірургічні наконечники/електроди — це Ендо, а не «електроди, що не цікавлять»
  var ENDO_MARK = /ендоскопічн(?!\S*\s+(стійк|систем|комплекс|башт|веж))|(коагуляц|коагулюван)\S*[^.;]{0,40}(розріз|розсіка)|запаюван\S*[^.;]{0,40}суд/;
  // Системи ендоскопічної візуалізації (4К, відеосистеми, інсуфлятори, телескопи, камери) не цікавлять, якщо в позиції немає власне Ендо-товарів
  var ENDO_VIS = /візуаліз|визуализ|інсуфлятор|insufflat|(^|[^а-яіїєґ])телескоп(и|ів|ом|ами|а|у)?(?![а-яіїєґ])|відеосистем|видеосистем|відеоендоскоп|відеопроцесор|ендоскопічн\S*\s+(відео)?камер/;
  var ENDO_HARD = /касет|степлер|зшив|сшив|троакар|трокар|trocar|ножиц|щипц|електрохірург|коагуляц|запаюван/;
  var SALINE = /буферн\S*[^.;]{0,30}розчин|сольов\S*[^.;]{0,30}розчин|розчин\S*[^.;]{0,30}(буферн|сольов)/;
  // Затискачі (кліпси, клеми) для пуповини не цікавлять
  var CORD_WORD = /пуповин|пупков|пупов|umbilical/;
  var CLAMP_WORD = /затиск|зажим|клем|кліпс|клипс|clamp|clip/;
  function excluded(d) {
    if (GAUZE.test(d)) return true;
    if (ENDO_VIS.test(d) && !ENDO_HARD.test(d)) return true;
    if (LIGHTPUMP.test(d)) return true;
    if (BAG_EXTR.test(d) || SUCTION.test(d) || VACPUMP.test(d) || (ELECTRODE.test(d) && !ENDO_MARK.test(d)) || SALINE.test(d)) return true;
    if (/лазер|laser/.test(d)) return true;   // лазери не цікавлять (у тендері зі стійкою їх підтягує classifyItems)
    if (CORD_WORD.test(d) && CLAMP_WORD.test(d)) return true;
    if (EXCL_ITEM.test(d) && !/халат/.test(d)) return true;
    if (ORTHO.test(d) || EXCL_ITEM2.test(d)) return true;
    // Дренажі: цікавлять лише Блейк. Усі інші (в тому числі металеві, з троакаром чи затискачем) не цікавлять.
    var blake = /блейк(?!с)|blake(?!s)/.test(d);
    if (DRAIN_SYS.test(d) && !blake) return true;
    if (blake) return false;
    if (DRAIN.test(d) && /метал/.test(d)) return true;
    // виняток: покриття з дренажною кишенею чи пакетом (власні слова покриттів)
    if (DRAPE_WORDS.test(d)) return false;
    if (CATH.test(d) || REDON.test(d)) return true;
    if (DRAIN.test(d)) return true;
    return false;
  }
  // Розбір позицій тендеру за категоріями (одна й та сама логіка в додатку й у скрипті вивантаження)
  function classifyItems(t) {
    var cats = {}, items = (t.items || []).map(function (it) {
      if (excluded(norm(it.d))) return { it: it, cats: [], excl: true };
      var cs = catsOfItem(it);
      if (!cs.length && catsOfItem(it, true).indexOf('instr') >= 0) return { it: it, cats: [], excl: true };
      cs.forEach(function (c) { cats[c] = (cats[c] || 0) + 1; }); return { it: it, cats: cs };
    });
    // Якщо в тендері є лапароскопічна стійка, усі його позиції (комплектуючі, лазери, електрохірургія…) йдуть у цю ж категорію
    if (cats.lap) { cats = { lap: items.length }; items = items.map(function (x) { return { it: x.it, cats: ['lap'] }; }); }
    return { cats: cats, items: items, allExcl: items.length > 0 && items.every(function (x) { return x.excl; }) };
  }
  // Тендери, які не показуємо взагалі (за назвою тендеру)
  var HIDE_TITLE = /стоматолог\S*\s+(матеріал|материал)|(матеріал|материал)\S*\s+стоматолог/i;
  // Переговорні процедури (звичайна й скорочена) не аналізуємо
  var HIDE_PMT = /^negotiation/;
  // @@srv-end
  // ---------- Прибрані товари: співробітник прибрав позицію (за назвою) з категорії; спільний список з Google-скрипта ----------
  // і навпаки — додав позицію в категорію (запис з plus). Ключ позиції → { категорія: запис }; RMV — версія списку (скидає кеш розбору тендерів)
  var RM = {}, PL = {}, RMV = 0;
  // Ключ позиції — короткий відбиток її повної назви (cyrb53): назва буває на сотні символів, а запит до скрипта має бути коротким
  function rmKey(d) {
    var str = norm(d).replace(/[«»"“”„]/g, '').trim(), h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 'h' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  function rmIndex() { RM = {}; PL = {}; (S.rm || []).forEach(function (x) { if (x && x.k && x.c) { var M = x.plus ? PL : RM; (M[x.k] || (M[x.k] = {}))[x.c] = x; } }); RMV++; }
  function setRm(list) { if (!Array.isArray(list)) return; S.rm = list; save(); rmIndex(); }
  function info(t) {
    if (t._i && t._i.mod === t.mod && t._i.rv === RMV) return t._i;
    var cl = classifyItems(t), cats = cl.cats, items = cl.items, allExcl = cl.allExcl;
    if (S.rm && S.rm.length) {
      var any = false;
      items = items.map(function (x) {
        var key = rmKey(x.it.d), R = RM[key], P = PL[key]; if (!R && !P) return x;
        var cs = x.cats, rm = [], pl = [];
        if (R) { rm = cs.filter(function (c) { return R[c]; }).map(function (c) { return R[c]; }); cs = cs.filter(function (c) { return !R[c]; }); }
        if (P) Object.keys(P).forEach(function (c) { if (CAT_BY[c] && cs.indexOf(c) < 0) { cs = cs.concat(c); pl.push(P[c]); } });
        if (!rm.length && !pl.length) return x;
        any = true; return { it: x.it, cats: cs, excl: !!x.excl && !pl.length, rm: rm.length ? rm : null, plus: pl.length ? pl : null };
      });
      if (any) { cats = {}; items.forEach(function (x) { x.cats.forEach(function (c) { cats[c] = (cats[c] || 0) + 1; }); }); allExcl = items.length > 0 && items.every(function (x) { return x.excl; }); }
    }
    // Пошук: назва, замовник, позиції, а також переможці (назва й ЄДРПОУ) та всі учасники
    var hay = norm([t.t, t.org, t.edr, t.tid, t.loc, t.reg].concat((t.items || []).map(function (i) { return i.d; }),
      (t.win || []).map(function (w) { return (w.n || '') + ' ' + (w.e || ''); }), t.ppl || []).join(' | '));
    var i = { mod: t.mod, rv: RMV, cats: cats, catList: Object.keys(cats), items: items, matched: items.filter(function (x) { return x.cats.length; }).length, hay: hay, region: regionName(t.reg), group: statusGroup(t.st), allExcl: allExcl };
    try { Object.defineProperty(t, '_i', { value: i, enumerable: false, configurable: true, writable: true }); } catch (e) { /* ignore */ }
    return i;
  }

  // ---------- Довідники ----------
  var STATUS = {
    'active.enquiries': 'Період уточнень', 'active.tendering': 'Подання пропозицій',
    'active.pre-qualification': 'Прекваліфікація', 'active.pre-qualification.stand-still': 'Прекваліфікація',
    'active.auction': 'Аукціон', 'active.qualification': 'Кваліфікація', 'active.qualification.stand-still': 'Кваліфікація',
    'active.awarded': 'Пропозиції розглянуто', 'active': 'Активна', 'active.stage2.pending': 'Очікує другого етапу', 'active.stage2.waiting': 'Очікує другого етапу',
    'complete': 'Завершена', 'unsuccessful': 'Не відбулася', 'cancelled': 'Скасована'
  };
  var GROUPS = [
    { id: 'open', name: 'Подання пропозицій' }, { id: 'review', name: 'Розгляд' },
    { id: 'done', name: 'Завершені' }, { id: 'fail', name: 'Не відбулися' }
  ];
  function statusGroup(st) {
    st = st || '';
    if (st === 'active.enquiries' || st === 'active.tendering') return 'open';
    if (st === 'complete') return 'done';
    if (st === 'unsuccessful' || st === 'cancelled') return 'fail';
    return 'review';
  }
  function statusName(st) { return STATUS[st] || st || 'Невідомо'; }
  var TYPES = {
    belowThreshold: 'Спрощена закупівля', aboveThreshold: 'Відкриті торги з особливостями', aboveThresholdUA: 'Відкриті торги',
    aboveThresholdEU: 'Відкриті торги з публікацією англійською', priceQuotation: 'Запит ціни (електронний каталог)',
    reporting: 'Звіт про договір', negotiation: 'Переговорна процедура', 'negotiation.quick': 'Переговорна скорочена',
    competitiveDialogueUA: 'Конкурентний діалог', competitiveDialogueEU: 'Конкурентний діалог з публікацією англійською',
    'competitiveDialogueUA.stage2': 'Конкурентний діалог, 2 етап', 'competitiveDialogueEU.stage2': 'Конкурентний діалог англ., 2 етап',
    closeFrameworkAgreementUA: 'Рамкова угода', closeFrameworkAgreementSelectionUA: 'Відбір за рамковою угодою',
    competitiveOrdering: 'Відбір у динамічній системі', requestForProposal: 'Запит пропозицій', esco: 'Енергосервіс',
    simple: 'Закупівля без системи', 'aboveThresholdUA.defense': 'Оборонні торги', 'simple.defense': 'Оборонна спрощена'
  };
  function typeName(p) { return TYPES[p] || p || 'Інший вид'; }
  // @@srv-begin
  var REGIONS = ['м. Київ', 'Вінницька обл.', 'Волинська обл.', 'Дніпропетровська обл.', 'Донецька обл.', 'Житомирська обл.', 'Закарпатська обл.',
    'Запорізька обл.', 'Івано-Франківська обл.', 'Київська обл.', 'Кіровоградська обл.', 'Луганська обл.', 'Львівська обл.', 'Миколаївська обл.',
    'Одеська обл.', 'Полтавська обл.', 'Рівненська обл.', 'Сумська обл.', 'Тернопільська обл.', 'Харківська обл.', 'Херсонська обл.',
    'Хмельницька обл.', 'Черкаська обл.', 'Чернівецька обл.', 'Чернігівська обл.', 'АР Крим', 'м. Севастополь'];
  // Порядок видів у фільтрі: спершу найпоширеніші
  var TYPE_ORDER = ['aboveThreshold', 'belowThreshold', 'priceQuotation', 'reporting', 'aboveThresholdUA', 'aboveThresholdEU',
    'competitiveOrdering', 'requestForProposal', 'closeFrameworkAgreementUA', 'closeFrameworkAgreementSelectionUA', 'competitiveDialogueUA', 'competitiveDialogueEU',
    'competitiveDialogueUA.stage2', 'competitiveDialogueEU.stage2', 'aboveThresholdUA.defense', 'simple.defense', 'esco'];
  function regionName(r) {
    r = String(r || '').trim().replace(/\s+/g, ' '); if (!r) return 'Регіон не вказано';
    if (/^(м\.?\s*)?київ$/i.test(r)) return 'м. Київ';
    if (/^(м\.?\s*)?севастополь$/i.test(r)) return 'м. Севастополь';
    if (/крим/i.test(r)) return 'АР Крим';
    var m = /^(.+?)\s+(область|обл\.?)$/i.exec(r); if (m) r = m[1];
    var low = r.toLowerCase();
    for (var i = 0; i < REGIONS.length; i++) if (REGIONS[i].toLowerCase().indexOf(low + ' ') === 0) return REGIONS[i];
    return m ? m[1] + ' обл.' : r;
  }
  // Повні списки для фільтрів: усі регіони й види, навіть якщо тендерів з ними ще немає
  // @@srv-end
  function regionList(extra) { var out = REGIONS.slice(); Object.keys(extra || {}).forEach(function (r) { if (out.indexOf(r) < 0) out.push(r); }); return out; }
  function typeList(extra) { var out = TYPE_ORDER.slice(); Object.keys(extra || {}).forEach(function (t) { if (t && out.indexOf(t) < 0) out.push(t); }); return out; }

  // ---------- Стан ----------
  var DEF_F = { cats: [], period: '30', from: '', to: '', region: '', type: '', status: '', min: '30000', sort: 'new', q: '' };
  var MIN_OPTS = [['', 'Будь-яка сума'], ['30000', 'Понад 30 000 ₴'], ['100000', 'Понад 100 000 ₴'], ['500000', 'Понад 500 000 ₴'], ['1000000', 'Понад 1 000 000 ₴']];
  function defaults() { return { url: '', key: '', since: '', lastSync: 0, prevOpen: 0, lastOpen: 0, server: null, starred: {}, f: JSON.parse(JSON.stringify(DEF_F)) }; }
  var S = defaults();
  var ALL = [];            // тендери в пам’яті
  var BY = {};

  function load() {
    try { var raw = root.localStorage.getItem(KEY); if (raw) { var o = JSON.parse(raw); S = Object.assign(defaults(), o); S.f = Object.assign(JSON.parse(JSON.stringify(DEF_F)), o.f || {}); } } catch (e) { S = defaults(); }
    S.prevOpen = S.lastOpen || 0; S.lastOpen = Date.now(); save(); rmIndex();
  }
  function save() { try { root.localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* немає місця */ } }

  // ---------- Сховище тендерів (IndexedDB, а якщо його немає — пам’ять) ----------
  var mem = {};
  var idb = null;
  function openDb() {
    if (idb) return idb;
    idb = new Promise(function (res) {
      if (!root.indexedDB) return res(null);
      var rq; try { rq = root.indexedDB.open('medtender', 1); } catch (e) { return res(null); }
      rq.onupgradeneeded = function () { rq.result.createObjectStore('tenders', { keyPath: 'id' }); };
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { res(null); };
    });
    return idb;
  }
  function dbAll() {
    return openDb().then(function (db) {
      if (!db) return Object.keys(mem).map(function (k) { return mem[k]; });
      return new Promise(function (res) { var rq = db.transaction('tenders').objectStore('tenders').getAll(); rq.onsuccess = function () { res(rq.result || []); }; rq.onerror = function () { res([]); }; });
    });
  }
  function dbPut(list) {
    return openDb().then(function (db) {
      if (!db) { list.forEach(function (t) { mem[t.id] = t; }); return; }
      return new Promise(function (res) { var tx = db.transaction('tenders', 'readwrite'); var os = tx.objectStore('tenders'); list.forEach(function (t) { os.put(t); }); tx.oncomplete = res; tx.onerror = res; tx.onabort = res; });
    });
  }
  function dbClear() {
    return openDb().then(function (db) {
      mem = {}; if (!db) return;
      return new Promise(function (res) { var tx = db.transaction('tenders', 'readwrite'); tx.objectStore('tenders').clear(); tx.oncomplete = res; tx.onerror = res; });
    });
  }

  function init() {
    load();
    return dbAll().then(function (list) { ALL = list; BY = {}; ALL.forEach(function (t) { BY[t.id] = t; }); return ALL.length; });
  }

  function clean(t) { var o = {}; Object.keys(t).forEach(function (k) { if (k !== '_i') o[k] = t[k]; }); return o; }
  function merge(list) {
    var add = 0, upd = 0, fresh = [];
    list.forEach(function (t) {
      if (!t || !t.id) return;
      t = clean(t);
      if (BY[t.id]) { if ((t.mod || '') < (BY[t.id].mod || '')) return; var i = ALL.indexOf(BY[t.id]); ALL[i] = t; upd++; } else { ALL.push(t); add++; }
      BY[t.id] = t; fresh.push(t);
    });
    return dbPut(fresh).then(function () { return { added: add, updated: upd }; });
  }

  // ---------- Синхронізація з Google-скриптом ----------
  // Прибирає те, що Google додає при кількох акаунтах (/u/1/), пробіли й зайві параметри
  function normUrl(u) {
    u = String(u || '').replace(/\s+/g, '');
    u = u.replace(/^(https:\/\/script\.google\.com)\/(a\/macros\/[^/]+|macros)\/u\/\d+\//, '$1/$2/');
    u = u.replace(/[?#].*$/, '');
    return u;
  }
  function validUrl(u) { return /^https:\/\/script\.google(usercontent)?\.com\/.+/.test(normUrl(u)); }

  // ---------- Короткі коди скриптів для посилань ----------
  // Посилання-запрошення має вигляд …/#em, а не …/#s=<адреса скрипта>. Відповідність «код → адреса скрипта»
  // лежить у файлі clients.json поруч із сайтом: { "em": "https://script.google.com/macros/s/…/exec" }.
  // Код: латинські літери, цифри й дефіс, 2–31 знак; «admin» зайнятий (ручне введення адреси).
  var CODE_RE = /^[a-z0-9][a-z0-9-]{1,30}$/;
  var codesP = null;
  function codes() {
    if (!codesP) {
      codesP = root.fetch('clients.json', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : {}; })
        .then(function (j) {
          var out = {};
          Object.keys(j || {}).forEach(function (k) {
            var c = String(k).toLowerCase();
            if (CODE_RE.test(c) && c !== 'admin' && typeof j[k] === 'string' && validUrl(j[k])) out[c] = normUrl(j[k]);
          });
          return out;
        })
        .catch(function () { codesP = null; return {}; });   // немає мережі: наступного разу спробуємо ще
    }
    return codesP;
  }
  function codeFromHash(h) {
    var m = /^#([a-z0-9][a-z0-9-]{1,30})$/i.exec(String(h || ''));
    return m && m[1].toLowerCase() !== 'admin' ? m[1].toLowerCase() : '';
  }
  function urlByCode(code) { return codes().then(function (m) { return m[String(code || '').toLowerCase()] || ''; }); }
  function codeByUrl(url) {
    url = normUrl(url);
    return codes().then(function (m) { var k = Object.keys(m).filter(function (c) { return m[c] === url; })[0]; return k || ''; });
  }
  function err(code, detail) { var e = new Error(code); e.code = code; e.detail = detail; return e; }
  function getPage(url, since) {
    var u = url.trim() + (url.indexOf('?') >= 0 ? '&' : '?') + 'limit=' + PAGE + (since ? '&since=' + encodeURIComponent(since) : '') + authQ();
    return api.fetch(u, { redirect: 'follow', cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw err('HTTP', r.status);
      return r.json().catch(function () { throw err('NOT_JSON'); });
    }, function () { throw err('NETWORK'); }).then(function (j) {
      authFail(j, url);
      if (!j || j.ok !== true || j.app !== 'medtender') throw err(j && j.error ? 'SERVER' : 'NOT_OURS', j && (j.message || j.error));
      return j;
    });
  }
  var syncing = null;
  function sync(opts) {
    opts = opts || {};
    if (syncing) return syncing;
    var url = normUrl(opts.url || S.url);
    if (!validUrl(url)) return Promise.reject(err('NO_URL'));
    var since = opts.url && opts.url !== S.url ? '' : S.since;
    // Старий скрипт (v1) рахував курсор за часом зміни тендеру й губив тендери, знайдені пізніше.
    // Поки скрипт не v2, щоразу забираємо весь список; після переходу на v2 — один повний раз.
    if (S.apiV !== 2) since = '';
    // Самовідновлення: якщо в браузері набагато менше тендерів, ніж на сервері (сховище браузера стерлося,
    // а курсор лишився), забираємо всю базу заново, а не лише зміни
    if (since && (!ALL.length || (S.total > 0 && ALL.length < S.total * 0.9))) since = '';
    var tot = { added: 0, updated: 0, pages: 0 };
    syncing = authEnsure().then(function () { return (function step(guard) {
      return getPage(url, since).then(function (j) {
        tot.pages++;
        return merge(j.tenders || []).then(function (r) {
          tot.added += r.added; tot.updated += r.updated; since = j.next || since;
          S.url = url.trim(); S.since = since; S.apiV = j.v || 1; S.server = j.server || null; S.exp = j.exp || null; S.total = j.total; S.lastSync = Date.now(); save();
          if (j.more && guard < 60) return step(guard + 1);
          return tot;
        });
      });
    })(0); }).then(function (r) { syncing = null; return r; }, function (e) { syncing = null; throw e; });
    return syncing;
  }
  // Вивантаження в Google-таблицю: скрипт сам виконує роботу, додаток лише просить запустити її зараз
  var exporting = null;
  var BUSY_TRIES = 3, BUSY_WAIT_MS = 15000;   // скрипт зайнятий (іде збір): чекаємо й повторюємо самі, до трьох разів
  function exportNow() {
    if (exporting) return exporting;
    var url = normUrl(S.url);
    if (!validUrl(url)) return Promise.reject(err('NO_URL'));
    var u = url + '?action=export&key=' + encodeURIComponent(S.key || '');
    var tries = 0;
    function once() {
      return authEnsure().then(function () { return api.fetch(u + authQ(), { redirect: 'follow', cache: 'no-store' }); }).then(function (r) {
        if (!r.ok) throw err('HTTP', r.status);
        return r.json().catch(function () { throw err('NOT_JSON'); });
      }, function () { throw err('NETWORK'); }).then(function (j) {
        authFail(j, url);
        if (!j || j.app !== 'medtender') throw err('NOT_OURS');
        if (j.tenders) throw err('OLD_SCRIPT');
        if (!j.ok && j.error === 'BUSY') {
          if (tries++ < BUSY_TRIES) return new Promise(function (res) { setTimeout(res, BUSY_WAIT_MS); }).then(once);
          throw err('BUSY', j.message);
        }
        if (!j.ok && (j.error === 'NO_KEY' || j.error === 'BAD_KEY' || j.error === 'NO_SERVER_KEY')) throw err(j.error, j.message);
        if (!j.ok) throw err('EXPORT', j.message || j.error);
        return j;
      });
    }
    exporting = once().then(function (j) {
      S.exp = Object.assign({}, S.exp || {}, { on: true, at: Date.now(), added: j.added || 0, winners: j.winners || 0, err: '' }); save();
      exporting = null; return j;
    }, function (e) { exporting = null; throw e; });
    return exporting;
  }
  // ---------- Вхід через Google ----------
  // Якщо скрипт захищено (auth.gs), він без підтвердження входу відповідає {error:'AUTH_REQUIRED', auth:{clientId}}.
  // Тоді додаток показує кнопку «Увійти через Google», отримує від Google підписаний токен (діє 1 годину)
  // і додає його до кожного запиту (&idt=…). Скрипт сам перевіряє підпис і пошту за своїм списком.
  // Новий скрипт одразу міняє вхід Google на пропуск сайту на 30 днів (action=login): далі запити йдуть з пропуском,
  // і входити знову треба лише раз на місяць (або після «Вийти»).
  // Незахищений скрипт про вхід нічого не каже — тоді все працює як раніше.
  var GSI_SRC = 'https://accounts.google.com/gsi/client', gsiP = null, gsiFor = '', tokWait = [], prompted = false;
  function jwtBody(t) { try { var b = String(t).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(decodeURIComponent(escape(root.atob(b + '==='.slice((b.length + 3) % 4))))); } catch (e) { return {}; } }
  function tokOk() { return !!S.idt && (jwtBody(S.idt).exp || 0) * 1000 > Date.now() + 90e3; }
  function sessOk() { return !!S.sess && (S.sessExp || 0) > Date.now() + 60e3; }
  function authCur() { return sessOk() ? S.sess : tokOk() ? S.idt : ''; }
  // cl — з якого пристрою запит (для журналу відвідувань адміністратора): pc — версія для комп’ютера, mob — телефон
  var CL = /pc\.html$/.test(location.pathname) ? 'pc' : 'mob';
  function authQ() { var t = authCur(); return t ? '&cl=' + CL + '&idt=' + encodeURIComponent(t) : ''; }
  function authFail(j, url) {
    if (!j || j.app !== 'medtender' || !j.auth || !/^AUTH_/.test(j.error || '')) return;
    S.authCid = String(j.auth.clientId || ''); S.authUrl = url;
    if (j.error === 'AUTH_DENIED') { S.authDenied = j.email || S.authEmail || ''; S.idt = ''; S.sess = ''; save(); wipeData(); throw err('AUTH_DENIED', S.authDenied); }
    // AUTH_INVALID: свіжий токен, а скрипт його не прийняв — це налаштування (CLIENT_ID), а не людина; без автоповторів
    S.authBad = j.error === 'AUTH_INVALID'; S.idt = ''; S.sess = ''; save(); throw err(S.authBad ? 'AUTH_INVALID' : 'AUTH', j.message || j.error);
  }
  // Учасник, якого прибрали зі списку, втрачає і збережені на пристрої тендери
  function wipeData() { ALL = []; BY = {}; S.since = ''; S.lastSync = 0; save(); dbClear(); if (api.onWipe) api.onWipe(); }
  function loadGsi() {
    if (gsiP) return gsiP;
    gsiP = new Promise(function (res, rej) {
      if (root.google && root.google.accounts && root.google.accounts.id) return res();
      var sc = root.document.createElement('script'); sc.src = GSI_SRC; sc.async = true;
      sc.onload = function () { res(); }; sc.onerror = function () { gsiP = null; rej(err('NETWORK')); };
      root.document.head.appendChild(sc);
    });
    return gsiP;
  }
  function gsi() {
    if (!S.authCid) return Promise.reject(err('AUTH'));
    return loadGsi().then(function () {
      var id = root.google.accounts.id;
      if (gsiFor !== S.authCid) {
        id.initialize({ client_id: S.authCid, callback: function (r) { if (r && r.credential) setTok(r.credential); }, auto_select: true, itp_support: true, use_fedcm_for_prompt: true, cancel_on_tap_outside: false });
        gsiFor = S.authCid;
      }
      return id;
    });
  }
  function setTok(t) {
    var b = jwtBody(t);
    S.idt = t; S.authEmail = b.email || ''; S.authDenied = ''; S.authBad = false; save();
    // Міняємо вхід Google на пропуск сайту на місяць. Старий скрипт пропуску не видає — тоді працюємо з годинним токеном, як раніше.
    var url = S.url || S.authUrl;
    var p = url ? api.fetch(url.trim() + (url.indexOf('?') >= 0 ? '&' : '?') + 'action=login&limit=1&cl=' + CL + '&idt=' + encodeURIComponent(t), { redirect: 'follow', cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.app === 'medtender' && j.action === 'login' && j.sess) { S.sess = String(j.sess); S.sessExp = Number(j.exp) * 1000; S.sessMode = true; save(); } }, function () {})
      : Promise.resolve();
    p.then(function () {
      var w = tokWait; tokWait = []; w.forEach(function (f) { f(t); });
      if (api.onAuth) api.onAuth(S.authEmail);
    });
  }
  // Тихий вхід: якщо людина вже входила на цьому пристрої, Google підтверджує без кліків
  function authSilent(ms) {
    return gsi().then(function (id) {
      return new Promise(function (res, rej) {
        var done = false, to = setTimeout(function () { fin(false); }, ms || 6000);
        function fin(t) { if (done) return; done = true; clearTimeout(to); var i = tokWait.indexOf(ok); if (i >= 0) tokWait.splice(i, 1); if (t) res(t); else rej(err('AUTH')); }
        function ok(t) { fin(t); }
        tokWait.push(ok);
        try { id.prompt(function (n) { if (n && ((n.isNotDisplayed && n.isNotDisplayed()) || (n.isSkippedMoment && n.isSkippedMoment()))) fin(false); }); } catch (e) { fin(false); }
      });
    });
  }
  // Перед запитом: якщо скрипт вимагає входу, а токен застарів — пробуємо оновити тихо; не вийшло — йдемо без нього
  function authEnsure() {
    // З пропуском на місяць тихо нічого не оновлюємо: минув місяць — людина входить сама
    if (!S.authCid || authCur() || S.sessMode || S.authDenied || S.authBad || !root.document) return Promise.resolve();
    return authSilent(6000).then(function () {}, function () {});
  }
  // Кнопка «Увійти через Google» у вказаному елементі; після входу спрацьовує api.onAuth
  function authButton(el, wide) {
    if (!el) return;
    gsi().then(function (id) {
      el.innerHTML = '';
      id.renderButton(el, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', logo_alignment: 'left', locale: 'uk', width: wide || 280 });
      if (!prompted && !S.authDenied && !S.authBad) { prompted = true; try { id.prompt(); } catch (e) { /* ignore */ } }
    }, function () { el.textContent = 'Не вдалося завантажити вхід Google. Перевірте інтернет і оновіть сторінку.'; });
  }
  function authOut() {
    S.idt = ''; S.sess = ''; S.sessExp = 0; S.authEmail = ''; prompted = true; save();
    try { if (root.google && root.google.accounts) root.google.accounts.id.disableAutoSelect(); } catch (e) { /* ignore */ }
  }
  // lock: сайт закритий екраном входу — на пристрої ніхто не увійшов, доступ відкликано або минув місяць від входу
  function authState() {
    var need = !!S.authCid, lock = !need ? '' : S.authDenied ? 'AUTH_DENIED' : (!S.authEmail || (S.sessMode && !sessOk())) ? 'AUTH' : '';
    return { need: need, ok: !!authCur(), email: S.authEmail || '', denied: S.authDenied || '', bad: !!S.authBad, url: S.authUrl || '', until: sessOk() ? S.sessExp : 0, lock: lock };
  }

  function errText(e) {
    var c = e && e.code;
    if (c === 'AUTH') return 'Скрипт захищено: увійдіть через Google, щоб отримати дані.';
    if (c === 'AUTH_INVALID') return 'Скрипт не прийняв вхід Google: ' + String(e.detail || '').slice(0, 200) + ' Перевірте CLIENT_ID у властивостях скрипта — він має збігатися з ідентифікатором клієнта з Google Cloud.';
    if (c === 'AUTH_DENIED') return 'Пошта ' + (e.detail || 'цього акаунта') + ' не має доступу. Попросіть власника додати її до списку або увійдіть іншим акаунтом.';
    if (c === 'NO_URL') return 'Вставте URL веб-додатка з Google Apps Script. Він починається з https://script.google.com/';
    if (c === 'NETWORK') return 'Немає зв’язку з Google. Перевірте інтернет і спробуйте ще раз.';
    if (c === 'HTTP' && e.detail === 404) return 'Google не знайшов скрипт за цим URL (помилка 404). Потрібен «URL веб-додатка» з вікна «Керування розгортаннями», що закінчується на /exec, а не /dev і не адреса редактора. Якщо розгортання видалено чи архівовано, створіть нове.';
    if (c === 'HTTP' && (e.detail === 401 || e.detail === 403)) return 'Google не пускає до скрипта (помилка ' + e.detail + '). У розгортанні має бути доступ «Усі», а не «Будь-хто з обліковим записом Google».';
    if (c === 'HTTP') return 'Google відповів помилкою ' + e.detail + '. Спробуйте ще раз за хвилину.';
    if (c === 'NOT_JSON') return 'За цим URL відкривається не скрипт TenderBase. Перевірте, що скопіювали «URL веб-додатка» і доступ «Усі».';
    if (c === 'NOT_OURS') return 'За цим URL працює інший скрипт. Потрібен URL розгортання скрипта TenderBase.';
    if (c === 'OLD_SCRIPT') return 'У Google стоїть стара версія скрипта. Вставте новий medtender.gs, збережіть і створіть нову версію розгортання («Розгорнути» → «Керувати розгортаннями» → олівець → «Нова версія»).';
    if (c === 'NO_KEY' || c === 'BAD_KEY' || c === 'NO_SERVER_KEY') return String(e.detail || 'Ключ не підійшов.').slice(0, 300);
    if (c === 'BUSY') return 'Скрипт зайнятий (іде збір тендерів). Я чекав кілька хвилин. Спробуйте ще раз за 5–10 хвилин.';
    if (c === 'EXPORT') return String(e.detail || 'Вивантаження не вдалося.').slice(0, 300);
    if (c === 'SERVER') return 'Скрипт повернув помилку' + (e.detail ? ': ' + String(e.detail).slice(0, 140) : '') + '.';
    return 'Не вдалося оновити: ' + (e && e.message ? e.message : e);
  }

  // ---------- Фільтри ----------
  var DAY = 864e5;
  function dayStart(ms) { var d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function periodRange(f, now) {
    now = now || Date.now();
    if (f.period === 'custom') {
      var a = f.from ? new Date(f.from + 'T00:00:00').getTime() : 0, b = f.to ? new Date(f.to + 'T00:00:00').getTime() + DAY : Infinity;
      return [a, b];
    }
    if (f.period === 'all') return [0, Infinity];
    if (f.period === 'today') return [dayStart(now), Infinity];
    if (f.period === 'yesterday') return [dayStart(now) - DAY, dayStart(now)];
    var n = parseInt(f.period, 10) || 30;
    return [dayStart(now) - (n - 1) * DAY, Infinity];
  }
  function pubMs(t) { var x = Date.parse(t.pub || t.cr || ''); return isNaN(x) ? 0 : x; }
  function endMs(t) { var x = Date.parse(t.end || ''); return isNaN(x) ? 0 : x; }

  // skip: яку умову не застосовувати (щоб порахувати кількості для цього ж фільтра)
  function hidden(t) { return HIDE_TITLE.test(t.t || '') || HIDE_PMT.test(t.pmt || '') || info(t).allExcl; }
  function pass(t, f, skip, range) {
    var i = info(t);
    if (hidden(t)) return false;
    if (skip !== 'cats') {
      var want = f.cats || [];
      if (!want.length) { if (!i.catList.length) return false; }
      else {
        var ok = want.some(function (c) { return c === 'other' ? !i.catList.length : !!i.cats[c]; });
        if (!ok) return false;
      }
    }
    if (skip !== 'period') { var p = pubMs(t); if (p < range[0] || p >= range[1]) return false; }
    if (skip !== 'region' && f.region && i.region !== f.region) return false;
    if (skip !== 'type' && f.type && t.pmt !== f.type) return false;
    if (skip !== 'status' && f.status && i.group !== f.status) return false;
    if (skip !== 'min' && f.min && t.val != null && (t.cur || 'UAH') === 'UAH' && !(t.val > Number(f.min))) return false;
    if (skip !== 'q' && f.q) { var words = norm(f.q).trim().split(' '); for (var k = 0; k < words.length; k++) if (words[k] && i.hay.indexOf(words[k]) < 0 && !byCode(t, words[k])) return false; }
    return true;
  }
  // Код ЄДРПОУ/ІПН у пошуку: у списку учасників ProZorro лише назви, тож шукаємо учасника за назвою, під якою цей код вигравав
  var codeIx = { code: '', n: -1, names: null };
  function byCode(t, w) {
    if (!/^\d{8,10}$/.test(w) || !(t.ppl || []).length) return false;
    if (codeIx.code !== w || codeIx.n !== ALL.length) {
      var names = {};
      ALL.forEach(function (x) { (x.win || []).forEach(function (v) { if (v && v.n && String(v.e || '').replace(/\D/g, '') === w) names[nameKey(v.n)] = true; }); });
      codeIx = { code: w, n: ALL.length, names: names };
    }
    return t.ppl.some(function (n) { return codeIx.names[nameKey(n)]; });
  }
  function sorter(sort) {
    if (sort === 'deadline') return function (a, b) {
      var ao = info(a).group === 'open', bo = info(b).group === 'open';
      if (ao !== bo) return ao ? -1 : 1;
      return ao ? endMs(a) - endMs(b) : pubMs(b) - pubMs(a);
    };
    if (sort === 'value') return function (a, b) { return (b.val || 0) - (a.val || 0) || pubMs(b) - pubMs(a); };
    return function (a, b) { return pubMs(b) - pubMs(a) || (a.tid < b.tid ? 1 : -1); };
  }
  function query(f, opts) {
    opts = opts || {}; f = f || S.f;
    var range = periodRange(f, opts.now);
    var src = opts.starred ? ALL.filter(function (t) { return S.starred[t.id]; }) : ALL;
    return src.filter(function (t) { return pass(t, f, null, range); }).sort(sorter(f.sort));
  }
  // ---------- Тендери конкретного переможця чи замовника ----------
  // Беремо всі тендери 3314/3316 із додатка (період, суму й категорії з головної сторінки не застосовуємо),
  // але те, що не цікавить (виключені товари, переговорні процедури), не показуємо.
  function nameKey(s) { return norm(s).replace(/[«»"“”„]/g, '').replace(/\s+/g, ' ').trim(); }
  function winnerKey(w) { var e = String((w && w.e) || '').replace(/\D/g, ''); return e ? 'e:' + e : 'n:' + nameKey(w && w.n); }
  function orgKey(t) { var e = String(t.edr || '').replace(/\D/g, ''); return e ? 'e:' + e : 'n:' + nameKey(t.org); }
  function pick(test, opts) {
    opts = opts || {};
    return ALL.filter(function (t) {
      if (hidden(t)) return false;
      if (opts.mine && !info(t).catList.length) return false;
      return test(t);
    }).sort(sorter(opts.sort || 'new'));
  }
  function ofWinner(key, opts) { return pick(function (t) { return (t.win || []).some(function (w) { return w && w.n && winnerKey(w) === key; }); }, opts); }
  function ofOrg(key, opts) { return pick(function (t) { return !!t.org && orgKey(t) === key; }, opts); }
  // val: очікувана вартість тендерів (як у картках); won: суми переможних пропозицій (для переможця лише його, інакше всіх)
  function totals(list, wKey) {
    var val = {}, won = {}, noVal = 0, hasWon = false;
    list.forEach(function (t) {
      var cur = t.cur || 'UAH';
      if (t.val == null || isNaN(t.val)) noVal++; else val[cur] = (val[cur] || 0) + t.val;
      (t.win || []).forEach(function (w) {
        if (!w || w.a == null || isNaN(w.a)) return;
        if (wKey && winnerKey(w) !== wKey) return;
        won[cur] = (won[cur] || 0) + w.a; hasWon = true;
      });
    });
    return { val: val, won: won, hasWon: hasWon, noVal: noVal, count: list.length };
  }
  function fmtTotal(o) {
    var ks = Object.keys(o || {}).sort(function (a, b) { return a === 'UAH' ? -1 : b === 'UAH' ? 1 : a < b ? -1 : 1; });
    if (!ks.length) return '—';
    return ks.map(function (k) { return fmtMoney(o[k], k); }).join(' + ');
  }

  // Кількості для кожного значення фільтра з урахуванням решти фільтрів
  function facets(f, opts) {
    opts = opts || {}; f = f || S.f;
    var range = periodRange(f, opts.now);
    var src = opts.starred ? ALL.filter(function (t) { return S.starred[t.id]; }) : ALL;
    var out = { cats: {}, region: {}, type: {}, status: {} };
    src.forEach(function (t) {
      var i = info(t);
      if (pass(t, f, 'cats', range)) { i.catList.forEach(function (c) { out.cats[c] = (out.cats[c] || 0) + 1; }); if (!i.catList.length) out.cats.other = (out.cats.other || 0) + 1; }
      if (pass(t, f, 'region', range)) out.region[i.region] = (out.region[i.region] || 0) + 1;
      if (pass(t, f, 'type', range)) out.type[t.pmt] = (out.type[t.pmt] || 0) + 1;
      if (pass(t, f, 'status', range)) out.status[i.group] = (out.status[i.group] || 0) + 1;
    });
    return out;
  }
  function setF(patch) { Object.keys(patch).forEach(function (k) { S.f[k] = patch[k]; }); save(); }
  function resetF() { var keep = S.f.sort; S.f = JSON.parse(JSON.stringify(DEF_F)); S.f.sort = keep; save(); }
  function activeCount(f) { f = f || S.f; var n = 0; if (f.cats.length) n++; if (f.period !== DEF_F.period) n++; if (f.region) n++; if (f.type) n++; if (f.status) n++; if ((f.min || '') !== DEF_F.min) n++; return n; }

  function toggleStar(id) { if (S.starred[id]) delete S.starred[id]; else S.starred[id] = Date.now(); save(); return !!S.starred[id]; }
  function isNew(t) { return S.prevOpen > 0 && pubMs(t) > S.prevOpen; }

  // ---------- Формат ----------
  var MON = ['січ', 'лют', 'бер', 'квіт', 'трав', 'черв', 'лип', 'серп', 'вер', 'жовт', 'лист', 'груд'];
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function fmtDate(iso, withTime) {
    var x = Date.parse(iso || ''); if (isNaN(x)) return '';
    var d = new Date(x), now = new Date();
    var s = d.getDate() + ' ' + MON[d.getMonth()] + (d.getFullYear() !== now.getFullYear() ? ' ' + d.getFullYear() : '');
    return withTime ? s + ', ' + two(d.getHours()) + ':' + two(d.getMinutes()) : s;
  }
  function fmtMoney(v, cur) {
    if (v == null || isNaN(v)) return '';
    var s = Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return s + ' ' + (!cur || cur === 'UAH' ? '₴' : cur);
  }
  function fmtQty(q) { if (q == null) return ''; return (Math.round(q * 1000) / 1000).toString().replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function plural(n, a, b, c) { var m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? b : c; }
  // Скільки лишилося до кінця подачі: текст і рівень терміновості
  function deadline(t, now) {
    now = now || Date.now();
    var e = endMs(t); if (!e || info(t).group !== 'open') return null;
    var left = e - now;
    if (left <= 0) return { text: 'Подачу завершено', level: 'past', frac: 0 };
    var start = Date.parse(t.pub || '') || (e - 7 * DAY);
    var frac = Math.max(0, Math.min(1, left / Math.max(1, e - start)));
    var d = Math.floor(left / DAY), h = Math.floor(left / 36e5);
    var text = h < 24 ? (h < 1 ? 'Менше години' : 'Ще ' + h + ' ' + plural(h, 'година', 'години', 'годин')) : 'Ще ' + d + ' ' + plural(d, 'день', 'дні', 'днів');
    return { text: text, level: left < 2 * DAY ? 'hot' : left < 5 * DAY ? 'soon' : 'ok', frac: frac };
  }
  function prozorroUrl(t) { return 'https://prozorro.gov.ua/tender/' + encodeURIComponent(t.tid || t.id); }

  function wipe() {
    ALL = []; BY = {};
    var keep = {}; ['url', 'key', 'starred', 'rm', 'authCid', 'authUrl', 'authEmail', 'authDenied', 'idt', 'sess', 'sessExp', 'sessMode'].forEach(function (k) { if (S[k] !== undefined) keep[k] = S[k]; });
    S = defaults(); Object.keys(keep).forEach(function (k) { S[k] = keep[k]; }); save(); return dbClear();
  }

  var api = {
    VERSION: VERSION, MIN_OPTS: MIN_OPTS, DEF_MIN: DEF_F.min, CATS: CATS, CAT_BY: CAT_BY, OTHER: OTHER, GROUPS: GROUPS, TYPES: TYPES,
    fetch: function (u, o) { return root.fetch(u, o); },
    get S() { return S; }, all: function () { return ALL; }, byId: function (id) { return BY[id]; },
    init: init, save: save, sync: sync, authButton: authButton, authOut: authOut, authQ: authQ, authTok: authCur, authReady: authEnsure, authState: authState, onAuth: null, onWipe: null, exportNow: exportNow, normUrl: normUrl, errText: errText, validUrl: validUrl, codeFromHash: codeFromHash, urlByCode: urlByCode, codeByUrl: codeByUrl, merge: merge, wipe: wipe,
    catsOfItem: catsOfItem, info: info, statusName: statusName, statusGroup: statusGroup, typeName: typeName, regionName: regionName, regionList: regionList, typeList: typeList,
    query: query, byCode: byCode, ofWinner: ofWinner, ofOrg: ofOrg, totals: totals, fmtTotal: fmtTotal, winnerKey: winnerKey, orgKey: orgKey, sorter: sorter, facets: facets, setF: setF, resetF: resetF, activeCount: activeCount, periodRange: periodRange,
    rmKey: rmKey, setRm: setRm,
    toggleStar: toggleStar, isNew: isNew, deadline: deadline, prozorroUrl: prozorroUrl,
    fmtDate: fmtDate, fmtMoney: fmtMoney, fmtQty: fmtQty, plural: plural, pubMs: pubMs, norm: norm
  };
  root.MT = api;
})(typeof window !== 'undefined' ? window : globalThis);
