"""SQLite-backed persistence for rules and execution logs."""

from __future__ import annotations

import json
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

DB_PATH = Path(__file__).resolve().parent.parent / "rules.db"


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with _connect() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS rules (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT,
                type TEXT NOT NULL,
                status TEXT NOT NULL,
                tags TEXT,
                input_schema TEXT,
                body TEXT,
                version INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS executions (
                id TEXT PRIMARY KEY,
                rule_id TEXT NOT NULL,
                input TEXT,
                output TEXT,
                latency_ms REAL,
                created_at TEXT NOT NULL
            )
            """
        )


def _row_to_rule(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "description": row["description"] or "",
        "type": row["type"],
        "status": row["status"],
        "tags": json.loads(row["tags"] or "[]"),
        "inputSchema": json.loads(row["input_schema"] or "[]"),
        "body": json.loads(row["body"] or "{}"),
        "version": row["version"],
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
    }


def list_rules() -> list[dict[str, Any]]:
    with _connect() as conn:
        rows = conn.execute("SELECT * FROM rules ORDER BY updated_at DESC").fetchall()
        return [_row_to_rule(r) for r in rows]


def get_rule(rule_id: str) -> Optional[dict[str, Any]]:
    with _connect() as conn:
        row = conn.execute("SELECT * FROM rules WHERE id = ?", (rule_id,)).fetchone()
        return _row_to_rule(row) if row else None


def create_rule(data: dict[str, Any], rule_id: Optional[str] = None) -> dict[str, Any]:
    rule_id = rule_id or str(uuid.uuid4())
    now = _now()
    with _connect() as conn:
        conn.execute(
            """
            INSERT INTO rules (id, name, description, type, status, tags,
                               input_schema, body, version, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                rule_id,
                data["name"],
                data.get("description", ""),
                data.get("type", "simple"),
                data.get("status", "draft"),
                json.dumps(data.get("tags", [])),
                json.dumps(data.get("inputSchema", [])),
                json.dumps(data.get("body", {})),
                1,
                now,
                now,
            ),
        )
    return get_rule(rule_id)  # type: ignore[return-value]


def update_rule(rule_id: str, data: dict[str, Any]) -> Optional[dict[str, Any]]:
    existing = get_rule(rule_id)
    if not existing:
        return None

    merged = {**existing, **{k: v for k, v in data.items() if v is not None}}
    with _connect() as conn:
        conn.execute(
            """
            UPDATE rules SET name=?, description=?, type=?, status=?, tags=?,
                             input_schema=?, body=?, version=?, updated_at=?
            WHERE id=?
            """,
            (
                merged["name"],
                merged.get("description", ""),
                merged.get("type", "simple"),
                merged.get("status", "draft"),
                json.dumps(merged.get("tags", [])),
                json.dumps(merged.get("inputSchema", [])),
                json.dumps(merged.get("body", {})),
                existing["version"] + 1,
                _now(),
                rule_id,
            ),
        )
    return get_rule(rule_id)


def delete_rule(rule_id: str) -> bool:
    with _connect() as conn:
        cur = conn.execute("DELETE FROM rules WHERE id = ?", (rule_id,))
        return cur.rowcount > 0


def log_execution(rule_id: str, input_data: dict, output: dict, latency_ms: float) -> None:
    with _connect() as conn:
        conn.execute(
            """
            INSERT INTO executions (id, rule_id, input, output, latency_ms, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                str(uuid.uuid4()),
                rule_id,
                json.dumps(input_data),
                json.dumps(output),
                latency_ms,
                _now(),
            ),
        )


def recent_executions(limit: int = 20) -> list[dict[str, Any]]:
    with _connect() as conn:
        rows = conn.execute(
            "SELECT * FROM executions ORDER BY created_at DESC LIMIT ?", (limit,)
        ).fetchall()
        return [
            {
                "id": r["id"],
                "ruleId": r["rule_id"],
                "input": json.loads(r["input"] or "{}"),
                "output": json.loads(r["output"] or "{}"),
                "latencyMs": r["latency_ms"],
                "createdAt": r["created_at"],
            }
            for r in rows
        ]


def count_rules() -> int:
    with _connect() as conn:
        return conn.execute("SELECT COUNT(*) AS c FROM rules").fetchone()["c"]
