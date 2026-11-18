#!/bin/bash
# 双击运行：启动 KidBuddy 原型本地服务并打开浏览器。
# 关闭这个终端窗口即停止服务。
cd "$(dirname "$0")" || exit 1

PORT=4400
URL="http://127.0.0.1:${PORT}/interaction.html"

if lsof -nP -iTCP:${PORT} -sTCP:LISTEN >/dev/null 2>&1; then
  echo "服务已在运行：${URL}"
  open "${URL}"
  exit 0
fi

open "${URL}"
exec python3 dev-server.py "${PORT}"
