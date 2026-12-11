# Frontend (React + Vite + Tailwind)

## Setup
```bash
cd frontend
npm install
# copy env
copy env.example .env   # PowerShell: cp env.example .env
# set VITE_API_BASE_URL in .env to your backend, e.g. http://127.0.0.1:8000
npm run smoke
npm run dev
```

Open: `http://localhost:5173`

## Structure
- `src/api/client.js`: central API client with Authorization header injection
- `src/pages/*`: Home, Login, Dashboard, Profile
- `src/App.jsx`: routes and protected routes

## Auth
- Login POSTs to `/auth/login` expecting `{ token }` response. Store in `localStorage`.
- All subsequent calls include `Authorization: Bearer <token>` if present.
- Adjust endpoint names to match your backend.

## Tests
- `npm test` runs Vitest (basic scaffold included; extend as needed).
