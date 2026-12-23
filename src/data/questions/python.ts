import type { Question } from '../types';

const PD = 'import pandas as pd';

export const PYTHON_QUESTIONS: Question[] = [
  // ---------------- easy ----------------
  {
    id: 'py-e1',
    area: 'python',
    difficulty: 'easy',
    concept: 'Lists and sets',
    tags: [],
    title: 'Second largest distinct value',
    prompt: `Write second_largest(nums) that returns the second largest distinct value in a list of integers, or None if there isn't one.`,
    fn: 'second_largest',
    starter: 'def second_largest(nums):\n    pass\n',
    reference: `def second_largest(nums):
    s = sorted(set(nums), reverse=True)
    return s[1] if len(s) > 1 else None
`,
    tests: [
      { name: 'Sample', hidden: false, input: '([3, 1, 4, 1, 5],)' },
      { name: 'All equal', hidden: false, input: '([7, 7],)' },
      { name: 'Empty list', hidden: true, input: '([],)' },
      { name: 'Negatives with duplicates', hidden: true, input: '([-2, -5, -2, -1],)' },
      { name: 'Repeated maximum', hidden: true, input: '([2, 9, 9, 3],)' },
    ],
  },
  {
    id: 'py-e2',
    area: 'python',
    difficulty: 'easy',
    concept: 'Strings and counting',
    tags: [],
    title: 'Top k words',
    prompt: `Write top_words(text, k) that returns the k most frequent words, most frequent first. Words are runs of letters a-z, compared in lowercase. Break ties alphabetically. Return fewer than k words if there aren't enough.`,
    fn: 'top_words',
    starter: 'def top_words(text, k):\n    pass\n',
    reference: `import re
from collections import Counter

def top_words(text, k):
    words = re.findall(r"[a-z]+", text.lower())
    ranked = sorted(Counter(words).items(), key=lambda kv: (-kv[1], kv[0]))
    return [w for w, _ in ranked[:k]]
`,
    tests: [
      { name: 'Sample', hidden: false, input: "('the cat and the hat', 2)" },
      { name: 'Punctuation and case', hidden: false, input: "('Data, data! DATA? science.', 3)" },
      { name: 'Empty text', hidden: true, input: "('', 3)" },
      { name: 'Tie broken alphabetically', hidden: true, input: "('b a c b a', 1)" },
      { name: 'Numbers are not words', hidden: true, input: "('x1 x2 y 42 y', 2)" },
    ],
  },
  {
    id: 'py-e3',
    area: 'python',
    difficulty: 'easy',
    concept: 'Dictionaries',
    tags: [],
    title: 'Totals by key',
    prompt: `Write totals_by_key(rows) where rows is a list of (key, amount) pairs. Return a dict mapping each key to the sum of its amounts.`,
    fn: 'totals_by_key',
    starter: 'def totals_by_key(rows):\n    pass\n',
    reference: `def totals_by_key(rows):
    out = {}
    for key, amount in rows:
        out[key] = out.get(key, 0) + amount
    return out
`,
    tests: [
      { name: 'Sample', hidden: false, input: "([('a', 2), ('b', 3), ('a', 5)],)" },
      { name: 'Single key', hidden: false, input: "([('x', 1), ('x', 1), ('x', 1)],)" },
      { name: 'Empty', hidden: true, input: '([],)' },
      { name: 'Floats', hidden: true, input: "([('x', 0.1), ('x', 0.2), ('y', -1.5)],)" },
    ],
  },

  // ---------------- medium ----------------
  {
    id: 'py-m1',
    area: 'python',
    difficulty: 'medium',
    concept: 'pandas groupby',
    tags: [],
    title: 'Conversion rate by channel',
    prompt: `Write conversion_by_channel(df). df has one row per user with columns user_id, channel and converted (bool).

Return a DataFrame with columns channel, users, conversion_rate (rounded to 3 decimals), sorted by conversion_rate descending then channel ascending, with a fresh 0..n-1 index. pandas is available as pd.`,
    fn: 'conversion_by_channel',
    packages: ['pandas'],
    pySetup: PD,
    starter: 'def conversion_by_channel(df):\n    pass\n',
    reference: `def conversion_by_channel(df):
    g = df.groupby('channel').agg(users=('user_id', 'nunique'), conversion_rate=('converted', 'mean')).reset_index()
    g['conversion_rate'] = g['conversion_rate'].round(3)
    return g.sort_values(['conversion_rate', 'channel'], ascending=[False, True]).reset_index(drop=True)
`,
    tests: [
      {
        name: 'Sample',
        hidden: false,
        input: "(pd.DataFrame({'user_id': [1, 2, 3, 4, 5], 'channel': ['ads', 'ads', 'seo', 'seo', 'seo'], 'converted': [True, False, True, True, False]}),)",
      },
      {
        name: 'Single channel',
        hidden: false,
        input: "(pd.DataFrame({'user_id': [1, 2], 'channel': ['email', 'email'], 'converted': [False, True]}),)",
      },
      {
        name: 'Tie broken by channel name',
        hidden: true,
        input: "(pd.DataFrame({'user_id': [1, 2, 3, 4], 'channel': ['z', 'z', 'a', 'a'], 'converted': [True, False, False, True]}),)",
      },
      {
        name: 'Nobody converted',
        hidden: true,
        input: "(pd.DataFrame({'user_id': [1, 2, 3], 'channel': ['ads', 'seo', 'ads'], 'converted': [False, False, False]}),)",
      },
    ],
  },
  {
    id: 'py-m2',
    area: 'python',
    difficulty: 'medium',
    concept: 'Sorting and intervals',
    tags: [],
    title: 'Merge overlapping intervals',
    prompt: `Write merge_intervals(intervals) where intervals is a list of [start, end] pairs (start <= end). Merge overlapping or touching intervals and return them as a list of [start, end] lists sorted by start.`,
    fn: 'merge_intervals',
    starter: 'def merge_intervals(intervals):\n    pass\n',
    reference: `def merge_intervals(intervals):
    out = []
    for s, e in sorted(intervals):
        if out and s <= out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out
`,
    tests: [
      { name: 'Sample', hidden: false, input: '([[1, 3], [2, 6], [8, 10], [15, 18]],)' },
      { name: 'Touching intervals', hidden: false, input: '([[1, 4], [4, 5]],)' },
      { name: 'Empty', hidden: true, input: '([],)' },
      { name: 'Unsorted and nested', hidden: true, input: '([[5, 6], [1, 10], [2, 3]],)' },
      { name: 'Single interval', hidden: true, input: '([[1, 2]],)' },
    ],
  },
  {
    id: 'py-m3',
    area: 'python',
    difficulty: 'medium',
    concept: 'Descriptive statistics',
    tags: ['stats'],
    title: 'Z-score outliers',
    prompt: `Write outliers(values, threshold) that returns the indices (ascending) of values whose absolute z-score is greater than threshold. Use the population standard deviation. If there are fewer than 2 values or the standard deviation is 0, return [].`,
    fn: 'outliers',
    starter: 'def outliers(values, threshold):\n    pass\n',
    reference: `import statistics

def outliers(values, threshold):
    if len(values) < 2:
        return []
    mean = statistics.fmean(values)
    sd = statistics.pstdev(values)
    if sd == 0:
        return []
    return [i for i, v in enumerate(values) if abs(v - mean) / sd > threshold]
`,
    tests: [
      { name: 'Sample', hidden: false, input: '([10, 12, 11, 13, 50], 1.5)' },
      { name: 'No variance', hidden: false, input: '([1, 1, 1], 2.0)' },
      { name: 'Empty', hidden: true, input: '([], 1.0)' },
      { name: 'Symmetric outliers', hidden: true, input: '([0, 0, 0, 0, 100, -100], 1.0)' },
      { name: 'Single value', hidden: true, input: '([5], 3.0)' },
    ],
  },

  // ---------------- hard ----------------
  {
    id: 'py-h1',
    area: 'python',
    difficulty: 'hard',
    concept: 'Time series in pandas',
    tags: [],
    title: 'Rolling 7-day active users (pandas)',
    prompt: `Write rolling_active(events). events has columns user_id and event_date ('YYYY-MM-DD' strings).

For every calendar day from the earliest to the latest event_date (inclusive, including days with no events), count distinct users with an event in the 7 days ending that day. Return a DataFrame with columns day ('YYYY-MM-DD' string) and active_users, sorted by day, with a fresh index. pandas is available as pd.`,
    fn: 'rolling_active',
    packages: ['pandas'],
    pySetup: PD,
    starter: 'def rolling_active(events):\n    pass\n',
    reference: `def rolling_active(events):
    df = events.copy()
    df['event_date'] = pd.to_datetime(df['event_date'])
    days = pd.date_range(df['event_date'].min(), df['event_date'].max(), freq='D')
    rows = []
    for d in days:
        mask = (df['event_date'] > d - pd.Timedelta(days=7)) & (df['event_date'] <= d)
        rows.append((d.strftime('%Y-%m-%d'), int(df.loc[mask, 'user_id'].nunique())))
    return pd.DataFrame(rows, columns=['day', 'active_users'])
`,
    tests: [
      {
        name: 'Sample',
        hidden: false,
        input: "(pd.DataFrame({'user_id': [1, 2, 1, 3], 'event_date': ['2026-01-01', '2026-01-01', '2026-01-03', '2026-01-09']}),)",
      },
      {
        name: 'Single day',
        hidden: false,
        input: "(pd.DataFrame({'user_id': [4, 4], 'event_date': ['2026-02-02', '2026-02-02']}),)",
      },
      {
        name: 'Unsorted input',
        hidden: true,
        input: "(pd.DataFrame({'user_id': [3, 1, 2, 1], 'event_date': ['2026-03-10', '2026-03-01', '2026-03-07', '2026-03-08']}),)",
      },
      {
        name: 'Window edge',
        hidden: true,
        input: "(pd.DataFrame({'user_id': [1, 2], 'event_date': ['2026-04-01', '2026-04-08']}),)",
      },
    ],
  },
  {
    id: 'py-h2',
    area: 'python',
    difficulty: 'hard',
    concept: 'Hypothesis testing',
    tags: ['stats'],
    title: 'Two-proportion z-test',
    prompt: `Write ab_test(conv_a, n_a, conv_b, n_b) for an A/B test with conversions and sample sizes for groups A and B.

Use a pooled two-proportion z-test. Return a dict with:
- 'lift': (p_b - p_a) / p_a, rounded to 4 decimals
- 'z': the z statistic, rounded to 3 decimals
- 'p_value': two-sided p-value, rounded to 4 decimals

Only the standard library is needed (hint: math.erf).`,
    fn: 'ab_test',
    starter: 'import math\n\ndef ab_test(conv_a, n_a, conv_b, n_b):\n    pass\n',
    reference: `import math

def ab_test(conv_a, n_a, conv_b, n_b):
    p_a = conv_a / n_a
    p_b = conv_b / n_b
    p = (conv_a + conv_b) / (n_a + n_b)
    se = math.sqrt(p * (1 - p) * (1 / n_a + 1 / n_b))
    z = (p_b - p_a) / se
    cdf = 0.5 * (1 + math.erf(abs(z) / math.sqrt(2)))
    return {'lift': round((p_b - p_a) / p_a, 4), 'z': round(z, 3), 'p_value': round(2 * (1 - cdf), 4)}
`,
    tests: [
      { name: 'Sample', hidden: false, input: '(100, 1000, 120, 1000)' },
      { name: 'No difference', hidden: false, input: '(50, 500, 50, 500)' },
      { name: 'Unequal sample sizes', hidden: true, input: '(30, 400, 45, 410)' },
      { name: 'Large samples', hidden: true, input: '(200, 5000, 260, 5000)' },
      { name: 'B worse than A', hidden: true, input: '(90, 600, 60, 600)' },
    ],
  },
  {
    id: 'py-h3',
    area: 'python',
    difficulty: 'hard',
    concept: 'Sliding windows',
    tags: ['abuse'],
    title: 'Burst detection',
    prompt: `Write burst_accounts(events, window_seconds, threshold). events is a list of (account_id, ts) pairs with ts in seconds, in any order.

An account is bursting if it has at least threshold events whose timestamps all fall within a span shorter than window_seconds (last - first < window_seconds). Return the bursting account ids sorted ascending. Aim for O(n log n).`,
    fn: 'burst_accounts',
    starter: 'def burst_accounts(events, window_seconds, threshold):\n    pass\n',
    reference: `from collections import defaultdict

def burst_accounts(events, window_seconds, threshold):
    by_account = defaultdict(list)
    for account, ts in events:
        by_account[account].append(ts)
    out = []
    for account, times in by_account.items():
        times.sort()
        i = 0
        for j in range(len(times)):
            while times[j] - times[i] >= window_seconds:
                i += 1
            if j - i + 1 >= threshold:
                out.append(account)
                break
    return sorted(out)
`,
    tests: [
      { name: 'Sample', hidden: false, input: "([('a', 0), ('a', 10), ('a', 20), ('b', 0), ('b', 100)], 30, 3)" },
      { name: 'Span equal to window is not a burst', hidden: false, input: "([('x', 0), ('x', 30), ('x', 60)], 30, 2)" },
      { name: 'Unsorted timestamps', hidden: true, input: "([('m', 50), ('m', 5), ('m', 48), ('n', 1), ('m', 49)], 5, 3)" },
      { name: 'Threshold of one', hidden: true, input: "([('q', 1), ('p', 2)], 10, 1)" },
      { name: 'No events', hidden: true, input: '([], 10, 2)' },
    ],
  },
];
