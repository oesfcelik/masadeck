@echo off
rem Bilgisayar acilinca calisir. baslat.cmd ile ayni is, ama tarayici acmaz. MasaDeck penceresiz calisir, simgesi saatin yaninda.
chcp 65001 >nul
cd /d "%~dp0"
title MasaDeck
node server\baslat.mjs
