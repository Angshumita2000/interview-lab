import type { Question } from '../types';

type V = string | number | boolean | null;

function lit(v: V): string {
  if (v === null) return 'NULL';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  return `'${v.replace(/'/g, "''")}'`;
}

/** CREATE TABLE + INSERT statements for one table. */
export function table(name: string, schema: string, rows: V[][]): string[] {
  const out = [`CREATE TABLE ${name} (${schema})`];
  if (rows.length) out.push(`INSERT INTO ${name} VALUES ${rows.map((r) => `(${r.map(lit).join(', ')})`).join(', ')}`);
  return out;
}

const NOTE = 'Write a single SELECT query (CTEs are fine). Runs on DuckDB.';

// ---------- schemas ----------
const customers = (rows: V[][]) => table('customers', 'customer_id INTEGER, country VARCHAR', rows);
const orders = (rows: V[][]) => table('orders', 'order_id INTEGER, customer_id INTEGER, amount DOUBLE', rows);
const accounts = (rows: V[][]) => table('accounts', 'account_id INTEGER, created_at DATE', rows);
const logins = (rows: V[][]) => table('logins', 'account_id INTEGER, login_at TIMESTAMP', rows);
const signups = (rows: V[][]) => table('users', 'user_id INTEGER, signup_date DATE, source VARCHAR', rows);
const products = (rows: V[][]) => table('products', 'product_id INTEGER, category VARCHAR, revenue DOUBLE', rows);
const dailyMetrics = (rows: V[][]) => table('daily_metrics', 'day DATE, clicks INTEGER', rows);
const deviceLogins = (rows: V[][]) => table('logins', 'account_id INTEGER, device_id VARCHAR, login_at TIMESTAMP', rows);
const calendar = (days: string[]) => table('calendar', 'day DATE', days.map((d) => [d]));
const events = (rows: V[][]) => table('events', 'user_id INTEGER, event_date DATE', rows);
const cohortUsers = (rows: V[][]) => table('users', 'user_id INTEGER, signup_date DATE', rows);
const tsEvents = (rows: V[][]) => table('events', 'user_id INTEGER, ts TIMESTAMP', rows);

