@echo off
cd /d "%~dp0usine"
echo Fabrication de toutes les videos de scripts\a-faire ...
call npm run lot
pause
