@echo off
chcp 65001 >nul
powershell -NoProfile -Command "$d=$env:MD_STARTUP; if(-not $d){$d=[Environment]::GetFolderPath('Startup')}; $f=Join-Path $d 'MasaDeck.lnk'; if(Test-Path -LiteralPath $f){Remove-Item -LiteralPath $f; 'Tamam, MasaDeck artik kendiliginden baslamayacak.'}else{'Baslangicta MasaDeck yok.'}"
if not defined MD_STARTUP pause
