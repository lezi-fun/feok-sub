# alpha PowerDNS 镜像：官方 auth-51 源，与 bravo/charlie 原生安装同版本。
# pschiffe/pdns-mysql 的 Fedora 包停在 5.1.5，故自建。
FROM ubuntu:24.04

ARG PDNS_VERSION=5.1.8-1pdns.ubuntu24.04

RUN apt-get update \
  && apt-get install -y --no-install-recommends curl gnupg ca-certificates \
  && install -d /etc/apt/keyrings \
  && curl -fsSL https://repo.powerdns.com/FD380FBB-pub.asc \
       | gpg --dearmor -o /etc/apt/keyrings/powerdns.gpg \
  && echo "deb [signed-by=/etc/apt/keyrings/powerdns.gpg] https://repo.powerdns.com/ubuntu noble-auth-51 main" \
       > /etc/apt/sources.list.d/powerdns.list \
  && printf 'Package: pdns-*\nPin: origin repo.powerdns.com\nPin-Priority: 600\n' \
       > /etc/apt/preferences.d/powerdns \
  && apt-get update \
  && apt-get install -y --no-install-recommends \
       pdns-server=${PDNS_VERSION} \
       pdns-backend-mysql=${PDNS_VERSION} \
       mariadb-client \
  && apt-get purge -y curl gnupg \
  && apt-get autoremove -y \
  && rm -rf /var/lib/apt/lists/*

COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh \
  && mkdir -p /run/pdns /etc/powerdns \
  && chown -R pdns: /run/pdns /etc/powerdns

ENV PDNS_guardian=yes \
    PDNS_setuid=pdns \
    PDNS_setgid=pdns \
    PDNS_launch=gmysql

EXPOSE 53 53/udp
HEALTHCHECK --interval=15s --timeout=5s --retries=5 --start-period=20s \
  CMD ["pdns_control", "ping"]
ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["/usr/sbin/pdns_server", "--config-dir=/etc/powerdns"]
