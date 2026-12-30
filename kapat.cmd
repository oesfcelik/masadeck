@echo off
rem Arka planda calisan MasaDeck'i kapatir. Saatin yanindaki simgeye sag tiklamak da ayni isi yapar.
chcp 65001 >nul
cd /d "%~dp0"
node server\baslat.mjs --kapat
pause
