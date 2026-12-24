// Сцены урока: наглядная схема по теме вместо абстрактной картинки.
// Сцена подбирается по теме урока; если подходящей нет, строится из шагов сценария.
// Позже сюда подключатся материалы методической базы.

const ART = {
  wind: `<svg class="sg-art" viewBox="0 0 400 140" preserveAspectRatio="xMaxYMin slice" aria-hidden="true"><circle cx="344" cy="40" r="20" class="sg-a-sun"/><g class="sg-a-wind"><path d="M-20 44C40 24 80 64 140 44S240 34 300 54"/><path d="M-20 76C50 56 100 96 170 74S270 66 330 86"/><path d="M-20 108C60 88 110 128 190 104S290 98 360 116"/></g><g class="sg-a-tree"><path d="M352 140l16-38 16 38z"/><path d="M358 112l10-24 10 24z"/></g></svg>`,
  essay: `<svg class="sg-art" viewBox="0 0 400 140" preserveAspectRatio="xMaxYMin slice" aria-hidden="true"><g class="sg-a-sheet"><rect x="262" y="14" width="112" height="104" rx="9"/><path d="M280 42h76M280 60h76M280 78h52M280 96h68"/></g><rect class="sg-a-pen" x="318" y="8" width="70" height="10" rx="5" transform="rotate(-28 350 14)"/></svg>`,
  root: `<svg class="sg-art" viewBox="0 0 400 140" preserveAspectRatio="xMaxYMin slice" aria-hidden="true"><g class="sg-a-root"><circle cx="340" cy="44" r="28" class="sg-a-crown"/><rect x="336" y="68" width="8" height="26"/><path d="M340 94C330 108 316 112 306 128M340 94C344 108 356 114 366 130M340 94V132"/></g></svg>`,
  text: `<svg class="sg-art" viewBox="0 0 400 140" preserveAspectRatio="xMaxYMin slice" aria-hidden="true"><g class="sg-a-sheet"><rect x="262" y="14" width="112" height="108" rx="9"/><path d="M280 40h76M280 56h76M280 72h76M280 88h50"/></g><g class="sg-a-lens"><circle cx="340" cy="62" r="22"/><path d="M356 78l22 22"/></g></svg>`,
  book: `<svg class="sg-art" viewBox="0 0 400 140" preserveAspectRatio="xMaxYMin slice" aria-hidden="true"><g class="sg-a-sheet"><path d="M262 30c26-10 50-10 76 4v82c-26-14-50-14-76-4z"/><path d="M338 34c26-14 50-14 76-4v82c-26-10-50-10-76 4z"/></g></svg>`,
};

const PRESETS = {
  wind: {
    cap: 'Разбор предложения', term: 'причастие',
    tok: ['Ветер', 'дувший с севера', 'стих'], role: ['подлежащее', 'оборот', 'сказуемое'],
    post: [',', ',', '.'], mark: ['u1', 'wv', 'u2'],
    legend: 'Одна черта — подлежащее · две черты — сказуемое · волна — причастный оборот',
    exp: ['Отвечает на вопрос «что?» — ветер. Подчёркиваем одной чертой.',
      'Причастие «дувший» с зависимыми словами. Стоит после слова «ветер», поэтому выделяется запятыми с двух сторон.',
      'Отвечает на вопрос «что сделал?» — стих. Подчёркиваем двумя чертами.'],
  },
  essay: {
    cap: 'Из чего состоит сочинение', term: 'сочинение',
    tok: ['Тезис', 'Пример', 'Вывод'], role: ['проблема', 'из текста', 'позиция'],
    exp: ['Одно предложение: какую проблему поднимает автор.', 'Фрагмент из текста, который доказывает тезис.', 'Ваша позиция: согласны ли вы и почему.'],
  },
  root: {
    cap: 'Корень слова', term: 'корень',
    tok: ['бег', 'беж', 'бежать'], role: ['корень', 'чередование', 'слово'], mark: ['r', 'r', 'r'],
    exp: ['Корень «бег»: бег, бегать, беглый. Общее значение — быстро двигаться.', 'Чередование г//ж: корень меняется, смысл остаётся.', 'Все эти слова родственные: у них общий корень и общий смысл.'],
  },
  text: {
    cap: 'Как читать текст задания', term: 'работа с текстом',
    tok: ['Проблема', 'Комментарий', 'Позиция'], role: ['что поднято', 'как раскрыто', 'что думает автор'],
    exp: ['Назовите проблему текста одним предложением.', 'Объясните, как автор раскрывает проблему: факты, примеры, детали.', 'Скажите, что думает автор. Это его позиция, не ваша.'],
  },
};

