# AI Hub

AI Hub is a searchable directory and community for discovering practical AI tools. People can explore tools, save useful finds, share feedback, and submit new tools for review.

## Features

- Search and browse the AI tool directory by name and category.
- View tool descriptions, features, usage steps, ratings, and comments.
- Register, sign in, edit your profile, and change your password.
- Save tools privately and review recently viewed tools and community activity.
- Rate tools, add comments, and edit or remove your own comments.
- Submit tools for review and edit submissions while they are pending.
- Administer tools, categories, users, comments, and community submissions.
- Switch between light and dark themes; layouts adapt to mobile screens.

## Tech stack

- **Frontend:** React, Vite, React Router, Tailwind CSS, Axios, Framer Motion, Lucide React
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **Authentication and security:** bcryptjs password hashing, JWT session cookies, Helmet, CORS, and Express rate limiting
- **Tests:** Node.js built-in test runner with a temporary local MongoDB database

## Project structure

```text
aihub-main--new-/
├── .gitignore
├── README.md
├── users.json                       # Local ignored data; not required to run
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   ├── server.js
│   ├── users.json                   # Local ignored data; not required to run
│   ├── app.py.legacy-backup
│   ├── server.js.legacy-backup
│   └── tests/
│       └── api.test.js
└── frontend/
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── components/
        │   ├── Layout.jsx
        │   └── ToolCard.jsx
        ├── context/
        │   └── AuthContext.jsx
        ├── pages/
        │   ├── About.jsx
        │   ├── Admin.jsx
        │   ├── Auth.jsx
        │   ├── Dashboard.jsx
        │   ├── Home.jsx
        │   ├── SavedTools.jsx
        │   ├── SubmitTool.jsx
        │   └── ToolDetails.jsx
        └── services/
            └── api.js
```

`node_modules/` and `frontend/dist/` are generated locally and are not included above.

## File-by-file guide

### Backend

- **`backend/server.js`** — Express API, MongoDB connection and models, authentication and authorization, input checks, and routes for tools, users, saved tools, ratings, comments, submissions, and admin actions. It also serves `frontend/dist` in production and exports the app and database helpers for tests.
- **`backend/.env.example`** — Example backend configuration. Copy it to `backend/.env` and replace the example values for local use.
- **`backend/package.json`** — Backend scripts and dependencies. `npm run dev` starts Node's watch mode; `npm start` starts the server; `npm run check` checks syntax; `npm test` runs API tests.
- **`backend/package-lock.json`** — Exact dependency versions used by `npm ci`.
- **`backend/tests/api.test.js`** — Integration tests for the API, authentication, user access boundaries, and community workflows. Tests use a uniquely named local test database and clean it up when they finish.
- **`backend/app.py.legacy-backup`** and **`backend/server.js.legacy-backup`** — Legacy backup files. They are not used by the current application.
- **`backend/users.json`** and root **`users.json`** — Ignored local files, not part of the current MongoDB-backed runtime. Do not rely on them for setup or commit them.

### Frontend

- **`frontend/index.html`** — HTML document, page metadata, and the `root` element where React mounts.
- **`frontend/src/main.jsx`** — Creates the React root and wraps the app in the router and authentication provider; imports the global stylesheet.
- **`frontend/src/App.jsx`** — Declares page routes and protects signed-in and admin-only pages.
- **`frontend/src/index.css`** — Tailwind import plus application styles, theme variables, responsive layouts, and reduced-motion handling.
- **`frontend/src/components/Layout.jsx`** — Shared navigation, page layout, footer, sign-out action, mobile menu, and saved light/dark theme preference.
- **`frontend/src/components/ToolCard.jsx`** — Reusable directory card with tool details link, website link, rating summary, and optional save action.
- **`frontend/src/context/AuthContext.jsx`** — Loads the current session and provides user, login, logout, and profile-update state to React components.
- **`frontend/src/services/api.js`** — Axios client and API methods. It sends credentials for cookie-based sessions and reports API connection errors.
- **`frontend/src/pages/Home.jsx`** — Landing page, directory search, category filters, pagination, featured tools, and save controls.
- **`frontend/src/pages/About.jsx`** — About page describing the project's purpose and community.
- **`frontend/src/pages/Auth.jsx`** — Shared registration and sign-in forms.
- **`frontend/src/pages/ToolDetails.jsx`** — Tool details, features, usage steps, ratings, and comments.
- **`frontend/src/pages/Dashboard.jsx`** — Profile and password settings, saved and recently viewed tools, submissions, and account activity.
- **`frontend/src/pages/SavedTools.jsx`** — Private saved-tools list with search and category filters.
- **`frontend/src/pages/SubmitTool.jsx`** — Create or edit pending community tool submissions.
- **`frontend/src/pages/Admin.jsx`** — Admin tools for managing the public catalog, categories, users, comments, and submission review.
- **`frontend/vite.config.js`** — Vite and React/Tailwind plugins, development port `5173`, `/api` proxy to `http://localhost:5000`, and build output directory.
- **`frontend/package.json`** — Frontend scripts and dependencies. Use `npm run dev` for local development and `npm run build` to create the production bundle.
- **`frontend/package-lock.json`** — Exact frontend dependency versions used by `npm ci`.

