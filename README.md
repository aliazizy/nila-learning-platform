# Nila: governed GCSE learning workflows

A React/TypeScript and Node/Express learning-platform prototype combining learner profiles, educator-owned resources, spaced-repetition flashcards, assessments, source-reviewed tutoring and classroom workflows.

The portfolio focus is **how authority and evidence are handled**: which learner a person can access, which content can be retrieved, who can publish resources, and what an assessment reveals before submission.

## Screenshots

### Learner dashboard

![Seeded learner dashboard with study modes, practice resources and illustrative mastery](docs/images/learner-dashboard.jpg)

### Assessment review

![Completed sample assessment showing the submitted answer and review feedback](docs/images/assessment-review.jpg)

### Educator console

![Educator workspace showing an owned module and scoped learner access](docs/images/educator-console.jpg)

All accounts, progress values and results shown are demonstration fixtures. Screenshots were captured from the local application without live AI credentials.

## Quick start: disposable demonstration

Use Node.js **22.12+**, preferably Node.js 24, with npm. Run commands from the repository root.

```bash
npm ci
npm run build
npm run demo:preview
```

Open `http://127.0.0.1:8317`. The preview binds to loopback, starts without Gemini or Mistral credentials, and keeps generated JSON records in a temporary directory. Press **Ctrl+C** to stop and remove that temporary data. A free port can be selected with `PORT`.

No `.env` or API key is required for the demonstrated workflows. Offline tutoring does not provide the same capabilities as a live model: missing evidence or unavailable providers should produce a bounded fallback rather than a verified answer.

### Fictional demo accounts

Choose **Log In** and use the shared seeded password `NilaMaster2026!`:

| Role | Seeded login |
| --- | --- |
| Pupil | `alex.pupil@nila-tutor.co.uk` |
| Parent/guardian | `sarah.parent@nila-tutor.co.uk` |
| Educator | `eleanor.educator@nila-tutor.co.uk` |
| Administrator | `admin@nila-tutor.co.uk` |

These are in-code test identities, not accounts to use for real people. The demo also includes an under-age learner fixture for consent-boundary tests. Do not deploy publicly with seeded credentials.

## A five-minute walkthrough

1. Sign in as the pupil and inspect **Biology Brain**. The sidebar shows illustrative progress and study navigation.
2. Select **Start Assessment**, answer the sample question and submit. Review the score and the answer breakdown. The seed assessment is intentionally short; it is not an exam-board paper.
3. Try **Launch Flashcards** to inspect the review interaction. Ratings feed the spaced-repetition scheduling logic.
4. Sign out. A protected learner route should show an unauthorized screen rather than disclose the dashboard.
5. Sign in as the educator. Inspect owned modules, scoped learner access, resource status and the classroom workspace.
6. Use the administrator account to inspect knowledge-source review and governance workflows. An empty approved knowledge library is expected in a fresh preview; no private uploaded sources are shipped.

The standard application includes account creation and provider settings. For portfolio review, use the seeded accounts and keep provider credentials empty.

## What is implemented

| Capability | Implementation and limits |
| --- | --- |
| Learner isolation | Separate account and learner identifiers, guardian relationships, educator assignments and permission checks. Demonstration authorization controls, not an independent security certification. |
| Educator resources | Module lifecycle, ownership, sharing links, invitations and educator suspension controls. |
| Flashcards | SM-2-style scheduling, ratings, review sessions and persisted progress. |
| Assessments | Eight question formats, practice versus exam behavior, server-side timers, answer withholding and review records. |
| Trusted knowledge | Source metadata, rights/review status, PDF text ingestion, passage classification, approval-only retrieval and retrieval audits. |
| Grounding | Citation identifiers are validated against retrieved passages. This checks reference membership; it does not prove every model claim is entailed by the cited text. |
| Classroom | Structured lesson sessions, step progression, stale-answer checks, mastery fields and educator controls. |
| Governance | Usage records, estimated costs, budgets and safeguarding-event records. These are prototype controls, not provider billing reconciliation. |
| Provider integration | Server-side Gemini and Mistral calls and an Ollama adapter. Availability, model identifiers and live output quality require separate validation. |

Retrieval is **weighted lexical matching with topic, scope, authority and content-type rules**. It is not an embeddings/vector database implementation. Nila is not implemented with LangGraph, FastAPI or PostgreSQL.

## Architecture

```mermaid
flowchart TD
    Browser[React learner and staff interfaces] --> API[Express API]
    API --> Auth[Session authentication and role/relationship checks]
    Auth --> Study[Study and assessment services]
    Auth --> Knowledge[Knowledge lifecycle and approved retrieval]
    Auth --> Classroom[Classroom state and controls]
    Knowledge --> Evidence[Scoped passages and citation identifiers]
    Evidence --> Models[Optional server-side model adapters]
    Models --> Validation[Output and citation validation]
    Validation --> Drafts[Reviewable content and bounded feedback]
    Study --> Files[Local JSON snapshots]
    Knowledge --> Files
    Classroom --> Files
    API --> Governance[Governance and usage records]
    Governance --> Files
```

### Storage and state

