@echo off
rem Quita Nickely POS del inicio automatico de Windows.
set "LNK=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\Nickely POS.lnk"
if exist "%LNK%" (
    del "%LNK%"
    echo Auto-arranque eliminado.
) else (
    echo El auto-arranque no estaba instalado.
)
pause
