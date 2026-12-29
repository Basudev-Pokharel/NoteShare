# NoteShare

A simple social note-sharing app. Create notes, share them publicly or via private links, discover public notes from other users, message them, and hop on video calls — all in real time.

## Features

- **Accounts** — sign up / log in with email and password (session-cookie auth)
- **Notes** — create, edit, and delete notes with three visibility modes:
  - **Private** — only you can see it
  - **Public** — any signed-in user sees it in the Public Feed
  - **Link only** — anyone with the share link can view it (no login needed)
- **Public feed** — browse notes other users chose to share publicly
- **Messaging** — 1:1 chat with any user, started from their public note; real-time via socket.io
- **Video calls** — WebRTC peer-to-peer calls with ringing sounds, mute, and camera toggle; socket.io handles only the signaling
- **Responsive UI** — works on mobile and desktop, built with Tailwind CSS and shadcn-style components

## Tech stack

| Layer    | Tech |
|----------|------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, react-router, Radix UI + local shadcn-style components, lucide-react, react-hot-toast |
| Backend  | Node.js, Express, socket.io |
| Database | Neon (serverless Postgres) via `postgres` driver |
| Realtime | socket.io (chat + call signaling), WebRTC (video/audio media) |

## Architecture

```
Copy-Paste/
├── src/                  # React frontend (Vite)
│   ├── api.ts            # REST API client
│   ├── socket.ts         # socket.io client singleton
│   ├── auth.tsx          # auth context (login/signup/logout/me)
│   ├── call.tsx          # WebRTC call provider + call UI + ringtones
│   ├── pages/            # AuthPage, Home, NoteEditor, NoteView,
│   │                     # SharedNote, Chat
│   └── components/Header # shared header + logo
└── server/               # Express API + socket.io server
    ├── src/
    │   ├── index.ts      # express app + http server + socket attach
    │   ├── socket.ts     # socket auth, chat rooms, call signaling relay
    │   ├── auth.ts       # sessions, password hashing, requireAuth
    │   ├── db.ts         # postgres connection
    │   ├── schema.sql    # users, sessions, notes, conversations, messages
    │   └── routes/       # auth, notes, messages REST endpoints
    └── seeding-data/     # optional seed data
```

**How it fits together:**

- The Vite dev server proxies `/api` and `/socket.io` to the backend on port 4000, so the frontend always talks same-origin.
- Auth uses bcrypt-hashed passwords and httpOnly session cookies; the socket.io handshake reuses the same session cookie.
- Visibility rules are enforced server-side: `private` → owner only, `public` → any authenticated user, `link` → anyone holding the note's random share token (`/shared/:token` page works logged out).
- Chat messages are persisted in Postgres, then pushed live through per-conversation socket rooms.
- Video calls are peer-to-peer WebRTC. socket.io only relays SDP offers/answers and ICE candidates between the two users' private rooms — video never touches the server.

## Getting started

### 1. Database

Pick one in `server/.env` (see `server/.env.example` for all options):

- **Neon / hosted Postgres** — set `DATABASE_URL=postgresql://...` (create a free project at [neon.tech](https://neon.tech))
- **Local Postgres** — set `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` instead

Also set `APP_ENV` (`local` or `production`), `APP_URL`, and `APP_FRONTEND_URL` — in production the API only accepts requests/cookies from the listed frontend origins.

### 2. Run the backend

```bash
cd server
npm install
npm run migrate   # creates tables (first time only)
npm run dev       # http://localhost:4000
```

### 3. Run the frontend

```bash
npm install
npm run dev       # http://localhost:5173
```

Open http://localhost:5173, sign up, and start sharing notes.

### Scripts

| Command | Where | Does |
|---------|-------|------|
| `npm run dev` | root | Vite dev server (port 5173) |
| `npm run build` | root | TypeScript check + production build |
| `npm run dev` | `server/` | API + socket.io server (port 4000) |
| `npm run migrate` | `server/` | Apply `schema.sql` to the database |
