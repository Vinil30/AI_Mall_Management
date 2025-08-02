# MallHub Security System - Setup Guide

This guide will help you set up and run the MallHub Security System with real-time Python detection processes and web interface integration.

## 🚀 Quick Start

### Option 1: Automated Setup (Recommended)
1. **Run the batch file** (Windows):
   ```bash
   start_system.bat
   ```
   This will automatically:
   - Install Node.js dependencies
   - Start the web server
   - Start Python detection processes
   - Open the admin panel

### Option 2: Manual Setup
Follow the steps below for manual setup.

## 📋 Prerequisites

### Required Software
- **Python 3.8+** with pip
- **Node.js 14+** with npm
- **Git** (for cloning)

### Required Files
Ensure these files are in your project directory:
- `crowd_footage.mp4` - Video file for analysis
- `yolov8n.pt` - YOLO model file
- `yolov8s.pt` - Alternative YOLO model (optional)

## 🔧 Installation

### 1. Install Python Dependencies
```bash
pip install -r requirements.txt
```

### 2. Install Node.js Dependencies
```bash
npm install
```

### 3. Test Your Environment
```bash
python test_python.py
```
This will verify that all dependencies are correctly installed.

## 🎯 Running the System

### Step 1: Start the Web Server
```bash
node server_simple.js
```
The server will start on `http://localhost:3000`

### Step 2: Start Python Detection Processes

#### Option A: Run All Processes Together
```bash
python run_detection.py
```
This starts both crowd monitoring and security detection.

#### Option B: Run Individual Processes
```bash
# Crowd monitoring (entry/exit counting)
python mall_status.py

# Security detection (thief detection)
python thief_detection.py
```

### Step 3: Access the Web Interface
- **Admin Panel**: http://localhost:3000/admin.html
- **User Panel**: http://localhost:3000/index.html

## 📊 Real-Time Features

### Live Data Updates
The system provides real-time updates in the web interface:

1. **Crowd Monitoring**:
   - Entry/exit counts
   - Total people inside
   - Crowd alerts when limit exceeded

2. **Security Monitoring**:
   - Live camera feeds
   - AI detection alerts
   - Suspicious behavior detection

3. **Video Feeds**:
   - Entry analysis video
   - Exit analysis video
   - Security camera feeds

### Data Flow
```
Python Detection → status.json → Backend API → Web Interface
```

## 🔍 Troubleshooting

### Common Issues

#### 1. Python Dependencies Not Found
```bash
# Reinstall requirements
pip install -r requirements.txt --force-reinstall
```

#### 2. Video Files Not Loading
- Ensure `crowd_footage.mp4` exists in the project directory
- Check file permissions
- Verify video format is supported (MP4 recommended)

#### 3. YOLO Model Not Loading
- Ensure `yolov8n.pt` exists in the project directory
- Check file size (should be ~6MB)
- Try downloading the model again if corrupted

#### 4. Backend Connection Issues
- Ensure Node.js server is running on port 3000
- Check firewall settings
- Verify no other service is using port 3000

#### 5. Video Feeds Not Displaying
- Check browser console for errors
- Ensure video files are accessible via `/video/` endpoint
- Try refreshing the page

### Debug Mode
Run with verbose logging:
```bash
# Python processes with debug output
python -u mall_status.py
python -u thief_detection.py

# Node.js server with debug
DEBUG=* node server_simple.js
```

## 📁 File Structure

```
opencv/
├── Python Detection Files
│   ├── mall_status.py          # Crowd monitoring
│   ├── thief_detection.py      # Security detection
│   ├── run_detection.py        # Process coordinator
│   └── test_python.py          # Environment test
├── Web Server
│   ├── server_simple.js        # Main server
│   ├── package.json            # Node.js dependencies
│   └── requirements.txt        # Python dependencies
├── Web Interface
│   └── public/
│       ├── admin.html          # Admin panel
│       ├── index.html          # User panel
│       ├── admin.js            # Admin functionality
│       └── styles.css          # Styling
├── Data Files
│   ├── crowd_footage.mp4       # Video for analysis
│   ├── yolov8n.pt             # YOLO model
│   └── data/                   # JSON data storage
└── Output Files
    ├── entry_output.mp4        # Processed entry video
    ├── exit_output.mp4         # Processed exit video
    ├── status.json             # Live status data
    └── mall_log.csv            # Crowd data log
```

## 🔄 Process Management

### Starting All Processes
```bash
# Windows
start_system.bat

# Linux/Mac
./start_system.sh
```

### Stopping Processes
- **Windows**: Close the command windows
- **Linux/Mac**: Press `Ctrl+C` in each terminal
- **Python**: Press `q` to quit detection processes

### Monitoring Processes
- Check terminal output for real-time status
- Monitor `status.json` for live data
- View web interface for visual updates

## 📈 Performance Optimization

### For Better Performance
1. **Use GPU acceleration** (if available):
   ```bash
   pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118
   ```

2. **Adjust video processing**:
   - Modify `SKIP_N` in `mall_status.py` to process fewer frames
   - Reduce video resolution for faster processing

3. **Optimize YOLO model**:
   - Use `yolov8n.pt` for faster inference
   - Adjust confidence threshold in detection scripts

## 🛡️ Security Features

### Real-Time Detection
- **Crowd Monitoring**: Tracks entry/exit patterns
- **Suspicious Behavior**: Detects erratic movement
- **Loitering Detection**: Identifies people staying too long
- **Alert System**: Real-time notifications

### Data Privacy
- All processing is done locally
- No video data is transmitted
- Only metadata (counts, alerts) is sent to web interface

## 📞 Support

If you encounter issues:

1. **Run the test script**: `python test_python.py`
2. **Check the logs**: Look for error messages in terminal output
3. **Verify dependencies**: Ensure all required files are present
4. **Restart processes**: Stop and restart both server and Python processes

## 🎉 Success Indicators

When everything is working correctly, you should see:

1. **Terminal Output**:
   ```
   ✅ Backend connection successful
   🚀 Starting mall_status...
   🚀 Starting thief_detection...
   📡 Status sent: X people inside
   ```

2. **Web Interface**:
   - Live crowd counts updating every 2-5 seconds
   - Video feeds displaying processed footage
   - Real-time alerts appearing in security section

3. **Data Files**:
   - `status.json` updating with current counts
   - Video output files being generated
   - Log files recording activity

---

**Happy Monitoring! 🎯** 