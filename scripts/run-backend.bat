@echo off
rem Ejecuta el backend. Lo lanza iniciar-nickely.bat en una ventana minimizada.
setlocal
cd /d "%~dp0..\backend"
if not exist "%~dp0..\logs" mkdir "%~dp0..\logs"
set "LOG=%~dp0..\logs\backend.log"
echo [%date% %time%] Iniciando backend > "%LOG%"

rem Compila el JAR solo si no existe (primera vez o tras recompilar.bat).
if not exist "target\nickely-pos.jar" (
    echo [%date% %time%] Compilando backend por primera vez... >> "%LOG%"
    call mvnw.cmd -B -DskipTests package >> "%LOG%" 2>&1
    if errorlevel 1 (
        echo [%date% %time%] ERROR: fallo la compilacion del backend >> "%LOG%"
        exit /b 1
    )
)

rem Al encender la laptop PostgreSQL puede tardar en estar disponible;
rem si el backend se cae, se reintenta hasta 6 veces cada 10 segundos.
set /a INTENTO=0
:arrancar
set /a INTENTO+=1
echo [%date% %time%] Arrancando backend (intento %INTENTO%) >> "%LOG%"
java -jar target\nickely-pos.jar >> "%LOG%" 2>&1
if %INTENTO% GEQ 6 (
    echo [%date% %time%] El backend se detuvo demasiadas veces. Revisa este log. >> "%LOG%"
    exit /b 1
)
timeout /t 10 /nobreak >nul
goto arrancar
