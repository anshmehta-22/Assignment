import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AppHeader from "../components/AppHeader";
import ConditionBuilder from "../components/ConditionBuilder";
import DecisionTableEditor from "../components/DecisionTableEditor";
import OutputEditor from "../components/OutputEditor";
import TestPanel from "../components/TestPanel";
import { api } from "../api";
import type { Rule, RuleType, SchemaField } from "../types";

function defaultBody(type: RuleType, schema: SchemaField[]): any {
  const first = schema[0]?.name || "";
  if (type === "simple") {
    return {
      conditionGroup: { combinator: "and", conditions: [{ field: first, operator: "equals", value: "" }] },
      thenOutput: { decision: "MATCH" },
      elseOutput: { decision: "NO_MATCH" },
    };
  }
  if (type === "decisionTable") {
    const inputCols = schema.length ? schema.slice(0, 2) : [{ name: "input", type: "string" as const }];
    return {
      hitPolicy: "first",
      inputColumns: inputCols,
      outputColumns: [{ name: "result", type: "string" }],
      rows: [
        {
          conditions: inputCols.map(() => ({ operator: "any", value: "" })),
          outputs: { result: "" },
        },
      ],
      defaultOutput: {},
    };
  }
  return {
    evaluationMode: "first",
    rules: [
      {
        name: "Rule 1",
        conditionGroup: { combinator: "and", conditions: [{ field: first, operator: "equals", value: "" }] },
        thenOutput: { decision: "MATCH" },
      },
    ],
    defaultOutput: {},
  };
}

const EMPTY: Rule = {
  id: "",
  name: "",
  description: "",
  type: "simple",
  status: "draft",
  tags: [],
  inputSchema: [
    { name: "age", type: "number" },
    { name: "income", type: "number" },
  ],
  body: {},
  version: 1,
  createdAt: "",
  updatedAt: "",
};

