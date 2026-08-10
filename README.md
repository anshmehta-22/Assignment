# RuleForge — a no-code Business Rule Engine

A Nected-inspired replica: a marketing landing page **plus** a fully functional
no-code decision engine. Build business logic visually, test it with sample
payloads, and execute it over a REST API — no redeploys required.

![stack](https://img.shields.io/badge/frontend-React%20+%20TypeScript%20+%20Vite-7c5cff)
![stack](https://img.shields.io/badge/backend-FastAPI%20+%20SQLite-20d3c2)

## What's inside

| Part | Tech | Notes |
| --- | --- | --- |
| **Landing page** | React + Vite | Hero, stats, features, rule types, testimonials, FAQ |
| **Console** | React + Vite | Rule list, visual builder, live test sandbox |
| **API** | FastAPI | CRUD + execute endpoints, seeded examples |
| **Engine** | Pure Python | Dependency-free evaluator |
| **Storage** | SQLite | `backend/rules.db` (auto-created) |

## Rule types

1. **Simple Rule** — a nested AND/OR condition tree resolving to a `then` / `else` output.
2. **Decision Table** — rows of per-column conditions → output columns, with `first` or `collect` hit policies.
3. **Rule Set** — an ordered list of conditional branches evaluated `first`-match or `collect`-all.

### Supported operators
`equals`, `notEquals`, `greaterThan(OrEqual)`, `lessThan(OrEqual)`, `between`,
`contains`, `notContains`, `startsWith`, `endsWith`, `in`, `notIn`, `isEmpty`,
`isNotEmpty`, `isTrue`, `isFalse`, `matches` (regex), `any` (wildcard).

Expected values may reference another input via `{{fieldName}}`.

## Running locally

> Requires Python 3.9+ and Node 16+. (The frontend is pinned to Vite 4 for Node 16 compatibility.)

### 1. Backend

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m uvicorn app.main:app --reload --port 8000
```

API docs: http://127.0.0.1:8000/docs

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

App: http://127.0.0.1:5173  (the Vite dev server proxies `/api` → `:8000`)

## API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/rules` | List all rules |
| `POST` | `/api/rules` | Create a rule |
| `GET` | `/api/rules/{id}` | Get one rule |
| `PUT` | `/api/rules/{id}` | Update a rule (bumps version) |
| `DELETE` | `/api/rules/{id}` | Delete a rule |
| `POST` | `/api/rules/{id}/execute` | Execute a rule against `{ "data": {...} }` |
| `GET` | `/api/executions` | Recent execution log |

### Example

```bash
curl -X POST http://127.0.0.1:8000/api/rules/seed-loan-eligibility/execute \
  -H "Content-Type: application/json" \
  -d '{"data": {"age": 30, "monthlyIncome": 50000, "creditScore": 720}}'
```

```json
{
  "output": {
    "matched": true,
    "result": { "decision": "APPROVED", "maxLoanAmount": 500000, "interestRate": 11.5 },
    "branch": "then"
  },
  "latencyMs": 0.03
}
```

## Project layout

```
nected-clone/
├── backend/
│   ├── app/
│   │   ├── engine.py     # rule evaluation core
│   │   ├── main.py       # FastAPI routes
│   │   ├── models.py     # pydantic schemas
│   │   ├── storage.py    # SQLite persistence
│   │   └── seed.py       # example rules
│   └── requirements.txt
└── frontend/
    └── src/
        ├── pages/        # Landing, Dashboard, RuleBuilder
        ├── components/   # ConditionBuilder, DecisionTableEditor, TestPanel, ...
        ├── api.ts        # typed API client
        └── types.ts
```

Three example rules (loan eligibility, shipping pricing, checkout discounts) are
seeded automatically on first run.
