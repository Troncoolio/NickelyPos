@echo off
rem =====================================================================
rem  Nickely POS - Inicia backend (Spring Boot) y frontend (React) a la vez
rem  y abre el navegador cuando ambos estan listos.
rem  Este es el archivo que se coloca en la carpeta de Inicio de Windows
rem  (ver instalar-autoarranque.bat).
rem =====================================================================
chcp 65001 >nul
title Nickely POS - Iniciando
setlocal
set "ROOT=%~dp0"
if not exist "%ROOT%logs" mkdir "%ROOT%logs"

rem Si ya esta corriendo, solo abre el navegador.
curl -sf -o nul http://localhost:8080/api/health && (
    start "" http://localhost:3000
    exit /b 0
)

echo Iniciando servidor backend (Spring Boot, puerto 8080)...
start "Nickely Backend" /min cmd /c ""%ROOT%scripts\run-backend.bat""

echo Iniciando servidor frontend (React, puerto 3000)...
start "Nickely Frontend" /min cmd /c ""%ROOT%scripts\run-frontend.bat""

echo.
echo Esperando a que el sistema este listo.
echo (La primera vez puede tardar varios minutos porque compila todo.)
set /a INTENTOS=0

:esperar
timeout /t 3 /nobreak >nul
set /a INTENTOS+=1
curl -sf -o nul http://localhost:8080/api/health || goto siguiente
curl -s -o nul http://localhost:3000 || goto siguiente
goto listo

:siguiente
if %INTENTOS% GEQ 200 goto tarde
<nul set /p "=."
goto esperar

:listo
echo.
echo Nickely POS listo en http://localhost:3000
start "" http://localhost:3000
exit /b 0

:tarde
echo.
echo El sistema no respondio despues de 10 minutos.
echo Revisa los archivos logs\backend.log y logs\frontend.log
pause
exit /b 1
