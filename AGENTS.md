# Project notes

## ui-sdk

This project uses `@ui-sdk/react` + `@ui-sdk/core`.

- Before using ui-sdk, follow the `ui-sdk` skill if it's installed (`.agents/skills/ui-sdk/SKILL.md`), and read `node_modules/@ui-sdk/react/docs/llms.txt`.
- To build a new component, also search `node_modules/@ui-sdk/react/docs/core.md` by heading, and read `rendering.md` next to it.
- Import each component from its own entry (e.g. `@ui-sdk/react/dialog`), never from a package root.
- `@ui-sdk/core/layer.css` must stay the first import in `src/index.css`.

## Dev servers

- Frontend: `npm run dev` (Vite, port 5173, proxies `/api` and `/socket.io` to the API)
- Backend: `cd server && npm run dev` (Express + socket.io, port 4000, needs `DATABASE_URL` in `server/.env`)
