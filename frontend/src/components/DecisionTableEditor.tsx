import type { DecisionTableBody, SchemaField } from "../types";
import { OPERATORS } from "../types";

interface Props {
  body: DecisionTableBody;
  onChange: (b: DecisionTableBody) => void;
}

const CELL_OPERATORS = OPERATORS.filter(
  (o) => !["isTrue", "isFalse", "matches"].includes(o.value)
);

export default function DecisionTableEditor({ body, onChange }: Props) {
  const inputCols = body.inputColumns || [];
  const outputCols = body.outputColumns || [];

  function set(partial: Partial<DecisionTableBody>) {
    onChange({ ...body, ...partial });
  }

  function updateColumn(kind: "inputColumns" | "outputColumns", idx: number, field: SchemaField) {
    const cols = [...body[kind]];
    cols[idx] = field;
    set({ [kind]: cols } as any);
  }

  function addColumn(kind: "inputColumns" | "outputColumns") {
    const cols = [...body[kind], { name: kind === "inputColumns" ? "input" : "output", type: "string" as const }];
    set({ [kind]: cols } as any);
  }

  function removeColumn(kind: "inputColumns" | "outputColumns", idx: number) {
    const cols = body[kind].filter((_, i) => i !== idx);
    let rows = body.rows;
    if (kind === "inputColumns") {
      rows = body.rows.map((r) => ({ ...r, conditions: r.conditions.filter((_, i) => i !== idx) }));
    }
    set({ [kind]: cols, rows } as any);
  }

  function addRow() {
    set({
      rows: [
        ...body.rows,
        {
          conditions: inputCols.map(() => ({ operator: "any", value: "" })),
          outputs: Object.fromEntries(outputCols.map((c) => [c.name, ""])),
        },
      ],
    });
  }

  function removeRow(idx: number) {
    set({ rows: body.rows.filter((_, i) => i !== idx) });
  }

  function coerce(raw: string): any {
    if (raw === "true") return true;
    if (raw === "false") return false;
    const n = Number(raw);
    return raw.trim() !== "" && !Number.isNaN(n) ? n : raw;
  }

  return (
    <div>
      <div className="row" style={{ marginBottom: 16 }}>
        <label className="field" style={{ marginBottom: 0 }}>
          <span>Hit policy</span>
          <select
            className="inp"
            value={body.hitPolicy}
            onChange={(e) => set({ hitPolicy: e.target.value as any })}
          >
            <option value="first">First match</option>
            <option value="collect">Collect all matches</option>
          </select>
        </label>
        <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
          <button className="btn btn-soft btn-sm" onClick={() => addColumn("inputColumns")}>
            + Input col
          </button>
          <button className="btn btn-soft btn-sm" onClick={() => addColumn("outputColumns")}>
            + Output col
          </button>
        </div>
      </div>

      <div className="dt-wrap">
        <table className="dt">
          <thead>
            <tr>
              <th className="rownum">#</th>
              {inputCols.map((c, i) => (
                <th className="in" key={`in-${i}`}>
                  <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                    <input
                      value={c.name}
                      onChange={(e) => updateColumn("inputColumns", i, { ...c, name: e.target.value })}
                    />
                    <button className="x" style={{ width: 22, height: 22 }} onClick={() => removeColumn("inputColumns", i)}>
                      ×
                    </button>
                  </div>
                </th>
              ))}
              {outputCols.map((c, i) => (
                <th className="out" key={`out-${i}`}>
                  <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                    <input
                      value={c.name}
                      onChange={(e) => updateColumn("outputColumns", i, { ...c, name: e.target.value })}
                    />
                    <button className="x" style={{ width: 22, height: 22 }} onClick={() => removeColumn("outputColumns", i)}>
                      ×
                    </button>
                  </div>
                </th>
              ))}
              <th />
            </tr>
          </thead>
          <tbody>
            {body.rows.map((row, ri) => (
              <tr key={ri}>
                <td className="rownum">{ri + 1}</td>
                {inputCols.map((_, ci) => {
                  const cell = row.conditions[ci] || { operator: "any", value: "" };
                  return (
                    <td key={ci}>
                      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        <select
                          value={cell.operator}
                          onChange={(e) => {
                            const rows = [...body.rows];
                            const conds = [...rows[ri].conditions];
                            conds[ci] = { ...cell, operator: e.target.value };
                            rows[ri] = { ...rows[ri], conditions: conds };
                            set({ rows });
                          }}
                        >
                          {CELL_OPERATORS.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                        {!OPERATORS.find((o) => o.value === cell.operator)?.unary && (
                          <input
                            placeholder="value"
                            value={
                              Array.isArray(cell.value) ? cell.value.join(",") : cell.value ?? ""
                            }
                            onChange={(e) => {
                              const rows = [...body.rows];
                              const conds = [...rows[ri].conditions];
                              const val =
                                cell.operator === "between"
                                  ? e.target.value.split(",").map((s) => coerce(s.trim()))
                                  : coerce(e.target.value);
                              conds[ci] = { ...cell, value: val };
                              rows[ri] = { ...rows[ri], conditions: conds };
                              set({ rows });
                            }}
                          />
                        )}
                      </div>
                    </td>
                  );
                })}
                {outputCols.map((c, oi) => (
                  <td key={`o-${oi}`}>
                    <input
                      value={String(row.outputs[c.name] ?? "")}
                      onChange={(e) => {
                        const rows = [...body.rows];
                        rows[ri] = {
                          ...rows[ri],
                          outputs: { ...rows[ri].outputs, [c.name]: coerce(e.target.value) },
                        };
                        set({ rows });
                      }}
                    />
                  </td>
                ))}
                <td>
                  <button className="x" style={{ width: 22, height: 22 }} onClick={() => removeRow(ri)}>
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: 12 }}>
        <button className="btn btn-soft btn-sm" onClick={addRow}>
          + Add row
        </button>
      </div>
    </div>
  );
}
