#!/usr/bin/env python3
"""Structural QA for SLOVO methodology exercise/key packages.

This checks numbering and answer-key coverage only. It does not validate
pedagogical correctness or the factual accuracy of answer keys.
"""
from __future__ import annotations

import argparse
import re
from collections import Counter
from pathlib import Path
from typing import Iterable


def extract_numbers(text: str, pattern: str) -> list[int]:
    return [int(match) for match in re.findall(pattern, text, flags=re.MULTILINE)]


def audit_text(exercises: str, keys: str, expected: Iterable[int] | None = None) -> dict:
    exercise_nums = extract_numbers(exercises, r"^\s*(?:Задание|Упражнение)\s+(\d+)\b")
    key_nums = extract_numbers(keys, r"^\s*(?:Задание|Упражнение)\s+(\d+)\b")

    exercise_counts = Counter(exercise_nums)
    key_counts = Counter(key_nums)
    exercise_set = set(exercise_nums)
    key_set = set(key_nums)

    missing_keys = sorted(exercise_set - key_set)
    orphan_keys = sorted(key_set - exercise_set)
    duplicate_exercises = sorted(n for n, count in exercise_counts.items() if count > 1)
    duplicate_keys = sorted(n for n, count in key_counts.items() if count > 1)

    gaps: list[int] = []
    if expected is not None:
        expected_set = set(expected)
        gaps = sorted(expected_set - exercise_set)

    return {
        "exercise_numbers": sorted(exercise_set),
        "key_numbers": sorted(key_set),
        "missing_keys": missing_keys,
        "orphan_keys": orphan_keys,
        "duplicate_exercises": duplicate_exercises,
        "duplicate_keys": duplicate_keys,
        "missing_expected_exercises": gaps,
        "ok": not any((missing_keys, orphan_keys, duplicate_exercises,
                       duplicate_keys, gaps)),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercises", type=Path)
    parser.add_argument("keys", type=Path)
    parser.add_argument("--expected", help="Expected exercise numbers, e.g. 1-12 or 1,2,4")
    args = parser.parse_args()

    expected = None
    if args.expected:
        values: set[int] = set()
        for token in args.expected.split(","):
            token = token.strip()
            if "-" in token:
                start, end = map(int, token.split("-", 1))
                values.update(range(start, end + 1))
            elif token:
                values.add(int(token))
        expected = sorted(values)

    result = audit_text(args.exercises.read_text(encoding="utf-8"),
                        args.keys.read_text(encoding="utf-8"), expected)
    for name, value in result.items():
        print(f"{name}: {value}")
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
