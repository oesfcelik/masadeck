@echo off
rem Oturum acilinca MasaDeck kucultulmus pencerede kendiliginden baslar. Yonetici izni istemez.
chcp 65001 >nul
set "MD_DIR=%~dp0"
powershell -NoProfile -Command "$ErrorActionPreference='Stop'; $d=$env:MD_STARTUP; if(-not $d){$d=[Environment]::GetFolderPath('Startup')}; $s=(New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $d 'MasaDeck.lnk')); $s.TargetPath=Join-Path $env:MD_DIR 'baslangic.cmd'; $s.WorkingDirectory=$env:MD_DIR; $s.WindowStyle=7; $s.Save()"
if errorlevel 1 (echo Eklenemedi.) else (echo Tamam. Bilgisayar acilinca MasaDeck kendiliginden baslayacak. Vazgecersen: baslangictan-cikar.cmd)
if not defined MD_STARTUP pause
