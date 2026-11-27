@echo off
rem Ejecuta el frontend. Lo lanza iniciar-nickely.bat en una ventana minimizada.
setlocal
cd /d "%~dp0..\frontend"
if not exist "%~dp0..\logs" mkdir "%~dp0..\logs"
set "LOG=%~dp0..\logs\frontend.log"
echo [%date% %time%] Iniciando frontend > "%LOG%"

if not exist "node_modules" (
    echo [%date% %time%] Instalando dependencias npm... >> "%LOG%"
    call npm install --no-audit --no-fund >> "%LOG%" 2>&1
    if errorlevel 1 exit /b 1
)

rem Compila la version optimizada solo si no existe dist\.
if not exist "dist\index.html" (
    echo [%date% %time%] Compilando frontend... >> "%LOG%"
    call npm run build >> "%LOG%" 2>&1
    if errorlevel 1 exit /b 1
)

rem Sirve dist\ en http://localhost:3000
call npm run preview >> "%LOG%" 2>&1
