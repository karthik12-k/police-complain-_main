# Police Complaint System

A full-stack real-time **Police Complaint and Tracking Web Application** built with **Node.js, Express, Socket.io, MongoDB (with automatic In-Memory MongoDB fallback), and Leaflet interactive maps**.

---

## Architecture

```
┌─────────────────────────────────────────┐
│     Browser Web Portal & Dashboards     │
│  (Citizen Portal, Radar, Police Patrol) │
└───────────────────┬─────────────────────┘
                    │ HTTP / WebSockets (Socket.io)
                    ▼
┌─────────────────────────────────────────┐
│       Node.js + Express Backend         │
│       (Police-Complaint-main/index.js)  │
└───────────────────┬─────────────────────┘
                    │ Mongoose ORM
                    ▼
┌─────────────────────────────────────────┐
│   MongoDB Atlas / In-Memory MongoDB     │
└─────────────────────────────────────────┘
```

---

## Key Features

- **Web-Based Citizen Portal**: Citizen registration/login, interactive map-based incident reporting, and live nearby police officer discovery.
- **Web-Based Police Patrol Portal**: Officer registration/login, live patrol coordinate streaming via Socket.io, availability toggle (`Available` / `Busy`), and live complaint dispatch/resolution feed.
- **Interactive Maps**: Powered by Leaflet + OpenStreetMap (Streets, Satellite, and Dark layers) with browser GPS detection and click/drag pin placement.
- **Automatic Backend Startup**: Root [package.json](file:///d:/Police-Complaint-main/package.json), [render.yaml](file:///d:/Police-Complaint-main/render.yaml), and [Procfile](file:///d:/Police-Complaint-main/Procfile) start the backend and web portal together automatically on local launch or cloud deployment.

---

## Running Locally

1. Install dependencies from the project root:
   ```bash
   npm install
   ```
2. Start the web application (backend + frontend):
   ```bash
   npm start
   ```
   Or using the PowerShell launcher:
   ```powershell
   .\run_app.ps1
   ```
3. Open **http://localhost:5000** in your browser.

---

## Web Routes

- **Home Portal**: `http://localhost:5000/`
- **Citizen Sign Up**: `http://localhost:5000/api/signup`
- **Citizen Login**: `http://localhost:5000/api/login`
- **File Complaint Workspace**: `http://localhost:5000/api/main`
- **Nearby Police Tracker**: `http://localhost:5000/api/nearbyPolice`
- **Police Officer Sign Up**: `http://localhost:5000/police/signup`
- **Police Officer Login**: `http://localhost:5000/police/login-page`
- **Police Live Patrol Dashboard**: `http://localhost:5000/police-waiting`
- **Health Check**: `http://localhost:5000/health`

---

## Deployment

When deploying the repository link (e.g., on Render, Railway, or Heroku), the root `package.json` (`npm install` + `npm start`) and `render.yaml` automatically install dependencies and start the Express server on `process.env.PORT || 5000`.
If `DB_URL` is not configured in `.env`, the server automatically falls back to an in-memory MongoDB instance so the application runs immediately.
