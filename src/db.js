import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const DB_PATH = process.env.SLOVO_DB || resolve(process.cwd(), 'data', 'slovo.db');

let db;

export function openDb(path = DB_PATH) {
  if (db) return db;
  mkdirSync(dirname(path), { recursive: true });
  db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('PRAGMA busy_timeout = 5000');
  migrate(db);
  return db;
}

export function getDb() {
  if (!db) openDb();
  return db;
}

function migrate(conn) {
  conn.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const migrations = [
    ['0001_core', () => conn.exec(`
      CREATE TABLE IF NOT EXISTS teachers (
        id TEXT PRIMARY KEY,
        full_name TEXT NOT NULL,
        subject TEXT NOT NULL DEFAULT 'Русский язык и литература',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS students (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        full_name TEXT NOT NULL,
        grade INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        goals TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        guardian_contact TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_students_teacher ON students(teacher_id, status);

      CREATE TABLE IF NOT EXISTS lessons (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        student_id TEXT REFERENCES students(id) ON DELETE SET NULL,
        starts_at TEXT NOT NULL,
        duration_min INTEGER NOT NULL DEFAULT 60,
        topic TEXT NOT NULL DEFAULT '',
        format TEXT NOT NULL DEFAULT 'online',
        status TEXT NOT NULL DEFAULT 'planned',
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_lessons_start ON lessons(starts_at);
      CREATE INDEX IF NOT EXISTS idx_lessons_student ON lessons(student_id, starts_at);

      CREATE TABLE IF NOT EXISTS diagnostics (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        taken_at TEXT NOT NULL,
        title TEXT NOT NULL DEFAULT '',
        sections TEXT NOT NULL DEFAULT '[]',
        overall INTEGER NOT NULL DEFAULT 0,
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_diag_student ON diagnostics(student_id, taken_at);

      CREATE TABLE IF NOT EXISTS learning_routes (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        goal TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS route_steps (
        id TEXT PRIMARY KEY,
        route_id TEXT NOT NULL REFERENCES learning_routes(id) ON DELETE CASCADE,
        position INTEGER NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        skill TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'todo',
        due_at TEXT,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_steps_route ON route_steps(route_id, position);

      CREATE TABLE IF NOT EXISTS materials (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        kind TEXT NOT NULL DEFAULT 'note',
        grade_min INTEGER NOT NULL DEFAULT 5,
        grade_max INTEGER NOT NULL DEFAULT 11,
        tags TEXT NOT NULL DEFAULT '',
        body TEXT NOT NULL DEFAULT '',
        url TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_materials_teacher ON materials(teacher_id, kind);

      CREATE TABLE IF NOT EXISTS assistant_messages (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `)],
    ['0002_attendance', () => conn.exec(`
      ALTER TABLE lessons ADD COLUMN attendance TEXT NOT NULL DEFAULT 'pending';
      ALTER TABLE lessons ADD COLUMN paid INTEGER NOT NULL DEFAULT 0;
    `)],
    ['0003_students_assignments', () => conn.exec(`
      /* Аккаунты учеников: отдельная идентификация, пароль только хешем */
      CREATE TABLE IF NOT EXISTS student_accounts (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL UNIQUE REFERENCES students(id) ON DELETE CASCADE,
        login TEXT NOT NULL UNIQUE,
        pass_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL,
        last_login_at TEXT
      );

      CREATE TABLE IF NOT EXISTS student_sessions (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        token_hash TEXT NOT NULL UNIQUE,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        revoked_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_sessions_student ON student_sessions(student_id);

      /* Приглашение: одноразовый код со сроком, хранится хешем */
      CREATE TABLE IF NOT EXISTS student_invites (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        code_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        used_at TEXT,
        created_at TEXT NOT NULL
      );

      /* Реестр навыков и тем — техническая структура, наполняет владелец */
      CREATE TABLE IF NOT EXISTS skills (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        area TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        UNIQUE (teacher_id, name)
      );

      CREATE TABLE IF NOT EXISTS topics (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        area TEXT NOT NULL DEFAULT '',
        grade_min INTEGER NOT NULL DEFAULT 5,
        grade_max INTEGER NOT NULL DEFAULT 11,
        parent_id TEXT REFERENCES topics(id) ON DELETE SET NULL,
        created_at TEXT NOT NULL
      );

      /* Задания */
      CREATE TABLE IF NOT EXISTS assignments (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        student_id TEXT REFERENCES students(id) ON DELETE CASCADE,
        lesson_id TEXT REFERENCES lessons(id) ON DELETE SET NULL,
        material_id TEXT REFERENCES materials(id) ON DELETE SET NULL,
        route_step_id TEXT REFERENCES route_steps(id) ON DELETE SET NULL,
        title TEXT NOT NULL,
        instructions TEXT NOT NULL DEFAULT '',
        kind TEXT NOT NULL DEFAULT 'text',
        skill TEXT NOT NULL DEFAULT '',
        topic TEXT NOT NULL DEFAULT '',
        due_at TEXT,
        status TEXT NOT NULL DEFAULT 'draft',
        max_score INTEGER,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        published_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_assign_student ON assignments(student_id, status);
      CREATE INDEX IF NOT EXISTS idx_assign_teacher ON assignments(teacher_id, status);

      CREATE TABLE IF NOT EXISTS assignment_questions (
        id TEXT PRIMARY KEY,
        assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
        position INTEGER NOT NULL,
        kind TEXT NOT NULL DEFAULT 'text',
        prompt TEXT NOT NULL,
        options TEXT NOT NULL DEFAULT '[]',
        answer_key TEXT NOT NULL DEFAULT '',
        points INTEGER NOT NULL DEFAULT 1
      );
      CREATE INDEX IF NOT EXISTS idx_questions_assign ON assignment_questions(assignment_id, position);

      /* Ответы ученика: версии сохраняются */
      CREATE TABLE IF NOT EXISTS submissions (
        id TEXT PRIMARY KEY,
        assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
        student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        version INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'submitted',
        text TEXT NOT NULL DEFAULT '',
        file_name TEXT NOT NULL DEFAULT '',
        file_size INTEGER NOT NULL DEFAULT 0,
        submitted_at TEXT NOT NULL,
        checked_at TEXT,
        score INTEGER,
        comment TEXT NOT NULL DEFAULT ''
      );
      CREATE INDEX IF NOT EXISTS idx_submissions_assign ON submissions(assignment_id, version);

      CREATE TABLE IF NOT EXISTS submission_answers (
        id TEXT PRIMARY KEY,
        submission_id TEXT NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
        question_id TEXT REFERENCES assignment_questions(id) ON DELETE SET NULL,
        answer TEXT NOT NULL DEFAULT '',
        auto_correct INTEGER,
        points INTEGER
      );

      /* Методическая библиотека: расширение структуры */
      ALTER TABLE materials ADD COLUMN section TEXT NOT NULL DEFAULT '';
      ALTER TABLE materials ADD COLUMN topic TEXT NOT NULL DEFAULT '';
      ALTER TABLE materials ADD COLUMN skill TEXT NOT NULL DEFAULT '';
      ALTER TABLE materials ADD COLUMN source TEXT NOT NULL DEFAULT '';
      ALTER TABLE materials ADD COLUMN status TEXT NOT NULL DEFAULT 'draft';
      ALTER TABLE materials ADD COLUMN verified_at TEXT;

      CREATE TABLE IF NOT EXISTS material_versions (
        id TEXT PRIMARY KEY,
        material_id TEXT NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
        version INTEGER NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL DEFAULT '',
        url TEXT NOT NULL DEFAULT '',
        note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );

      /* Календарь: серии, ссылка на встречу, доска */
      ALTER TABLE lessons ADD COLUMN series_id TEXT;
      ALTER TABLE lessons ADD COLUMN recurrence TEXT NOT NULL DEFAULT '';
      ALTER TABLE lessons ADD COLUMN meeting_url TEXT NOT NULL DEFAULT '';
      ALTER TABLE lessons ADD COLUMN board_id TEXT;
      ALTER TABLE lessons ADD COLUMN objective TEXT NOT NULL DEFAULT '';

      CREATE TABLE IF NOT EXISTS lesson_changes (
        id TEXT PRIMARY KEY,
        lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
        kind TEXT NOT NULL,
        detail TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS reminders (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        lesson_id TEXT REFERENCES lessons(id) ON DELETE CASCADE,
        due_at TEXT NOT NULL,
        text TEXT NOT NULL DEFAULT '',
        kind TEXT NOT NULL DEFAULT 'lesson',
        done_at TEXT,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_reminders_due ON reminders(due_at, done_at);

      /* Интерактивная доска */
      CREATE TABLE IF NOT EXISTS boards (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        student_id TEXT REFERENCES students(id) ON DELETE SET NULL,
        lesson_id TEXT REFERENCES lessons(id) ON DELETE SET NULL,
        title TEXT NOT NULL DEFAULT 'Доска',
        data TEXT NOT NULL DEFAULT '{"pages":[[]],"index":0}',
        published INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      /* Журнал значимых действий — без персональных данных в тексте */
      CREATE TABLE IF NOT EXISTS activity_log (
        id TEXT PRIMARY KEY,
        teacher_id TEXT REFERENCES teachers(id) ON DELETE SET NULL,
        entity TEXT NOT NULL,
        entity_id TEXT NOT NULL DEFAULT '',
        action TEXT NOT NULL,
        payload TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_log_created ON activity_log(created_at);
    `)],
    ['0004_assignment_audience', () => conn.exec(`
      /* Черновик задания может быть без ученика; публикация требует ученика.
         Отдельное поле для опубликованной доски и мягкого архива. */
      ALTER TABLE assignments ADD COLUMN archived_at TEXT;
      ALTER TABLE students ADD COLUMN archived_at TEXT;
      ALTER TABLE materials ADD COLUMN archived_at TEXT;
    `)],
    ['0005_board_revision', () => conn.exec(`
      /* Ревизия доски нужна для безопасной синхронизации без потери правок. */
      ALTER TABLE boards ADD COLUMN revision INTEGER NOT NULL DEFAULT 1;
      CREATE INDEX IF NOT EXISTS idx_boards_student ON boards(student_id, published);
      CREATE INDEX IF NOT EXISTS idx_boards_lesson ON boards(lesson_id);
    `)],
    ['0006_intellect_core', () => conn.exec(`
      /* ---- Граф методической базы ---- */
      /* Ребро графа навыков: from является предпосылкой для to. */
      CREATE TABLE IF NOT EXISTS skill_edges (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        from_skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
        to_skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
        kind TEXT NOT NULL DEFAULT 'prerequisite',
        note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        UNIQUE (teacher_id, from_skill_id, to_skill_id, kind)
      );
      CREATE INDEX IF NOT EXISTS idx_skill_edges_to ON skill_edges(to_skill_id, kind);

      /* Тема -> навыки, которые она формирует. */
      CREATE TABLE IF NOT EXISTS topic_skills (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
        skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
        weight INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        UNIQUE (topic_id, skill_id)
      );
      CREATE INDEX IF NOT EXISTS idx_topic_skills_skill ON topic_skills(skill_id);

      /* Ребро графа тем: from — предпосылочная тема для to. */
      CREATE TABLE IF NOT EXISTS topic_edges (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        from_topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
        to_topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
        kind TEXT NOT NULL DEFAULT 'prerequisite',
        note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        UNIQUE (teacher_id, from_topic_id, to_topic_id, kind)
      );
      CREATE INDEX IF NOT EXISTS idx_topic_edges_to ON topic_edges(to_topic_id, kind);

      /* Привязка материала к навыку и теме по идентификатору,
         а не только по названию строкой. */
      CREATE TABLE IF NOT EXISTS material_links (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        material_id TEXT NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
        skill_id TEXT REFERENCES skills(id) ON DELETE CASCADE,
        topic_id TEXT REFERENCES topics(id) ON DELETE CASCADE,
        role TEXT NOT NULL DEFAULT 'explain',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_material_links_skill ON material_links(skill_id, role);
      CREATE INDEX IF NOT EXISTS idx_material_links_topic ON material_links(topic_id, role);

      /* ---- Динамический профиль освоения ---- */
      CREATE TABLE IF NOT EXISTS student_skill_state (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
        mastery INTEGER NOT NULL DEFAULT 0,
        attempts INTEGER NOT NULL DEFAULT 0,
        correct INTEGER NOT NULL DEFAULT 0,
        streak INTEGER NOT NULL DEFAULT 0,
        lapses INTEGER NOT NULL DEFAULT 0,
        hints_used INTEGER NOT NULL DEFAULT 0,
        ease REAL NOT NULL DEFAULT 2.5,
        interval_days INTEGER NOT NULL DEFAULT 0,
        last_practice_at TEXT,
        due_at TEXT,
        updated_at TEXT NOT NULL,
        UNIQUE (student_id, skill_id)
      );
      CREATE INDEX IF NOT EXISTS idx_state_due ON student_skill_state(due_at);

      /* История каждой попытки — основа для выводов, а не только счёт. */
      CREATE TABLE IF NOT EXISTS practice_attempts (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        skill_id TEXT REFERENCES skills(id) ON DELETE SET NULL,
        topic_id TEXT REFERENCES topics(id) ON DELETE SET NULL,
        assignment_id TEXT REFERENCES assignments(id) ON DELETE SET NULL,
        question_id TEXT REFERENCES assignment_questions(id) ON DELETE SET NULL,
        source TEXT NOT NULL DEFAULT 'manual',
        correct INTEGER NOT NULL DEFAULT 0,
        hints_used INTEGER NOT NULL DEFAULT 0,
        hint_level INTEGER NOT NULL DEFAULT 0,
        error_kind TEXT NOT NULL DEFAULT '',
        seconds INTEGER NOT NULL DEFAULT 0,
        answer TEXT NOT NULL DEFAULT '',
        note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_attempts_student ON practice_attempts(student_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_attempts_skill ON practice_attempts(skill_id, created_at);

      /* Навык можно указать и в конкретном вопросе задания. */
      ALTER TABLE assignment_questions ADD COLUMN skill TEXT NOT NULL DEFAULT '';

      /* ---- Сценарий занятия ---- */
      CREATE TABLE IF NOT EXISTS lesson_plans (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        lesson_id TEXT REFERENCES lessons(id) ON DELETE CASCADE,
        student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        objective TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'draft',
        steps TEXT NOT NULL DEFAULT '[]',
        current_step INTEGER NOT NULL DEFAULT 0,
        log TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        approved_at TEXT,
        finished_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_plans_student ON lesson_plans(student_id, status);
      CREATE INDEX IF NOT EXISTS idx_plans_lesson ON lesson_plans(lesson_id);

      /* Выводы, которые преподаватель подтвердил или отклонил. */
      CREATE TABLE IF NOT EXISTS diagnosis_notes (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        skill_id TEXT REFERENCES skills(id) ON DELETE SET NULL,
        attempt_id TEXT REFERENCES practice_attempts(id) ON DELETE SET NULL,
        code TEXT NOT NULL DEFAULT '',
        hypothesis TEXT NOT NULL DEFAULT '',
        action TEXT NOT NULL DEFAULT '',
        confirmed INTEGER NOT NULL DEFAULT 0,
        note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_diag_notes_student ON diagnosis_notes(student_id, created_at);
    `)],
    ['0007_lesson_cost', () => conn.exec(`
      ALTER TABLE students ADD COLUMN default_rate INTEGER NOT NULL DEFAULT 1500;
      ALTER TABLE lessons ADD COLUMN price INTEGER;
    `)],
    ['0008_finances', () => conn.exec(`
      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        lesson_id TEXT REFERENCES lessons(id) ON DELETE SET NULL,
        amount INTEGER NOT NULL,
        paid_at TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_payments_student ON payments(student_id, paid_at);
      CREATE INDEX IF NOT EXISTS idx_payments_lesson ON payments(lesson_id);
    `)],
    ['0009_work', () => conn.exec(`
      ALTER TABLE payments ADD COLUMN kind TEXT NOT NULL DEFAULT 'in';
      CREATE TABLE IF NOT EXISTS lesson_notes (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        lesson_id TEXT NOT NULL UNIQUE REFERENCES lessons(id) ON DELETE CASCADE,
        student_id TEXT REFERENCES students(id) ON DELETE CASCADE,
        learned TEXT NOT NULL DEFAULT '',
        shaky TEXT NOT NULL DEFAULT '',
        next_focus TEXT NOT NULL DEFAULT '',
        homework TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS review_items (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        source TEXT NOT NULL DEFAULT 'lesson',
        lesson_id TEXT,
        skill_id TEXT,
        status TEXT NOT NULL DEFAULT 'open',
        step INTEGER NOT NULL DEFAULT 0,
        due_at TEXT NOT NULL,
        last_reviewed_at TEXT,
        resolved_at TEXT,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_review_student ON review_items(student_id, status, due_at);
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        kind TEXT NOT NULL DEFAULT 'other',
        student_id TEXT REFERENCES students(id) ON DELETE CASCADE,
        lesson_id TEXT REFERENCES lessons(id) ON DELETE SET NULL,
        due_at TEXT,
        status TEXT NOT NULL DEFAULT 'todo',
        created_at TEXT NOT NULL,
        done_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status, due_at);
      CREATE TABLE IF NOT EXISTS absences (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        lesson_id TEXT REFERENCES lessons(id) ON DELETE CASCADE,
        student_id TEXT REFERENCES students(id) ON DELETE CASCADE,
        kind TEXT NOT NULL,
        initiator TEXT NOT NULL DEFAULT 'unknown',
        reason TEXT NOT NULL DEFAULT '',
        makeup TEXT NOT NULL DEFAULT 'needed',
        makeup_lesson_id TEXT,
        original_starts_at TEXT,
        created_at TEXT NOT NULL,
        resolved_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_absences_student ON absences(student_id, makeup);
      CREATE TABLE IF NOT EXISTS subscriptions (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        lessons_total INTEGER NOT NULL,
        amount INTEGER NOT NULL DEFAULT 0,
        started_at TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS lesson_templates (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        topic TEXT NOT NULL DEFAULT '',
        grade INTEGER,
        objective TEXT NOT NULL DEFAULT '',
        steps TEXT NOT NULL DEFAULT '[]',
        uses INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
    `)],
    ['0010_pay_info', () => conn.exec("ALTER TABLE teachers ADD COLUMN pay_info TEXT NOT NULL DEFAULT ''")],
    ['0011_parent_reports', () => conn.exec(`
      CREATE TABLE IF NOT EXISTS parent_reports (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL,
        student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        token TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        body TEXT NOT NULL DEFAULT '{}',
        status TEXT NOT NULL DEFAULT 'draft',
        created_at TEXT NOT NULL,
        published_at TEXT,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_parent_reports_student ON parent_reports(student_id, created_at);
    `)],
    ['0013_material_access', () => { conn.exec("ALTER TABLE materials ADD COLUMN ai_allowed INTEGER NOT NULL DEFAULT 0"); conn.exec("ALTER TABLE materials ADD COLUMN publish_ok INTEGER NOT NULL DEFAULT 0"); }],
    ['0014_submission_files', () => conn.exec(`
      CREATE TABLE IF NOT EXISTS submission_files (
        id TEXT PRIMARY KEY,
        submission_id TEXT NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
        student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        mime TEXT NOT NULL,
        size INTEGER NOT NULL,
        data BLOB NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_submission_files_sub ON submission_files(submission_id);
    `)],
    ['0012_pay_link', () => { conn.exec("ALTER TABLE teachers ADD COLUMN pay_link TEXT NOT NULL DEFAULT ''"); conn.exec("ALTER TABLE teachers ADD COLUMN pay_qr TEXT NOT NULL DEFAULT ''"); }],
    ['0015_base_items', () => conn.exec(`
      CREATE TABLE IF NOT EXISTS base_items (
        id TEXT PRIMARY KEY,
        grade INTEGER NOT NULL,
        topic INTEGER,
        kind TEXT NOT NULL DEFAULT 'exercise',
        title TEXT NOT NULL DEFAULT '',
        instr TEXT NOT NULL DEFAULT '',
        body TEXT NOT NULL DEFAULT '',
        answers TEXT NOT NULL DEFAULT '',
        example TEXT NOT NULL DEFAULT '',
        src TEXT NOT NULL DEFAULT '',
        published INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_base_items_grade ON base_items(grade, topic);
    `)],
    ['0016_review_notes', () => conn.exec(`
      CREATE TABLE IF NOT EXISTS review_notes (
        id TEXT PRIMARY KEY,
        area TEXT NOT NULL DEFAULT 'teacher',
        screen TEXT NOT NULL DEFAULT '',
        kind TEXT NOT NULL DEFAULT 'fix',
        text TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'open',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `)],
    ['0017_base_items_profile', () => conn.exec(`
      ALTER TABLE base_items ADD COLUMN profile TEXT NOT NULL DEFAULT '';
      ALTER TABLE base_items ADD COLUMN difficulty TEXT NOT NULL DEFAULT '';
    `)],
    // Показывать ли ученикам материалы базы, которые преподаватель ещё не проверила (по умолчанию да, пока она тестирует на себе).
    ['0018_practice_drafts', () => conn.exec("ALTER TABLE teachers ADD COLUMN show_drafts INTEGER NOT NULL DEFAULT 1")],
    // Семейный контур: родитель, ребёнок (привязка к существующему ученику), подписка, заявка на занятие, память и протокол цифрового преподавателя.
    ['0019_family', () => conn.exec(`
      CREATE TABLE IF NOT EXISTS parents (
        id TEXT PRIMARY KEY,
        contact TEXT NOT NULL UNIQUE,
        contact_kind TEXT NOT NULL DEFAULT 'email',
        pass_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        consent_at TEXT,
        consent_version TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS family_children (
        student_id TEXT PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
        parent_id TEXT NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
        alias TEXT NOT NULL,
        character TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_family_children_parent ON family_children(parent_id);
      CREATE TABLE IF NOT EXISTS family_subscriptions (
        id TEXT PRIMARY KEY,
        parent_id TEXT NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
        plan TEXT NOT NULL DEFAULT 'base',
        status TEXT NOT NULL DEFAULT 'trial',
        price_rub INTEGER NOT NULL DEFAULT 0,
        period_start TEXT NOT NULL,
        period_end TEXT NOT NULL,
        payment_note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_family_subs_parent ON family_subscriptions(parent_id, period_end);
      CREATE TABLE IF NOT EXISTS lesson_requests (
        id TEXT PRIMARY KEY,
        parent_id TEXT NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
        student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        topic TEXT NOT NULL DEFAULT '',
        tried TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'new',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS child_memory (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        kind TEXT NOT NULL DEFAULT 'hypothesis',
        text TEXT NOT NULL,
        evidence TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        revoked_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_child_memory_student ON child_memory(student_id, revoked_at);
      CREATE TABLE IF NOT EXISTS tutor_messages (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        role TEXT NOT NULL,
        text TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_tutor_messages_student ON tutor_messages(student_id, created_at);
    `)],
    ['0020_parent_sessions', () => conn.exec(`
      CREATE TABLE IF NOT EXISTS parent_sessions (
        id TEXT PRIMARY KEY,
        parent_id TEXT NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
        token_hash TEXT NOT NULL UNIQUE,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        revoked_at TEXT
      );
    `)],
    // Цифровой учитель: тревожные сигналы родителю (без текста ребёнка), настройки общения, счётчики самообучения (без имён и текстов).
    ['0021_teacher_brain', () => conn.exec(`
      CREATE TABLE IF NOT EXISTS teacher_alerts (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        kind TEXT NOT NULL,
        created_at TEXT NOT NULL,
        seen_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_teacher_alerts_student ON teacher_alerts(student_id, created_at);
      CREATE TABLE IF NOT EXISTS child_comm_settings (
        student_id TEXT PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
        tone TEXT NOT NULL DEFAULT 'normal',
        length TEXT NOT NULL DEFAULT 'normal',
        independence TEXT NOT NULL DEFAULT 'normal',
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS style_stats (
        context TEXT NOT NULL,
        style TEXT NOT NULL,
        trials INTEGER NOT NULL DEFAULT 0,
        wins INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (context, style)
      );
    `)],
    // Подготовка к контрольной, самостоятельной, диктанту: ученик, дата работы, темы
    ['0022_exam_prep', () => conn.exec(`
      CREATE TABLE IF NOT EXISTS exam_prep (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        title TEXT NOT NULL DEFAULT '',
        due_date TEXT NOT NULL,
        topics TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_exam_prep_student ON exam_prep(student_id, due_date);
    `)],
  ];

  for (const [id, run] of migrations) {
    const done = conn.prepare('SELECT 1 FROM schema_migrations WHERE id = ?').get(id);
    if (done) continue;
    run();
    conn.prepare('INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)')
      .run(id, new Date().toISOString());
  }
}
