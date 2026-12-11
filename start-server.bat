@echo off
cd /d "%~dp0"
title Athena Central Library Backend Server (Port 5000)
echo ================================================================
echo  Starting Athena Central Library Management System Backend...
echo ================================================================
if not exist node_modules (
  echo Installing Node.js dependencies...
  call npm install
)
node server.js
pause
