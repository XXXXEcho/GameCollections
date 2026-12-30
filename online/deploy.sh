#!/bin/bash
# 把当前这份代码（包括没提交的改动）发布到公网服务器，在 Git Bash 里跑：
#   GAME_SERVER=root@服务器地址 bash online/deploy.sh
# 发布会重启服务，正在打的牌局会断。旧版本留最近三份，想退回就把 current 指回去再重启。
set -euo pipefail
: "${GAME_SERVER:?先指定服务器，例如 GAME_SERVER=root@1.2.3.4}"
cd "$(dirname "$0")/.."
release=$(date +%Y%m%d-%H%M%S)
login=(ssh -i "${GAME_KEY:-$HOME/.ssh/gamecollections_server}" -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=12)
[ -n "${GAME_HOSTS:-}" ] && login+=(-o "UserKnownHostsFile=$GAME_HOSTS")

npm test > /dev/null || { echo '测试没过，没有发布。跑 npm test 看哪里不对'; exit 1; }

tar -czf - --exclude='*.test.mjs' --exclude='deploy.sh' package.json package-lock.json online \
  design/src design/canvas/project design/preview/support.js design/preview/sheet.html |
  "${login[@]}" "$GAME_SERVER" "set -e
    home=/opt/couyizhuo; new=\$home/releases/$release
    mkdir -p \$new; tar -xzmf - -C \$new --no-same-owner; cd \$new
    PATH=\$home/node/bin:\$PATH npm ci --omit=dev --ignore-scripts --no-audit --no-fund --loglevel=error --registry=https://registry.npmmirror.com
    chown -R root:root \$new; chmod -R u=rwX,go=rX \$new
    # 游戏账号只写自己的流水。目录独立于 releases，升级和回退都保留记录。
    account=\$(systemctl show couyizhuo -p User --value)
    test -n \"\$account\" && test \"\$account\" != root || { echo '未找到专用服务账号'; exit 1; }
    # ProtectSystem=strict 下，由 systemd 创建专用的可写日志目录。
    conf=/etc/systemd/system/couyizhuo.service.d/tycoon-logs.conf
    mkdir -p /etc/systemd/system/couyizhuo.service.d
    if [ ! -f \$conf ]; then
      printf '%s\\n' '[Service]' 'LogsDirectory=couyizhuo-tycoon' 'LogsDirectoryMode=0700' 'ExecStartPre=/usr/bin/test -w /var/log/couyizhuo-tycoon' > \$conf
      added_logs=1
      systemctl daemon-reload
    fi
    mkdir -p \$new/logs
    ln -s /var/log/couyizhuo-tycoon \$new/logs/tycoon
    old=\$(readlink \$home/current || true)
    ln -sfn releases/$release \$home/current
    if systemctl restart couyizhuo; then
      for i in 1 2 3 4 5 6 7 8; do sleep 1; curl -sf -o /dev/null -m 3 http://127.0.0.1:8767/ && ok=1 && break; done
    fi
    if [ -z \"\${ok:-}\" ]; then
      echo '新版本没起来，退回上一版'; journalctl -u couyizhuo -n 15 --no-pager -o cat
      if [ -n \"\${added_logs:-}\" ]; then rm -f \$conf; systemctl daemon-reload; fi
      [ -n \"\$old\" ] && ln -sfn \$old \$home/current && systemctl restart couyizhuo
      exit 1
    fi
    ls -1d \$home/releases/*/ | sort | head -n -3 | xargs -r rm -rf
    echo 发布好了 $release"