function kindFor(topic) {
  const t = String(topic || '').toLowerCase();
  if (/причаст|деепричаст|оборот/.test(t)) return 'wind';
  if (/сочинен|изложен|эссе|13\.3|9\.3|15\.3/.test(t)) return 'essay';
  if (/корен|состав слова|морфем|словообраз|приставк|чередован/.test(t)) return 'root';
  if (/задани|текст|проблем|егэ|огэ|чтени|прочитан/.test(t)) return 'text';
  return null;
}

const clip = (s, n) => { const x = String(s || '').replace(/\s+/g, ' ').trim(); return x.length > n ? `${x.slice(0, n - 1)}…` : x; };

/** Сцена для урока: по теме, иначе из шагов сценария, иначе общая схема. */
export function sceneFor(topic, steps = []) {
  const kind = kindFor(topic);
  if (kind) return { kind, ...PRESETS[kind] };
  const st = (steps || []).slice(0, 3);
  const term = clip(String(topic || 'Урок').split(/[\s,.:;—-]+/).filter((w) => w.length > 2)[0] || 'урок', 18).toLowerCase();
  if (st.length) {
    return {
      kind: 'book', cap: 'Схема урока', term,
      tok: st.map((s) => clip(s.title, 22)), role: st.map((s) => `${s.minutes} мин`),
      exp: st.map((s) => clip(s.description, 190) || 'Описание шага пока не заполнено.'),
    };
  }
  if (!String(topic || '').trim()) {
    // пустое состояние: ничего не выдумываем
    return { kind: 'book', cap: 'Схема урока', term: 'не выбрана', tok: ['Название темы'], role: ['ещё не выбрано'], exp: ['Выберите тему занятия: её название и схема урока появятся здесь.'] };
  }
  return {
    kind: 'book', cap: 'Схема темы', term,
    tok: ['Тема', 'Правило', 'Пример'], role: ['о чём', 'как работает', 'свой пример'],
    exp: [`Тема урока: «${clip(topic, 60)}».`, 'Правило из учебной базы появится в ходе урока.', 'Ученик приведёт свой пример.'],
  };
}

/** HTML сцены. active — номер выделенного слова. Слова — кнопки с data-nd. */
export function sceneHtml(sc, active, esc) {
  const a = Math.min(Math.max(active, 0), sc.tok.length - 1);
  return `<div class="sg-scene">${ART[sc.kind] || ART.book}<div class="sg-cap">${esc(sc.cap)} · <span>нажмите на слово</span></div>
    <div class="sg-toks">${sc.tok.map((w, k) => `<button class="sg-tk ${sc.mark?.[k] ? `mk-${sc.mark[k]}` : ''} ${k === a ? 'on' : ''}" data-nd="${k}" aria-pressed="${k === a}"><span class="sg-w">${esc(w)}</span>${sc.post?.[k] ? `<i class="sg-pc">${sc.post[k]}</i>` : ''}<small>${esc(sc.role[k] || '')}</small></button>`).join('')}</div>
    <p class="sg-exp" aria-live="polite"><b>${esc(sc.role[a] || '')}.</b> ${esc(sc.exp?.[a] || '')}</p>
    ${sc.legend ? `<div class="sg-leg">${esc(sc.legend)}</div>` : ''}<div class="sg-term">Тема: ${esc(sc.term)}</div></div>`;
}
