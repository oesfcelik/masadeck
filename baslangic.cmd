@echo off
rem Bilgisayar acilinca calisir. baslat.cmd ile ayni is, ama tarayici acmaz.
chcp 65001 >nul
cd /d "%~dp0"
title MasaDeck
echo MasaDeck calisiyor. Bu pencereyi kapatirsan telefon baglantisi kesilir.
node server\index.js
