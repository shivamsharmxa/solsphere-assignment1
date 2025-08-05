# System Monitor Dashboard

A real-time system monitoring dashboard built with React and Electron, featuring a modern, professional UI for monitoring system health across multiple devices.

## 🚀 Features

### Dashboard Features
- **Real-time Monitoring**: Live system health data with auto-refresh capabilities
- **Multi-System Support**: Monitor multiple systems simultaneously
- **Status Tracking**: Visual indicators for Healthy, Warning, and Critical states
- **Advanced Filtering**: Search and filter systems by OS, status, and hostname
- **Statistics Panel**: Overview of total systems, health distribution, and trends
- **Responsive Design**: Modern, professional UI that works on all screen sizes
- **Dark Mode**: Clean, professional dark theme for extended monitoring sessions

### System Monitoring Capabilities
- **CPU Usage**: Real-time CPU utilization tracking
- **Memory Monitoring**: RAM usage and availability
- **Disk Space**: Storage capacity and usage monitoring
- **Network Status**: Network connectivity and performance
- **Process Monitoring**: System processes and resource usage
- **OS Information**: Operating system details and version tracking

## 🏗️ Architecture

### Frontend (Dashboard)
- **React 18**: Modern React with hooks and functional components
- **Vite**: Fast build tool and development server
- **Tailwind CSS**: Utility-first CSS framework for styling
- **Lucide React**: Beautiful, customizable icons
- **Axios**: HTTP client for API communication

### Backend (Server)
- **Node.js**: JavaScript runtime environment
- **Express.js**: Web application framework
- **System Information**: Cross-platform system monitoring library
- **WebSocket**: Real-time data communication

### Client (Electron App)
- **Electron**: Cross-platform desktop application framework
- **System Information**: Hardware and software monitoring
- **Auto-start**: Automatic startup with system boot
- **Tray Integration**: System tray with status indicators

## 📁 Project Structure

```
system-monitor/
├── dashboard/                 # React dashboard application
│   ├── src/
│   │   ├── components/       # React components
│   │   │   ├── SystemCard.jsx
│   │   │   ├── StatusBadge.jsx
│   │   │   ├── FilterBar.jsx
│   │   │   └── StatsPanel.jsx
│   │   ├── styles/          # CSS and styling
│   │   │   └── index.css
│   │   ├── App.jsx          # Main dashboard component
│   │   └── main.jsx         # Application entry point
│   ├── package.json
│   └── vite.config.js
├── server/                   # Backend API server
│   ├── src/
│   │   ├── routes/          # API routes
│   │   ├── middleware/      # Express middleware
│   │   └── server.js        # Server entry point
│   └── package.json
├── client/                   # Electron desktop client
│   ├── src/
│   │   ├── main.js          # Main process
│   │   ├── renderer.js      # Renderer process
│   │   └── preload.js       # Preload script
│   ├── package.json
│   └── electron-builder.json
└── README.md
```

## 🛠️ Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn package manager
- Git

### Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/shivamsharmxa/solsphere-assignment1.git
   cd solsphere-assignment
   ```

2. **Install dependencies for all components**
   ```bash
   # Install dashboard dependencies
   cd system-monitor/dashboard
   npm install

   # Install server dependencies
   cd ../server
   npm install

   # Install client dependencies
   cd ../client
   npm install
   ```

3. **Start the development environment**
   ```bash
   # Terminal 1: Start the backend server
   cd system-monitor/server
   npm run dev

   # Terminal 2: Start the dashboard
   cd system-monitor/dashboard
   npm run dev

   # Terminal 3: Start the Electron client
   cd system-monitor/client
   npm run dev
   ```

## 🚀 Usage

### Dashboard Access
- Open your browser and navigate to `http://localhost:5173`
- The dashboard will automatically connect to the backend server
- Monitor system health in real-time with auto-refresh every 30 seconds

### Electron Client
- The Electron client runs in the background and monitors the local system
- It automatically connects to the dashboard server
- System tray icon shows current status
- Right-click tray icon for options

### Features Overview

#### Dashboard Interface
- **Header**: Connection status, auto-refresh toggle, and settings
- **Stats Panel**: Overview of total systems and health distribution
- **Filter Bar**: Search and filter systems by various criteria
- **System Grid**: Individual system cards with detailed information

#### System Cards
Each system card displays:
- **Hostname**: System identification
- **OS Information**: Operating system and version
- **Status Badge**: Visual health indicator (Healthy/Warning/Critical)
- **Last Update**: Timestamp of last data transmission
- **Health Metrics**: CPU, memory, disk, and network status

#### Filtering & Search
- **Search**: Find systems by hostname, machine ID, or OS
- **OS Filter**: Filter by operating system type
- **Status Filter**: Filter by health status (All/Healthy/Warning/Critical)
- **Real-time Results**: Instant filtering with result counts

## 🔧 Configuration

### Dashboard Configuration
Edit `system-monitor/dashboard/src/App.jsx`:
```javascript
const API_BASE_URL = 'http://localhost:3001/api'; // Backend API URL
const REFRESH_INTERVAL = 30; // Auto-refresh interval in seconds
```

### Server Configuration
Edit `system-monitor/server/src/server.js`:
```javascript
const PORT = process.env.PORT || 3001; // Server port
const CORS_ORIGIN = 'http://localhost:5173'; // Dashboard URL
```

### Client Configuration
Edit `system-monitor/client/src/main.js`:
```javascript
const SERVER_URL = 'http://localhost:3001'; // Backend server URL
const UPDATE_INTERVAL = 5000; // Data update interval in milliseconds
```

## 🎨 UI/UX Features

### Design Philosophy
- **Clean & Professional**: Modern, business-ready interface
- **Dark Mode**: Easy on the eyes for extended monitoring
- **Responsive**: Works seamlessly on all screen sizes
- **Accessible**: High contrast and readable typography

### Visual Elements
- **Status Indicators**: Color-coded badges (Green/Orange/Red)
- **Progress Bars**: Visual representation of system metrics
- **Hover Effects**: Interactive elements with smooth transitions
- **Loading States**: Professional loading animations
- **Error Handling**: User-friendly error messages

## 🔒 Security Features

- **CORS Protection**: Configured cross-origin resource sharing
- **Input Validation**: Sanitized user inputs
- **Error Boundaries**: Graceful error handling
- **Secure Headers**: HTTP security headers

## 📊 Monitoring Metrics

### System Health Indicators
- **CPU Usage**: Percentage of CPU utilization
- **Memory Usage**: RAM usage and available memory
- **Disk Space**: Storage capacity and usage
- **Network Status**: Connectivity and performance
- **Process Count**: Number of running processes
- **Uptime**: System uptime and last reboot

### Data Collection
- **Real-time Updates**: Live data streaming
- **Historical Data**: Trend analysis capabilities
- **Performance Metrics**: System performance tracking
- **Alert System**: Automated health notifications

## 🚀 Deployment

### Production Build
```bash
# Build dashboard for production
cd system-monitor/dashboard
npm run build

# Build Electron client
cd ../client
npm run build

# Start production server
cd ../server
npm start
```

### Docker Deployment
```dockerfile
# Example Dockerfile for server
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3001
CMD ["npm", "start"]
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue on GitHub
- Check the documentation
- Review the code comments

## 🔄 Updates & Maintenance

### Regular Maintenance
- Update dependencies regularly
- Monitor for security vulnerabilities
- Test on different operating systems
- Performance optimization

### Future Enhancements
- Mobile app support
- Advanced analytics dashboard
- Custom alert configurations
- Integration with monitoring tools
- Multi-language support

---

**Built with ❤️ using React, Electron, and Node.js**
