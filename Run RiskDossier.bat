@echo off
setlocal
pushd "%~dp0" || exit /b 1

set "wsl=%SystemRoot%\System32\wsl.exe"
if exist "%SystemRoot%\Sysnative\wsl.exe" set "wsl=%SystemRoot%\Sysnative\wsl.exe"
"%wsl%" --distribution Ubuntu-24.04 --exec bash ./scripts/run-wsl.sh
set "status=%ERRORLEVEL%"
popd
if "%status%"=="0" exit /b 0
if "%status%"=="130" exit /b 0
if "%status%"=="143" exit /b 0
echo.
echo RiskDossier stopped with an error. See the message above.
echo If Ubuntu 24.04 is missing, run: wsl --install -d Ubuntu-24.04
pause
exit /b %status%
