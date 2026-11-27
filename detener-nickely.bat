@echo off
rem Detiene el backend y el frontend de Nickely POS.
echo Deteniendo Nickely POS...
taskkill /FI "WINDOWTITLE eq Nickely Backend*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq Nickely Frontend*" /T /F >nul 2>&1

rem Respaldo: libera los puertos 8080 y 3000 si algo quedo escuchando.
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /R /C:":8080 .*LISTENING"') do taskkill /PID %%p /T /F >nul 2>&1
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /R /C:":3000 .*LISTENING"') do taskkill /PID %%p /T /F >nul 2>&1

echo Listo.
timeout /t 2 /nobreak >nul
