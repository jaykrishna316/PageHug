@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  School Mascot needs Node.js. Install it from https://nodejs.org , then run this again.
  echo.
  pause
  exit /b 1
)
if not exist node_modules (
  echo  First run: downloading the app runtime. This takes a minute...
  call npm install
)
start "School Mascot" /min cmd /c "npm start"
