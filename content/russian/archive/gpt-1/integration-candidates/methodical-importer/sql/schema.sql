PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS methodical_sources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_teacher_id TEXT NOT NULL,
    source_fingerprint TEXT NOT NULL,
    biblio_sha256 TEXT NOT NULL,
    authors_json TEXT NOT NULL,
    title TEXT NOT NULL,
    publisher TEXT NOT NULL,
    publication_year INTEGER NOT NULL,
    edition TEXT NOT NULL,
    subject TEXT NOT NULL,
    grade_min INTEGER NOT NULL,
    grade_max INTEGER NOT NULL,
    source_type TEXT NOT NULL DEFAULT 'textbook',
    isbn TEXT,
    usage_basis TEXT,
    copyright_status TEXT NOT NULL DEFAULT 'unknown_rights' CHECK (copyright_status IN ('unknown_rights', 'public_domain', 'licensed', 'citation_only', 'restricted')),
    verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'biblio_verified', 'rejected')),
    approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'revoked')),
    verified_by TEXT, verified_at TEXT, approved_by TEXT, approved_at TEXT, rejection_reason TEXT,
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
    UNIQUE (owner_teacher_id, source_fingerprint)
);
CREATE TABLE IF NOT EXISTS methodical_fragments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source_id INTEGER NOT NULL,
    owner_teacher_id TEXT NOT NULL,
    fragment_fingerprint TEXT NOT NULL,
    page_start INTEGER, page_end INTEGER, paragraph TEXT, exercise_number TEXT,
    fragment_kind TEXT NOT NULL DEFAULT 'excerpt' CHECK (fragment_kind IN ('excerpt', 'rule', 'exercise', 'normative', 'commentary')),
    raw_text TEXT NOT NULL, text_sha256 TEXT NOT NULL, teacher_notes TEXT,
    verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'text_verified', 'rejected')),
    approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'revoked')),
    verified_by TEXT, verified_at TEXT, approved_by TEXT, approved_at TEXT, rejection_reason TEXT,
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
    FOREIGN KEY (source_id) REFERENCES methodical_sources(id) ON DELETE CASCADE,
    UNIQUE (owner_teacher_id, source_id, fragment_fingerprint)
);
CREATE TABLE IF NOT EXISTS methodical_import_batches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_teacher_id TEXT NOT NULL, package_sha256 TEXT NOT NULL, package_label TEXT,
    sources_created INTEGER NOT NULL DEFAULT 0, sources_reused INTEGER NOT NULL DEFAULT 0,
    fragments_created INTEGER NOT NULL DEFAULT 0, fragments_skipped_duplicate INTEGER NOT NULL DEFAULT 0,
    imported_at TEXT NOT NULL,
    UNIQUE (owner_teacher_id, package_sha256)
);

