# Interview Lab

An independent practice app for entry-level data and analytics interviews. Not affiliated with Google. The exercises are original practice questions, not real Google interview questions.

## Stage 1

Practice SQL and Python in the browser across six tracks. **Run** checks the visible tests; **Submit** includes the hidden tests. All fixtures and reference answers are public in the source, including the tests hidden in the interface. Only run code you wrote or trust. Guest practice needs no account; optional email-link sign-in stores your progress in your personal Firebase project.

The Topics page lists practice skills, not an official hiring rubric. This package also adds a separately configured live Gemini video mock. The general AI tutor, published Community questions, and retests are not part of it.

## Run or publish

- **Personal GitHub Pages and Firebase:** Follow [SETUP.md](SETUP.md). No corporate access, project credentials or billing needed for this stage. GitHub Actions can build the app without Node.js on your computer.
- **Optional local preview:** Install Node.js 22 and run `npm install`, `npm run typecheck`, `npm test`, then `npm run dev`. Open the URL printed by Vite. The app works in guest mode without Firebase settings. An optional local Firebase config can be copied from `.env.example` to `.env.local`.

The optional live mock is configured separately. See [GEMINI-MOCK.md](GEMINI-MOCK.md). Do not enable billing just to try Stage 1 practice.

The public site, repository and question bank are separate from accounts and practice data. Keep Firestore rules enabled and never commit service-account files, personal access tokens or application-default credentials.

## Free starter references

- [DuckDB SQL introduction](https://duckdb.org/docs/stable/sql/introduction) — SQL syntax and functions.
- [Python tutorial](https://docs.python.org/3/tutorial/) — lists, dictionaries, control flow and functions.
- [pandas getting-started tutorials](https://pandas.pydata.org/docs/getting_started/intro_tutorials/) — tabular data, summaries and time series.
