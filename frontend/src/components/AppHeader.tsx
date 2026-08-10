import { Link } from "react-router-dom";

export default function AppHeader() {
  return (
    <header className="app-header">
      <Link to="/" className="brand" style={{ fontSize: 17 }}>
        <span className="brand-mark">R</span> RuleForge
        <span style={{ color: "var(--faint)", fontWeight: 500, fontSize: 13, marginLeft: 6 }}>
          Console
        </span>
      </Link>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <Link to="/app" className="btn btn-ghost btn-sm">
          Rules
        </Link>
        <Link to="/app/rules/new" className="btn btn-primary btn-sm">
          + New Rule
        </Link>
      </div>
    </header>
  );
}
