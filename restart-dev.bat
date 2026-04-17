@echo off
echo Stopping all Node processes...
taskkill /F /IM node.exe >nul 2>&1

echo Waiting for processes to close...
timeout /t 3 /nobreak >nul

echo Deleting .next folder...
if exist .next (
    rmdir /s /q .next
    echo .next folder deleted
) else (
    echo .next folder not found
)

echo Starting dev server...
npm run dev
