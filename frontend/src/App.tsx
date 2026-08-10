import { Route, Routes } from "react-router-dom";
import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
import RuleBuilder from "./pages/RuleBuilder";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/app" element={<Dashboard />} />
      <Route path="/app/rules/new" element={<RuleBuilder />} />
      <Route path="/app/rules/:id" element={<RuleBuilder />} />
    </Routes>
  );
}
