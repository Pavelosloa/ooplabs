@echo off
echo === Building Lab 4 ===

REM Compile main app
echo Compiling app.ts...
call npx tsc -p tsconfig.json
if %errorlevel% neq 0 (
  echo ERROR: Main app compilation failed
  exit /b 1
)

REM Compile plugins
echo Compiling plugins...
for %%f in (plugins\*.ts) do (
  echo   Compiling %%f...
  call npx tsc "%%f" --target ES2015 --module none --skipLibCheck --ignoreConfig
  if %errorlevel% neq 0 (
    echo ERROR: Plugin %%f compilation failed
    exit /b 1
  )
)

REM Sign plugins
echo Signing plugins...
for %%f in (plugins\*.js) do (
  echo   Signing %%f...
  node sign-plugin.mjs "%%f"
)

echo === Lab 4 build complete ===
echo Open index.html in a browser (use a local server for crypto.subtle support)
