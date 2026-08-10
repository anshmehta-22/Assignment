import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AppHeader from "../components/AppHeader";
import { api } from "../api";
import type { Rule } from "../types";

const TYPE_LABEL: Record<string, string> = {
  simple: "Simple Rule",
  decisionTable: "Decision Table",
  ruleSet: "Rule Set",
};

export default function Dashboard() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const nav = useNavigate();

  async function load() {
    setLoading(true);
    try {
      setRules(await api.listRules());
      setError(null);
    } catch (e: any) {
      setError(e.message || "Failed to load rules");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const shown = rules.filter((r) => filter === "all" || r.type === filter);
  const published = rules.filter((r) => r.status === "published").length;

  return (
    <div className="app-shell">
      <AppHeader />
      <main className="app-main">
        <div className="page-head">
          <div>
            <h1>Rules</h1>
            <p>Build, test and manage your decision logic.</p>
          </div>
          <Link to="/app/rules/new" className="btn btn-primary">
            + New Rule
          </Link>
        </div>

        <div className="kpi-row">
          <div className="kpi">
            <div className="v">{rules.length}</div>
            <div className="l">Total rules</div>
          </div>
          <div className="kpi">
            <div className="v">{published}</div>
            <div className="l">Published</div>
          </div>
          <div className="kpi">
            <div className="v">{rules.length - published}</div>
            <div className="l">Drafts</div>
          </div>
          <div className="kpi">
            <div className="v">&lt;100ms</div>
            <div className="l">Avg latency</div>
          </div>
        </div>

        <div className="tabs">
          {["all", "simple", "decisionTable", "ruleSet"].map((t) => (
            <button
              key={t}
              className={filter === t ? "active" : ""}
              onClick={() => setFilter(t)}
            >
              {t === "all" ? "All" : TYPE_LABEL[t]}
            </button>
          ))}
        </div>

        {loading && <div className="empty">Loading rules…</div>}
        {error && (
          <div className="empty">
            <div className="big">⚠️</div>
            {error}
            <div style={{ marginTop: 16 }}>
              <button className="btn btn-soft" onClick={load}>
                Retry
              </button>
            </div>
          </div>
        )}

        {!loading && !error && shown.length === 0 && (
          <div className="empty">
            <div className="big">🧩</div>
            No rules yet. Create your first one to get started.
          </div>
        )}

        {!loading && !error && shown.length > 0 && (
          <div className="rule-grid">
            {shown.map((r) => (
              <div className="rule-card" key={r.id} onClick={() => nav(`/app/rules/${r.id}`)}>
                <div className="top">
                  <h3>{r.name}</h3>
                  <span
                    className={`badge ${r.status === "published" ? "badge-published" : "badge-draft"}`}
                  >
                    {r.status}
                  </span>
                </div>
                <div className="desc">{r.description || "No description"}</div>
                <div className="meta">
                  <span className="badge badge-type">{TYPE_LABEL[r.type]}</span>
                  {r.tags.slice(0, 3).map((t) => (
                    <span className="chip" key={t}>
                      {t}
                    </span>
                  ))}
                  <span style={{ marginLeft: "auto", color: "var(--faint)", fontSize: 12 }}>
                    v{r.version}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
