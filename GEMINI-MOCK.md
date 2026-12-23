# Interview Lab: Live Gemini mock setup

The downloadable project extends the Stage 1 React app with **Video mock**. The standalone HTML preview and this deployable app are different files. The preview still has scripted replies; the project calls Gemini when the API is configured. The existing Stage 1 coding practice is unchanged. Starter 50 and the Community review queue remain preview features, not part of this package.

The server's interviewer persona lives in `backend/interviewer.py`. It supplies one original scenario per track, answers clarification requests with known facts, and asks focused follow-ups based on the candidate's answer. The browser resends up to eight recent transcript messages per turn; the app does not store the transcript in Firestore. The avatar reads replies aloud using an available local browser voice. The camera is local, the microphone is off, and there is no recorded or uploaded audio or video. The 45-minute timer starts after the first question arrives. This version does not grade the mock.

## Before billing

1. Download and unzip `interview-lab-gemini-mock.zip`. The top-level folder is `interview-lab`. If you have already set up Stage 1 in GitHub, copy the changed source and workflow files into the existing repository **without replacing its `.git` directory**. Otherwise follow the bundled `SETUP.md` first, using your own GitHub account and Gmail-owned Firebase project.
2. Publish or update the site via **GitHub → Actions → Test and deploy site**. Without an API URL, **Video mock** will say it isn't configured. The rest of Stage 1 works as before and does not need billing. Sign into the site once on your tester account. In **Firebase → Authentication → Users**, find its User UID for the private pilot allowlist.
3. **Stop here until you approve billing.** Adding this code alone does not start Cloud Run or incur Vertex AI charges. The API deployment workflow is manual, not triggered by sending a pull request or pushing source.

## Keyless cloud setup — only after separate billing approval

1. In your **personal** Google Cloud project, go to **Billing → Budgets & alerts → Create budget**. Set a small pilot budget and email thresholds. Budget alerts notify; they do not stop charges. Use **APIs & Services → Library** to enable Cloud Run, Vertex AI, Artifact Registry, IAM Service Account Credentials, Security Token Service, and Identity Toolkit if not already enabled. Use the same project as Firebase and the default Firestore database.
2. In **Artifact Registry → Repositories → Create repository**, create a **Docker** repository, for example `interview-lab`, in the region where you will run Cloud Run. Keep only recent deployment images using a cleanup policy. In **Vertex AI → Model Garden**, choose a currently available generally available **Gemini Flash** model that supports structured output in your chosen Vertex location. Copy its exact model ID; the project does not hard-code a version.
3. In **IAM & Admin → Service Accounts → Create service account**, create two accounts. The **runtime** account needs project roles `roles/aiplatform.user`, `roles/datastore.user`, and `roles/firebaseauth.viewer` (the latter is for the Firebase token revocation check). Do **not** create a key. The **deployer** needs `roles/run.admin` in this personal project for initial service creation/public ingress and `roles/artifactregistry.writer` on the Docker repository. On the **runtime service account's Permissions tab**, grant the deployer **Service Account User** (`roles/iam.serviceAccountUser`) on that runtime account only.
4. In **IAM & Admin → Workload Identity Federation → Create pool**, create a dedicated GitHub pool and an **OpenID Connect** provider. Use issuer `https://token.actions.githubusercontent.com`, default audience, and the following attribute mapping:

   ```text
   google.subject = assertion.sub
   attribute.repository_id = assertion.repository_id
   ```

   Open `https://api.github.com/repos/OWNER/REPO` for your own public repository and read the repository `id` and `owner.id`. Limit the provider to the exact repository and its `main` branch with a condition like this (replace the placeholders):

   ```text
   assertion.repository_id == 'REPO_ID' && assertion.repository_owner_id == 'OWNER_ID' && assertion.ref == 'refs/heads/main' && assertion.workflow_ref == 'OWNER/REPO/.github/workflows/deploy-interviewer.yml@refs/heads/main'
   ```

   In the deployer service account's **Permissions → Grant access**, grant **Workload Identity User** (`roles/iam.workloadIdentityUser`) to `principalSet://iam.googleapis.com/projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/POOL_ID/attribute.repository_id/REPO_ID`. Use the **project number**, not the project ID, in this resource name. Copy the full provider resource name (`projects/.../locations/global/workloadIdentityPools/.../providers/...`). See the [Google Cloud deployment pipeline guide](https://cloud.google.com/iam/docs/workload-identity-federation-with-deployment-pipelines) for the official setup screen and binding alternatives. Never fall back to downloading a service-account key.
