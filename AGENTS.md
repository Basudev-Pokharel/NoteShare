# Project notes

## UI components

This project uses local shadcn-style components in `src/components/ui/` (built on Radix UI primitives + Tailwind). The old `@ui-sdk/*` packages were removed — do not reintroduce them.

- Add new components to `src/components/ui/` following the existing files' conventions (forwardRef + `cn` from `src/lib/utils.ts`).
- Styling uses Tailwind utility classes; there is no global UI theme CSS beyond `@import "tailwindcss"` in `src/index.css`.

## Dev servers

- Frontend: `npm run dev` (Vite, port 5173, proxies `/api` and `/socket.io` to the API)
- Backend: `cd server && npm run dev` (Express + socket.io, port 4000, needs `DATABASE_URL` in `server/.env`)
