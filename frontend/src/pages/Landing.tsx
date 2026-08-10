import { useState } from "react";
import { Link } from "react-router-dom";

const FEATURES = [
  { icon: "🧩", title: "No-Code Rule Builder", text: "Compose complex AND/OR logic visually with nested condition groups — no scripts, no deployments." },
  { icon: "📊", title: "Decision Tables", text: "Model pricing, tiering and eligibility as readable rows and columns that business teams can own." },
  { icon: "🔗", title: "Rule Sets & Chains", text: "Sequence rules with first-match or collect-all policies to express layered decision flows." },
  { icon: "⚡", title: "Sub-100ms Execution", text: "A lightweight, dependency-free engine returns deterministic decisions in real time via REST." },
  { icon: "🧪", title: "Live Test Sandbox", text: "Fire sample payloads at any rule and watch the matched branch, outputs and latency instantly." },
  { icon: "🗂️", title: "Versioning & Audit", text: "Every save bumps a version with timestamps, so you always know what changed and when." },
];

const STATS = [
  { num: "70%", lbl: "less engineering time on rule changes" },
  { num: "10×", lbl: "faster rollout from idea to production" },
  { num: "<100ms", lbl: "median decision latency at scale" },
  { num: "3", lbl: "rule paradigms in one engine" },
];

const RULE_TYPES = [
  {
    tag: "Simple Rule",
    title: "If / Then logic",
    text: "Nested condition groups that resolve to a then or else output.",
    code: (
      <>
        <span className="k">IF</span> creditScore ≥ 700{"\n"}
        <span className="k">AND</span> income ≥ 30000{"\n"}
        <span className="k">THEN</span> <span className="s">"APPROVED"</span>
      </>
    ),
  },
  {
    tag: "Decision Table",
    title: "Rows & columns",
    text: "Map input ranges to outputs with first-match or collect hit policies.",
    code: (
      <>
        weight ≤ 1 | domestic → <span className="s">₹40</span>
        {"\n"}
        1–5kg | domestic → <span className="s">₹90</span>
        {"\n"}
        any | intl → <span className="s">₹450</span>
      </>
    ),
  },
  {
    tag: "Rule Set",
    title: "Ordered branches",
    text: "Evaluate a prioritized list and fire the first (or every) match.",
    code: (
      <>
        1. firstOrder → <span className="s">20%</span>
        {"\n"}
        2. gold + ₹2000 → <span className="s">15%</span>
        {"\n"}
        3. cart ≥ ₹1000 → <span className="s">10%</span>
      </>
    ),
  },
];

const TESTIMONIALS = [
  { q: "Pricing changes used to mean a sprint and a deploy. Now ops updates a decision table before lunch.", n: "Priya Nair", r: "Head of Product, fintech" },
  { q: "We moved eligibility logic out of the codebase entirely. Fewer bugs, full audit trail, happier engineers.", n: "Marcus Feld", r: "Eng Lead, lending" },
  { q: "The live test panel is the killer feature — non-technical teammates finally trust the rules they write.", n: "Ana Duarte", r: "Ops Manager, logistics" },
];

const FAQS = [
  { q: "What is RuleForge?", a: "A no-code business rule engine to define, test and execute decision logic outside your application code — decision tables, rule sets and simple if/then rules." },
  { q: "Who is it for?", a: "Product, ops, risk and finance teams who need to own business logic, plus engineers who want to stop shipping code for every rule tweak." },
  { q: "How is it different from hard-coded rules?", a: "Rules live in a versioned store and execute through a shared engine over REST, so you change behavior without redeploying your app." },
  { q: "Is it fast enough for production?", a: "The engine is dependency-free and evaluates conditions in memory, returning decisions in well under 100ms for typical rule sizes." },
  { q: "Can I integrate it with my stack?", a: "Yes — every rule is callable via a simple JSON REST endpoint, so any backend or service can request a decision." },
];

