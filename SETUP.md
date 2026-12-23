# Interview Lab: set up with your personal accounts

Do this on your personal computer. Use a browser profile signed into **your personal GitHub account** (verify your Gmail address there if needed) and **your Gmail account** for Firebase and Google Cloud. You do not need a work account or a cloud workstation. **Leave billing off.** Nothing has been deployed for you.

## 1. Publish the public practice site

1. Download and extract the stage 1 ZIP. Use only the extracted `interview-lab` folder.
2. To publish without using a terminal, install [GitHub Desktop](https://desktop.github.com/) on Windows or macOS and sign in to your personal GitHub account. In Desktop, choose **File → Add Local Repository**, select the extracted `interview-lab` folder, and choose **create a repository** when told it is not a repository. Check that the resulting repository path is the extracted folder itself (the folder that contains `package.json`), not another `interview-lab` folder inside it. Confirm that `.github/workflows/deploy-pages.yml` is included in Changes before committing. If offered, skip auto-generating a README or other initial files.
3. Commit the files and choose **Publish repository**. Select your **personal account** as owner, name it `interview-lab`, and clear **Keep this code private**. Use the GitHub-provided no-reply commit email if you don't want your Gmail address in the public commit history. Confirm the default branch is `main`.
4. On GitHub.com, open the repository → **Settings → Pages**. Under **Build and deployment → Source**, select **GitHub Actions**. Then open **Actions → Test and deploy site → Run workflow**, choose `main`, and run it. If an earlier run failed before you selected the Pages source, use the new run.
5. Once the run is green, open the site link from **Settings → Pages**. It should look like `https://YOUR-GITHUB-USERNAME.github.io/interview-lab/`. Verify that a SQL exercise and a Python exercise run without signing in. Publishing this part requires no Firebase setup.

Using a terminal instead? On GitHub.com create an empty **public** repository under your personal account, with no generated files. Then enter the extracted folder on your computer and run the following using your own details. Authenticate as your personal account when Git prompts you; don't paste a token into a command or a file.

```bash
git init -b main
git config user.name "YOUR GITHUB DISPLAY NAME"
git config user.email "YOUR GITHUB NO-REPLY EMAIL"
git add --all
git status --short
git commit -m "Add Interview Lab stage 1"
git remote add origin https://github.com/YOUR-GITHUB-USERNAME/interview-lab.git
git push -u origin main
```

Before committing, verify `.github/workflows/deploy-pages.yml` is staged and no credentials are staged. Then follow steps 4–5 above. GitHub Actions supplies Node.js; no local Node install is required for this route either.

## 2. Optionally enable sign-in and private progress

1. Open the [Firebase console](https://console.firebase.google.com/) in your Gmail profile. Confirm the account shown in the top-right corner is your Gmail account. Create a **new Firebase project** or attach a **personal** Google Cloud project you own. Leave Analytics off and keep **Spark (no-cost)**. Don't use or transfer a work project.
2. In **Build → Authentication → Get started → Sign-in method**, choose **Email/Password** and enable its first toggle, then enable **Email link (passwordless sign-in)**. Select **Save**. Under **Authentication → Settings → Authorized domains → Add domain**, add `YOUR-GITHUB-USERNAME.github.io` with no protocol or path. `localhost` is not automatically authorized on new projects; add it only to a project used for local testing if needed.
3. In **Build → Firestore Database → Create database**, choose **Standard** if asked, keep the default database ID, choose a location, and start in **production mode**. On the **Rules** tab, paste the contents of `firestore.rules` from the extracted folder and click **Publish**. Do not use test mode or make the database public. The rules allow a signed-in user to access only their own documents.
4. In **Project settings → General → Your apps**, choose the **web (`</>`)** option. Register the app as `interview-lab`; **do not** enable Firebase Hosting. Copy the `apiKey`, `authDomain`, `projectId` and `appId` values from the web config.
5. Back in your GitHub repo, open **Settings → Secrets and variables → Actions → Variables → New repository variable**. Add the four values:

   | Variable | Firebase config field |
   |---|---|
   | `FIREBASE_API_KEY` | `apiKey` |
   | `FIREBASE_AUTH_DOMAIN` | `authDomain` |
   | `FIREBASE_PROJECT_ID` | `projectId` |
   | `FIREBASE_APP_ID` | `appId` |

   These are web configuration identifiers that the browser needs. Do not upload service-account keys, passwords, auth tokens or billing details.
6. In **Actions → Test and deploy site**, run the workflow again on `main` so it picks up the new variables. Once deployed, sign in with Gmail, open the link in the same browser, submit a passing answer, and check that it appears in **Progress** after a reload. Before inviting others, also test that signing in with a second account does not show the first account's progress.

**Free pilot limit:** Firebase documents [five email-link sign-in emails per day per Spark project](https://firebase.google.com/docs/auth/limits). Guest practice remains available when you hit this limit. Keep Spark for now; don't enable Blaze, Cloud Run, or Vertex AI without a separate billing decision.

Public docs: [GitHub Pages Actions setup](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) · [Firebase email-link sign-in](https://firebase.google.com/docs/auth/web/email-link-auth) · [Firestore security rules](https://firebase.google.com/docs/firestore/security/get-started).
