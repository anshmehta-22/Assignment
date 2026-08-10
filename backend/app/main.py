"""FastAPI application exposing the rule engine."""

from __future__ import annotations

import time

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from . import storage
from .engine import RuleEngineError, execute_rule
from .models import ExecuteRequest, ExecuteResponse, Rule, RuleCreate, RuleUpdate
from .seed import seed_if_empty

app = FastAPI(
    title="RuleForge Engine API",
    description="A no-code business rule engine: build, test and execute decision logic.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _startup() -> None:
    storage.init_db()
    seed_if_empty()


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "rules": storage.count_rules()}


@app.get("/api/rules", response_model=list[Rule])
def list_rules() -> list[dict]:
    return storage.list_rules()


@app.post("/api/rules", response_model=Rule, status_code=201)
def create_rule(payload: RuleCreate) -> dict:
    return storage.create_rule(payload.model_dump())


@app.get("/api/rules/{rule_id}", response_model=Rule)
def get_rule(rule_id: str) -> dict:
    rule = storage.get_rule(rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    return rule


@app.put("/api/rules/{rule_id}", response_model=Rule)
def update_rule(rule_id: str, payload: RuleUpdate) -> dict:
    rule = storage.update_rule(rule_id, payload.model_dump(exclude_unset=True))
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    return rule


@app.delete("/api/rules/{rule_id}")
def delete_rule(rule_id: str) -> dict:
    if not storage.delete_rule(rule_id):
        raise HTTPException(status_code=404, detail="Rule not found")
    return {"deleted": rule_id}


@app.post("/api/rules/{rule_id}/execute", response_model=ExecuteResponse)
def execute(rule_id: str, payload: ExecuteRequest) -> dict:
    rule = storage.get_rule(rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")

    # The stored `body` holds the type-specific config; merge it with type.
    runnable = {"type": rule["type"], **rule["body"]}

    start = time.perf_counter()
    try:
        result = execute_rule(runnable, payload.data)
    except RuleEngineError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    latency_ms = round((time.perf_counter() - start) * 1000, 3)

    storage.log_execution(rule_id, payload.data, result, latency_ms)

    return {
        "ruleId": rule_id,
        "ruleName": rule["name"],
        "ruleType": rule["type"],
        "input": payload.data,
        "output": result,
        "latencyMs": latency_ms,
        "trace": {"engine": "RuleForge", "version": rule["version"]},
    }


@app.post("/api/execute/preview", response_model=ExecuteResponse)
def execute_preview(rule: RuleCreate, request: ExecuteRequest) -> dict:
    """Execute an unsaved rule body — used by the builder's live test panel."""
    runnable = {"type": rule.type, **rule.body}
    start = time.perf_counter()
    try:
        result = execute_rule(runnable, request.data)
    except RuleEngineError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    latency_ms = round((time.perf_counter() - start) * 1000, 3)
    return {
        "ruleId": "preview",
        "ruleName": rule.name,
        "ruleType": rule.type,
        "input": request.data,
        "output": result,
        "latencyMs": latency_ms,
        "trace": {"engine": "RuleForge", "mode": "preview"},
    }


@app.get("/api/executions")
def executions(limit: int = 20) -> list[dict]:
    return storage.recent_executions(limit)
