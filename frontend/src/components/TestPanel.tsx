import { useState } from "react";
import type { ExecuteResponse, Rule, SchemaField } from "../types";

interface Props {
  rule: Rule;
  saved: boolean;
  onExecute: (data: Record<string, any>) => Promise<ExecuteResponse>;
}

function coerce(field: SchemaField, raw: string): any {
  if (raw === "") return undefined;
  if (field.type === "number") {
    const n = Number(raw);
    return Number.isNaN(n) ? raw : n;
  }
  if (field.type === "boolean") return raw === "true";
  return raw;
}

export default function TestPanel({ rule, saved, onExecute }: Props) {
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ExecuteResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  async function run() {
    setRunning(true);
    setError(null);
    const data: Record<string, any> = {};
    for (const f of rule.inputSchema) {
      const v = coerce(f, inputs[f.name] ?? "");
      if (v !== undefined) data[f.name] = v;
    }
    try {
      setResult(await onExecute(data));
    } catch (e: any) {
      setError(e.message || "Execution failed");
      setResult(null);
    } finally {
      setRunning(false);
    }
  }

  const matched = result?.output?.matched;

  return (
    <div className="panel test-col">
      <h2>Test Sandbox</h2>
      <p className="hint">
        {saved ? "Runs against the saved rule." : "Save the rule to enable live testing."}
      </p>

      {rule.inputSchema.length === 0 && (
        <div style={{ color: "var(--faint)", fontSize: 13, marginBottom: 12 }}>
          Define input attributes to test this rule.
        </div>
      )}

      {rule.inputSchema.map((f) => (
        <label className="field" key={f.name}>
          <span>
            {f.name} <span style={{ color: "var(--faint)" }}>· {f.type}</span>
          </span>
          {f.type === "boolean" ? (
            <select
              className="inp"
              value={inputs[f.name] ?? "false"}
              onChange={(e) => setInputs({ ...inputs, [f.name]: e.target.value })}
            >
              <option value="true">true</option>
              <option value="false">false</option>
            </select>
          ) : (
            <input
              className="inp"
              type={f.type === "number" ? "number" : "text"}
              value={inputs[f.name] ?? ""}
              placeholder={`Enter ${f.name}`}
              onChange={(e) => setInputs({ ...inputs, [f.name]: e.target.value })}
            />
          )}
        </label>
      ))}

      <button
        className="btn btn-primary"
        style={{ width: "100%", justifyContent: "center", marginTop: 4 }}
        onClick={run}
        disabled={!saved || running}
      >
        {running ? <span className="spinner" /> : "▶ Run test"}
      </button>

      {error && (
        <div className="result-box" style={{ marginTop: 16, color: "var(--danger)" }}>
          {error}
        </div>
      )}

      {result && (
        <div style={{ marginTop: 16 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <span className={`result-pill ${matched ? "ok" : "no"}`}>
              {matched ? "● matched" : "○ no match"}
            </span>
            <span className="latency">{result.latencyMs} ms</span>
          </div>
          <div className="result-box">{JSON.stringify(result.output, null, 2)}</div>
        </div>
      )}
    </div>
  );
}
