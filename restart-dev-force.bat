@echo off
echo ========================================
echo   Force Restart Frontend (OneDrive Fix)
echo ========================================
echo.

echo Step 1: Stopping all Node processes...
taskkill /F /IM node.exe >nul 2>&1
echo Done.
echo.

echo Step 2: Waiting for file locks to release...
timeout /t 5 /nobreak >nul
echo Done.
echo.

echo Step 3: Attempting to delete .next folder...
if exist .next (
    echo Trying normal delete...
    rmdir /s /q .next 2>nul
    
    if exist .next (
        echo Normal delete failed. Trying force delete...
        timeout /t 2 /nobreak >nul
        
        REM Try multiple times
        for /L %%i in (1,1,3) do (
            if exist .next (
                echo Attempt %%i...
                rmdir /s /q .next 2>nul
                timeout /t 2 /nobreak >nul
            )
        )
        
        if exist .next (
            echo WARNING: Could not delete .next folder completely.
            echo This is OK - Next.js will rebuild what it needs.
            echo.
        ) else (
            echo .next folder deleted successfully!
            echo.
        )
    ) else (
        echo .next folder deleted successfully!
        echo.
    )
) else (
    echo .next folder not found (already clean).
    echo.
)

echo Step 4: Installing missing packages...
call npm install @radix-ui/react-checkbox
echo.

echo Step 5: Starting dev server...
echo Frontend will be available at: http://localhost:3000
echo.
npm run dev
