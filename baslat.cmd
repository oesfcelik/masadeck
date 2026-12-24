@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js bulunamadi. https://nodejs.org adresinden 22 veya ustunu kurup tekrar dene. & pause & exit /b 1)
node -e "process.exit(parseInt(process.versions.node)>=22?0:1)" || (echo Node.js surumun eski. https://nodejs.org adresinden 22 veya ustunu kur. & pause & exit /b 1)
title MasaDeck
echo MasaDeck aciliyor. Bu pencere acik kaldigi surece calisir, kapatinca durur.
node server\index.js --ac
if errorlevel 1 pause
