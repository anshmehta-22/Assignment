"""Core rule evaluation engine.

Supports three rule types:
  - simple:        a nested AND/OR condition tree -> then/else outputs
  - decisionTable: rows of per-column conditions -> output columns (hit policies)
  - ruleSet:       an ordered list of conditional branches (first / collect)

The engine is intentionally dependency-free so it can be embedded anywhere.
"""

from __future__ import annotations

import re
from typing import Any, Callable


class RuleEngineError(Exception):
    """Raised for malformed rules or unsupported operators."""


# --------------------------------------------------------------------------- #
# Operators
# --------------------------------------------------------------------------- #
def _to_number(value: Any) -> float:
    try:
        return float(value)
    except (TypeError, ValueError) as exc:
        raise RuleEngineError(f"Expected a number but got {value!r}") from exc


def _op_between(actual: Any, expected: Any) -> bool:
    if not isinstance(expected, (list, tuple)) or len(expected) != 2:
        raise RuleEngineError("'between' expects a [low, high] value")
    low, high = _to_number(expected[0]), _to_number(expected[1])
    return low <= _to_number(actual) <= high


def _as_list(expected: Any) -> list:
    if isinstance(expected, (list, tuple)):
        return list(expected)
    if isinstance(expected, str):
        return [part.strip() for part in expected.split(",") if part.strip() != ""]
    return [expected]


OPERATORS: dict[str, Callable[[Any, Any], bool]] = {
    "equals": lambda a, e: str(a) == str(e) if not _is_number(a, e) else _to_number(a) == _to_number(e),
    "notEquals": lambda a, e: not (str(a) == str(e) if not _is_number(a, e) else _to_number(a) == _to_number(e)),
    "greaterThan": lambda a, e: _to_number(a) > _to_number(e),
    "greaterThanOrEqual": lambda a, e: _to_number(a) >= _to_number(e),
    "lessThan": lambda a, e: _to_number(a) < _to_number(e),
    "lessThanOrEqual": lambda a, e: _to_number(a) <= _to_number(e),
    "between": _op_between,
    "contains": lambda a, e: str(e).lower() in str(a).lower(),
    "notContains": lambda a, e: str(e).lower() not in str(a).lower(),
    "startsWith": lambda a, e: str(a).lower().startswith(str(e).lower()),
    "endsWith": lambda a, e: str(a).lower().endswith(str(e).lower()),
    "in": lambda a, e: str(a) in [str(x) for x in _as_list(e)],
    "notIn": lambda a, e: str(a) not in [str(x) for x in _as_list(e)],
    "isEmpty": lambda a, e: a is None or a == "" or a == [],
    "isNotEmpty": lambda a, e: not (a is None or a == "" or a == []),
    "isTrue": lambda a, e: bool(a) is True or str(a).lower() == "true",
    "isFalse": lambda a, e: bool(a) is False or str(a).lower() == "false",
    "matches": lambda a, e: re.search(str(e), str(a)) is not None,
    "any": lambda a, e: True,  # wildcard — always matches (used in decision tables)
}

# Operators that ignore the "value" field entirely.
UNARY_OPERATORS = {"isEmpty", "isNotEmpty", "isTrue", "isFalse", "any"}


def _is_number(a: Any, e: Any) -> bool:
    try:
        float(a)
        float(e)
        return True
    except (TypeError, ValueError):
        return False


def evaluate_condition(field_value: Any, operator: str, expected: Any) -> bool:
    fn = OPERATORS.get(operator)
    if fn is None:
        raise RuleEngineError(f"Unknown operator: {operator}")
    try:
        return bool(fn(field_value, expected))
    except RuleEngineError:
        raise
    except Exception:
        # A type mismatch during comparison means the condition simply fails.
        return False


# --------------------------------------------------------------------------- #
# Condition trees (simple rules & rule sets)
# --------------------------------------------------------------------------- #
def _resolve_value(raw: Any, data: dict[str, Any]) -> Any:
    """Allow expected values to reference another input via {{field}}."""
    if isinstance(raw, str):
        m = re.fullmatch(r"\{\{\s*([\w.]+)\s*\}\}", raw)
        if m:
            return data.get(m.group(1))
    return raw


