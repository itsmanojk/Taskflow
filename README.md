# TaskFlow — Team Task Manager

A full-stack team task management app with role-based access control, Kanban boards, and real-time dashboards.

## Features

- **Authentication** — JWT-based signup/login, role selection (Admin/Member)
- **Projects** — Create, manage, and archive projects with custom colors
- **Team Management** — Add/remove members, assign project roles
- **Tasks** — Create tasks with priority, status, assignee, due date
- **Kanban Board** — Drag-free column view with quick status updates
- **List View** — Sortable table with full task details
- **Dashboard** — Live stats: total tasks, in-progress, overdue, by project
- **Comments** — Per-task comment threads
- **Role-Based Access**:
  - **Global Admin** — Full access to all projects, tasks, and user list
  - **Project Admin** — Manage members, tasks within their project
  - **Member** — Create/edit own tasks, update assigned task status

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router v6, Vite, Lucide icons |
| Backend | Node.js, Express 4 |
| Database | SQLite via sql.js (zero native dependencies) |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Deployment | Railway (single-service monorepo) |

---

## Local Development

### Prerequisites
- Node.js 18+
- npm

### Setup

```bash
# Clone/unzip project
cd taskflow

# Install backend dependencies
npm install --prefix backend

# Install frontend dependencies
npm install --prefix frontend
```

### Run (two terminals)

**Terminal 1 — Backend:**
```bash
cd backend
node server.js
# Server at http://localhost:5000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
# Dev server at http://localhost:5173  (proxies /api → :5000)
```

Open `http://localhost:5173`

### Environment Variables (optional)

Copy `.env.example` to `backend/.env`:

```env
PORT=5000
JWT_SECRET=your-super-secret-key
DB_PATH=./taskflow.db
```

---

## Deploy to Railway

### Step 1 — Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
gh repo create taskflow --public --push
# OR: create repo on github.com, then git remote add origin ... && git push
```

### Step 2 — Create Railway Project

1. Go to [railway.app](https://railway.app) → **New Project**
2. Click **"Deploy from GitHub repo"**
3. Select your `taskflow` repository
4. Railway auto-detects `railway.toml` and `nixpacks.toml`

### Step 3 — Set Environment Variables

In Railway project → **Variables**, add:

| Variable | Value |
|----------|-------|
| `JWT_SECRET` | `any-long-random-string-here` |
| `NODE_ENV` | `production` |

Railway automatically sets `PORT`.

### Step 4 — Deploy

Railway builds automatically on every push. Watch the build logs — a successful deploy shows:

```
✅ Database ready: /app/taskflow.db
🚀 TaskFlow server running on port XXXX
```

### Step 5 — Add Persistent Volume (Recommended)

Since SQLite writes to disk, add a volume so data persists across redeploys:

1. Railway project → **+ Add Service** → **Volume**
2. Mount path: `/data`
3. Set env var: `DB_PATH=/data/taskflow.db`

---

## API Reference

### Auth
| Method | Endpoint | Body | Auth |
|--------|----------|------|------|
| POST | `/api/auth/signup` | `{name, email, password, role?}` | — |
| POST | `/api/auth/login` | `{email, password}` | — |
| GET | `/api/auth/me` | — | Bearer |
| PUT | `/api/auth/profile` | `{name?, avatar_color?}` | Bearer |

### Projects
| Method | Endpoint | Notes |
|--------|----------|-------|
| GET | `/api/projects` | All accessible projects |
| POST | `/api/projects` | Admin only |
| GET | `/api/projects/:id` | With members + stats |
| PUT | `/api/projects/:id` | Project admin only |
| DELETE | `/api/projects/:id` | Project admin only |
| POST | `/api/projects/:id/members` | Add member by email |
| DELETE | `/api/projects/:id/members/:userId` | Remove member |

### Tasks
| Method | Endpoint | Query Params |
|--------|----------|--------------|
| GET | `/api/tasks` | `project_id, status, priority, assignee_id, my_tasks, overdue` |
| POST | `/api/tasks` | — |
| GET | `/api/tasks/:id` | Includes comments |
| PUT | `/api/tasks/:id` | — |
| DELETE | `/api/tasks/:id` | — |
| POST | `/api/tasks/:id/comments` | — |

### Dashboard
| Method | Endpoint | Notes |
|--------|----------|-------|
| GET | `/api/dashboard` | Role-aware stats |
| GET | `/api/users` | Admin only |
| GET | `/api/users/search?q=` | Search by name/email |

---

## Project Structure

```
taskflow/
├── railway.toml          # Railway config
├── nixpacks.toml         # Build instructions
├── backend/
│   ├── server.js         # Express app entry
│   ├── database.js       # sql.js wrapper
│   ├── middleware/
│   │   └── auth.js       # JWT + RBAC middleware
│   └── routes/
│       ├── auth.js       # Signup / login / profile
│       ├── projects.js   # Projects + members
│       ├── tasks.js      # Tasks + comments
│       └── dashboard.js  # Stats + user search
└── frontend/
    ├── vite.config.js
    └── src/
        ├── App.jsx        # Router
        ├── context/
        │   └── AuthContext.jsx
        ├── components/
        │   ├── UI.jsx     # Design system components
        │   ├── UI.css     # All styles
        │   ├── Sidebar.jsx
        │   └── Layout.jsx
        └── pages/
            ├── AuthPage.jsx
            ├── Dashboard.jsx
            ├── Projects.jsx
            ├── ProjectDetail.jsx  # Kanban + list + members
            ├── Tasks.jsx
            ├── TaskDetail.jsx
            ├── Users.jsx
            └── Settings.jsx
```

---

## Quick Demo

After running locally, create accounts:

1. **Sign up as Admin** (`role: admin`) → create projects, add members, see all tasks
2. **Sign up as Member** (`role: member`) → get added to projects, create/manage tasks
