# 🚀 Walmart MallHub System - Startup Commands

## Quick Start Options

### Option 1: Automated Startup (Recommended)
```bash
# Double-click this file or run:
start_system.bat
```

### Option 2: Quick Command
```bash
# For experienced users:
quick_start.bat
```

### Option 3: PowerShell (Windows)
```powershell
# Run PowerShell as Administrator, then:
.\start_system.ps1
```

### Option 4: Manual Commands
```bash
# Terminal 1: Start Backend Server
node server_simple.js

# Terminal 2: Start Detection Processes
python run_detection.py

# Terminal 3: Open Web Interfaces
start http://localhost:3000
start http://localhost:3000/admin
```

## 🌐 Access Points

- **User Interface**: http://localhost:3000
- **Admin Panel**: http://localhost:3000/admin
- **API Health**: http://localhost:3000/api/health

## 📱 System Features

✅ **Real-time Crowd Monitoring**
- Live people counting
- Entry/exit tracking
- Crowd level recommendations

✅ **AI Shopping Assistant**
- Product recommendations
- Store information
- Shopping help

✅ **Location Services**
- Find nearby stores
- Store hours and crowd levels
- GPS integration

✅ **Online Shopping**
- Product catalog
- Shopping cart
- Order placement

✅ **Security Monitoring**
- Thief detection
- Suspicious behavior alerts
- Real-time security updates

## ⚠️ Important Notes

1. **Prerequisites**: Ensure Node.js and Python are installed
2. **Dependencies**: Run `npm install` if needed
3. **Files Required**: 
   - `yolov8n.pt` (YOLO model)
   - `crowd_footage.mp4` (Video file)
4. **Port**: Make sure port 3000 is available

## 🛑 Stopping the System

- Close all command windows
- Or press `Ctrl+C` in each terminal
- Or use Task Manager to end Node.js and Python processes

## 🔧 Troubleshooting

If you encounter issues:
1. Check if port 3000 is in use
2. Verify all required files are present
3. Ensure Python and Node.js are properly installed
4. Check the console output for error messages 