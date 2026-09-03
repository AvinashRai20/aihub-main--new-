# AI Hub

AI Hub is a searchable directory for discovering practical AI tools for work, creativity, coding, and learning. It preserves the existing MongoDB collections while providing a responsive React interface and a secure Express API.

## Features

- Search tools by name, category, description, tags, and keywords
- Filter by MongoDB-backed categories
- Responsive tool cards and dedicated tool details pages
- Official website links and step-by-step usage guidance
- User registration and login with bcrypt password hashing
- JWT authentication in an HTTP-only cookie
- Role-protected admin tool and category management APIs
- Light/dark theme and mobile-friendly navigation
- Live directory statistics

## Technology Stack

- Frontend: React, Vite, Tailwind CSS, React Router, Lucide React
- Backend: Node.js, Express.js, Mongoose
- Database: MongoDB

## Structure

```text
aihub-main/
├── frontend/
│   ├── src/components/       Reusable layout and tool card components
│   ├── src/context/          Authentication state
│   ├── src/pages/            Home, auth, about, detail, and admin views
│   ├── src/services/api.js   Frontend API client
│   ├── src/App.jsx           Routes and admin guard
│   ├── src/index.css         Tailwind and application styles
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── server.js             Express routes, auth, security, and MongoDB models
│   ├── package.json
│   ├── .env.example
│   └── app.py.legacy-backup  Local reference for the previous Flask backend
├── .gitignore
└── README.md
```

## Installation

From the project directory:

```bash
cd frontend
npm install
cd ../backend
npm install
```

## Environment Variables

Copy `backend/.env.example` to `backend/.env` and set private values:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/ai-all-in-one
JWT_SECRET=use-a-long-random-secret
CLIENT_URL=http://localhost:5173
ADMIN_USERNAME=your-admin-username
ADMIN_PASSWORD=your-admin-password
NODE_ENV=development
```

The frontend can set `VITE_API_URL` when the API is hosted separately. It is blank by default and uses the Vite development proxy.

## MongoDB Setup

Use the existing MongoDB URI and database name. The API reads the existing `users`, `tools`, `categories`, and `visits` collections and does not drop or migrate them. No seed or destructive database command is run by this project.

## Run Locally

Terminal 1:

```bash
cd backend
npm start
```

Terminal 2:

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173`. The API health check is `http://localhost:5000/api/health`.

## Admin Access

Set `ADMIN_USERNAME` and `ADMIN_PASSWORD` in the private backend `.env` file. Sign in through the normal login page. Admin APIs require the signed HTTP-only JWT cookie and the admin role; regular users cannot create, edit, delete tools, or add categories.

## Testing

```bash
cd frontend
npm run build
cd ../backend
npm run check
```

For an integration smoke test, start the backend and verify `/api/health`, `/api/tools`, `/api/categories`, and an unauthenticated `POST /api/tools` request. The last request must return `401`.

## Production Build and Deployment

Build the frontend with `cd frontend && npm run build`, then run `cd backend && npm start`. Deploy the backend with its private environment variables and MongoDB network access. Serve the generated `frontend/dist` through the Express process or deploy it separately with `VITE_API_URL` pointing to the API origin.

Never commit `.env`, passwords, JWT secrets, MongoDB credentials, `node_modules`, or build output.
