@echo off
echo ========================================
echo   Clean Start Frontend (No Delete)
echo ========================================
echo.

echo Step 1: Stopping all Node processes...
taskkill /F /IM node.exe >nul 2>&1
timeout /t 3 /nobreak >nul
echo Done.
echo.

echo Step 2: Installing missing packages...
call npm install @radix-ui/react-checkbox
echo Done.
echo.

echo Step 3: Starting dev server...
echo Frontend will be available at: http://localhost:3000
echo.
echo NOTE: If you see build errors, press Ctrl+C and run:
echo   restart-dev-force.bat
echo.
npm run dev