5. In **GitHub → repository → Settings → Environments**, create `live-mock`, restrict deployments to `main`, and enable required reviewer approval if available. Do not grant privileged workflow access to contributors. Put the following identifiers in **Settings → Secrets and variables → Actions → Variables** (or environment variables for `live-mock`):

   | Name | Value |
   |---|---|
   | `GCP_PROJECT_ID` | Your Firebase-connected Google Cloud project ID |
   | `GCP_RUN_REGION` | Your Cloud Run and Artifact Registry region |
   | `GCP_ARTIFACT_REPO` | Your Docker repository name |
   | `GCP_MOCK_RUNTIME_SA` | The runtime service account email |
   | `GCP_DEPLOYER_SA` | The deployer service account email |
   | `GCP_WIF_PROVIDER` | The full provider resource name from step 4 |
   | `GEMINI_MODEL` | The exact ID copied from Model Garden |
   | `GEMINI_LOCATION` | The Vertex location for that model; defaults to `global` |
   | `PAGES_ORIGIN` | For example `https://YOUR-GITHUB-USER.github.io`; no repo path or trailing slash |

   In **Secrets and variables → Actions → Secrets** add `MOCK_PILOT_UIDS` with your tester's Firebase UID (multiple UIDs are separated by `|`). The pilot workflow refuses to deploy without this allowlist. Store no Gemini API key or service-account key.
6. In **GitHub → Actions → Deploy Gemini interviewer → Run workflow**, select `main`. The workflow publishes a container image and deploys `interview-mock`. Cloud Run's HTTP ingress is public so the static site can reach it; the API validates the Firebase ID token and allowlist **before** calling Gemini. If policy disallows public ingress, stop and review the approved authentication architecture; do not work around the policy.
7. Copy the Cloud Run API origin from the workflow summary. Add it as the repository **Actions variable** `INTERVIEW_API_URL` (HTTPS origin only, no `/v1/...` path). Run **Test and deploy site** again so the static build picks up the new variable.
8. Sign into the deployed app as the pilot tester. Go to **Video mock → Start mock**, ask for a definition using **Ask a clarification**, and submit an approach using **Send answer**. Confirm the follow-up refers to your answer, an unapproved account cannot use the API, and **End mock** turns off the camera. Test a request for hints: Gemini should decline, but the persona is an instruction, not a guaranteed filter.

## Pilot limits and privacy

- The workflow defaults to 20 AI calls per tester and 100 total per UTC day, one model request per reserved turn with no retry, capped request size and model output, and at most two Cloud Run instances per revision. These guard model usage; they are not a hard dollar cap on all GCP services. Failed or aborted model calls may use a turn.
- Keep Firestore rules in production mode. The client has no permission to read or write `interview_quota`. The server records daily counts keyed by user ID, not answers. Before a public launch, configure Firestore TTL on the `expireAt` field of `interview_quota` if you want automatic expiry, account for TTL deletion charges, and review Vertex data-processing and logging settings.
- Removing `INTERVIEW_API_URL` and rebuilding disables the UI, **not** the Cloud Run endpoint. To stop model calls, an authorized project owner can disable the service or revoke its Vertex runtime permission. Do not remove the pilot allowlist or raise limits without a separate review.

Verification: the packaged Python tests cover the persona context, turn shape, reply validation, and quota logic without calling any external service. GitHub Pages CI runs Python tests, TypeScript checking, frontend unit tests, and the build. The first pilot deployment still requires a live end-to-end smoke test.
