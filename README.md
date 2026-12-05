# AI Hub

AI Hub is a searchable directory and community for discovering practical AI tools. The existing React app and Express/MongoDB API have been extended in place; this project does not replace the database or create a separate application.

## Features

- Introductory landing page with searchable, category-filtered, paginated results from MongoDB
- Tool details, features, usage steps, community ratings, and comments
- User registration and email/username login with bcrypt password hashing
- HTTP-only JWT session cookies, profile editing, password changes, and logout
- Private, persistent saved tools with search and category filters
- User dashboard with saved items, recently viewed tools, submissions, ratings, comments, and profile settings
- Community tool submissions that stay private until an administrator approves them
- Admin dashboard for reviewing submissions, managing users, tools, categories, and comments
- Light/dark theme preference, responsive navigation, and reduced-motion support

## Technology

- Frontend: React, Vite, Tailwind CSS, React Router, Axios, Framer Motion, Lucide React
- Backend: Node.js, Express, Mongoose
- Database: Existing MongoDB database
- Tests: Node's built-in test runner with an isolated local MongoDB test database

The active backend in this project is Express. A legacy Python file is retained as a backup and is not part of the current runtime; the backend was not migrated to another framework.

## Project Structure

```text
aihub-main--new-/
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   ├── server.js
│   └── tests/
│       └── api.test.js
└── frontend/
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── components/
        ├── context/
        ├── pages/
        └── services/
```

`backend/server.js` contains the API, authentication middleware, and MongoDB models. `frontend/src/App.jsx` defines routes; `components/` contains reusable UI, `context/` manages the signed-in user, `pages/` contains application screens, and `services/api.js` is the Axios client. `frontend/dist/`, dependency folders, local environment files, and Python caches are generated or local-only and should not be committed.

## Requirements

- Node.js 22.12 or newer (Vite 8 needs a current Node release)
- npm
- MongoDB running locally or reachable through your MongoDB URI

## Step-by-step setup on Windows

### 1. Open a terminal in the project folder

In VS Code, open the project folder and choose **Terminal → New Terminal**. The terminal must be at the folder containing `backend`, `frontend`, and this `README.md`. Check with:

```powershell
Get-Location
Get-ChildItem
```

### 2. Install the project packages

Run these commands from the project folder. `npm ci` installs the exact versions recorded in the lock files:

```powershell
Set-Location .\backend
npm ci
Set-Location ..\frontend
npm ci
Set-Location ..
```

### 3. Start or check MongoDB

AI Hub uses the existing MongoDB database. Do not create a new database or change the database name if you need to keep using your existing data. The example URI below points to the existing local database name `ai-all-in-one`.

Check whether MongoDB is listening locally:

```powershell
Test-NetConnection 127.0.0.1 -Port 27017
```

Look for `TcpTestSucceeded : True`. If it is false, start your MongoDB service (or start your configured MongoDB server) before continuing. For MongoDB Atlas, use your existing Atlas URI in `backend\.env` and ensure your network access settings allow this computer to connect.

### 4. Configure the database and administrator sign-in

Create a private configuration file from the template:

```powershell
if (-not (Test-Path .\backend\.env)) {
    Copy-Item .\backend\.env.example .\backend\.env
}
notepad .\backend\.env
```

If `backend\.env` already exists, keep it and edit that file; do not overwrite it from the example.

