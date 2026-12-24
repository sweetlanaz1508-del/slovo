import test from 'node:test';
import assert from 'node:assert/strict';
import { renderParents, renderGrade, renderExam, SEO_PATHS } from '../src/seoPages.js';

const pages = [['/roditelyam', renderParents('https://slovo.example')], ...['/oge-russkiy-yazyk', '/ege-russkiy-yazyk'].map((p) => [p, renderExam(p, 'https://slovo.example')]), ...Array.from({ length: 11 }, (_, i) => [`/russkiy-yazyk/${i + 1}-klass`, renderGrade(i + 1, 'https://slovo.example')])];

test('SEO-страницы: правила из docs/SEO.md выполняются на каждой странице', () => {
  assert.equal(pages.length, SEO_PATHS.length);
  const titles = new Set();
  for (const [path, html] of pages) {
    assert.ok(html, path);
    assert.equal((html.match(/<h1[ >]/g) || []).length, 1, `${path}: один h1`);
    const title = html.match(/<title>([^<]*)<\/title>/)[1];
    const desc = html.match(/name="description" content="([^"]*)"/)[1];
    assert.ok(title.length <= 62, `${path}: title ${title.length}`);
    assert.ok(desc.length >= 60 && desc.length <= 160, `${path}: description ${desc.length}`);
    assert.ok(!titles.has(title), `${path}: title уникален`); titles.add(title);
    assert.ok(html.includes(`<link rel="canonical" href="https://slovo.example${path}">`), `${path}: canonical`);
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]*)<\/script>/)[1].replace(/\\u003c/g, '<'));
    assert.ok(ld['@graph'].some((x) => x['@type'] === 'FAQPage'), `${path}: FAQPage`);
    assert.ok(/<details>/.test(html), `${path}: вопросы и ответы видны в HTML`);
  }
});

test('SEO-страницы: ничего выдуманного — ни цен, ни отзывов, ни гарантий результата', () => {
  for (const [path, html] of pages) {
    assert.ok(!/₽|руб\.|отзывы|отзывов|гарантир|100\s?%|№\s?1/i.test(html), `${path}: нет цен, отзывов и громких обещаний`);
  }
});

test('страница класса: темы и числа берутся из учебной базы', () => {
  const html = renderGrade(5, '');
  assert.match(html, /<li>Орфография<\/li>/);
  assert.equal(renderGrade(12, ''), null);
  assert.ok(!html.includes('rel="canonical"'), 'без адреса сайта canonical не выдумываем');
});
