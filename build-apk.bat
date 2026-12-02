@echo off
echo ==============================================================================
echo        KUZU PHONICS - ANDROID APK AUTOMATED BUILD SCRIPT
echo        Apex Authority: DIET Gangtok, Government of Sikkim
echo ==============================================================================
echo.

echo [1/3] Syncing latest Web Application assets into native Android project...
call npx cap sync android
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Capacitor sync failed! Please check npm packages.
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo [2/3] Checking for Java / Android SDK...
where java >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [NOTICE] Java is not installed in your Windows PATH.
    echo.
    echo To build the APK locally:
    echo   1. Install Android Studio (https://developer.android.com/studio) OR OpenJDK 17.
    echo   2. Run 'npx cap open android' to open the project in Android Studio.
    echo   3. Click 'Build' -> 'Build Bundle(s) / APK(s)' -> 'Build APK(s)'.
    echo.
    echo Alternatively, push this project to GitHub:
    echo   The included GitHub Action (.github/workflows/build-apk.yml) will
    echo   automatically compile and build the APK in the cloud for you!
    echo.
    pause
    exit /b 0
)

echo [3/3] Compiling Android APK with Gradle Wrapper...
cd android
call gradlew.bat assembleDebug
cd ..

if exist "android\app\build\outputs\apk\debug\app-debug.apk" (
    echo.
    echo ==============================================================================
    echo [SUCCESS] APK BUILT SUCCESSFULLY!
    echo Output Location:
    echo   android\app\build\outputs\apk\debug\app-debug.apk
    echo ==============================================================================
) else (
    echo [INFO] Gradle build finished. Check android/app/build/outputs/ for generated files.
)

pause