export const SQL_QUESTIONS: Question[] = [
  // ---------------- easy ----------------
  {
    id: 'sql-e1',
    area: 'sql',
    difficulty: 'easy',
    concept: 'Joins and aggregation',
    tags: [],
    title: 'Revenue by country',
    prompt: `Tables: customers(customer_id, country), orders(order_id, customer_id, amount).

Return country, order_count and total_amount for every country that has at least one order. Sort by total_amount descending, then country ascending.

${NOTE}`,
    starter: 'SELECT\n  -- your columns\nFROM orders\n',
    reference: `SELECT c.country, COUNT(*) AS order_count, SUM(o.amount) AS total_amount
FROM orders o JOIN customers c ON c.customer_id = o.customer_id
GROUP BY c.country
ORDER BY total_amount DESC, c.country`,
    ordered: true,
    tests: [
      {
        name: 'Sample data',
        hidden: false,
        setup: [
          ...customers([[1, 'IN'], [2, 'US'], [3, 'IN'], [4, 'BR']]),
          ...orders([[10, 1, 50], [11, 2, 80], [12, 3, 30], [13, 1, 20]]),
        ],
      },
      {
        name: 'Tie on total',
        hidden: false,
        setup: [...customers([[1, 'FR'], [2, 'DE']]), ...orders([[1, 1, 10], [2, 2, 10]])],
      },
      { name: 'No orders', hidden: true, setup: [...customers([[1, 'JP']]), ...orders([])] },
      {
        name: 'Decimals and many countries',
        hidden: true,
        setup: [
          ...customers([[1, 'IN'], [2, 'US'], [3, 'MX'], [4, 'US'], [5, 'IN'], [6, 'CA']]),
          ...orders([[1, 1, 9.99], [2, 2, 15.5], [3, 3, 7.25], [4, 4, 0.5], [5, 5, 12.01], [6, 3, 1.75], [7, 2, 3]]),
        ],
      },
    ],
  },
  {
    id: 'sql-e2',
    area: 'sql',
    difficulty: 'easy',
    concept: 'Anti-joins and NULLs',
    tags: [],
    title: 'Accounts that never logged in',
    prompt: `Tables: accounts(account_id, created_at), logins(account_id, login_at).

Return the account_id of every account with no rows in logins, sorted ascending. Note: logins.account_id can be NULL for failed login attempts.

${NOTE}`,
    starter: 'SELECT a.account_id\nFROM accounts a\n',
    reference: `SELECT a.account_id
FROM accounts a LEFT JOIN logins l ON l.account_id = a.account_id
WHERE l.account_id IS NULL
ORDER BY a.account_id`,
    ordered: true,
    tests: [
      {
        name: 'Sample data',
        hidden: false,
        setup: [
          ...accounts([[1, '2026-01-01'], [2, '2026-01-02'], [3, '2026-01-03']]),
          ...logins([[1, '2026-01-05 10:00:00'], [1, '2026-01-06 11:00:00']]),
        ],
      },
      {
        name: 'Everyone logged in',
        hidden: false,
        setup: [...accounts([[7, '2026-02-01']]), ...logins([[7, '2026-02-02 08:30:00']])],
      },
      {
        name: 'NULL account ids in logins',
        hidden: true,
        setup: [
          ...accounts([[1, '2026-01-01'], [2, '2026-01-01'], [3, '2026-01-01']]),
          ...logins([[2, '2026-01-02 09:00:00'], [null, '2026-01-02 09:05:00']]),
        ],
      },
      {
        name: 'No logins at all',
        hidden: true,
        setup: [...accounts([[5, '2026-03-01'], [4, '2026-03-02']]), ...logins([])],
      },
    ],
  },
  {
    id: 'sql-e3',
    area: 'sql',
    difficulty: 'easy',
    concept: 'GROUP BY and HAVING',
    tags: [],
    title: 'Busy organic signup days',
    prompt: `Table: users(user_id, signup_date, source).

For users whose source is exactly 'organic', return signup_date and signups (the count) for days with at least 2 organic signups. Sort by signup_date.

${NOTE}`,
    starter: 'SELECT signup_date, COUNT(*) AS signups\nFROM users\n',
    reference: `SELECT signup_date, COUNT(*) AS signups
FROM users
WHERE source = 'organic'
GROUP BY signup_date
HAVING COUNT(*) >= 2
ORDER BY signup_date`,
    ordered: true,
    tests: [
      {
        name: 'Sample data',
        hidden: false,
        setup: signups([
          [1, '2026-05-01', 'organic'], [2, '2026-05-01', 'organic'], [3, '2026-05-01', 'paid'],
          [4, '2026-05-02', 'organic'], [5, '2026-05-02', 'paid'], [6, '2026-05-02', 'paid'],
        ]),
      },
      {
        name: 'Several qualifying days',
        hidden: false,
        setup: signups([
          [1, '2026-05-03', 'organic'], [2, '2026-05-03', 'organic'], [3, '2026-05-01', 'organic'],
          [4, '2026-05-01', 'organic'], [5, '2026-05-01', 'organic'],
        ]),
      },
      { name: 'Paid only', hidden: true, setup: signups([[1, '2026-05-01', 'paid'], [2, '2026-05-01', 'paid']]) },
      {
        name: 'Mixed with referral',
        hidden: true,
        setup: signups([
          [1, '2026-06-01', 'organic'], [2, '2026-06-01', 'referral'], [3, '2026-06-02', 'organic'],
          [4, '2026-06-02', 'organic'], [5, '2026-06-02', 'organic'], [6, '2026-06-03', 'organic'],
        ]),
      },
    ],
  },

  // ---------------- medium ----------------
  {
    id: 'sql-m1',
    area: 'sql',
    difficulty: 'medium',
    concept: 'Window functions',
    tags: [],
    title: 'Top product per category',
    prompt: `Table: products(product_id, category, revenue).

Return category, product_id and revenue of the highest-revenue product in each category. Break ties by the smallest product_id. Sort by category.

${NOTE}`,
    starter: 'SELECT category, product_id, revenue\nFROM products\n',
    reference: `SELECT category, product_id, revenue
FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY category ORDER BY revenue DESC, product_id) AS rn
  FROM products
) t
WHERE rn = 1
ORDER BY category`,
    ordered: true,
    tests: [
      {
        name: 'Sample data',
        hidden: false,
        setup: products([[1, 'books', 120], [2, 'books', 300], [3, 'games', 90], [4, 'games', 45]]),
      },
      {
        name: 'Tie on revenue',
        hidden: false,
        setup: products([[9, 'music', 50], [4, 'music', 50], [5, 'apps', 10]]),
      },
      { name: 'Single product', hidden: true, setup: products([[1, 'tools', 0]]) },
      {
        name: 'Many categories with ties',
        hidden: true,
        setup: products([
          [10, 'a', 5.5], [11, 'a', 5.5], [12, 'a', 2], [20, 'b', 1], [21, 'b', 3],
          [30, 'c', 7], [31, 'c', 9], [32, 'c', 9],
        ]),
      },
    ],
  },
  {
    id: 'sql-m2',
    area: 'sql',
    difficulty: 'medium',
    concept: 'Window functions',
    tags: [],
    title: 'Day-over-day change',
    prompt: `Table: daily_metrics(day, clicks). Some days may be missing.

Return day, clicks and change, where change is clicks minus clicks on the previous available day (NULL for the earliest day). Sort by day.

${NOTE}`,
    starter: 'SELECT day, clicks\nFROM daily_metrics\n',
    reference: `SELECT day, clicks, clicks - LAG(clicks) OVER (ORDER BY day) AS change
FROM daily_metrics
ORDER BY day`,
    ordered: true,
    tests: [
      {
        name: 'Sample data',
        hidden: false,
        setup: dailyMetrics([['2026-03-01', 100], ['2026-03-02', 120], ['2026-03-03', 90]]),
      },
      {
        name: 'Unsorted input with a gap',
        hidden: false,
        setup: dailyMetrics([['2026-03-05', 10], ['2026-03-01', 40], ['2026-03-02', 25]]),
      },
      { name: 'Single day', hidden: true, setup: dailyMetrics([['2026-04-01', 7]]) },
      {
        name: 'Flat then spike',
        hidden: true,
        setup: dailyMetrics([['2026-04-01', 5], ['2026-04-02', 5], ['2026-04-03', 5], ['2026-04-07', 500], ['2026-04-08', 0]]),
      },
    ],
  },
  {
    id: 'sql-m3',
    area: 'sql',
    difficulty: 'medium',
    concept: 'Abuse signals',
    tags: ['abuse'],
    title: 'Devices shared by many accounts',
    prompt: `Table: logins(account_id, device_id, login_at).

A device used by many accounts can signal account farming. Return device_id and accounts (the number of distinct accounts) for devices used by at least 3 distinct accounts. Sort by accounts descending, then device_id ascending.

${NOTE}`,
    starter: 'SELECT device_id\nFROM logins\n',
    reference: `SELECT device_id, COUNT(DISTINCT account_id) AS accounts
FROM logins
GROUP BY device_id
HAVING COUNT(DISTINCT account_id) >= 3
ORDER BY accounts DESC, device_id`,
    ordered: true,
    tests: [
      {
        name: 'Sample data',
        hidden: false,
        setup: deviceLogins([
          [1, 'd1', '2026-01-01 10:00:00'], [2, 'd1', '2026-01-01 10:05:00'], [3, 'd1', '2026-01-01 10:09:00'],
          [4, 'd2', '2026-01-01 11:00:00'], [5, 'd2', '2026-01-01 11:01:00'],
        ]),
      },
      {
        name: 'Repeat logins by one account',
        hidden: false,
        setup: deviceLogins([
          [1, 'd9', '2026-01-02 10:00:00'], [1, 'd9', '2026-01-02 10:01:00'], [1, 'd9', '2026-01-02 10:02:00'],
          [2, 'd9', '2026-01-02 10:03:00'],
        ]),
      },
      {
        name: 'Ordering between devices',
        hidden: true,
        setup: deviceLogins([
          [1, 'b', '2026-01-03 09:00:00'], [2, 'b', '2026-01-03 09:00:00'], [3, 'b', '2026-01-03 09:00:00'],
          [1, 'a', '2026-01-03 09:00:00'], [2, 'a', '2026-01-03 09:00:00'], [3, 'a', '2026-01-03 09:00:00'],
          [4, 'c', '2026-01-03 09:00:00'], [5, 'c', '2026-01-03 09:00:00'], [6, 'c', '2026-01-03 09:00:00'],
          [7, 'c', '2026-01-03 09:00:00'],
        ]),
      },
      { name: 'No shared devices', hidden: true, setup: deviceLogins([[1, 'x', '2026-01-04 00:00:00']]) },
    ],
  },

  // ---------------- hard ----------------
  {
    id: 'sql-h1',
    area: 'sql',
    difficulty: 'hard',
    concept: 'Rolling windows',
    tags: [],
    title: '7-day rolling active users',
    prompt: `Tables: calendar(day), events(user_id, event_date).

For every day in calendar, return day and active_users: the number of distinct users with at least one event in the 7 days ending on that day (day - 6 through day, inclusive). Days with no activity must show 0. Sort by day.

${NOTE}`,
    starter: 'SELECT c.day\nFROM calendar c\n',
    reference: `SELECT c.day, COUNT(DISTINCT e.user_id) AS active_users
FROM calendar c
LEFT JOIN events e ON e.event_date BETWEEN c.day - 6 AND c.day
GROUP BY c.day
ORDER BY c.day`,
    ordered: true,
    tests: [
      {
        name: 'Sample data',
        hidden: false,
        setup: [
          ...calendar(['2026-01-01', '2026-01-02', '2026-01-03']),
          ...events([[1, '2026-01-01'], [2, '2026-01-02'], [1, '2026-01-03']]),
        ],
      },
      {
        name: 'Window edge (day 7 vs day 8)',
        hidden: false,
        setup: [
          ...calendar(['2026-01-01', '2026-01-07', '2026-01-08']),
          ...events([[1, '2026-01-01']]),
        ],
      },
      {
        name: 'Days with zero events',
        hidden: true,
        setup: [
          ...calendar(['2026-02-01', '2026-02-10', '2026-02-20']),
          ...events([[3, '2026-02-09'], [4, '2026-02-10'], [3, '2026-02-10']]),
        ],
      },
      {
        name: 'Events outside the calendar',
        hidden: true,
        setup: [
          ...calendar(['2026-03-05', '2026-03-06']),
          ...events([[1, '2026-02-27'], [2, '2026-02-28'], [3, '2026-03-06'], [4, '2026-03-09'], [2, '2026-03-01']]),
        ],
      },
    ],
  },
  {
    id: 'sql-h2',
    area: 'sql',
    difficulty: 'hard',
    concept: 'Cohorts and retention',
    tags: ['stats'],
    title: 'Week-1 retention by signup cohort',
    prompt: `Tables: users(user_id, signup_date), events(user_id, event_date).

A user is retained if they have an event 1 to 7 days after signup_date (inclusive). Events on the signup day do not count. For each signup_date, return signup_date, cohort_size and d7_retention (share of the cohort retained, ROUND to 2 decimals). Sort by signup_date.

${NOTE}`,
    starter: 'WITH r AS (\n  SELECT u.user_id\n  FROM users u\n)\nSELECT *\nFROM r\n',
    reference: `WITH r AS (
  SELECT u.user_id, u.signup_date,
         MAX(CASE WHEN e.event_date BETWEEN u.signup_date + 1 AND u.signup_date + 7 THEN 1 ELSE 0 END) AS retained
  FROM users u LEFT JOIN events e ON e.user_id = u.user_id
  GROUP BY u.user_id, u.signup_date
)
SELECT signup_date, COUNT(*) AS cohort_size, ROUND(AVG(retained), 2) AS d7_retention
FROM r
GROUP BY signup_date
ORDER BY signup_date`,
    ordered: true,
    tests: [
      {
        name: 'Sample data',
        hidden: false,
        setup: [
          ...cohortUsers([[1, '2026-01-01'], [2, '2026-01-01'], [3, '2026-01-02']]),
          ...events([[1, '2026-01-03'], [2, '2026-01-01'], [3, '2026-01-09']]),
        ],
      },
      {
        name: 'Day 7 counts, day 8 does not',
        hidden: false,
        setup: [
          ...cohortUsers([[1, '2026-02-01'], [2, '2026-02-01']]),
          ...events([[1, '2026-02-08'], [2, '2026-02-09']]),
        ],
      },
      {
        name: 'Users with no events',
        hidden: true,
        setup: [...cohortUsers([[1, '2026-03-01'], [2, '2026-03-01'], [3, '2026-03-01']]), ...events([])],
      },
      {
        name: 'Repeat events do not double count',
        hidden: true,
        setup: [
          ...cohortUsers([[1, '2026-04-01'], [2, '2026-04-01'], [3, '2026-04-01'], [4, '2026-04-02']]),
          ...events([[1, '2026-04-02'], [1, '2026-04-03'], [1, '2026-04-04'], [2, '2026-03-31'], [4, '2026-04-05'], [4, '2026-04-06']]),
        ],
      },
    ],
  },
  {
    id: 'sql-h3',
    area: 'sql',
    difficulty: 'hard',
    concept: 'Sessionization',
    tags: [],
    title: 'Count sessions per user',
    prompt: `Table: events(user_id, ts).

A new session starts at a user's first event and whenever more than 30 minutes pass since that user's previous event (a gap of exactly 30 minutes stays in the same session). Return user_id and sessions. Sort by user_id.

${NOTE}`,
    starter: 'SELECT user_id\nFROM events\n',
    reference: `WITH g AS (
  SELECT user_id,
         CASE WHEN LAG(ts) OVER (PARTITION BY user_id ORDER BY ts) IS NULL
                OR ts - LAG(ts) OVER (PARTITION BY user_id ORDER BY ts) > INTERVAL 30 MINUTE
              THEN 1 ELSE 0 END AS new_session
  FROM events
)
SELECT user_id, CAST(SUM(new_session) AS INTEGER) AS sessions
FROM g
GROUP BY user_id
ORDER BY user_id`,
    ordered: true,
    tests: [
      {
        name: 'Sample data',
        hidden: false,
        setup: tsEvents([
          [1, '2026-01-01 10:00:00'], [1, '2026-01-01 10:20:00'], [1, '2026-01-01 11:30:00'],
          [2, '2026-01-01 09:00:00'],
        ]),
      },
      {
        name: 'Exactly 30 minutes apart',
        hidden: false,
        setup: tsEvents([[5, '2026-01-02 08:00:00'], [5, '2026-01-02 08:30:00'], [5, '2026-01-02 09:00:01']]),
      },
      {
        name: 'Unsorted input, several users',
        hidden: true,
        setup: tsEvents([
          [3, '2026-01-03 12:00:00'], [1, '2026-01-03 23:50:00'], [3, '2026-01-03 10:00:00'],
          [1, '2026-01-04 00:10:00'], [2, '2026-01-03 05:00:00'], [3, '2026-01-03 10:31:00'],
        ]),
      },
      {
        name: 'Duplicate timestamps',
        hidden: true,
        setup: tsEvents([[9, '2026-01-05 10:00:00'], [9, '2026-01-05 10:00:00'], [9, '2026-01-05 12:00:00']]),
      },
    ],
  },
];