def evaluate_group(group: dict[str, Any], data: dict[str, Any]) -> bool:
    """Recursively evaluate an AND/OR condition group."""
    combinator = (group.get("combinator") or "and").lower()
    conditions = group.get("conditions", [])
    if not conditions:
        return True

    results: list[bool] = []
    for cond in conditions:
        if "combinator" in cond and "conditions" in cond:
            results.append(evaluate_group(cond, data))
        else:
            field = cond.get("field")
            operator = cond.get("operator")
            expected = _resolve_value(cond.get("value"), data)
            actual = data.get(field)
            results.append(evaluate_condition(actual, operator, expected))

    return all(results) if combinator == "and" else any(results)


# --------------------------------------------------------------------------- #
# Rule type executors
# --------------------------------------------------------------------------- #
def _run_simple(rule: dict[str, Any], data: dict[str, Any]) -> dict[str, Any]:
    group = rule.get("conditionGroup") or {"combinator": "and", "conditions": []}
    matched = evaluate_group(group, data)
    output = rule.get("thenOutput") if matched else rule.get("elseOutput")
    return {
        "matched": matched,
        "result": output or {},
        "branch": "then" if matched else "else",
    }


def _run_decision_table(rule: dict[str, Any], data: dict[str, Any]) -> dict[str, Any]:
    input_columns = rule.get("inputColumns", [])
    rows = rule.get("rows", [])
    hit_policy = (rule.get("hitPolicy") or "first").lower()

    matches: list[dict[str, Any]] = []
    for idx, row in enumerate(rows):
        cells = row.get("conditions", [])
        row_matched = True
        for col_idx, column in enumerate(input_columns):
            cell = cells[col_idx] if col_idx < len(cells) else None
            if not cell or not cell.get("operator") or cell.get("operator") == "any":
                continue
            actual = data.get(column["name"])
            expected = _resolve_value(cell.get("value"), data)
            if not evaluate_condition(actual, cell["operator"], expected):
                row_matched = False
                break
        if row_matched:
            matches.append({"row": idx, "outputs": row.get("outputs", {})})
            if hit_policy == "first":
                break

    if not matches:
        return {"matched": False, "result": rule.get("defaultOutput") or {}, "matchedRows": []}

    if hit_policy == "collect":
        return {
            "matched": True,
            "result": [m["outputs"] for m in matches],
            "matchedRows": [m["row"] for m in matches],
        }

    return {
        "matched": True,
        "result": matches[0]["outputs"],
        "matchedRows": [matches[0]["row"]],
    }


def _run_rule_set(rule: dict[str, Any], data: dict[str, Any]) -> dict[str, Any]:
    mode = (rule.get("evaluationMode") or "first").lower()
    fired: list[dict[str, Any]] = []
    for sub in rule.get("rules", []):
        group = sub.get("conditionGroup") or {"combinator": "and", "conditions": []}
        if evaluate_group(group, data):
            fired.append({"name": sub.get("name"), "outputs": sub.get("thenOutput", {})})
            if mode == "first":
                break

    if not fired:
        return {"matched": False, "result": rule.get("defaultOutput") or {}, "fired": []}

    if mode == "collect":
        merged: dict[str, Any] = {}
        for item in fired:
            merged.update(item["outputs"])
        return {"matched": True, "result": merged, "fired": [f["name"] for f in fired]}

    return {"matched": True, "result": fired[0]["outputs"], "fired": [fired[0]["name"]]}


# --------------------------------------------------------------------------- #
# Public API
# --------------------------------------------------------------------------- #
_EXECUTORS = {
    "simple": _run_simple,
    "decisionTable": _run_decision_table,
    "ruleSet": _run_rule_set,
}


def execute_rule(rule: dict[str, Any], data: dict[str, Any]) -> dict[str, Any]:
    rule_type = rule.get("type", "simple")
    executor = _EXECUTORS.get(rule_type)
    if executor is None:
        raise RuleEngineError(f"Unsupported rule type: {rule_type}")
    return executor(rule, data or {})
