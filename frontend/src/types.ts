export type RuleType = "simple" | "decisionTable" | "ruleSet";
export type RuleStatus = "draft" | "published";

export interface SchemaField {
  name: string;
  type: "number" | "string" | "boolean";
}

export interface Condition {
  field: string;
  operator: string;
  value: any;
}

export interface ConditionGroup {
  combinator: "and" | "or";
  conditions: (Condition | ConditionGroup)[];
}

export interface SimpleBody {
  conditionGroup: ConditionGroup;
  thenOutput: Record<string, any>;
  elseOutput: Record<string, any>;
}

export interface DecisionTableRow {
  conditions: { operator: string; value: any }[];
  outputs: Record<string, any>;
}

export interface DecisionTableBody {
  hitPolicy: "first" | "collect";
  inputColumns: SchemaField[];
  outputColumns: SchemaField[];
  rows: DecisionTableRow[];
  defaultOutput: Record<string, any>;
}

export interface RuleSetItem {
  name: string;
  conditionGroup: ConditionGroup;
  thenOutput: Record<string, any>;
}

export interface RuleSetBody {
  evaluationMode: "first" | "collect";
  rules: RuleSetItem[];
  defaultOutput: Record<string, any>;
}

export interface Rule {
  id: string;
  name: string;
  description: string;
  type: RuleType;
  status: RuleStatus;
  tags: string[];
  inputSchema: SchemaField[];
  body: any;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface ExecuteResponse {
  ruleId: string;
  ruleName: string;
  ruleType: RuleType;
  input: Record<string, any>;
  output: any;
  latencyMs: number;
  trace: Record<string, any>;
}

export const OPERATORS: { value: string; label: string; unary?: boolean; kind?: string }[] = [
  { value: "equals", label: "= equals" },
  { value: "notEquals", label: "≠ not equals" },
  { value: "greaterThan", label: "> greater than" },
  { value: "greaterThanOrEqual", label: "≥ greater or equal" },
  { value: "lessThan", label: "< less than" },
  { value: "lessThanOrEqual", label: "≤ less or equal" },
  { value: "between", label: "between", kind: "range" },
  { value: "contains", label: "contains" },
  { value: "notContains", label: "not contains" },
  { value: "startsWith", label: "starts with" },
  { value: "endsWith", label: "ends with" },
  { value: "in", label: "in list" },
  { value: "notIn", label: "not in list" },
  { value: "isEmpty", label: "is empty", unary: true },
  { value: "isNotEmpty", label: "is not empty", unary: true },
  { value: "isTrue", label: "is true", unary: true },
  { value: "isFalse", label: "is false", unary: true },
  { value: "matches", label: "matches regex" },
  { value: "any", label: "any (wildcard)", unary: true },
];
