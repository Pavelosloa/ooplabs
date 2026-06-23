@echo off
echo === Building Lab 5 ===
echo Compiling app.ts...
call npx tsc -p tsconfig.json
if %errorlevel% neq 0 (
  echo ERROR: Compilation failed
  exit /b 1
)
echo Signing plugins...
for %%f in (plugins\*.js) do (
  echo   Signing %%f...
  node sign-plugin.mjs "%%f"
  if %errorlevel% neq 0 (
    echo ERROR: Signing %%f failed
    exit /b 1
  )
)
echo === Done ===
