#!/usr/bin/env bash
# Demo load balancing + failover. Jalankan dari folder root repo: bash scripts/demo-loadbalance.sh
URL=${1:-http://localhost}

echo "== 1) 10 request: lihat 2 replika melayani bergantian =="
for i in $(seq 1 10); do curl -s "$URL/api/ping"; echo; done

VICTIM=$(docker compose ps -q inventory | head -n 1)
echo
echo "== 2) Mematikan 1 replika: $(docker inspect -f '{{.Name}}' "$VICTIM") =="
docker stop "$VICTIM" > /dev/null

echo "== 3) 10 request lagi: aplikasi harus tetap menjawab =="
for i in $(seq 1 10); do curl -s -w "  (HTTP %{http_code})\n" "$URL/api/ping"; done

echo
echo "== 4) Menyalakan kembali replika =="
docker start "$VICTIM" > /dev/null
docker compose ps
