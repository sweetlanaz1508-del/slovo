// Подключение ученика к кабинету одним действием: преподаватель выбирает статус,
// платформа сама открывает доступ и готовит одноразовое приглашение. Логин и пароль вручную не создаются:
// ученик задаёт их сам при первом входе (механизм приглашений уже был).
import { getDb } from './db.js';
import { badRequest, notFound } from './util.js';
import { getStudent, updateStudent } from './repo.js';
import { createInvite, getAccountByStudent, revokeAccount } from './studentAuth.js';

const STATUSES = { active: 'Продолжает занятия', paused: 'Пауза', finished: 'Завершил занятия' };

function connectionState(studentId) {
  const st = getStudent(studentId);
  const acc = getAccountByStudent(studentId);
  const lastInvite = getDb().prepare('SELECT used_at, expires_at FROM student_invites WHERE student_id = ? ORDER BY created_at DESC LIMIT 1').get(studentId);
  let state;
  if (st.status === 'finished') state = 'closed';
  else if (acc && acc.status !== 'active') state = 'closed';
  else if (acc && acc.lastLoginAt) state = 'connected';
  else if (lastInvite && !lastInvite.used_at && lastInvite.expires_at > new Date().toISOString()) state = 'invited';
  else if (acc || (lastInvite && lastInvite.used_at)) state = 'waiting';
  else state = 'none';
  const text = { none: 'Приглашение ещё не отправлялось', invited: 'Приглашение выдано, ученик ещё не вошёл', waiting: 'Ученик пока не вошёл — можно выдать новое приглашение', connected: 'Подключён к кабинету', closed: 'Доступ закрыт' }[state];
  return { status: st.status, statusTitle: STATUSES[st.status] || st.status, state, text, login: acc?.login ?? null, lastLoginAt: acc?.lastLoginAt ?? null };
}

function inviteText(req, student, invite) {
  const host = req?.headers?.host || 'адрес платформы';
  const proto = req?.headers?.['x-forwarded-proto'] || 'http';
  const url = `${proto}://${host}/student.html`;
  const until = new Date(invite.expiresAt).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  return { url, until, text: `Здравствуйте! Это ваш кабинет SLOVO: ${url}\nКод для первого входа: ${invite.code} (действует до ${until}).\nПри входе придумаете свой пароль.` };
}

export function registerStudentConnectRoutes(api) {
  api.get('/api/students/:id/connection', (req, { params }) => connectionState(params.id));
  api.post('/api/students/:id/status', (req, { params, body }) => {
    const status = String(body?.status || '');
    if (!STATUSES[status]) throw badRequest('Статус: «Продолжает занятия», «Пауза» или «Завершил занятия»');
    const student = getStudent(params.id);
    if (!student) throw notFound('Ученик не найден');
    updateStudent(params.id, { status });
    let invite = null;
    if (status === 'finished') {
      if (getAccountByStudent(params.id)) revokeAccount(params.id);
    } else if (status === 'active') {
      const acc = getAccountByStudent(params.id);
      if (acc && acc.status !== 'active') getDb().prepare("UPDATE student_accounts SET status = 'active' WHERE student_id = ?").run(params.id);
      const inv = createInvite(params.id);
      invite = { code: inv.code, expiresAt: inv.expiresAt, ...inviteText(req, student, inv), channel: 'manual' };
    }
    return { connection: connectionState(params.id), invite };
  });
  // Новое приглашение без смены статуса (например, ученик потерял код)
  api.post('/api/students/:id/reinvite', (req, { params }) => {
    const student = getStudent(params.id);
    if (!student) throw notFound('Ученик не найден');
    if (student.status !== 'active') throw badRequest('Сначала выберите статус «Продолжает занятия»');
    const inv = createInvite(params.id);
    return { connection: connectionState(params.id), invite: { code: inv.code, expiresAt: inv.expiresAt, ...inviteText(req, student, inv), channel: 'manual' } };
  });
}