export default function Landing() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div>
      <nav className="nav">
        <div className="brand">
          <span className="brand-mark">R</span> RuleForge
        </div>
        <div className="nav-links">
          <a href="#features">Features</a>
          <a href="#types">Rule Types</a>
          <a href="#customers">Customers</a>
          <a href="#faq">FAQ</a>
        </div>
        <Link to="/app" className="btn btn-primary btn-sm">
          Open Console →
        </Link>
      </nav>

      <header className="hero">
        <div className="pill">
          <span className="dot" /> AI-era business logic, without the deploy queue
        </div>
        <h1>
          Ship business logic in minutes, <span className="grad">not sprints</span>
        </h1>
        <p className="sub">
          RuleForge is a no-code decision engine. Build rules visually, test them with real payloads,
          and execute them over an API — so product and ops teams change logic without waiting on engineering.
        </p>
        <div className="hero-cta">
          <Link to="/app" className="btn btn-primary">
            Start building free
          </Link>
          <a href="#types" className="btn btn-ghost">
            See how it works
          </a>
        </div>
        <div className="hero-note">No credit card • 3 example rules preloaded</div>
      </header>

      <div className="trust">Trusted by teams shipping decisions every day</div>
      <div className="logos">
        <span>Northwind</span>
        <span>Acme Pay</span>
        <span>Loomis</span>
        <span>Vertex</span>
        <span>Brightship</span>
      </div>

      <section className="section">
        <div className="stat-grid">
          {STATS.map((s) => (
            <div className="stat-card" key={s.lbl}>
              <div className="num">{s.num}</div>
              <div className="lbl">{s.lbl}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="section" id="features">
        <div className="section-tag">Features</div>
        <h2 className="section-title">Everything you need to run decisions</h2>
        <p className="section-sub">
          One engine for every kind of business logic — from a single condition to layered, prioritized rule flows.
        </p>
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <div className="feature-card" key={f.title}>
              <div className="feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section" id="types">
        <div className="section-tag">Rule Types</div>
        <h2 className="section-title">Three ways to model any decision</h2>
        <p className="section-sub">
          Pick the representation that fits the problem. All three run on the same real-time engine.
        </p>
        <div className="ruletypes">
          {RULE_TYPES.map((r) => (
            <div className="ruletype" key={r.tag}>
              <div className="tag">{r.tag}</div>
              <h3>{r.title}</h3>
              <p>{r.text}</p>
              <pre className="mini-code">{r.code}</pre>
            </div>
          ))}
        </div>
      </section>

      <section className="section" id="customers">
        <div className="section-tag">Customers</div>
        <h2 className="section-title">Loved by technical and non-technical teams</h2>
        <div className="testimonials">
          {TESTIMONIALS.map((t) => (
            <div className="quote" key={t.n}>
              <p>“{t.q}”</p>
              <div className="who">
                <div className="avatar">{t.n[0]}</div>
                <div>
                  <div className="name">{t.n}</div>
                  <div className="role">{t.r}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section" id="faq">
        <div className="section-tag">FAQ</div>
        <h2 className="section-title">Questions, answered</h2>
        <div style={{ maxWidth: 760, margin: "0 auto" }}>
          {FAQS.map((f, i) => (
            <div className="faq-item" key={f.q}>
              <button className="faq-q" onClick={() => setOpen(open === i ? null : i)}>
                {f.q} <span>{open === i ? "−" : "+"}</span>
              </button>
              {open === i && <div className="faq-a">{f.a}</div>}
            </div>
          ))}
        </div>
      </section>

      <section className="cta-band">
        <h2>Less code. More control. Faster outcomes.</h2>
        <p>Open the console and edit a live rule in the next 60 seconds.</p>
        <Link to="/app" className="btn btn-primary">
          Open the RuleForge Console →
        </Link>
      </section>

      <footer className="footer">
        <div className="brand">
          <span className="brand-mark">R</span> RuleForge
        </div>
        <div>© {new Date().getFullYear()} RuleForge — a Nected-inspired rule engine demo.</div>
      </footer>
    </div>
  );
}
