export const grade11LiteratureNormativeAudit = {
  source: {
    title: 'Федеральная рабочая программа СОО «Литература», базовый уровень, 10–11 классы',
    year: 2025,
    url: 'https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_literatura_10_11_baz.pdf',
    thematicPlanningPrintedPages: [53, 101],
    codifierPrintedPages: [121, 127],
    accessed: '2026-11-22'
  },
  grade: 11,
  plannedHours: {
    contentSections: [
      { section: '1', title: 'Литература конца XIX — начала XX века', hours: 11, elements: ['1.1', '1.2', '1.3', '1.4'] },
      { section: '2', title: 'Литература XX века', hours: 60, elements: Array.from({ length: 23 }, (_, i) => `2.${i + 1}`) },
      { section: '3', title: 'Проза второй половины XX — начала XXI века', hours: 3, elements: ['3.1'] },
      { section: '4', title: 'Поэзия второй половины XX — начала XXI века', hours: 2, elements: ['3.2'] },
      { section: '5', title: 'Драматургия второй половины XX — начала XXI века', hours: 1, elements: ['3.3'] },
      { section: '6', title: 'Литература народов России', hours: 2, elements: ['4'] },
      { section: '7', title: 'Зарубежная литература', hours: 4, elements: ['5.1', '5.2', '5.3'] }
    ],
    crossSectionBlocks: [
      { title: 'Развитие речи', hours: 7 },
      { title: 'Внеклассное чтение', hours: 2 },
      { title: 'Итоговые контрольные работы', hours: 4 },
      { title: 'Подготовка и защита проектов', hours: 4 },
      { title: 'Резервное время', hours: 2 }
    ],
    annualTotal: 102
  },
  contentElements: [
    { code: '1.1', planCode: '1.1', group: '1', title: 'А.И. Куприн. Рассказы и повести', hours: 2, choice: 'Одно произведение по выбору.', examples: ['«Гранатовый браслет»', '«Олеся»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic prose' },
    { code: '1.2', planCode: '1.2', group: '1', title: 'Л.Н. Андреев. Рассказы и повести', hours: 2, choice: 'Одно произведение по выбору.', examples: ['«Иуда Искариот»', '«Большой шлем»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic prose' },
    { code: '1.3', planCode: '1.3', group: '1', title: 'М. Горький. Рассказы и пьеса «На дне»', hours: 5, choice: 'Один рассказ по выбору; пьеса «На дне» указана отдельно в содержании.', examples: ['«Старуха Изергиль»', '«Макар Чудра»', '«Коновалов»', '«На дне»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic prose + generic drama' },
    { code: '1.4', planCode: '1.4', group: '1', title: 'Поэзия Серебряного века', hours: 2, choice: 'Не менее двух стихотворений одного поэта по выбору.', examples: ['К.Д. Бальмонт', 'М.А. Волошин', 'Н.С. Гумилев'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic poetry' },
    { code: '2.1', planCode: '2.1', group: '2', title: 'И.А. Бунин. Рассказы', hours: 3, choice: 'Два рассказа по выбору.', examples: ['«Антоновские яблоки»', '«Чистый понедельник»', '«Господин из Сан-Франциско»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic prose' },
    { code: '2.2', planCode: '2.2', group: '2', title: 'А.А. Блок. Стихотворения и поэма «Двенадцать»', hours: 4, choice: 'Не менее трёх стихотворений по выбору; поэма «Двенадцать».', examples: ['«Незнакомка»', '«Россия»', '«Ночь, улица, фонарь, аптека…»', '«Двенадцать»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic poetry' },
    { code: '2.3', planCode: '2.3', group: '2', title: 'В.В. Маяковский. Стихотворения и поэма «Облако в штанах»', hours: 4, choice: 'Не менее трёх стихотворений по выбору; поэма «Облако в штанах».', examples: ['«А вы могли бы?»', '«Послушайте!»', '«Лиличка!»', '«Облако в штанах»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic poetry' },
    { code: '2.4', planCode: '2.4', group: '2', title: 'С.А. Есенин. Стихотворения', hours: 3, choice: 'Не менее трёх стихотворений по выбору.', examples: ['«Гой ты, Русь, моя родная…»', '«Письмо матери»', '«Шаганэ ты моя, Шаганэ…»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic poetry' },
    { code: '2.5', planCode: '2.5', group: '2', title: 'О.Э. Мандельштам. Стихотворения', hours: 2, choice: 'Не менее трёх стихотворений по выбору.', examples: ['«Бессонница. Гомер. Тугие паруса…»', '«Ленинград»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic poetry' },
    { code: '2.6', planCode: '2.6', group: '2', title: 'М.И. Цветаева. Стихотворения', hours: 2, choice: 'Не менее трёх стихотворений по выбору.', examples: ['«Мне нравится, что вы больны не мной…»', '«Тоска по родине! Давно…»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic poetry' },
    { code: '2.7', planCode: '2.7', group: '2', title: 'А.А. Ахматова. Стихотворения и поэма «Реквием»', hours: 4, choice: 'Не менее трёх стихотворений по выбору; поэма «Реквием».', examples: ['«Мужество»', '«Приморский сонет»', '«Реквием»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic poetry' },
    { code: '2.8', planCode: '2.8', group: '2', title: 'Н.А. Островский. Роман «Как закалялась сталь»', hours: 2, choice: 'Избранные главы.', examples: ['«Как закалялась сталь»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic prose' },
    { code: '2.9', planCode: '2.9', group: '2', title: 'М.А. Шолохов. Роман-эпопея «Тихий Дон»', hours: 4, choice: 'Избранные главы.', examples: ['«Тихий Дон»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic prose' },
    { code: '2.10', planCode: '2.10', group: '2', title: 'М.А. Булгаков. Романы', hours: 4, choice: 'Один роман по выбору.', examples: ['«Белая гвардия»', '«Мастер и Маргарита»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic prose' },
    { code: '2.11', planCode: '2.11', group: '2', title: 'А.П. Платонов. Рассказы и повести', hours: 2, choice: 'Одно произведение по выбору.', examples: ['«В прекрасном и яростном мире»', '«Котлован»', '«Возвращение»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic prose' },
    { code: '2.12', planCode: '2.12', group: '2', title: 'А.Т. Твардовский. Стихотворения', hours: 3, choice: 'Не менее трёх стихотворений по выбору.', examples: ['«Вся суть в одном-единственном завете…»', '«Я знаю, никакой моей вины…»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic poetry' },
    { code: '2.13', planCode: '2.13', group: '2', title: 'Проза о Великой Отечественной войне', hours: 3, choice: { thematicPlan: 'По одному произведению не менее чем трёх писателей по выбору.', codifier: 'По одному произведению не менее чем двух писателей по выбору.', status: 'CONFLICT_IN_OFFICIAL_FRP' }, examples: ['В.П. Астафьев', 'Ю.В. Бондарев', 'В.В. Быков', 'Б.Л. Васильев', 'К.Д. Воробьёв', 'В.Л. Кондратьев', 'В.П. Некрасов', 'Е.И. Носов', 'С.С. Смирнов'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic prose + historical memory', implementationNote: 'Для консервативного покрытия тематического плана закладывать не менее трёх авторов до получения официального разъяснения; не скрывать расхождение с кодификатором.' },
    { code: '2.14', planCode: '2.14', group: '2', title: 'А.А. Фадеев. Роман «Молодая гвардия»', hours: 2, choice: 'Роман «Молодая гвардия».', examples: ['«Молодая гвардия»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic prose + historical memory' },
    { code: '2.15', planCode: '2.15', group: '2', title: 'В.О. Богомолов. Роман «В августе сорок четвертого»', hours: 1, choice: 'Роман «В августе сорок четвертого».', examples: ['«В августе сорок четвертого»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic prose + historical memory' },
    { code: '2.16', planCode: '2.16', group: '2', title: 'Поэзия о Великой Отечественной войне', hours: 2, choice: 'По одному стихотворению не менее чем двух поэтов по выбору.', examples: ['Ю.В. Друнина', 'М.В. Исаковский', 'Ю.Д. Левитанский', 'С.С. Орлов', 'Д.С. Самойлов', 'К.М. Симонов', 'Б.А. Слуцкий'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic poetry + historical memory' },
    { code: '2.17', planCode: '2.17', group: '2', title: 'Драматургия о Великой Отечественной войне', hours: 1, choice: 'Одно произведение по выбору.', examples: ['В.С. Розов «Вечно живые»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic drama + historical memory' },
    { code: '2.18', planCode: '2.18', group: '2', title: 'Б.Л. Пастернак. Стихотворения', hours: 3, choice: 'Не менее трёх стихотворений по выбору.', examples: ['«Февраль. Достать чернил и плакать!..»', '«Определение поэзии»', '«Снег идёт»', '«Гамлет»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic poetry' },
    { code: '2.19', planCode: '2.19', group: '2', title: 'А.И. Солженицын. Произведения', hours: 2, choice: '«Один день Ивана Денисовича»; «Архипелаг ГУЛАГ» — фрагменты книги по выбору.', examples: ['«Один день Ивана Денисовича»', '«Архипелаг ГУЛАГ»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic prose + historical memory' },
    { code: '2.20', planCode: '2.20', group: '2', title: 'В.М. Шукшин. Рассказы', hours: 2, choice: 'Не менее двух рассказов по выбору.', examples: ['«Срезал»', '«Обида»', '«Микроскоп»', '«Мастер»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic prose' },
    { code: '2.21', planCode: '2.21', group: '2', title: 'В.Г. Распутин. Рассказы и повести', hours: 2, choice: 'Не менее одного произведения по выбору.', examples: ['«Живи и помни»', '«Прощание с Матерой»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic prose' },
    { code: '2.22', planCode: '2.22', group: '2', title: 'Н.М. Рубцов. Стихотворения', hours: 2, choice: 'Не менее трёх стихотворений по выбору.', examples: ['«Звезда полей»', '«Тихая моя родина!..»', '«В горнице моей светло…»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic poetry' },
    { code: '2.23', planCode: '2.23', group: '2', title: 'И.А. Бродский. Стихотворения', hours: 3, choice: 'Не менее трёх стихотворений по выбору.', examples: ['«Пилигримы»', '«Рождественский романс»', '«Я входил вместо дикого зверя в клетку…»'], status: 'CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic poetry' },
    { code: '3.1', planCode: '3.1', group: '3', title: 'Проза второй половины XX — начала XXI века', hours: 3, choice: 'По одному произведению не менее чем двух прозаиков по выбору.', examples: ['Ф.А. Абрамов', 'Ч.Т. Айтматов', 'В.П. Астафьев', 'В.И. Белов', 'Ф.А. Искандер', 'Ю.П. Казаков', 'З. Прилепин', 'А.Н. и Б.Н. Стругацкие', 'Ю.В. Трифонов'], status: 'SKILL_MODULE_EXISTS_CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic prose (RU11 prose module)' },
    { code: '3.2', planCode: '4.1', group: '4', title: 'Поэзия второй половины XX — начала XXI века', hours: 2, choice: 'По одному стихотворению не менее чем двух поэтов по выбору.', examples: ['Б.А. Ахмадулина', 'А.А. Вознесенский', 'В.С. Высоцкий', 'Е.А. Евтушенко', 'Н.А. Заболоцкий', 'Ю.П. Кузнецов', 'А.С. Кушнер', 'Л.Н. Мартынов', 'Б.Ш. Окуджава', 'Р.И. Рождественский', 'А.А. Тарковский', 'О.Г. Чухонцев'], status: 'SKILL_MODULE_EXISTS_CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic poetry (RU11 poetry module)' },
    { code: '3.3', planCode: '5.1', group: '5', title: 'Драматургия второй половины XX — начала XXI века', hours: 1, choice: 'Пьеса одного драматурга по выбору.', examples: ['А.Н. Арбузов «Иркутская история»', 'А.В. Вампилов «Старший сын»'], status: 'SKILL_MODULE_EXISTS_CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'generic drama (RU11 drama module)' },
    { code: '4', planCode: '6.1', group: '6', title: 'Литература народов России', hours: 2, choice: 'Одно произведение по выбору: рассказ, повесть или стихотворение.', examples: ['Ю. Рытхэу «Хранитель огня»', 'Ю. Шесталов «Синий ветер касания»', 'Г. Айги', 'Р. Гамзатов', 'М. Джалиль', 'М. Карим', 'Д. Кугультинов', 'К. Кулиев'], status: 'SKILL_MODULE_EXISTS_CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'peoples-literature contextual reading module' },
    { code: '5.1', planCode: '7.1', group: '7', title: 'Зарубежная проза XX века', hours: 2, choice: 'Одно произведение по выбору.', examples: ['Р. Брэдбери «451 градус по Фаренгейту»', 'Э.М. Ремарк «Три товарища»', 'Д. Сэлинджер «Над пропастью во ржи»', 'Г. Уэллс «Машина времени»', 'Э. Хемингуэй «Старик и море»'], status: 'SKILL_MODULE_EXISTS_CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'foreign literature genre-routes module' },
    { code: '5.2', planCode: '7.2', group: '7', title: 'Зарубежная поэзия XX века', hours: 1, choice: 'Не менее двух стихотворений одного поэта по выбору.', examples: ['Г. Аполлинер', 'Т.С. Элиот'], status: 'SKILL_MODULE_EXISTS_CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'foreign literature genre-routes module' },
    { code: '5.3', planCode: '7.3', group: '7', title: 'Зарубежная драматургия XX века', hours: 1, choice: 'Одно произведение по выбору.', examples: ['Б. Брехт «Мамаша Кураж и ее дети»', 'М. Метерлинк «Синяя птица»', 'О. Уайльд «Идеальный муж»', 'Т. Уильямс «Трамвай «Желание»', 'Б. Шоу «Пигмалион»'], status: 'SKILL_MODULE_EXISTS_CONTENT_SPECIFIC_MODULE_REQUIRED', skillModule: 'foreign literature genre-routes module' }
  ],
  subjectResults: [
    { code: 1, summary: 'Соотнесение литературы конца XIX — начала XXI века с общественной жизнью и культурой; историческая преемственность; роль литературы в культурном развитии общества.' },
    { code: 2, summary: 'Осознание взаимосвязи языкового, литературного, интеллектуального и духовно-нравственного развития личности.' },
    { code: 3, summary: 'Приобщение к отечественному литературному наследию и понимание места русской литературы в мировом процессе.' },
    { code: 4, summary: 'Знание содержания и ключевых проблем произведений русской, зарубежной литературы и литературы народов России.' },
    { code: 5, summary: 'Учёт историко-культурного контекста, времени создания, традиции, связи с современностью и сквозных тем.' },
    { code: 6, summary: 'Выявление образов, тем, идей и проблем; аргументированные устные и письменные высказывания и участие в дискуссии.' },
    { code: 7, summary: 'Самостоятельное осмысление художественной картины жизни в единстве эмоционального восприятия и интеллектуального понимания.' },
    { code: 8, summary: 'Выразительное чтение, в том числе наизусть, не менее 10 произведений и/или фрагментов; фиксировать отдельно от письменного анализа.' },
    { code: 9, summary: 'Самостоятельный анализ формы и содержания, подтекста и неоднозначности; применение литературоведческих понятий, включая художественный перевод и взаимовлияние национальных литератур.' },
    { code: 10, summary: 'Самостоятельное сопоставление русской и зарубежной литературы и её интерпретаций в других видах искусства.' },
    { code: 11, summary: 'Представление о языке художественной литературы как эстетической системе и изобразительно-выразительных возможностях русского языка.' },
    { code: 12, summary: 'Самостоятельное устное и письменное истолкование; информационная переработка текстов; сочинения различных жанров не менее 250 слов; редактирование.' },
    { code: 13, summary: 'Самостоятельная работа с разными информационными источниками, медиапространством и библиотечными системами.' }
  ],
  auditFindings: [
    { id: 'AUDIT-01', severity: 'high', issue: 'Для элемента 2.13 расходится минимальное число авторов в разных частях ФРП.', sourceDifference: 'Тематическое планирование, печатная стр. 79: не менее трёх писателей; кодификатор, печатная стр. 125: не менее двух писателей.', handling: 'Сохранить discrepancy. Для планирования по тематическому разделу предусмотреть не менее трёх авторов, пока официально не опубликовано разъяснение.' },
    { id: 'AUDIT-02', severity: 'high', issue: 'Карта содержит общие компетентностные блоки, но не полный предметный разбор каждого кодификаторного элемента.', handling: '34 элемента содержания перечислены; большинство нуждается в отдельной предметной карте или в предметной спецификации к уже существующему универсальному модулю.' },
    { id: 'AUDIT-03', severity: 'medium', issue: 'Коды тематического плана и коды кодификатора относятся к разным системам.', handling: 'Для раздела 7 тематического плана используются 7.1–7.3, а соответствующий кодификаторный раздел — 5.1–5.3; хранить как отдельные поля.' },
    { id: 'AUDIT-04', severity: 'medium', issue: 'Результат 8 содержит отдельную совокупную норму выразительного чтения.', handling: 'Нужен самостоятельный накопительный реестр чтения не менее 10 произведений/фрагментов, не смешивать с письменными диагностическими модулями.' },
    { id: 'AUDIT-05', severity: 'medium', issue: 'Результат 12 содержит норму сочинения не менее 250 слов.', handling: 'Проверять её на заданиях сочинения; не переносить автоматически на короткие диагностические ответы и комментарии.' }
  ]
};

export function validateGrade11LiteratureNormativeAudit(audit = grade11LiteratureNormativeAudit) {
  const elements = audit.contentElements ?? [];
  const codes = elements.map((item) => item.code);
  const duplicates = codes.filter((code, index) => codes.indexOf(code) !== index);
  const expected = [
    ...Array.from({ length: 4 }, (_, i) => `1.${i + 1}`),
    ...Array.from({ length: 23 }, (_, i) => `2.${i + 1}`),
    '3.1', '3.2', '3.3', '4', '5.1', '5.2', '5.3'
  ];
  const missingCodes = expected.filter((code) => !codes.includes(code));
  const unexpectedCodes = codes.filter((code) => !expected.includes(code));
  const itemHours = audit.plannedHours.contentSections.reduce((sum, section) => sum + section.hours, 0);
  const supplementaryHours = audit.plannedHours.crossSectionBlocks.reduce((sum, block) => sum + block.hours, 0);
  const itemHoursBySection = audit.plannedHours.contentSections.every((section) => {
    const sum = elements.filter((item) => section.elements.includes(item.code)).reduce((n, item) => n + item.hours, 0);
    return sum === section.hours;
  });
  const totalValid = itemHours + supplementaryHours === audit.plannedHours.annualTotal && audit.plannedHours.annualTotal === 102;
  const resultsComplete = audit.subjectResults.length === 13 && audit.subjectResults.every((item, index) => item.code === index + 1);
  const discrepancyPresent = elements.find((item) => item.code === '2.13')?.choice?.status === 'CONFLICT_IN_OFFICIAL_FRP';
  return {
    valid: duplicates.length === 0 && missingCodes.length === 0 && unexpectedCodes.length === 0 && itemHoursBySection && totalValid && resultsComplete && discrepancyPresent,
    checks: { elementCount: elements.length, duplicates, missingCodes, unexpectedCodes, itemHours, supplementaryHours, itemHoursBySection, totalValid, resultsComplete, discrepancyPresent }
  };
}
