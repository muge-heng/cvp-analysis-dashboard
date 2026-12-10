@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ==================================================
echo   管理会计 · 本量利 (CVP) 交互式分析面板启动器
echo ==================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [错误] 未检测到 Node.js，请先安装 Node.js 18+，或直接双击打开同目录下的：
  echo        CVP本量利分析面板-单文件版.html
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/2] 首次运行，正在安装依赖包...
  call npm install
  if %errorlevel% neq 0 (
    echo [错误] 依赖安装失败，请检查网络或改用单文件 HTML 版。
    pause
    exit /b 1
  )
)

echo [2/2] 正在启动本地服务器并自动打开浏览器 (Ctrl+C 可退出)...
call npm run dev -- --open
pause
