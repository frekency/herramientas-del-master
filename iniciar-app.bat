@echo off
chcp 65001 >nul
title Herramientas del Master
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo No se encuentra Node.js en este equipo.
  echo Instalalo desde https://nodejs.org/ y vuelve a abrir este archivo.
  echo.
  pause
  exit /b 1
)
node "%~dp0tools\servir.mjs" %*
echo.
echo El servidor se ha detenido.
pause
