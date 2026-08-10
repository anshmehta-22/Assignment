"""Seed the database with illustrative example rules."""

from __future__ import annotations

from . import storage

SEED_RULES: list[dict] = [
    {
        "id": "seed-loan-eligibility",
        "name": "Loan Eligibility Check",
        "description": "Approve personal loans based on age, income and credit score.",
        "type": "simple",
        "status": "published",
        "tags": ["lending", "credit"],
        "inputSchema": [
            {"name": "age", "type": "number"},
            {"name": "monthlyIncome", "type": "number"},
            {"name": "creditScore", "type": "number"},
            {"name": "employmentType", "type": "string"},
        ],
        "body": {
            "conditionGroup": {
                "combinator": "and",
                "conditions": [
                    {"field": "age", "operator": "greaterThanOrEqual", "value": 21},
                    {"field": "age", "operator": "lessThanOrEqual", "value": 60},
                    {"field": "monthlyIncome", "operator": "greaterThanOrEqual", "value": 30000},
                    {"field": "creditScore", "operator": "greaterThanOrEqual", "value": 700},
                ],
            },
            "thenOutput": {"decision": "APPROVED", "maxLoanAmount": 500000, "interestRate": 11.5},
            "elseOutput": {"decision": "REJECTED", "maxLoanAmount": 0, "interestRate": 0},
        },
    },
    {
        "id": "seed-shipping-pricing",
        "name": "Shipping Price Table",
        "description": "Decision table computing shipping fee by weight and zone.",
        "type": "decisionTable",
        "status": "published",
        "tags": ["logistics", "pricing"],
        "inputSchema": [
            {"name": "weightKg", "type": "number"},
            {"name": "zone", "type": "string"},
        ],
        "body": {
            "hitPolicy": "first",
            "inputColumns": [
                {"name": "weightKg", "type": "number"},
                {"name": "zone", "type": "string"},
            ],
            "outputColumns": [
                {"name": "fee", "type": "number"},
                {"name": "etaDays", "type": "number"},
            ],
            "rows": [
                {
                    "conditions": [
                        {"operator": "lessThanOrEqual", "value": 1},
                        {"operator": "equals", "value": "domestic"},
                    ],
                    "outputs": {"fee": 40, "etaDays": 2},
                },
                {
                    "conditions": [
                        {"operator": "between", "value": [1, 5]},
                        {"operator": "equals", "value": "domestic"},
                    ],
                    "outputs": {"fee": 90, "etaDays": 3},
                },
                {
                    "conditions": [
                        {"operator": "any", "value": None},
                        {"operator": "equals", "value": "international"},
                    ],
                    "outputs": {"fee": 450, "etaDays": 9},
                },
            ],
            "defaultOutput": {"fee": 150, "etaDays": 5},
        },
    },
    {
        "id": "seed-discount-ruleset",
        "name": "Checkout Discount Rules",
        "description": "Ordered rule set that assigns the best applicable discount.",
        "type": "ruleSet",
        "status": "draft",
        "tags": ["ecommerce", "promotions"],
        "inputSchema": [
            {"name": "cartValue", "type": "number"},
            {"name": "isFirstOrder", "type": "boolean"},
            {"name": "loyaltyTier", "type": "string"},
        ],
        "body": {
            "evaluationMode": "first",
            "rules": [
                {
                    "name": "First order bonus",
                    "conditionGroup": {
                        "combinator": "and",
                        "conditions": [{"field": "isFirstOrder", "operator": "isTrue", "value": None}],
                    },
                    "thenOutput": {"discountPct": 20, "label": "Welcome offer"},
                },
                {
                    "name": "Gold tier big cart",
                    "conditionGroup": {
                        "combinator": "and",
                        "conditions": [
                            {"field": "loyaltyTier", "operator": "equals", "value": "gold"},
                            {"field": "cartValue", "operator": "greaterThanOrEqual", "value": 2000},
                        ],
                    },
                    "thenOutput": {"discountPct": 15, "label": "Gold reward"},
                },
                {
                    "name": "Big cart",
                    "conditionGroup": {
                        "combinator": "and",
                        "conditions": [{"field": "cartValue", "operator": "greaterThanOrEqual", "value": 1000}],
                    },
                    "thenOutput": {"discountPct": 10, "label": "Spend & save"},
                },
            ],
            "defaultOutput": {"discountPct": 0, "label": "No discount"},
        },
    },
]


def seed_if_empty() -> None:
    if storage.count_rules() > 0:
        return
    for rule in SEED_RULES:
        rule_id = rule.pop("id")
        storage.create_rule(rule, rule_id=rule_id)