There are no separate code-comment documents; the route names, component names, and scripts describe the main responsibilities. The `.legacy-backup` files are retained for reference and are not loaded by the current app.

- **`backend/tests/`** — Automated API integration tests.
- **`frontend/src/components/`** — Shared UI components; **`frontend/src/context/`** — shared authentication state; **`frontend/src/pages/`** — route screens; **`frontend/src/services/`** — API client.

The application reads the tool catalog and user data from the configured MongoDB database; there is no catalog-seeding command. Point it at the intended database if the directory is empty.

## Prerequisites

- Node.js **22.12 or newer** (or Node.js **20.19 or newer**, as required by the Vite version in the lock file).
- npm, included with Node.js.
- MongoDB running locally or a MongoDB connection URI, such as a MongoDB Atlas URI.
- A modern browser and a terminal such as PowerShell.

Check your installed versions:

```powershell
node --version
npm --version
```

## Installation and setup

1. Clone the repository and enter its folder:

   ```powershell
   git clone https://github.com/AvinashRai20/aihub-main--new-.git
   Set-Location .\aihub-main--new-
   ```

2. Install backend and frontend dependencies:

   ```powershell
   Set-Location .\backend
   npm ci
   Set-Location ..\frontend
   npm ci
   Set-Location ..
   ```

3. Ensure MongoDB is running and accessible. The default local database URI is `mongodb://localhost:27017/ai-all-in-one`.

