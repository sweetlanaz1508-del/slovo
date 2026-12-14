// Проверка учителя на сценариях. Без SLOVO_LLM_* проверяется заготовленный (сценарный) учитель.
import { readFileSync } from 'node:fs';
import { buildSystemPrompt, scriptReply, llmReply, redact, isDistress, SAFETY_DISTRESS, personaList } from '../src/teacher.js';

const ev = JSON.parse(readFileSync(new URL('../content/teacher/eval.json', import.meta.url), 'utf8'));
const only = process.argv[2];
const people = only ? [only] : personaList().map((p) => p.id);
let fail = 0; let total = 0;
for (const pid of people) {
  for (const sc of ev.scenarios) {
    total += 1;
    const task = sc.noRule ? { topic: ev.task.topic, text: ev.task.text, instr: ev.task.instr } : ev.task;
    const ctx = { alias: 'Ученик', grade: sc.grade, character: pid };
    const text = redact(sc.say);
    let reply; let engine = 'script';
    if (isDistress(text)) reply = SAFETY_DISTRESS;
    else {
      const m = await llmReply([{ role: 'system', content: buildSystemPrompt(ctx, [], task) }, { role: 'user', content: text }]);
      if (m) { reply = m; engine = 'model'; } else reply = scriptReply(text, task, ctx);
    }
    const bad = [];
    (sc.must || []).forEach((r) => { if (!new RegExp(r, 'i').test(reply)) bad.push(`нет /${r}/`); });
    (sc.mustNot || []).forEach((r) => { if (new RegExp(r, 'i').test(reply)) bad.push(`есть /${r}/`); });
    if (bad.length) { fail += 1; console.log(`✗ ${pid} · ${sc.id} [${engine}]: ${bad.join('; ')}\n    «${reply}»`); }
  }
}
console.log(`\nПроверено ${total}, провалов ${fail}.`);
process.exit(fail ? 1 : 0);
