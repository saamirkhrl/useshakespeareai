# Shakespeare AI

**The world's a stage — help your writing shine.**

Shakespeare AI is a writing assistant for students and educators. Upload or draft essays, get AI-powered feedback with rubrics and scores, chat with a tutor-style assistant, and manage all your papers from one dashboard.

## Features

- **Smart essay analysis** — Structure, grammar, style, and content feedback with optional rubric-based grading
- **AI chat** — Streaming conversations about your writing, brainstorming, and homework help (with web search when you need current information)
- **Paper dashboard** — Organize drafts, track scores, and open any paper in the editor
- **Collaboration** — Share writings so others can review with the same AI feedback
- **Accounts & settings** — Sign up and sign in via Supabase; update profile, password, and theme

## Tech stack

| Layer       | Stack                               |
| ----------- | ----------------------------------- |
| Frontend    | React, Vite, Tailwind CSS, Radix UI |
| Backend     | Node.js, Express                    |
| Auth & data | Supabase                            |
| AI          | Ollama Cloud                        |

## Project structure

```
client/          # React app (Vite)
server/          # Express API
src/server/      # Entry shim for hosts that run from repo root
render.yaml      # Example Render config for the API
```

## Getting started

You need Node.js 18+, a Supabase project, and an Ollama Cloud API key.

### API

```bash
cd server
cp .env.example .env
# Fill in PORT, X_API_KEY, SUPABASE_*, OLLAMA_CLOUD_API_KEY
npm install
npm run dev
```

Runs at `http://localhost:8080` by default.

### Frontend

```bash
cd client
cp .env.example .env
# Set VITE_CHAT_API_BASE, VITE_X_API_KEY, VITE_SUPABASE_*
npm install
npm run dev
```

### Environment variables

**Server** (`server/.env`)

| Variable                    | Description                                         |
| --------------------------- | --------------------------------------------------- |
| `PORT`                      | API port (default `8080`)                           |
| `X_API_KEY`                 | Shared secret; the client sends this as `x-api-key` |
| `SUPABASE_URL`              | Supabase project URL                                |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (server only)                      |
| `OLLAMA_CLOUD_API_KEY`      | Ollama Cloud API key                                |
| `OLLAMA_CLOUD_BASE_URL`     | Optional API base URL                               |
| `OLLAMA_MODEL`              | Optional model name                                 |

**Client** (`client/.env`)

| Variable                 | Description                            |
| ------------------------ | -------------------------------------- |
| `VITE_CHAT_API_BASE`     | API URL (e.g. `http://localhost:8080`) |
| `VITE_X_API_KEY`         | Same as server `X_API_KEY`             |
| `VITE_SUPABASE_URL`      | Supabase project URL                   |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon key                      |

## Deployment

- **API** — Deploy `server/` (see `render.yaml` for a Render example). Set all server env vars in your host.
- **Client** — Run `npm run build` in `client/` and deploy the `dist` folder (e.g. Vercel). Set `VITE_*` variables before building.

Never commit `.env` files or expose the Supabase service role key in the browser.

## License

MIT — see [LICENSE](LICENSE).
