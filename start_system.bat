@echo off
echo ========================================
echo    Walmart MallHub System Startup
echo ========================================
echo.

echo [1/4] Starting Node.js Backend Server...
start cmd /k "node server_simple.js"
timeout /t 3 /nobreak >nul

echo [2/5] Starting Python Detection Processes...
start cmd /k "python mall_status.py"
start cmd /k "python thief_detection.py"
timeout /t 2 /nobreak >nul

echo [3/5] Starting MJPEG Live Video Server...
start cmd /k "python mjpeg_server.py"
timeout /t 2 /nobreak >nul

echo [4/5] Opening Web Interfaces...
start "User Interface" http://localhost:3000
timeout /t 2 /nobreak >nul
start "Admin Panel" http://localhost:3000/admin

echo [5/5] System Status Check...
timeout /t 5 /nobreak >nul
echo.
echo ========================================
echo    System Startup Complete!
echo ========================================
echo.
echo 🌐 User Interface: http://localhost:3000
echo 🔧 Admin Panel: http://localhost:3000/admin
echo 📊 API Health: http://localhost:3000/api/health
echo.
echo 📱 Available Features:
echo    • Real-time crowd monitoring
echo    • AI shopping assistant
echo    • Location-based store finder
echo    • Online shopping cart
echo    • Security alerts and monitoring
echo.
echo ⚠️  To stop all processes, close the command windows
echo    or press Ctrl+C in each terminal
echo.
pause