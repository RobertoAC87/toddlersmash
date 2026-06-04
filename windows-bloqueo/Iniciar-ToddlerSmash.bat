@echo off
REM ============================================================
REM  ToddlerSmash - Iniciar en modo kiosco + bloqueo (Windows)
REM ============================================================
REM  Edita la linea de abajo (URL) y pon la direccion de TU juego
REM  ya publicado en Railway, por ejemplo:
REM     set URL=https://toddlersmash-production.up.railway.app
REM
REM  Si quieres probar sin publicar, puedes usar el archivo local:
REM     set URL=file:///C:/ruta/a/index.html
REM ============================================================

set URL=https://toddlersmash.up.railway.app/

REM --- 1. Inicia el bloqueo de teclado (requiere AutoHotkey v2 instalado) ---
start "" "%~dp0ToddlerSmash-Bloqueo.ahk"

REM --- 2. Busca Chrome en las rutas habituales ---
set CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe"
if not exist %CHROME% set CHROME="C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"

REM --- 3. Lanza Chrome en modo kiosco (pantalla completa blindada) ---
%CHROME% --kiosk --disable-pinch --overscroll-history-navigation=0 --no-first-run --disable-features=TranslateUI %URL%

REM Al cerrar Chrome, termina tambien el bloqueo
taskkill /im AutoHotkey*.exe /f >nul 2>&1
