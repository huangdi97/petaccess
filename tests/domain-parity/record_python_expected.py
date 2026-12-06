"""Record the Python engine's verdicts as language-neutral golden expectations.

Run: python tests/domain-parity/record_python_expected.py
Writes: tests/domain-parity/expected/evaluator-expected.json

The recorded file is committed, so the TypeScript suite can prove parity in an
environment with no Python at all. Re-record only after an intentional,
reviewed semantics change — a re-recorded file that nobody re-reads is how a
port silently diverges.
"""

from __future__ import annotations

import json
import sys
from dataclasses import asdict
from datetime import datetime
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "services" / "api"))

from app.rulespec.evaluator import evaluate  # noqa: E402
from app.rulespec.model import (  # noqa: E402
    AnimalInput,
    AnimalScope,
    Condition,
    QueryContext,
    Rule,
    RuleAction,
    RuleEffect,
    RuleStatus,
)

CASES = REPO / "tests" / "domain-parity" / "fixtures" / "evaluator-cases.json"
OUT = REPO / "tests" / "domain-parity" / "expected" / "evaluator-expected.json"


def dt(value):
    return datetime.fromisoformat(value) if value else None


def build_query(raw):
    animal = raw["animal"]
    return QueryContext(
        animal=AnimalInput(
            species=animal["species"],
            service_role=animal.get("service_role", "none"),
            weight_kg=animal.get("weight_kg"),
            shoulder_height_cm=animal.get("shoulder_height_cm"),
            count=animal.get("count"),
            registration_status=animal.get("registration_status"),
            vaccination_status=animal.get("vaccination_status"),
        ),
        place_id=raw["place_id"],
        date_time=dt(raw["date_time"]),
        intended_action=RuleAction(raw["intended_action"]),
        zone_id=raw.get("zone_id"),
    )


def build_rule(raw):
    return Rule(
        id=raw["id"],
        animal_scope=AnimalScope(raw["animal_scope"]),
        action=RuleAction(raw["action"]),
        effect=RuleEffect(raw["effect"]),
        status=RuleStatus(raw.get("status", "current")),
        zone_id=raw.get("zone_id"),
        place_id=raw.get("place_id"),
        effective_from=dt(raw.get("effective_from")),
        effective_to=dt(raw.get("effective_to")),
        conditions=tuple(
            Condition(
                condition_type=c["condition_type"],
                value_flag=c.get("value_flag"),
                value_numeric=c.get("value_numeric"),
                value_text=c.get("value_text"),
                value_json=c.get("value_json"),
            )
            for c in raw.get("conditions", [])
        ),
        source_id=raw.get("source_id"),
        supersedes_rule_id=raw.get("supersedes_rule_id"),
    )


def build_exception(raw):
    out = dict(raw)
    out["effective_from"] = dt(raw.get("effective_from"))
    out["effective_to"] = dt(raw.get("effective_to"))
    return out


def normalize(result):
    """Produce exactly the shape the TypeScript evaluator emits."""
    payload = asdict(result)
    payload["status"] = str(payload["status"])
    for item in payload["unmet_conditions"]:
        if item.get("detail") is None:
            item.pop("detail", None)
    return payload


def main() -> int:
    spec = json.loads(CASES.read_text(encoding="utf-8"))
    recorded = {}
    for case in spec["cases"]:
        result = evaluate(
            build_query(case["query"]),
            [build_rule(r) for r in case.get("rules", [])],
            [build_exception(e) for e in case.get("exceptions", [])],
        )
        recorded[case["name"]] = normalize(result)
    OUT.write_text(
        json.dumps(
            {
                "schema": "domain-parity/1",
                "source": "services/api/app/rulespec/evaluator.py",
                "case_count": len(recorded),
                "results": recorded,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"recorded {len(recorded)} cases -> {OUT.relative_to(REPO)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
