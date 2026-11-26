@echo off
chcp 65001 >nul
title Installation du moteur video
cd /d "%~dp0usine"
echo.
echo Installation du moteur video (2 a 5 minutes, connexion internet necessaire)...
echo.
call npm install
if errorlevel 1 (
  echo.
  echo Echec de l installation. Verifie que Node.js est installe : tape "node -v" dans un terminal.
  pause
  exit /b 1
)
echo.
echo Termine.
pause
