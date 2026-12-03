'use strict';
const LIMITS = Object.freeze({ MAX_PACKAGE_BYTES: 2097152, MAX_SOURCES_PER_PACKAGE: 50, MAX_FRAGMENTS_PER_SOURCE: 200, MAX_TOTAL_FRAGMENTS_PER_PACKAGE: 500, MIN_FRAGMENT_TEXT_LENGTH: 10, MAX_FRAGMENT_TEXT_LENGTH: 30000, MAX_TEACHER_NOTES_LENGTH: 10000, MAX_TITLE_LENGTH: 500, MAX_PUBLISHER_LENGTH: 300, MAX_EDITION_LENGTH: 150, MAX_AUTHOR_NAME_LENGTH: 200, MAX_AUTHORS_COUNT: 20, MIN_PUBLICATION_YEAR: 1800, MAX_PUBLICATION_YEAR: new Date().getFullYear() + 1, MIN_GRADE: 4, MAX_GRADE: 11, MAX_PAGE_NUMBER: 5000 });
const SOURCE_TYPES = Object.freeze(['textbook', 'manual', 'soviet_methodical', 'modern_methodical', 'normative', 'anthology']);
const FRAGMENT_KINDS = Object.freeze(['excerpt', 'rule', 'exercise', 'normative', 'commentary']);
const COPYRIGHT_STATUSES = Object.freeze(['unknown_rights', 'public_domain', 'licensed', 'citation_only', 'restricted']);
const SOURCE_VERIFICATION_STATUSES = Object.freeze({ UNVERIFIED: 'unverified', BIBLIO_VERIFIED: 'biblio_verified', REJECTED: 'rejected' });
const FRAGMENT_VERIFICATION_STATUSES = Object.freeze({ UNVERIFIED: 'unverified', TEXT_VERIFIED: 'text_verified', REJECTED: 'rejected' });
const APPROVAL_STATUSES = Object.freeze({ PENDING: 'pending', APPROVED: 'approved', REVOKED: 'revoked' });
const UNTRUSTED_PRIVILEGED_FIELDS = Object.freeze(['verification_status', 'verificationStatus', 'approval_status', 'approvalStatus', 'verified', 'isVerified', 'approved', 'isApproved', 'verified_by', 'verifiedBy', 'verified_at', 'verifiedAt', 'approved_by', 'approvedBy', 'approved_at', 'approvedAt', 'owner_teacher_id', 'ownerTeacherId', 'teacherId']);
module.exports = { LIMITS, SOURCE_TYPES, FRAGMENT_KINDS, COPYRIGHT_STATUSES, SOURCE_VERIFICATION_STATUSES, FRAGMENT_VERIFICATION_STATUSES, APPROVAL_STATUSES, UNTRUSTED_PRIVILEGED_FIELDS };

