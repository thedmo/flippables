# Flippables

Flippables is a Node.js + Express app for managing articles, uploaded images, and users with file-based persistence.

## Run locally

1. Copy [.env.example](.env.example) to `.env`.
2. Fill in `ADMIN_USER`, `ADMIN_PASSWORD`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET`.
3. Install dependencies and start the app from the `app/` directory.

```bash
cd app
npm install
npm start
```

The backend serves the frontend and listens on `PORT_NUMBER` (default `3333`).

## Run with Docker

The provided [docker-compose.yml](docker-compose.yml) mounts the application code from `./app` and persistent data from `./data`.

```bash
cp .env.example .env
docker compose up --build
```

By default, persistent data is stored under `./data/flippables/` on the host and `/app/data/flippables/` in the container.

## Environment variables

- `ADMIN_USER`: bootstrap admin username.
- `ADMIN_PASSWORD`: bootstrap admin password. When set, the bootstrap admin can log in directly without a forced password-change step.
- `JWT_ACCESS_SECRET`: required access-token signing secret, at least 32 characters.
- `JWT_REFRESH_SECRET`: required refresh-token signing secret, at least 32 characters.
- `ACCESS_TOKEN_EXPIRY`: access-token lifetime, default `15m`.
- `REFRESH_TOKEN_EXPIRY`: refresh-token lifetime, default `12h`.
- `PORT_NUMBER`: application port, default `3333`.
- `DATA_DIR`: base directory for persistent storage, default `./data/flippables`.
- `USERS_FILE`: optional override for the users JSON file path.
- `ARTICLES_FILE`: optional override for the articles JSON file path.
- `IMAGES_DIR`: optional override for the uploaded images directory.

## Notes

- The app keeps user and article data in JSON files on disk.
- Uploaded images are stored alongside the article data under the configured data directory.