interface Props {
  label: string;
  value: Record<string, any>;
  onChange: (v: Record<string, any>) => void;
}

function coerce(raw: string): any {
  if (raw === "") return "";
  if (raw === "true") return true;
  if (raw === "false") return false;
  const n = Number(raw);
  return !Number.isNaN(n) && raw.trim() !== "" ? n : raw;
}

export default function OutputEditor({ label, value, onChange }: Props) {
  const entries = Object.entries(value);

  function updateKey(oldKey: string, newKey: string) {
    const next: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      next[k === oldKey ? newKey : k] = v;
    }
    onChange(next);
  }

  function updateVal(key: string, raw: string) {
    onChange({ ...value, [key]: coerce(raw) });
  }

  function remove(key: string) {
    const next = { ...value };
    delete next[key];
    onChange(next);
  }

  function add() {
    let base = "output";
    let i = 1;
    let key = base;
    while (key in value) key = `${base}${i++}`;
    onChange({ ...value, [key]: "" });
  }

  return (
    <div>
      <span style={{ display: "block", fontSize: 13, color: "var(--muted)", marginBottom: 8, fontWeight: 500 }}>
        {label}
      </span>
      {entries.length === 0 && (
        <div style={{ color: "var(--faint)", fontSize: 13, marginBottom: 8 }}>No output keys yet.</div>
      )}
      {entries.map(([k, v]) => (
        <div className="row" key={k} style={{ marginBottom: 8 }}>
          <input
            className="inp"
            value={k}
            onChange={(e) => updateKey(k, e.target.value)}
            placeholder="key"
          />
          <input
            className="inp"
            value={String(v)}
            onChange={(e) => updateVal(k, e.target.value)}
            placeholder="value"
          />
          <button className="x" onClick={() => remove(k)} style={{ flex: "0 0 auto" }}>
            ×
          </button>
        </div>
      ))}
      <button className="btn btn-soft btn-sm" onClick={add}>
        + Output field
      </button>
    </div>
  );
}