In Notepad, keep `MONGODB_URI` pointed at your existing database. Set a private administrator ID and password in `ADMIN_USERNAME` and `ADMIN_PASSWORD`. Replace all sample values before running the app; do not put real values in this README or share your `.env` file.

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/ai-all-in-one
JWT_SECRET=paste-a-private-random-secret-at-least-32-characters-long
CLIENT_URL=http://localhost:5173
ADMIN_USERNAME=your-admin-id
ADMIN_PASSWORD=paste-your-private-admin-password
NODE_ENV=development
```

Generate a JWT secret locally in PowerShell, then copy its output into `JWT_SECRET`:

```powershell
node -p "require('crypto').randomBytes(48).toString('hex')"
```

Choose an administrator ID and a long, unique password yourself and enter them in the two `ADMIN_...` lines. The administrator signs in on the normal sign-in page using that ID and password. Admin credentials are read from the backend environment; the app does not create an admin record in MongoDB and does not provide public admin registration. Changing either value requires restarting the backend. Never use example text as a real password.

The frontend uses the Vite `/api` proxy by default. Set `VITE_API_URL` only when the API is hosted separately. Never commit `.env`, passwords, MongoDB credentials, or JWT secrets; `.env` is ignored by Git.

## MongoDB preservation

The API continues to read the existing `users`, `tools`, `categories`, and `visits` collections. It does not drop, reset, rename, seed, or overwrite those collections. Existing user documents gain a `savedToolIds` field only when that user saves a tool. Community submissions, ratings, and comments use separate `tool_submissions`, `tool_reviews`, and `tool_comments` collections. New feature data is added without replacing the existing tool records.

Use the existing MongoDB URI and database name. Do not point the app or test suite at a production database when testing.

### 5. Start the backend

Open a **first** VS Code terminal at the project folder and run:

```powershell
Set-Location .\backend
npm start
```

Wait until the terminal reports that the API is running and connected to MongoDB. Keep this terminal open. To check the API, open `http://localhost:5000/api/health`; a healthy response reports `"database": true`.

### 6. Start the frontend

Open a **second** VS Code terminal at the project folder (leave the backend terminal running) and run:

```powershell
Set-Location .\frontend
npm run dev
```

Open the local address printed by Vite, normally `http://localhost:5173`.
Keep both terminals open while using the app. To stop it, press `Ctrl+C` in each terminal.

### 7. Sign in as administrator

1. Open `http://localhost:5173/login`.
2. Enter the exact `ADMIN_USERNAME` value from `backend\.env` in the **Email, username, or user ID** field.
3. Enter the exact `ADMIN_PASSWORD` value from `backend\.env`.
4. Select **Sign in**. A successful admin login takes you to `/admin`.

If sign-in fails, confirm that MongoDB is running, the backend terminal has no configuration errors, and the credentials match `backend\.env`. After changing credentials, stop and restart the backend. Do not paste credentials into source files, README, screenshots, or chat messages.

To run as a normal user instead, choose **Create an account** from the sign-in page, register, and then sign in with that account. The admin credentials are separate from regular user accounts.

## Use the application

1. Browse or search the public directory without signing in.
2. Open a tool to see its description, features, usage steps, ratings, and comments.
3. Register with a name, username, email, mobile number, and password. Sign in with your username or email.
4. Save tools, rate them, comment, or manage your profile from the dashboard.
5. Submit a tool from **Submit a tool**. It remains private while pending and can be edited by its submitter until it is reviewed.
6. An authorized administrator signs in with the configured environment credentials. The admin panel can approve or reject submissions; approved submissions are added to the public directory.

Passwords are hashed with bcrypt. The API returns public account fields only and stores the signed session in an HTTP-only cookie. Admin access is environment-configured; there is no public admin registration form.

## Tests and checks

Build the frontend:

```powershell
Set-Location frontend
npm run build
```

Check backend syntax and run API integration tests:

```powershell
Set-Location backend
npm run check
npm test
```

`npm test` requires a reachable local MongoDB on port `27017`. It creates a uniquely named `aihub_test_*` database, verifies API workflows there, and drops only that test database during cleanup. It never uses the configured application database. If the test process is forcibly terminated before cleanup, remove only the uniquely named test database created by that run.

## Production

Build the frontend with `npm run build` from `frontend/`. Configure production environment variables and MongoDB network access, then run `npm start` from `backend/`. Express serves the generated `frontend/dist` folder. For a separately hosted frontend, set `VITE_API_URL` to the API origin and configure `CLIENT_URL` to the frontend origin.

## Current scope and follow-up

- Tool logos are supplied by validated HTTP(S) image URLs; file upload storage is not implemented.
- Account email verification, password reset/recovery, and mobile verification are not implemented.
- The backend API integration suite is automated; a dedicated Vitest/React Testing Library/Playwright suite has not been added.
- The legacy Flask backup is preserved but is not run by the current application.

Never commit `.env`, credentials, `node_modules`, or generated build output.
