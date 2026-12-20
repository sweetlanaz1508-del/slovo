import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

// База не должна снова получить ключи, которых не бывает в русской орфографии, и задания с несходящимся ключом.
test('сверка ключей учебной базы: замечаний нет', () => {
  const r = spawnSync(process.execPath, ['scripts/audit-keys.mjs'], { encoding: 'utf-8' });
  assert.equal(r.status, 0, r.stdout.slice(0, 1500));
});

test('сверка действительно ловит ошибки (на заведомо неверном ключе)', async () => {
  const { mkdtempSync, mkdirSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = mkdtempSync(join(tmpdir(), 'slovo-audit-'));
  mkdirSync(join(dir, 'content/materials'), { recursive: true });
  const ex = { kind: 'Ь или Ъ', levelId: 'basic', instr: 'Вставь ь или ъ', items: ['се_мя', 'по_езд', 'в_да'], answers: ['сеьмя', 'поъезд', 'лес'] };
  writeFileSync(join(dir, 'content/materials/grade-02.json'), JSON.stringify({ topics: [{ n: 1, exercises: [ex] }] }));
  const r = spawnSync(process.execPath, [join(process.cwd(), 'scripts/audit-keys.mjs')], { cwd: dir, encoding: 'utf-8' });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /sign-after-vowel/);
  assert.match(r.stdout, /gap-mismatch/);
});
