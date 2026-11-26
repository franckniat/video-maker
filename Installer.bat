@echo off
chcp 65001 >NUL
cd /d "%~dp0"
title video-maker - installation
echo.
echo  === Installation de video-maker ===
echo.
where node >NUL 2>NUL
if errorlevel 1 (
  echo  Node.js est introuvable. Installe la version LTS depuis https://nodejs.org puis relance ce fichier.
  pause
  exit /b 1
)
for /f "delims=" %%v in ('node --version') do echo  Node.js %%v detecte.
if not exist "video-maker.config.json" copy /y "video-maker.config.example.json" "video-maker.config.json" >NUL
if not exist "atelier\cles.txt" copy /y "atelier\modele-cles.txt" "atelier\cles.txt" >NUL
echo.
echo  1/3  Modules de l'application (npm install)...
call npm install
if errorlevel 1 goto echec_reseau
echo.
echo  2/3  Moteur video (atelier\usine, npm install)...
pushd "atelier\usine"
call npm install
if errorlevel 1 (
  popd
  goto echec_reseau
)
popd
echo.
echo  3/3  Construction de l'application (npm run build)...
call npm run build
if errorlevel 1 (
  echo.
  echo  ECHEC de la construction. Copie le message ci-dessus pour le faire analyser.
  pause
  exit /b 1
)
echo.
echo  Installation terminee.
if /i "%~1"=="/auto" exit /b 0
echo  Double-clique maintenant sur "Lancer video-maker.bat".
pause
exit /b 0

:echec_reseau
echo.
echo  ECHEC de npm install. Verifie ta connexion internet puis relance ce fichier.
pause
exit /b 1
