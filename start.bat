@echo off
title KlassSocial
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [FEL] Node.js hittades inte.
  echo Installera Node.js fran https://nodejs.org och proba igen.
  pause
  exit /b 1
)

echo.
echo  =============================================
echo    KlassSocial startar pa http://localhost:3000
echo  =============================================
echo.
timeout /t 1 /nobreak >nul
start "" http://localhost:3000
node server.js
pause
