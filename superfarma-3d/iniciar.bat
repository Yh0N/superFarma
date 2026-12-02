@echo off
title SuperFarma 3D
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo [ERROR] Node.js no esta instalado.
  echo Descargalo gratis en:  https://nodejs.org  (version LTS) e instalalo.
  echo.
  pause
  exit /b
)

powershell -NoProfile -Command "try { (Invoke-WebRequest -Uri 'http://localhost:5175' -UseBasicParsing -TimeoutSec 2) | Out-Null; exit 0 } catch { exit 1 }"
if "%errorlevel%"=="0" (
  echo La app ya esta abierta. Abriendo el navegador...
  start "" "http://localhost:5175"
  exit /b
)

if not exist node_modules (
  echo.
  echo Instalando dependencias... (solo la primera vez, puede tardar 1-2 minutos)
  echo.
  call npm install --no-fund --no-audit
)

echo.
echo Abriendo SuperFarma 3D en tu navegador...
start "" /b powershell -NoProfile -Command "Start-Sleep -Seconds 5; Start-Process 'http://localhost:5175'"
echo.
echo Cierra esta ventana para detener la vista 3D.
echo.
npm run dev
pause
