@echo off
echo ==============================================================================
echo        KUZU PHONICS - CLOUD HOSTING LAUNCH SCRIPT
echo        Apex Authority: DIET Gangtok, Government of Sikkim
echo ==============================================================================
echo.

where docker >nul 2>&1
if %ERRORLEVEL% equ 0 (
    echo [DOCKER DETECTED] Launching containerized stack (Node.js API + PostgreSQL 16)...
    docker compose up -d --build
    echo.
    echo [SUCCESS] Kuzu Phonics is running in Docker:
    echo   Web App & API: http://localhost:5000
    echo   PostgreSQL DB: localhost:5432
    echo.
    echo To view logs: docker compose logs -f
    pause
    exit /b 0
)

echo [LOCAL MODE] Starting Kuzu Phonics on native Node.js...
node backend/src/server.js
pause

