# ThinkBro multi-tenant API

One FastAPI server and PostgreSQL database host many private bots. Each bot belongs to one user. Every bot read, update, and chat query includes the authenticated user ID; a different user's bot returns 404. Passwords use Argon2 hashes, and login returns a signed JWT. The API sends the bot's system prompt and up to 20 recent messages to an OpenAI-compatible model server, then stores both sides of a successful chat.

## Run with a local server model

1. Copy `backend/.env.example` to `backend/.env`. Replace `POSTGRES_PASSWORD`, the matching password in `DATABASE_URL`, and `JWT_SECRET` with private values. Keep `.env` out of Git.
2. From the repository root, run `docker compose -f backend/compose.yaml up --build -d`.
3. Download the small server model once: `docker compose -f backend/compose.yaml exec ollama ollama pull qwen2.5:0.5b`.
4. Open `http://localhost:8000/docs` for the API or call `GET /health`.

The PostgreSQL container runs `migrations/001_initial.sql` on its first empty database. For an existing database, apply that script through `psql` before starting the API. To run FastAPI without Docker, install `backend/requirements.txt`, set the four required variables in `backend/.env`, run the SQL migration in PostgreSQL, and start `uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000`. Set `LLM_BASE_URL` to a reachable OpenAI-compatible `/v1` endpoint; `LLM_API_KEY=ollama` is a placeholder for the local Ollama container, while a remote provider's real key must stay only on the server.

## Routes

- `POST /auth/signup` and `POST /auth/login` accept `{ "email": "...", "password": "..." }` and return a bearer token.
- `GET /bots`, `POST /bots`, and `PATCH /bots/{id}` require `Authorization: Bearer <token>`.
- `POST /bots/{id}/chat` accepts `{ "content": "..." }`, calls the selected model, saves both messages, and returns `{ "bot_id": "...", "reply": "..." }`.

Use HTTPS in deployment, provide managed PostgreSQL or a durable database volume, set `ALLOWED_ORIGINS` to the ThinkBro website origin, and keep the model server reachable only from the API. A GitHub repository and its Actions jobs are not a continuously running host. This backend needs a persistent machine or app hosting service. The current Hatchable website does not call this backend until the API is deployed and a frontend sign-in flow is connected.

Run isolation tests with `python -m pytest backend/tests` after installing `pytest` in the backend environment. The default tests use an in-memory SQLite database. To also test the real migration and ownership rules against PostgreSQL, set `TEST_POSTGRES_URL` to a disposable database connection string; the test creates and removes its own schema. GitHub Actions runs this PostgreSQL test automatically.
