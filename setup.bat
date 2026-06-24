@echo off
cd /d "%~dp0"
npm install
npm run dist
echo.
echo Build complete. The installer will be in the dist folder.
pause
