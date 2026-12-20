@echo off
title Fit Station Launcher
echo Starting Fit Station Backend (Port 4000)...
start "Fit Station API (4000)" cmd /k "cd /d %~dp0server && set NODE_OPTIONS=--use-system-ca && npm run dev"

timeout /t 3 /nobreak >nul

echo Starting Fit Station Frontend (Port 5173)...
start "Fit Station Web (5173)" cmd /k "cd /d %~dp0client && set NODE_OPTIONS=--use-system-ca && npm run dev"

timeout /t 3 /nobreak >nul
start http://localhost:5173
echo Fit Station is running! Keep the two terminal windows open.
