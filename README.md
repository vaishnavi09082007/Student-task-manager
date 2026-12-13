# Student Task Manager

A per-user task manager with username/password authentication, built on React, Vite, and AWS Blocks.

## Getting Started

```bash
npm install          # install dependencies (first time only)
npm run dev          # start local dev server — no AWS account needed
npm run test:e2e     # run API tests (starts a dev server automatically if needed)
```

Open **http://localhost:3000** after `npm run dev`.

## Project Structure

| Path | Purpose |
|------|---------|
| `aws-blocks/index.ts` | Backend: auth, data model, API |
| `src/App.tsx` | Root React component — auth state, routing between auth/task views |
| `src/components/AuthForm.tsx` | Sign-in / sign-up form |
| `src/components/TaskManager.tsx` | Task list with create, toggle, edit, delete |
| `src/components/TaskItem.tsx` | Single task row with inline edit |
| `test/e2e.test.ts` | End-to-end tests: auth, CRUD, user isolation |
| `index.html` | HTML shell |

## Stack

| Concern | Technology |
|---------|-----------|
| Frontend | React 18 + TypeScript |
| Build | Vite 6 |
| Auth | AWS Blocks `AuthBasic` — username/password, JWT sessions |
| Storage | AWS Blocks `KVStore` — one entry per user (`tasks:{userId}`) |
| Testing | Node.js built-in test runner (`node:test`) |
| Local mocks | `.bb-data/` — persists across dev server restarts |

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Local dev server with mock storage (no AWS needed) |
| `npm run test:e2e` | Run end-to-end tests |
| `npm run typecheck` | TypeScript type checking |
| `npm run build` | Production build (`tsc` + Vite) |
| `npm run sandbox` | Deploy backend to AWS, serve frontend locally |
| `npm run deploy` | Full production deploy to AWS |
| `npm run sandbox:destroy` | Tear down sandbox AWS resources |

## Data Model

Tasks are stored as a JSON array in KVStore under the key `tasks:{userId}`.
Each task has:

```ts
interface Task {
  id: string;        // unique ID (timestamp + random suffix)
  title: string;
  completed: boolean;
  createdAt: string; // ISO 8601
  userId: string;    // owner — matches the signed-in username
}
```

Every API method calls `auth.requireAuth(context)` first, so users can only read and write their own tasks.

## Local Data

The local mock persists user accounts and task data to `.bb-data/` across dev server restarts.
`.bb-data/` is gitignored — it is never committed.

To reset all local data and start clean:

```bash
Remove-Item -Recurse -Force .bb-data   # PowerShell
# or
rm -rf .bb-data                        # bash / macOS / Linux
```

## For Agents

Full Building Block documentation: `node_modules/@aws-blocks/blocks/README.md`

**Do not use local files or in-memory storage** — use Building Blocks for all data persistence.

Start in `aws-blocks/index.ts` (backend) and `src/` (frontend). Test via `npm run test:e2e`.