4. Create the backend environment file:

   ```powershell
   if (-not (Test-Path .\backend\.env)) {
       Copy-Item .\backend\.env.example .\backend\.env
   }
   notepad .\backend\.env
   ```

   Keep `MONGODB_URI` pointed at the intended database. Set a private `JWT_SECRET` of at least 32 characters and replace the example `ADMIN_USERNAME` and `ADMIN_PASSWORD`. Keep `.env` local; never commit or share its secrets. See [Environment variables](#environment-variables).

## How to run locally

Complete the installation and configure MongoDB and `backend/.env` first. Run the backend and frontend in **two separate terminals**, both opened at the project folder.

1. **Terminal 1 — start the API and connect to MongoDB:**

   ```powershell
   Set-Location .\backend  
   npm run dev         ### in side to the folder and  run the code 
   ```

   Leave this terminal running. Check the API at [http://localhost:5000/api/health](http://localhost:5000/api/health); a healthy response includes `"database": true`. Use `npm start` instead of `npm run dev` if you do not need automatic backend restarts.

2. **Terminal 2 — start the frontend:**

   ```powershell
   Set-Location .\frontend
   npm run dev           ### in side to the folder and  run the code 
   ```

3. Open [http://localhost:5173](http://localhost:5173). Vite forwards `/api` requests to the backend on port `5000`.

Keep both terminals open while using the app. Press `Ctrl+C` in each terminal to stop it. To sign in as the configured administrator, use `ADMIN_USERNAME` and `ADMIN_PASSWORD` from `backend/.env` at [http://localhost:5173/login](http://localhost:5173/login).

## How to run live / deploy

The backend serves the compiled frontend from `frontend/dist`, so the simplest deployment is one Node.js web service serving both the API and the frontend. A static-only host such as GitHub Pages cannot run the Express API or MongoDB-backed authentication.

1. Provision a Node.js host and a MongoDB database. Use a host that supports Node.js **22.12+** (or **20.19+**) and set the service's working directory to the project root.
2. Configure the production environment variables listed below. Use the MongoDB URI for the production database, a new private JWT secret, and the administrator credentials you want. Set `NODE_ENV=production` and `CLIENT_URL` to the final public origin, for example `https://your-app.example.com`.
3. Install dependencies and build the frontend from the project root:

   ```sh
   npm ci --prefix backend
   npm ci --prefix frontend
   npm run build --prefix frontend
   ```

4. Set the host's start command to `npm start --prefix backend`. The service must provide its listening port in the `PORT` environment variable. The backend serves the `frontend/dist` build and the `/api` routes from the same origin.
5. Open the public origin assigned by the host, for example `https://your-app.example.com`. The exact live URL depends on your hosting provider and domain.

For a separate frontend host, configure `VITE_API_URL` to the API origin when building the frontend and set the backend's `CLIENT_URL` to the frontend origin. The session cookie uses `SameSite=Lax`, so cross-site frontend/API deployments may prevent sign-in from working. Prefer serving both from the same origin; use HTTPS in production.

## Environment variables

Set backend variables in `backend/.env` for local development or in the hosting provider's secret/environment settings in production. Example values below are placeholders; replace them:

| Variable | Example | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | Port used by the backend. Production hosts often assign this automatically. |
| `MONGODB_URI` | `mongodb://localhost:27017/ai-all-in-one` | MongoDB connection string. The backend also accepts `MONGO_URI` as a fallback. |
| `JWT_SECRET` | `replace-with-a-private-random-secret-at-least-32-characters` | Signs session tokens; use a long, unique secret. |
| `CLIENT_URL` | `http://localhost:5173` | Allowed frontend origin for CORS and write requests. |
| `ADMIN_USERNAME` | `your-admin-name` | Optional environment-configured administrator sign-in name. |
| `ADMIN_PASSWORD` | `replace-with-a-private-password` | Optional administrator password. Keep it private. |
| `NODE_ENV` | `development` | Use `production` on the live service to enable secure session cookies. |
| `VITE_API_URL` | `https://api.example.com` or leave unset | Optional frontend API origin when the API is hosted separately. Leave unset for the local Vite proxy or same-origin deployment. |

`VITE_API_URL` is read by Vite during the frontend build. Do not put backend secrets in frontend variables; values prefixed with `VITE_` are included in browser code.

Generate a local random JWT secret in PowerShell with:

```powershell
node -p "require('crypto').randomBytes(48).toString('hex')"
```

## Troubleshooting

- **Frontend says it cannot connect to AI Hub:** Make sure the backend terminal is running and open `http://localhost:5000/api/health`.
- **Health response has `"database": false` or backend reports a MongoDB connection failure:** Start MongoDB, verify `MONGODB_URI`, and confirm the machine or host can reach the database.
- **The directory is empty:** The project does not seed tools. Check that `MONGODB_URI` points to the database containing the intended catalog.
- **Port is already in use:** Stop the other process using port `5173` or `5000`, or configure an available `PORT` for the backend. Vite's development port is set in `frontend/vite.config.js`.
- **Login or registration fails after changing `.env`:** Restart the backend. Check that `JWT_SECRET` is at least 32 characters and the administrator credentials match the configured values.
- **Browser blocks API requests on a separate frontend host:** Set `CLIENT_URL` to the exact frontend origin, including scheme and port. Use HTTPS for live deployments and configure the API URL before building the frontend.
- **A page refresh returns a 404 in production:** Deploy the frontend build with the backend; Express serves `frontend/dist` and falls back to the app entry point for client-side routes.
- **`npm ci` reports a Node or engine version error:** Install a supported Node version, then run `npm ci` again in both `backend` and `frontend`.
- **API tests cannot connect or time out:** `npm test` requires a reachable local MongoDB on port `27017`; do not point tests at a production database.

## Tests and build

Build the frontend:

```powershell
Set-Location .\frontend
npm run build
```

Check backend syntax and run API integration tests:

```powershell
Set-Location .\backend
npm run check
npm test
```

The tests create and remove a uniquely named `aihub_test_*` database on the local MongoDB instance. They do not use the configured application database.

## Contributing, license, and contact

- **Contributing:** Open an issue to discuss a change, then submit a pull request with a clear description and relevant test results. Do not include `.env`, credentials, `users.json`, `node_modules`, or generated build output.
- **License:** No `LICENSE` file is currently included. Check with the project owner before redistributing this project.
- **Author:** Not identified in the project files.
- **Contact:** Use the repository's [GitHub page](https://github.com/AvinashRai20/aihub-main--new-) to report issues or contact the maintainer.
