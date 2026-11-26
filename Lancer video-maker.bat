@echo off
chcp 65001 >NUL
cd /d "%~dp0"
title video-maker
if not exist ".next\BUILD_ID" (
  echo  Premier lancement : installation en cours...
  call "%~dp0Installer.bat" /auto
  if errorlevel 1 exit /b 1
)
echo.
echo  video-maker demarre sur http://127.0.0.1:3210
echo  Laisse cette fenetre ouverte pendant que tu travailles. Pour arreter : ferme-la.
echo.
start "" cmd /c "timeout /t 5 /nobreak >NUL & start http://127.0.0.1:3210"
call npm run start
pause
