Write-Host "========================================" -ForegroundColor Cyan
Write-Host "    Walmart MallHub System Startup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "[1/4] Starting Node.js Backend Server..." -ForegroundColor Yellow
Start-Process cmd -ArgumentList "/k", "node server_simple.js" -WindowStyle Normal
Start-Sleep -Seconds 3

Write-Host "[2/4] Starting Python Detection Processes..." -ForegroundColor Yellow
Start-Process cmd -ArgumentList "/k", "python run_detection.py" -WindowStyle Normal
Start-Sleep -Seconds 2

Write-Host "[3/4] Opening Web Interfaces..." -ForegroundColor Yellow
Start-Process "http://localhost:3000"
Start-Sleep -Seconds 2
Start-Process "http://localhost:3000/admin"

Write-Host "[4/4] System Status Check..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "    System Startup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "🌐 User Interface: http://localhost:3000" -ForegroundColor White
Write-Host "🔧 Admin Panel: http://localhost:3000/admin" -ForegroundColor White
Write-Host "📊 API Health: http://localhost:3000/api/health" -ForegroundColor White
Write-Host ""
Write-Host "📱 Available Features:" -ForegroundColor Cyan
Write-Host "   • Real-time crowd monitoring" -ForegroundColor Gray
Write-Host "   • AI shopping assistant" -ForegroundColor Gray
Write-Host "   • Location-based store finder" -ForegroundColor Gray
Write-Host "   • Online shopping cart" -ForegroundColor Gray
Write-Host "   • Security alerts and monitoring" -ForegroundColor Gray
Write-Host ""
Write-Host "⚠️  To stop all processes, close the command windows" -ForegroundColor Yellow
Write-Host "   or press Ctrl+C in each terminal" -ForegroundColor Yellow
Write-Host ""
Read-Host "Press Enter to continue..." 