#!/usr/bin/env python3
"""Validate SLOVO RU7 diagnostic registry schema 1.1."""
from __future__ import annotations
import json, re, sys
from pathlib import Path
from typing import Any
SCHEMA_VERSION = "1.1"
REQUIRED_FIELDS = {
    "draftCode": str, "globalSkillId": (str, type(None)), "subject": str,
    "grade": str, "normativeRef": list, "topic": str, "microAction": list,
    "prerequisiteCodes": list, "diagnosticItemId": list, "criterion": list,
    "errorCode": list, "remediationRoute": list, "retestRule": str,
    "transferTaskId": list, "status": str,
}
LIST_FIELDS = ("normativeRef", "microAction", "prerequisiteCodes", "diagnosticItemId", "criterion", "errorCode", "remediationRoute", "transferTaskId")
UNIQUE_LIST_FIELDS = ("diagnosticItemId", "errorCode")
STATUSES = {"DRAFT", "PILOT_DRAFT", "PARTIAL", "IN_REVIEW", "VERIFIED", "RETIRED"}
DRAFT_CODE_RE = re.compile(r"RU7-DRAFT-[0-9]{3}\Z")
DIAGNOSTIC_ID_RE = re.compile(r"PROPOSED\.RU7-DIAG-[0-9]{3}-(?:ADD-)?[AB](?:-Q[0-9]{2}[A-F]?)?\Z")

def _nonempty_string(value: Any) -> bool:
    return isinstance(value, str) and bool(value.strip())

def validate(payload: Any) -> list[str]:
    errors: list[str] = []
    if not isinstance(payload, dict): return ["root: expected object"]
    if payload.get("schemaVersion") != SCHEMA_VERSION: errors.append(f"root.schemaVersion: expected '{SCHEMA_VERSION}'")
    skills = payload.get("skills")
    if not isinstance(skills, list): return errors + ["root.skills: expected array"]
    seen_codes: set[str] = set()
    seen_ids = {field: set() for field in UNIQUE_LIST_FIELDS}
    for i, skill in enumerate(skills):
        path = f"skills[{i}]"
        if not isinstance(skill, dict):
            errors.append(f"{path}: expected object"); continue
        for field, expected in REQUIRED_FIELDS.items():
            if field not in skill: errors.append(f"{path}.{field}: missing")
            elif not isinstance(skill[field], expected): errors.append(f"{path}.{field}: wrong type")
        for field in ("draftCode", "subject", "grade", "topic", "status"):
            value = skill.get(field)
            if isinstance(value, str) and not value.strip(): errors.append(f"{path}.{field}: must be non-empty")
        gid = skill.get("globalSkillId")
        if isinstance(gid, str) and not gid.strip(): errors.append(f"{path}.globalSkillId: must be null or non-empty string")
        code = skill.get("draftCode")
        if isinstance(code, str):
            if not DRAFT_CODE_RE.fullmatch(code): errors.append(f"{path}.draftCode: invalid format")
            if code in seen_codes: errors.append(f"{path}.draftCode: duplicate {code}")
            seen_codes.add(code)
        status = skill.get("status")
        if isinstance(status, str) and status not in STATUSES: errors.append(f"{path}.status: unsupported value {status}")
        for field in LIST_FIELDS:
            values = skill.get(field)
            if not isinstance(values, list): continue
            if any(not _nonempty_string(v) for v in values): errors.append(f"{path}.{field}: entries must be non-empty strings"); continue
            if field in UNIQUE_LIST_FIELDS:
                for value in values:
                    if field == "diagnosticItemId" and not DIAGNOSTIC_ID_RE.fullmatch(value):
                        errors.append(f"{path}.{field}: invalid local ID format {value}")
                    if value in seen_ids[field]: errors.append(f"{path}.{field}: duplicate {value}")
                    seen_ids[field].add(value)
        if status == "VERIFIED":
            for field in ("globalSkillId", "normativeRef", "microAction", "diagnosticItemId", "criterion", "errorCode", "remediationRoute", "retestRule", "transferTaskId"):
                value = skill.get(field)
                valid = _nonempty_string(value) if field in ("globalSkillId", "retestRule") else isinstance(value, list) and len(value) > 0
                if not valid: errors.append(f"{path}: VERIFIED requires {field}")
    return errors

def main(argv: list[str] | None = None) -> int:
    argv = sys.argv[1:] if argv is None else argv
    if len(argv) != 1:
        print("Usage: python validate_slovo_skills.py <registry.json>", file=sys.stderr); return 2
    try: payload = json.loads(Path(argv[0]).read_text(encoding="utf-8"))
    except (OSError, UnicodeError, json.JSONDecodeError) as exc:
        print(f"Input error: {exc}", file=sys.stderr); return 2
    errors = validate(payload)
    if errors: print("\n".join(errors)); return 1
    print(f"OK: {len(payload['skills'])} skills (schema {SCHEMA_VERSION})"); return 0
if __name__ == "__main__": raise SystemExit(main())
