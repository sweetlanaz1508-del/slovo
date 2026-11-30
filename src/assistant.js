import { getDb, openDb } from './db.js';
import { id, now, parseJson } from './util.js';
import { teacherId, listStudents, listLessons, listRoutes, listMaterials } from './repo.js';
import { listAssignments, listSubmissionsToCheck } from './assignments.js';
import { listTopics, listSkills } from './library.js';

// Локальный ИИ-помощник без внешних платных сервисов.
// Работает на правилах и данных платформы: подсказывает, что горит, кого подтянуть,
// что подготовить к занятию. Внешние модели подключаются позже как отдельный провайдер.

const WEAK_THRESHOLD = 60;

function humanDate(iso) {
  const d = new Date(iso);
  return d.toLocaleString('ru-RU', {
    day: '2-digit',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function collectContext() {
  const students = listStudents({ status: 'active' });
  const routes = listRoutes();
  const materials = listMaterials().filter((m) => m.aiAllowed);
  const lessons = listLessons();
  const nowMs = Date.now();
  const upcoming = lessons
    .filter((l) => new Date(l.startsAt).getTime() >= nowMs && l.status === 'planned')
    .slice(0, 5);
  const past = lessons
    .filter((l) => new Date(l.startsAt).getTime() < nowMs)
    .sort((a, b) => new Date(b.startsAt) - new Date(a.startsAt));

  const weak = [];
  for (const student of students) {
    const detail = getStudentDiagnostics(student.id);
    for (const diag of detail) {
      for (const section of diag.sections) {
        if (Number(section.score) < WEAK_THRESHOLD) {
          weak.push({ student: student.fullName, skill: section.skill, score: Number(section.score) });
        }
      }
    }
  }

  const assignments = listAssignments(teacherId());
  const toCheck = listSubmissionsToCheck(teacherId());

  const topics = listTopics();
  const skills = listSkills();

  return { students, routes, materials, lessons, upcoming, past, weak, assignments, toCheck, topics, skills };
}

function getStudentDiagnostics(studentId) {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM diagnostics WHERE student_id = ? ORDER BY taken_at DESC LIMIT 3')
    .all(studentId);
  return rows.map((r) => ({ ...r, sections: parseJson(r.sections, []) }));
}

function bullets(items) {
  return items.map((line) => `• ${line}`).join('\n');
}

export function answerAssistant(message) {
  const text = message.toLowerCase().trim();
  const ctx = collectContext();
  const tid = teacherId();
  const db = getDb();

  let reply = '';
  let intent = 'общий';

  const asksPlan = /план|подготов|провести|конспект|каркас/.test(text);
  const asksWeak = /слаб|пробел|отста|диагност|трудн|ошибк/.test(text);
  const asksWho = /кто|ученик|список|класс/.test(text);
  const asksLoad = /нагруз|расписан|сегодня|недел|сколько|график/.test(text);
  const asksMaterials = /материал|библиотек|упражнен|текст|пособ/.test(text);
  const asksCheck = /проверить|проверк|сдано|сдали|работы|на проверку|не провер/.test(text);
  const asksDeadlines = /дедлайн|срок|де\u0434ла|просроч|успе|задания/.test(text);
  const asksRoutes = /маршрут|прогресс/.test(text);
  const asksProgram = /тем[аыу]?\b|умени|навык|раздел|программ/.test(text);

  if (asksProgram && !asksMaterials) {
    intent = 'программа';
    const parts = [];
    if (ctx.topics.length) {
      const grades = [...new Set(ctx.topics.map((t) => t.gradeMin))].sort((a, b) => a - b);
      const areas = [...new Set(ctx.topics.map((t) => t.area).filter(Boolean))];
      parts.push(`Тем: ${ctx.topics.length}${grades.length ? ` (с ${grades[0]} класса)` : ''}.`);
      if (areas.length) parts.push(`Разделы: ${areas.join(', ')}.`);
      const sample = ctx.topics.slice(0, 5).map((t) => `${t.name} (${t.gradeMin}–${t.gradeMax})`);
      parts.push(`Например: ${sample.join('; ')}.`);
    } else {
      parts.push('Тем пока нет — начните с «Библиотека» → «Темы».');
    }
    if (ctx.skills.length) {
      const empty = ctx.skills.filter((s) => !s.materialCount).length;
      parts.push(`Умений: ${ctx.skills.length}${empty ? `, из них без материалов: ${empty}` : ''}.`);
    } else {
      parts.push('Умения не заведены — без них не видно, что именно тренируем.');
    }
    reply = `Структура программы:\n${bullets(parts)}`;
  } else if (asksCheck) {
    intent = 'проверка работ';
    if (!ctx.toCheck.length) {
      reply = 'Сейчас на проверку ничего не ждёт. Как только ученик сдаст работу, она появится в разделе «Задания» — вкладка «На проверку».';
    } else {
      const lines = ctx.toCheck.slice(0, 8).map((s) => {
        const who = s.studentName || 'ученик';
        const when = s.submittedAt ? humanDate(s.submittedAt) : 'без времени';
        return `${who} — «${s.assignmentTitle || 'работа'}», сдано ${when}`;
      });
      reply = `Ждут проверки: ${ctx.toCheck.length}.\n${bullets(lines)}\n\nОткройте «Задания» → «На проверку»: там виден разбор по каждому вопросу и автопроверка — останется поставить оценку и комментарий.`;
    }
  } else if (asksDeadlines) {
    intent = 'сроки';
    const nowMs = Date.now();
    const active = ctx.assignments.filter((a) => a.status === 'published' || a.status === 'returned');
    if (!active.length) {
      reply = 'Активных заданий нет. Создайте задание в разделе «Задания» и опубликуйте — ученик сразу его увидит.';
    } else {
      const withDue = active.filter((a) => a.dueAt).sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt));
      const overdue = withDue.filter((a) => new Date(a.dueAt).getTime() < nowMs);
      const soon = withDue.filter((a) => {
        const t = new Date(a.dueAt).getTime();
        return t >= nowMs && t < nowMs + 3 * 86400000;
      });
      const parts = [`Активных заданий: ${active.length}.`];
      if (overdue.length) parts.push(`Просрочено (${overdue.length}): ${overdue.map((a) => `${a.studentName || 'без ученика'} — «${a.title}»`).join('; ')}.`);
      if (soon.length) parts.push(`Ближайшие 3 дня (${soon.length}): ${soon.map((a) => `${a.studentName || 'без ученика'} — «${a.title}», ${humanDate(a.dueAt)}`).join('; ')}.`);
      if (!overdue.length && !soon.length) parts.push('Просроченных и близких сроков нет.');
      const noDue = active.filter((a) => !a.dueAt);
      if (noDue.length) parts.push(`Без срока: ${noDue.length} — стоит поставить, иначе ученик не видит границу.`);
      reply = `Сроки по заданиям:\n${bullets(parts)}`;
    }
  } else if (asksWeak) {
    intent = 'слабые места';
    if (!ctx.weak.length) {
      reply = 'По последним диагностикам провалов ниже 60% нет. Если хотите точнее — добавьте диагностику в карточке ученика: разделы с навыками и процентами сами попадут в анализ.';
    } else {
      const bySkill = new Map();
      for (const w of ctx.weak) {
        const key = w.skill || 'без названия навыка';
        if (!bySkill.has(key)) bySkill.set(key, []);
        bySkill.get(key).push(`${w.student} — ${w.score}%`);
      }
      const lines = [...bySkill.entries()]
        .sort((a, b) => b[1].length - a[1].length)
        .slice(0, 5)
        .map(([skill, who]) => `${skill}: ${who.join('; ')}`);
      reply = `Слабые места по последним срезам:\n${bullets(lines)}\n\nЧто делать: возьмите навык с наибольшим числом провалов и поставьте его первым шагом в индивидуальный маршрут — тогда работа будет видна в прогрессе ученика.`;
    }
  } else if (asksPlan) {
    intent = 'план занятия';
    const target = ctx.students.length ? ctx.students[0] : null;
    const next = ctx.upcoming[0];
    const skill = ctx.weak[0]?.skill || 'ключевая тема по программе';
    const material = ctx.materials[0];
    const parts = [
      `1. Разминка 5–7 минут: орфоэпическая или лексическая разминка по пройденному.`,
      `2. Проверка домашнего: разберите 2–3 ошибки, не больше — остальное в маршрут.`,
      `3. Основная часть: ${skill}. Объяснение 10 минут, разбор образца 10 минут.`,
      `4. Практика: 3 задания по возрастанию сложности, последнее — формата экзамена.`,
      `5. Итог: одна карточка-вывод своими словами и запись шага в маршрут.`,
    ];
    if (material) parts.push(`Материал из библиотеки: «${material.title}» (${material.gradeMin}–${material.gradeMax} класс).`);
    reply = `${next ? `Ближайшее занятие: ${humanDate(next.startsAt)}${next.studentName ? `, ${next.studentName}` : ''}.` : 'Ближайших занятий в календаре нет.'}\n\nКаркас занятия${target ? ` для ${target.fullName} (${target.grade} класс)` : ''}:\n${bullets(parts)}`;
  } else if (asksLoad) {
    intent = 'нагрузка';
    const today = new Date();
    const todayLessons = ctx.lessons.filter((l) => {
      const d = new Date(l.startsAt);
      return (
        d.getDate() === today.getDate() &&
        d.getMonth() === today.getMonth() &&
        d.getFullYear() === today.getFullYear()
      );
    });
    const weekEnd = new Date(today.getTime() + 7 * 86400000);
    const week = ctx.lessons.filter((l) => {
      const d = new Date(l.startsAt);
      return d >= today && d <= weekEnd;
    });
    const lines = [
      `Сегодня занятий: ${todayLessons.length}${todayLessons.length ? ` (${todayLessons.map((l) => `${new Date(l.startsAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })} ${l.studentName || 'без ученика'}`).join(', ')})` : ''}.`,
      `На неделю вперёд: ${week.length}.`,
      `Активных учеников: ${ctx.students.length}.`,
      `Завершённых занятий всего: ${ctx.past.filter((l) => l.status === 'done').length}.`,
    ];
    reply = `Сводка по нагрузке:\n${bullets(lines)}`;
  } else if (asksMaterials) {
    intent = 'библиотека';
    if (!ctx.materials.length) {
      reply = 'Библиотека пуста. Добавьте первый материал в разделе «Библиотека»: заметку, упражнение или ссылку — помощник начнёт подставлять их в планы занятий.';
    } else {
      const byKind = new Map();
      for (const m of ctx.materials) {
        byKind.set(m.kind, (byKind.get(m.kind) || 0) + 1);
      }
      const kinds = [...byKind.entries()].map(([k, c]) => `${k}: ${c}`).join(', ');
      reply = `В библиотеке ${ctx.materials.length} материалов (${kinds}).\n\nПоследние:\n${bullets(ctx.materials.slice(0, 5).map((m) => `${m.title} — ${m.kind}, ${m.gradeMin}–${m.gradeMax} класс`))}`;
    }
  } else if (asksRoutes) {
    intent = 'маршруты';
    if (!ctx.routes.length) {
      reply = 'Индивидуальных маршрутов пока нет. Откройте карточку ученика → «Маршрут» и соберите шаги: помощник будет считать прогресс и подсказывать следующий шаг.';
    } else {
      const lines = ctx.routes.slice(0, 6).map((r) => {
        const nextStep = r.steps.find((s) => s.status !== 'done');
        return `${r.title} — ${r.progress}%${nextStep ? `, следующий шаг: «${nextStep.title}»` : ', все шаги закрыты'}`;
      });
      reply = `Маршруты (${ctx.routes.length}):\n${bullets(lines)}`;
    }
  } else if (asksWho) {
    intent = 'ученики';
    if (!ctx.students.length) {
      reply = 'Активных учеников нет. Добавьте первого в разделе «Ученики» — имя и класс, остальное позже.';
    } else {
      const byGrade = new Map();
      for (const s of ctx.students) {
        if (!byGrade.has(s.grade)) byGrade.set(s.grade, []);
        byGrade.get(s.grade).push(s.fullName);
      }
      const lines = [...byGrade.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([grade, names]) => `${grade} класс (${names.length}): ${names.join(', ')}`);
      reply = `Ученики:\n${bullets(lines)}`;
    }
  } else {
    intent = 'общий';
    reply = `Могу помочь по данным платформы: слабые места по диагностикам, план занятия, нагрузка на неделю, состояние библиотеки и маршрутов, работы на проверку и сроки заданий.\n\nСейчас: учеников ${ctx.students.length}, занятий ${ctx.lessons.length}, материалов ${ctx.materials.length}, маршрутов ${ctx.routes.length}, ждут проверки ${ctx.toCheck.length}.\n\nСпросите, например: «кто отстаёт по пунктуации», «что проверить», «какие сроки горят», «собери план на ближайшее занятие», «сколько у меня занятий на неделе».`;
  }

  db.prepare(
    'INSERT INTO assistant_messages (id, teacher_id, role, content, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(id('msg'), tid, 'user', message, now());
  db.prepare(
    'INSERT INTO assistant_messages (id, teacher_id, role, content, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(id('msg'), tid, 'assistant', reply, now());

  return { reply, intent };
}

export function assistantHistory() {
  const db = getDb();
  const rows = db
    .prepare(
      'SELECT * FROM assistant_messages WHERE teacher_id = ? ORDER BY created_at DESC LIMIT 40',
    )
    .all(teacherId());
  return rows.reverse().map((r) => ({ id: r.id, role: r.role, content: r.content, createdAt: r.created_at }));
}
