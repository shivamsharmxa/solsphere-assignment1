# System Monitor Setup Guide

## Quick Start

### 1. Backend Setup (Required first)
```bash
cd backend
npm install
npm start
```
Server will run on http://localhost:3000

### 2. Electron Client Setup
```bash
cd client
npm install
npm start
```

### 3. React Dashboard Setup (Optional)
```bash
cd dashboard
npm install
npm run dev
```
Dashboard will run on http://localhost:5173

## Detailed Setup Instructions

### Backend (Express + SQLite)
The backend must be started first as both the client and dashboard connect to it.

1. **Install dependencies:**
   ```bash
   cd backend
   npm install
   ```

2. **Start the server:**
   ```bash
   npm start
   ```
   
3. **For development with auto-restart:**
   ```bash
   npm run dev
   ```

4. **Verify it's running:**
   - Visit http://localhost:3000/health
   - Should see: `{"status":"healthy",...}`

### Electron Client
The client performs system checks and sends data to the backend.

1. **Install dependencies:**
   ```bash
   cd client
   npm install
   ```

2. **Start the application:**
   ```bash
   npm start
   ```

3. **Features:**
   - Modern glassmorphism UI
   - Real-time system health checks
   - System tray integration
   - Background daemon mode
   - Automatic change detection

### React Dashboard
A modern web dashboard to monitor all systems.

1. **Install dependencies:**
   ```bash
   cd dashboard
   npm install
   ```

2. **Start development server:**
   ```bash
   npm run dev
   ```

3. **Build for production:**
   ```bash
   npm run build
   ```

4. **Features:**
   - Real-time system monitoring
   - Advanced filtering and search
   - Responsive design with Tailwind CSS
   - Dark theme with glassmorphism effects
   - Auto-refresh functionality

## System Checks Performed

1. **Disk Encryption**: Checks if disk encryption is enabled
   - Windows: BitLocker status
   - macOS: FileVault status  
   - Linux: LUKS encryption

2. **OS Updates**: Verifies system is up to date
   - Windows: Windows Update status
   - macOS: Software Update status
   - Linux: Package manager updates

3. **Antivirus**: Detects antivirus software
   - Windows: Windows Defender + third-party AV
   - macOS: XProtect (built-in)
   - Linux: ClamAV and others

4. **Sleep Settings**: Validates power management
   - Windows: Power configuration
   - macOS: Power management settings
   - Linux: Sleep/suspend capabilities

## API Endpoints

### Systems
- `POST /api/systems` - Submit system data
- `GET /api/systems` - Get all systems
- `GET /api/systems/:machineId` - Get specific system
- `GET /api/systems/:machineId/history` - Get system history
- `GET /api/systems/stats` - Get statistics
- `GET /api/systems/activity/recent` - Get recent activity

### Health & Info
- `GET /health` - Health check
- `GET /api` - API information
- `GET /api/docs` - API documentation

## Configuration

### Client Configuration
Edit settings in the Electron app UI or modify `renderer.js`:
- Server URL (default: http://localhost:3000)
- Check interval (default: 30 minutes)
- Enable/disable background monitoring

### Backend Configuration
Environment variables:
- `PORT` - Server port (default: 3000)
- `HOST` - Server host (default: localhost)
- `NODE_ENV` - Environment (development/production)

### Dashboard Configuration
Modify `src/App.jsx`:
- `API_BASE_URL` - Backend server URL
- Auto-refresh interval
- Filter defaults

## Database

The backend uses SQLite with the following tables:
- `systems` - Current system states
- `system_history` - Historical check data

Database location: `backend/data/systems.db`

## Troubleshooting

### Common Issues

1. **Client can't connect to server**
   - Ensure backend is running on port 3000
   - Check firewall settings
   - Verify server URL in client settings

2. **Dashboard shows "No systems found"**
   - Run the Electron client first to populate data
   - Check if backend is accessible from browser
   - Look for CORS errors in browser console

3. **System checks failing**
   - Some checks require administrator privileges
   - Mock data is used when actual checks fail
   - Check console logs for specific errors

4. **Daemon not working**
   - Ensure Node.js has necessary permissions
   - Check if cron job is scheduled correctly
   - Look for errors in daemon logs

### Logs and Debugging

- **Backend logs**: Check console output when running `npm start`
- **Client logs**: Open DevTools in Electron app (Ctrl/Cmd + Shift + I)
- **Dashboard logs**: Browser DevTools console
- **Database**: Located at `backend/data/systems.db`

## Development Notes

### Adding New System Checks
1. Add check function to `client/system-checker.js`
2. Update database schema in `backend/database.js`
3. Modify API routes in `backend/routes/systems.js`
4. Update UI components in dashboard

### Customizing UI
- **Client**: Modify `client/styles.css` and `client/index.html`
- **Dashboard**: Edit Tailwind classes in React components
- **Colors**: Update `tailwind.config.js` for consistent theming

### Security Considerations
- Backend includes CORS, Helmet, and input validation
- Client validates server responses
- No sensitive data is logged or stored
- Database uses prepared statements

## Production Deployment

### Backend
```bash
cd backend
npm install --production
NODE_ENV=production npm start
```

### Dashboard
```bash
cd dashboard
npm run build
# Serve dist/ folder with nginx/apache
```

### Client
```bash
cd client
npm run build
# Creates packaged executable
```

## Architecture Overview

```
┌─────────────────┐    HTTP/API    ┌─────────────────┐
│  Electron App   │ ──────────────▶│  Express API    │
│  (Client)       │               │  (Backend)      │
└─────────────────┘               └─────────────────┘
                                          │
                                          ▼
                                  ┌─────────────────┐
                                  │  SQLite DB      │
                                  │  (Storage)      │
                                  └─────────────────┘
                                          ▲
                                          │ HTTP/API
                                  ┌─────────────────┐
                                  │  React App      │
                                  │  (Dashboard)    │
                                  └─────────────────┘
```

The system consists of three main components that work together to provide comprehensive system monitoring with a modern, user-friendly interface.