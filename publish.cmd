@echo off
rem Double-click to put every change in this folder on the website.
cd /d "%~dp0"
git pull --rebase --autostash
git add -A
git commit -m "Update %date% %time%"
git push
echo.
echo Done. The website updates in about a minute.
pause
