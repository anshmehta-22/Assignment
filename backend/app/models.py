"""Pydantic models for the rule engine API.

The rule body is stored as a flexible dict so the same table can hold simple
rules, decision tables and rule sets without a rigid schema per type.
"""

from __future__ import annotations

from typing import Any, Literal, Optional

from pydantic import BaseModel, Field

RuleType = Literal["simple", "decisionTable", "ruleSet"]


class RuleBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    description: str = ""
    type: RuleType = "simple"
    status: Literal["draft", "published"] = "draft"
    tags: list[str] = Field(default_factory=list)
    # Declared input attributes: [{"name": "age", "type": "number"}, ...]
    inputSchema: list[dict[str, Any]] = Field(default_factory=list)
    # Type-specific body (conditionGroup/thenOutput, rows, rules, ...)
    body: dict[str, Any] = Field(default_factory=dict)


class RuleCreate(RuleBase):
    pass


class RuleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    type: Optional[RuleType] = None
    status: Optional[Literal["draft", "published"]] = None
    tags: Optional[list[str]] = None
    inputSchema: Optional[list[dict[str, Any]]] = None
    body: Optional[dict[str, Any]] = None


class Rule(RuleBase):
    id: str
    createdAt: str
    updatedAt: str
    version: int = 1


class ExecuteRequest(BaseModel):
    data: dict[str, Any] = Field(default_factory=dict)


class ExecuteResponse(BaseModel):
    ruleId: str
    ruleName: str
    ruleType: RuleType
    input: dict[str, Any]
    output: dict[str, Any]
    latencyMs: float
    trace: dict[str, Any] = Field(default_factory=dict)