- Accounts, sessions, guardian relationships and several resource records are held in process memory and seeded at startup.
- Study resources, reviews and assessments use a JSON snapshot. Knowledge, classroom and governance modules also have JSON persistence.
- Atomic file replacement is used in several stores. This is not a transactional multi-process database or a distributed deployment design.
- The disposable preview keeps generated snapshots outside the release folder. Normal development/start commands use the working directory and can retain snapshots between runs.
- Browser session state is separate from server state. Restarting the server may require signing in again; persistence is not uniform across all subsystems.

### Engineering decisions

- Authorization depends on relationships and resource ownership, not only the selected screen or role name.
- Draft, approved and expired knowledge have different retrieval eligibility. A model does not grant itself source approval.
- Learner context versions help reject stale profile-switch operations.
- Session snapshots, replay checks and idempotency protect selected study operations against retries and stale submissions.
- Model calls are separated from deterministic scoring, persistence and access checks. Prompt instructions do not replace permission enforcement.

## Development

```bash
npm ci
npm run dev
```

The normal development server defaults to port 3000. To retain local settings, copy `.env.example` to `.env` and choose a port. `npm start` serves the built frontend and API; `npm run preview` serves only Vite's static frontend and is not the complete application.

| Setting | Purpose |
| --- | --- |
| `PORT` | Express server port; defaults to 3000 in normal mode and 8317 in disposable preview. |
| `HOST` | Bind address; the release candidate defaults to `127.0.0.1`. |
| `GEMINI_API_KEY` | Optional server-side Gemini credential; empty for offline review. |
| `MISTRAL_API_KEY` | Optional server-side Mistral credential; empty for offline review. |
| `OLLAMA_BASE_URL` | Optional local Ollama service address. No model server is bundled. |
| `ALLOW_DEV_MOCK_AUTH` | Development-only mock Google-token option. Keep false for the portfolio preview. |
| `EXPOSE_DEV_INVITATION_TOKENS` | Development invitation-token exposure. Keep false. |
| `GOOGLE_CLIENT_ID` | Audience configuration used by the Google token verification path. A complete production identity setup is not provided. |

Additional store-path and audit settings exist in individual backend modules. Inspect the code before configuring a deployment. Provider keys must stay server-side and must not receive a `VITE_` prefix.

## Verification

```bash
npm run typecheck
npm test
npm run build
```

During release preparation, all **11 existing test scripts passed**, including local HTTP tests. They cover authentication, public routing, learner profiles, HTTP integrity, modules and links, educator management, flashcards/quizzes, pupil layout, trusted knowledge, classroom state and governance. Some scripts group many assertions into scenarios; this README does not equate their log headings with independent test cases.

The suite uses fixtures and local servers; no live model calls or paid provider verification were performed. Type checking and the production build passed. A GitHub Actions workflow runs the checks on Node.js 22 and 24. See the repository Actions tab for its current status.

Browser checks verified pupil sign-in, dashboard display, a completed practice assessment, sign-out access denial and educator sign-in. This is not full browser coverage of all settings, content-ingestion or classroom paths.

The build reports a JavaScript chunk above 500 kB. Lazy loading large staff workspaces and splitting shared assets are possible improvements.

## Source map

```text
server.ts                 Express host and model-enabled tutor endpoints
src/App.tsx               Role-aware interface routing
src/context/              Client authentication context
src/components/           Learner, parent, educator, administrator and public UI
src/server/auth/          Passwords, sessions, relationships and authorization
src/server/study/         Flashcards, quizzes, generation and snapshot storage
src/server/knowledge/     Source governance, PDF ingestion and lexical retrieval
src/server/classroom/     Classroom records and role-scoped routes
src/server/governance/    Usage, budget and event records
src/server/modules/       Module lifecycle and sharing
src/server/educators/     Educator lifecycle and resource ownership
src/types/                API and domain types
src/data/                 Sample curricula, exercises and illustrative learner data
test/                     Existing regression scripts
scripts/portfolio-preview.mjs  Disposable local preview
```

## Limits and release notes

- This is an engineering demonstration. It has not been independently audited for security, accessibility, child safety or legal compliance.
- Public deployment requires replacing seeded accounts, reviewing authentication, rate limiting all relevant endpoints, controlling provider spend, and introducing durable, appropriately secured storage and operational monitoring.
- Model fallback and citation checks reduce some failure modes; they do not eliminate incorrect explanations, marking errors or prompt injection.
- Grade estimates, testimonials and progress values are illustrative, not evidence of measured educational benefit. The release copy labels them accordingly and removes unsupported certification, registered-controller and operational-contact claims.
- The original saved study, knowledge, classroom and governance stores, configuration, deployment workflow, generated reports and Git history are excluded. The original project remains unchanged.
- The original local video file is excluded pending redistribution review. Some external video links remain; availability, tracking behavior and suitability need separate review before use with real pupils.
- The fresh preview ships no private uploaded sources. Course names are descriptive references; Nila is not endorsed by AQA, Edexcel or OCR. Review rights to all curriculum text and assets before public redistribution.

## Ownership and license

The author confirmed ownership of the code and included learning content and authorized publication under the [MIT License](LICENSE). This release uses a fresh repository and excludes the original saved records and Git history. Dependency licenses continue to apply independently.

## Project scope and limitations

**MIT-licensed portfolio demonstration.** Use fictional demonstration accounts only. This is not a live school, safeguarding service or independently certified product. Curriculum labels and sample grades do not establish accreditation, complete syllabus coverage or measured learning outcomes. The author has confirmed ownership and authorized this public release.
