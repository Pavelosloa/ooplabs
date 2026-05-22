@echo off
REM Compile script for all OOP labs (Windows)
REM Run: compile.bat

echo ===================================
echo Compiling OOP Labs - Bird System
echo ===================================

echo.
echo Compiling shared modules...
call tsc shared/birds.ts shared/serializer.ts shared/plugin-system.ts shared/processor-system.ts shared/design-patterns.ts --module es6 --target es6 --skipLibCheck

echo.
echo Compiling Lab 3 (JSON Serialization)...
call tsc lab3/app.ts --module es6 --target es6 --skipLibCheck

echo.
echo Compiling Lab 4 (Plugin System)...
call tsc lab4/app.ts --module es6 --target es6 --skipLibCheck
call tsc lab4/plugins/parrot-plugin.ts --module es6 --target es6 --skipLibCheck
call tsc lab4/plugins/penguin-plugin.ts --module es6 --target es6 --skipLibCheck

echo.
echo Compiling Lab 5 (Processor Plugins)...
call tsc lab5/app.ts --module es6 --target es6 --skipLibCheck
call tsc lab5/processors/xml-transform-plugin.ts --module es6 --target es6 --skipLibCheck
call tsc lab5/processors/base64-encoder-plugin.ts --module es6 --target es6 --skipLibCheck
call tsc lab5/processors/compression-plugin.ts --module es6 --target es6 --skipLibCheck

echo.
echo Compiling Lab 6 (Design Patterns)...
call tsc lab6/app.ts --module es6 --target es6 --skipLibCheck

echo.
echo ===================================
echo Compilation complete!
echo ===================================
echo.
echo To run the labs:
echo 1. Start a local server:
echo    npx http-server -p 8080
echo.
echo 2. Open in browser:
echo    http://localhost:8080/lab3/
echo    http://localhost:8080/lab4/
echo    http://localhost:8080/lab5/
echo    http://localhost:8080/lab6/
echo.
pause
