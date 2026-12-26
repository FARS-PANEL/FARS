#!/usr/bin/env bash
set -eu
port=${1:-4545}
[[ $port =~ ^[0-9]{1,5}$ ]] && ((10#$port>0 && 10#$port<=65535)) || exit 2
port=$((10#$port))
command -v ss >/dev/null || { echo "Install iproute2 first" >&2; exit 1; }
echo 'UTC | TCP listener | UDP listener | established | host cumulative TCP resets'
for ((i=0;i<37;i++)); do
 echo "$(date -u +%T) $(ss -H -ltn "sport = :$port" | wc -l) $(ss -H -lun "sport = :$port" | wc -l) $(ss -Htn state established "sport = :$port" |wc -l) $(awk '$1=="Tcp:" && $2=="RtoAlgorithm"{for(j=2;j<=NF;j++)if($j=="OutRsts")c=j;next} $1=="Tcp:" && c && $c~/^[0-9]+$/{print $c;seen=1;exit} END{if(!seen)print "N/A"}' /proc/net/snmp)"
 ((i==36)) || sleep 10
done
for c in $(docker ps --format '{{.Names}}' | grep -E '(^node$|fars-node|pg-node|fars-panel.*fars-panel)' || true); do
 docker inspect -f '{{.Name}} restarts={{.RestartCount}} oom={{.State.OOMKilled}} started={{.State.StartedAt}}' "$c"
 docker logs --since 7m --tail 20000 "$c" 2>&1 | awk '{x=tolower($0);if(x~/eof/)e++;if(x~/restart|core.*stopped|starting node/)r++;if(x~/timeout|timed out/)t++}END{print "EOF",e+0,"restart-related",r+0,"timeout",t+0}'
done
