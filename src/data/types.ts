export type Area = 'sql' | 'python';
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface TestCase {
  name: string;
  hidden: boolean;
  /** SQL: statements that create and fill the tables for this test. */
  setup?: string[];
  /** Python: expression evaluating to the argument tuple, e.g. "([1, 2], 3)". */
  input?: string;
}

export interface Question {
  id: string;
  area: Area;
  difficulty: Difficulty;
  concept: string;
  /** Extra skill tags: 'stats' and 'abuse' map to additional rubric dimensions. */
  tags: string[];
  title: string;
  prompt: string;
  starter: string;
  /** Reference solution. Expected outputs are computed by running it on each test. */
  reference: string;
  tests: TestCase[];
  /** SQL: whether row order matters. */
  ordered?: boolean;
  /** Python: function name the user must define. */
  fn?: string;
  /** Python: Pyodide packages to load, e.g. ['pandas']. */
  packages?: string[];
  /** Python: code run before user code in the same namespace, e.g. imports. */
  pySetup?: string;
}

export interface ResultSet {
  columns: string[];
  rows: unknown[][];
}

export interface TestResult {
  name: string;
  hidden: boolean;
  passed: boolean;
  reason?: string;
  got?: ResultSet | string;
  expected?: ResultSet | string;
  stdout?: string;
}

export interface TrackChoice {
  trackId: string;
  /** What the user typed or picked. */
  label: string;
  /** True when the typed role is not one of the six source tracks. */
  estimate: boolean;
}
