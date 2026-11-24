#!/bin/bash
# 双击运行：启动 KidBuddy 原型本地服务并打开浏览器。
# 关闭这个终端窗口即停止服务。
cd "$(dirname "$0")" || exit 1

PORT=62528
URL="http://127.0.0.1:${PORT}/interaction.html"

if curl --noproxy '*' -fsS --max-time 2 -H 'Sec-Fetch-Dest: iframe' "${URL}?frame=phone" 2>/dev/null | cmp -s phone/views/shell.inc -; then
  exec open "${URL}"
fi

exec python3 dev-server.py "${PORT}" --open
