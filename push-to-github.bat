@echo off
cd /d "c:\Users\Firass\Desktop\4eme\Hospital-Management-main\Hospital-Management-main"

REM Initialize git if not already initialized
if not exist .git (
    echo Initializing Git repository...
    git init
)

REM Add remote if not exists
git remote add origin https://github.com/angeloo31/Hospital-Management.git 2>nul || git remote set-url origin https://github.com/angeloo31/Hospital-Management.git

REM Create and switch to jdida branch
git checkout -b jdida 2>nul || git checkout jdida

REM Stage all changes
git add -A

REM Commit
git commit -m "Upgrade: Add Medical Analysis Request feature - Backend API, Database model, and Frontend components for requesting medical tests/analyses"

REM Push to remote
git push -u origin jdida

echo.
echo Done! Check https://github.com/angeloo31/Hospital-Management/branches
pause
