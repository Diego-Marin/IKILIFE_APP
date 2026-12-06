@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0APLICAR_CAMBIOS.ps1"
if errorlevel 1 echo ERROR: no se pudo aplicar la actualizacion.
pause
