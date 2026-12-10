// «Готовый урок»: сценарий занятия, собранный в слайды с настоящими правилами, памятками и упражнениями из базы.
import { getPlan, studentSkillProfile } from './intellect.js';
import { planDoc } from './base.js';
import { modeOf, matchAnswer } from './practice.js';
import { badRequest } from './util.js';

const cut = (s) => String(s ?? '').split(/\s*Из базы:/)[0].trim();
const parse = (id) => { const m = /^file:(\d+):(\d+):([rem]):(\d+)$/.exec(String(id)); return m ? { g: +m[1], n: +m[2], kind: m[3], i: +m[4] } : null; };

export function lessonSlides(planId) {
  const plan = getPlan(planId);
  const doc = planDoc(plan.grade) || null;
  const tops = doc?.materials?.topics || [];
  const seen = new Set();
  const slides = [];
  const total = plan.steps.reduce((a, s) => a + (Number(s.minutes) || 0), 0);
  slides.push({ type: 'title', objective: plan.objective, student: plan.student, grade: plan.grade, minutes: total,
    route: plan.steps.map((s) => ({ title: s.title, minutes: s.minutes, kind: s.kind })) });
  plan.steps.forEach((st, si) => {
    const base = { step: si, stepTitle: st.title, stepKind: st.kind, minutes: st.minutes };
    let added = 0;
    for (const m of st.materials || []) {
      const ref = parse(m.id); if (!ref) continue;
      const t = tops.find((x) => x.n === ref.n); if (!t) continue;
      const key = `${ref.kind}:${ref.n}:${ref.i}:${m.title}`;
      if (ref.kind === 'e') {
        const k = `e:${ref.n}:${ref.i}`; if (seen.has(k)) continue;
        const e = (t.exercises || [])[ref.i]; if (!e) continue; seen.add(k);
        const items = (e.items || []).slice(0, 8);
        slides.push({ ...base, type: 'exercise', title: e.kind, level: e.level || '', instr: e.instr,
          items: items.map((x, j) => { const key2 = (e.answers || [])[j]; return { text: x, key: key2 ?? '', mode: key2 ? modeOf(x, key2) : 'self' }; }) });
        added++;
      } else if (ref.kind === 'r') {
        const title = String(m.title).replace(/^Правило:\s*/, '');
        const r = (t.rules || []).find((x) => x.title === title) || (t.rules || [])[ref.i];
        if (!r || seen.has(key)) continue; seen.add(key);
        slides.push({ ...base, type: 'rule', title: r.title, text: r.text, example: r.example || '', trick: r.trick || '' }); added++;
      } else {
        const title = String(m.title).replace(/^Памятка:\s*/, '');
        const mm = (t.memos || []).find((x) => x.title === title) || (t.memos || [])[ref.i];
        if (!mm || seen.has(key)) continue; seen.add(key);
        slides.push({ ...base, type: 'memo', memo: mm }); added++;
      }
    }
    if (!added) slides.push({ ...base, type: 'prompt', text: cut(st.description), branch: st.branch || {} });
  });
  let skills = [];
  try { skills = studentSkillProfile(plan.studentId).skills || studentSkillProfile(plan.studentId) || []; } catch { skills = []; }
  if (!Array.isArray(skills)) skills = [];
  const chart = skills.filter((x) => x.attempts > 0).slice(0, 8).map((x) => ({ skill: x.skill, accuracy: x.accuracy, attempts: x.attempts }));
  slides.splice(1, 0, { type: 'chart', bars: chart });
  slides.push({ type: 'finish' });
  return { planId: plan.id, student: plan.student, slides };
}

export function lessonCheck(body = {}) {
  const key = String(body.key ?? '');
  if (!key) throw badRequest('Нет ключа проверки');
  return { ok: matchAnswer(key, body.answer) };
}
