@echo off
rem Double-click before you start working on this PC, to get changes made on the other PC.
cd /d "%~dp0"
git pull --rebase --autostash
echo.
echo This folder now has the latest version.
pause
