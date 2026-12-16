#!/bin/bash
# 由 PDNS_* 环境变量生成 pdns.conf（下划线转连字符），与旧
# pschiffe/pdns-mysql 镜像的配置接口保持一致，compose 无需改 env。
set -eu

: "${PDNS_gmysql_host:=pdns-db}"
: "${PDNS_gmysql_port:=3306}"
export PDNS_gmysql_host PDNS_gmysql_port

# 等 MariaDB 就绪（密码走 MYSQL_PWD，不进进程参数）
until MYSQL_PWD="${PDNS_gmysql_password:-}" mariadb \
    -h "$PDNS_gmysql_host" -P "$PDNS_gmysql_port" \
    -u "${PDNS_gmysql_user:-pdns}" --skip-ssl -e ';' 2>/dev/null; do
  echo 'MariaDB is unavailable - sleeping' >&2
  sleep 3
done

conf=/etc/powerdns/pdns.conf
: > "$conf"
# 注意：compose 里有 PDNS_local-address 这类带连字符的变量名，
# dash 会丢弃它们，必须用 bash 执行本脚本。
env | grep '^PDNS_' | sort | while IFS='=' read -r key value; do
  name=$(printf '%s' "${key#PDNS_}" | tr '_' '-')
  printf '%s=%s\n' "$name" "$value" >> "$conf"
done
chown pdns: "$conf"
chmod 640 "$conf"

exec "$@"
