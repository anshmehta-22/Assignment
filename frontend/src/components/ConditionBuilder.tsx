import type { Condition, ConditionGroup, SchemaField } from "../types";
import { OPERATORS } from "../types";

interface Props {
  group: ConditionGroup;
  schema: SchemaField[];
  onChange: (g: ConditionGroup) => void;
  nested?: boolean;
}

function isGroup(x: Condition | ConditionGroup): x is ConditionGroup {
  return (x as ConditionGroup).combinator !== undefined;
}

const isUnary = (op: string) => OPERATORS.find((o) => o.value === op)?.unary;
const isRange = (op: string) => OPERATORS.find((o) => o.value === op)?.kind === "range";

export default function ConditionBuilder({ group, schema, onChange, nested }: Props) {
  const fields = schema.map((s) => s.name);

  function update(partial: Partial<ConditionGroup>) {
    onChange({ ...group, ...partial });
  }

  function updateItem(idx: number, item: Condition | ConditionGroup) {
    const conditions = [...group.conditions];
    conditions[idx] = item;
    update({ conditions });
  }

  function removeItem(idx: number) {
    update({ conditions: group.conditions.filter((_, i) => i !== idx) });
  }

  function addCondition() {
    update({
      conditions: [
        ...group.conditions,
        { field: fields[0] || "", operator: "equals", value: "" },
      ],
    });
  }

  function addGroup() {
    update({
      conditions: [
        ...group.conditions,
        { combinator: "and", conditions: [{ field: fields[0] || "", operator: "equals", value: "" }] },
      ],
    });
  }

  return (
    <div className={`cond-group ${nested ? "nested" : ""}`}>
      <div className="combinator-row">
        <div className="seg">
          <button
            className={group.combinator === "and" ? "active" : ""}
            onClick={() => update({ combinator: "and" })}
          >
            AND
          </button>
          <button
            className={group.combinator === "or" ? "active" : ""}
            onClick={() => update({ combinator: "or" })}
          >
            OR
          </button>
        </div>
        <span style={{ color: "var(--faint)", fontSize: 13 }}>
          match {group.combinator === "and" ? "all" : "any"} of the following
        </span>
      </div>

      {group.conditions.map((item, idx) =>
        isGroup(item) ? (
          <div key={idx} style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
            <div style={{ flex: 1 }}>
              <ConditionBuilder
                group={item}
                schema={schema}
                nested
                onChange={(g) => updateItem(idx, g)}
              />
            </div>
            <button className="x" onClick={() => removeItem(idx)} title="Remove group">
              ×
            </button>
          </div>
        ) : (
          <div className="cond-row" key={idx}>
            <select
              className="inp"
              value={item.field}
              onChange={(e) => updateItem(idx, { ...item, field: e.target.value })}
            >
              {fields.length === 0 && <option value="">(define inputs)</option>}
              {fields.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <select
              className="inp"
              value={item.operator}
              onChange={(e) => updateItem(idx, { ...item, operator: e.target.value })}
            >
              {OPERATORS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            {isUnary(item.operator) ? (
              <span style={{ color: "var(--faint)", fontSize: 13, alignSelf: "center" }}>
                — no value —
              </span>
            ) : isRange(item.operator) ? (
              <div style={{ display: "flex", gap: 6 }}>
                <input
                  className="inp"
                  placeholder="low"
                  value={Array.isArray(item.value) ? item.value[0] ?? "" : ""}
                  onChange={(e) =>
                    updateItem(idx, {
                      ...item,
                      value: [e.target.value, Array.isArray(item.value) ? item.value[1] ?? "" : ""],
                    })
                  }
                />
                <input
                  className="inp"
                  placeholder="high"
                  value={Array.isArray(item.value) ? item.value[1] ?? "" : ""}
                  onChange={(e) =>
                    updateItem(idx, {
                      ...item,
                      value: [Array.isArray(item.value) ? item.value[0] ?? "" : "", e.target.value],
                    })
                  }
                />
              </div>
            ) : (
              <input
                className="inp"
                placeholder="value"
                value={item.value ?? ""}
                onChange={(e) => updateItem(idx, { ...item, value: e.target.value })}
              />
            )}
            <button className="x" onClick={() => removeItem(idx)} title="Remove condition">
              ×
            </button>
          </div>
        )
      )}

      <div className="add-row">
        <button className="btn btn-soft btn-sm" onClick={addCondition}>
          + Condition
        </button>
        <button className="btn btn-ghost btn-sm" onClick={addGroup}>
          + Group
        </button>
      </div>
    </div>
  );
}
