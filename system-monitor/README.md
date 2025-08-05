# System Monitoring Project

A cross-platform system monitoring solution with Electron client, Express backend, and React dashboard.

## Project Structure
```
system-monitor/
├── client/                 # Electron app with modern UI
├── backend/               # Express API with SQLite
├── dashboard/             # React Admin Dashboard
└── README.md
```

## Setup Instructions

### Backend (Express + SQLite)
```bash
cd backend
npm install
npm start
```

### Client (Electron)
```bash
cd client
npm install
npm start
```

### Dashboard (React + Vite)
```bash
cd dashboard
npm install
npm run dev
```

## Features
- Cross-platform system health monitoring
- Modern Electron UI with glassmorphism design
- Background daemon for continuous monitoring
- REST API with SQLite persistence
- React dashboard with real-time updates
- Dark theme with smooth animations

## System Checks
- Disk encryption status
- OS update status
- Antivirus presence
- Sleep/inactivity settings

## API Endpoints
- `POST /api/systems` - Submit system data
- `GET /api/systems` - Get all systems
- `GET /api/systems/:machineId` - Get specific machine
- `GET /api/health` - Health check