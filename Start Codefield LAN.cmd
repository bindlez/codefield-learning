@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Node.js 22 or newer is required. Install it from https://nodejs.org/ and try again.
  pause
  exit /b 1
)
echo Starting Codefield for this trusted local network...
echo Open the LAN address printed below on your phone or second computer.
echo.
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "for ($i = 0; $i -lt 40; $i++) { try { Invoke-WebRequest -Uri 'http://127.0.0.1:8765/api/health' -UseBasicParsing -TimeoutSec 1 | Out-Null; Start-Process 'http://127.0.0.1:8765/app/'; break } catch { Start-Sleep -Milliseconds 500 } }"
node server.js --lan
pause