export default function RuleBuilder() {
  const { id } = useParams();
  const nav = useNavigate();
  const isNew = !id;

  const [rule, setRule] = useState<Rule>(() => ({
    ...EMPTY,
    body: defaultBody("simple", EMPTY.inputSchema),
  }));
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [savedOnce, setSavedOnce] = useState(!isNew);

  useEffect(() => {
    if (isNew) return;
    (async () => {
      try {
        setRule(await api.getRule(id!));
      } catch {
        setToast("Rule not found");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  function patch(p: Partial<Rule>) {
    setRule((r) => ({ ...r, ...p }));
  }

  function changeType(type: RuleType) {
    patch({ type, body: defaultBody(type, rule.inputSchema) });
  }

  function updateSchema(idx: number, field: SchemaField) {
    const inputSchema = [...rule.inputSchema];
    inputSchema[idx] = field;
    patch({ inputSchema });
  }

  function addSchema() {
    patch({ inputSchema: [...rule.inputSchema, { name: `field${rule.inputSchema.length + 1}`, type: "string" }] });
  }

  function removeSchema(idx: number) {
    patch({ inputSchema: rule.inputSchema.filter((_, i) => i !== idx) });
  }

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }

  async function save() {
    if (!rule.name.trim()) {
      flash("Please give the rule a name");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: rule.name,
        description: rule.description,
        type: rule.type,
        status: rule.status,
        tags: rule.tags,
        inputSchema: rule.inputSchema,
        body: rule.body,
      };
      const saved = isNew
        ? await api.createRule(payload)
        : await api.updateRule(rule.id, payload);
      setRule(saved);
      setSavedOnce(true);
      flash("Saved ✓");
      if (isNew) nav(`/app/rules/${saved.id}`, { replace: true });
    } catch (e: any) {
      flash(e.message || "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (isNew) return nav("/app");
    if (!confirm("Delete this rule?")) return;
    await api.deleteRule(rule.id);
    nav("/app");
  }

  async function runTest(data: Record<string, any>) {
    return api.execute(rule.id, data);
  }

  if (loading) {
    return (
      <div className="app-shell">
        <AppHeader />
        <main className="app-main">
          <div className="empty">Loading rule…</div>
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <AppHeader />
      <main className="app-main">
        <div className="page-head">
          <div>
            <button className="btn btn-ghost btn-sm" onClick={() => nav("/app")} style={{ marginBottom: 12 }}>
              ← Back to rules
            </button>
            <h1>{isNew ? "New Rule" : rule.name || "Untitled Rule"}</h1>
            <p>{isNew ? "Configure and save to start testing." : `Version ${rule.version} · ${rule.type}`}</p>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            {!isNew && (
              <button className="btn btn-danger" onClick={remove}>
                Delete
              </button>
            )}
            <button className="btn btn-primary" onClick={save} disabled={saving}>
              {saving ? <span className="spinner" /> : "Save rule"}
            </button>
          </div>
        </div>

        <div className="builder">
          <div>
            <div className="panel">
              <h2>Details</h2>
              <p className="hint">Basic metadata for this rule.</p>
              <div className="row">
                <label className="field">
                  <span>Name</span>
                  <input
                    className="inp"
                    value={rule.name}
                    onChange={(e) => patch({ name: e.target.value })}
                    placeholder="e.g. Loan Eligibility Check"
                  />
                </label>
                <label className="field">
                  <span>Status</span>
                  <select
                    className="inp"
                    value={rule.status}
                    onChange={(e) => patch({ status: e.target.value as any })}
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </label>
              </div>
              <label className="field">
                <span>Description</span>
                <input
                  className="inp"
                  value={rule.description}
                  onChange={(e) => patch({ description: e.target.value })}
                  placeholder="What does this rule decide?"
                />
              </label>
              <label className="field" style={{ marginBottom: 0 }}>
                <span>Tags (comma separated)</span>
                <input
                  className="inp"
                  value={rule.tags.join(", ")}
                  onChange={(e) =>
                    patch({ tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })
                  }
                  placeholder="lending, credit"
                />
              </label>
            </div>

            <div className="panel">
              <h2>Rule Type</h2>
              <p className="hint">Switching type resets the logic below.</p>
              <div className="tabs">
                {(["simple", "decisionTable", "ruleSet"] as RuleType[]).map((t) => (
                  <button
                    key={t}
                    className={rule.type === t ? "active" : ""}
                    onClick={() => changeType(t)}
                  >
                    {t === "simple" ? "Simple Rule" : t === "decisionTable" ? "Decision Table" : "Rule Set"}
                  </button>
                ))}
              </div>
            </div>

            <div className="panel">
              <h2>Input Attributes</h2>
              <p className="hint">The data fields this rule reads from the request payload.</p>
              {rule.inputSchema.map((f, i) => (
                <div className="row" key={i} style={{ marginBottom: 8 }}>
                  <input
                    className="inp"
                    value={f.name}
                    onChange={(e) => updateSchema(i, { ...f, name: e.target.value })}
                    placeholder="field name"
                  />
                  <select
                    className="inp"
                    value={f.type}
                    onChange={(e) => updateSchema(i, { ...f, type: e.target.value as any })}
                    style={{ maxWidth: 140 }}
                  >
                    <option value="number">number</option>
                    <option value="string">string</option>
                    <option value="boolean">boolean</option>
                  </select>
                  <button className="x" style={{ flex: "0 0 auto" }} onClick={() => removeSchema(i)}>
                    ×
                  </button>
                </div>
              ))}
              <button className="btn btn-soft btn-sm" onClick={addSchema}>
                + Attribute
              </button>
            </div>

            {rule.type === "simple" && (
              <div className="panel">
                <h2>Conditions & Output</h2>
                <p className="hint">If conditions match, return "then" — otherwise "else".</p>
                <ConditionBuilder
                  group={rule.body.conditionGroup}
                  schema={rule.inputSchema}
                  onChange={(g) => patch({ body: { ...rule.body, conditionGroup: g } })}
                />
                <div style={{ height: 18 }} />
                <OutputEditor
                  label="THEN output (matched)"
                  value={rule.body.thenOutput || {}}
                  onChange={(v) => patch({ body: { ...rule.body, thenOutput: v } })}
                />
                <div style={{ height: 18 }} />
                <OutputEditor
                  label="ELSE output (not matched)"
                  value={rule.body.elseOutput || {}}
                  onChange={(v) => patch({ body: { ...rule.body, elseOutput: v } })}
                />
              </div>
            )}

            {rule.type === "decisionTable" && (
              <div className="panel">
                <h2>Decision Table</h2>
                <p className="hint">Each row is evaluated top-to-bottom. Use "any" to skip a column.</p>
                <DecisionTableEditor
                  body={rule.body}
                  onChange={(b) => patch({ body: b })}
                />
              </div>
            )}

            {rule.type === "ruleSet" && (
              <div className="panel">
                <h2>Rule Set</h2>
                <p className="hint">Ordered branches. First-match returns the first hit; collect merges all.</p>
                <label className="field">
                  <span>Evaluation mode</span>
                  <select
                    className="inp"
                    value={rule.body.evaluationMode}
                    onChange={(e) => patch({ body: { ...rule.body, evaluationMode: e.target.value } })}
                    style={{ maxWidth: 220 }}
                  >
                    <option value="first">First match</option>
                    <option value="collect">Collect all</option>
                  </select>
                </label>
                {rule.body.rules.map((sub: any, i: number) => (
                  <div className="cond-group" key={i} style={{ marginBottom: 14 }}>
                    <div className="row" style={{ marginBottom: 10 }}>
                      <input
                        className="inp"
                        value={sub.name}
                        placeholder="Branch name"
                        onChange={(e) => {
                          const rules = [...rule.body.rules];
                          rules[i] = { ...sub, name: e.target.value };
                          patch({ body: { ...rule.body, rules } });
                        }}
                      />
                      <button
                        className="btn btn-danger btn-sm"
                        style={{ flex: "0 0 auto" }}
                        onClick={() => {
                          const rules = rule.body.rules.filter((_: any, j: number) => j !== i);
                          patch({ body: { ...rule.body, rules } });
                        }}
                      >
                        Remove branch
                      </button>
                    </div>
                    <ConditionBuilder
                      group={sub.conditionGroup}
                      schema={rule.inputSchema}
                      onChange={(g) => {
                        const rules = [...rule.body.rules];
                        rules[i] = { ...sub, conditionGroup: g };
                        patch({ body: { ...rule.body, rules } });
                      }}
                    />
                    <div style={{ height: 14 }} />
                    <OutputEditor
                      label="Output when this branch fires"
                      value={sub.thenOutput || {}}
                      onChange={(v) => {
                        const rules = [...rule.body.rules];
                        rules[i] = { ...sub, thenOutput: v };
                        patch({ body: { ...rule.body, rules } });
                      }}
                    />
                  </div>
                ))}
                <button
                  className="btn btn-soft btn-sm"
                  onClick={() =>
                    patch({
                      body: {
                        ...rule.body,
                        rules: [
                          ...rule.body.rules,
                          {
                            name: `Rule ${rule.body.rules.length + 1}`,
                            conditionGroup: { combinator: "and", conditions: [] },
                            thenOutput: {},
                          },
                        ],
                      },
                    })
                  }
                >
                  + Add branch
                </button>
              </div>
            )}
          </div>

          <TestPanel rule={rule} saved={savedOnce && !isNew} onExecute={runTest} />
        </div>
      </main>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
