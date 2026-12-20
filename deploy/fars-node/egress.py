"""Owner-managed IPv4 routes for wg0 only. No changes to the main table."""
import ipaddress
import json
import os
import re
import subprocess
import threading
import time
from pathlib import Path

state = Path('/var/lib/fars-node/egress.json')
mutex = threading.Lock()
slots = [*range(27000,27016),27141]


def run(*args, stdin=None):
    return subprocess.run(args, input=stdin, text=True, capture_output=True, timeout=5, check=True).stdout


def links():
    out = {}
    for link in json.loads(run('ip','-j','-d','link','show')):
        n = link['ifname']
        if (link.get('linkinfo',{}).get('info_kind')=='wireguard' and n not in ('wg0','block','direct')
                and re.fullmatch('[a-zA-Z][a-zA-Z0-9_.-]{0,14}', n)):
            out[n] = dict(up='UP' in link['flags'])
    return out


def rows(cfg):
    raw=cfg.get('wg0','direct')
    if isinstance(raw,str):
        raw={'default':raw,'rules':[]}
    if not isinstance(raw['rules'],list) or len(raw['rules'])>16:
        raise ValueError()
    items=[]
    for i,r in enumerate(raw['rules']+[{'target':raw['default']}]):
        dst=r['target']
        proto=r.get('proto','any')
        port=str(r.get('port',''))
        if not re.fullmatch('[A-Za-z][A-Za-z0-9_.-]{0,14}',dst) or dst=='wg0':
            raise ValueError()
        if proto not in ('tcp','udp','any') or port and (proto=='any' or not re.fullmatch('[1-9][0-9]{0,4}',port) or int(port)>65535):
            raise ValueError()
        a=str(ipaddress.IPv4Network(r.get('src') or '0.0.0.0/0',strict=False))
        b=str(ipaddress.IPv4Network(r.get('dst') or '0.0.0.0/0',strict=False))
        args=['from',a,'to',b]
        expr=f'ip saddr {a} ip daddr {b}'
        if proto!='any':
            expr+=' meta l4proto '+proto
            args+=['ipproto',proto]
        if port:
            expr+=f' {proto} dport {port}'
            args+=['dport',port]
        items.append((slots[i] if i<len(raw['rules']) else slots[-1],dst,expr,args))
    return items


def guard(cfg):
    name='inet fars_node_out'
    lines=['add table '+name,'delete table '+name,'add table '+name,
           'add chain '+name+' guard { type filter hook forward priority -40; policy accept; }',
           'add chain '+name+' natout { type nat hook postrouting priority 95; policy accept; }']
    if 'wg0' in cfg:
        prefix=f'add rule {name} guard iifname "wg0" '
        lines.append(prefix+'meta nfproto ipv6 counter drop')
        for _,dst,expr,_ in rows(cfg):
            match=prefix+expr+' '
            if dst=='block':
                lines.append(match+'counter drop')
                continue
            if dst!='direct':
                lines.append(match+f'oifname != "{dst}" counter drop')
                lines.append(f'add rule {name} natout iifname "wg0" oifname "{dst}" masquerade')
            lines.append(match+'counter return')
    return '\n'.join(lines)+'\n'


def reconcile(cfg, rebuild=False):
    devices=links()
    rules=json.loads(run('ip','-4','-j','rule','show'))
    routes=json.loads(run('ip','-4','-j','route','show','table','all'))
    desired={n:(dst,args) for n,dst,_,args in rows(cfg) if dst!='block' and not(n==27141 and dst=='direct')}
    for n in slots:
        key=str(n)
        own=[r for r in rules if r.get('priority')==n]
        entries=[r for r in routes if str(r.get('table'))==key]
        if (any(r.get('iif',r.get('iifname'))!='wg0' or str(r.get('protocol'))!='213' for r in own)
            or any(str(r.get('protocol'))!='213' or r.get('dst')!='default' for r in entries)
            or any(str(r.get('table'))==key and r.get('priority')!=n for r in rules)):
            if n in desired:
                raise ValueError('reserved slot occupied')
            continue
        target,args=desired.get(n,('block',[]))
        active=target=='direct' or devices.get(target,{}).get('up')
        if not rebuild and active and own and (target=='direct' or entries and entries[0].get('dev')==target):
            continue
        for _ in own:
            run('ip','-4','rule','del','priority',key,'protocol','213','iif','wg0')
        if entries:
            run('ip','-4','route','del','default','table',key,'proto','213')
        if active:
            if target!='direct':
                run('ip','-4','route','replace','default','dev',target,'table',key,'proto','213')
            run('ip','-4','rule','add','priority',key,'protocol','213','iif','wg0',*args,'lookup','main' if target=='direct' else key)


def apply(cfg):
    run('nft','-f','-',stdin=guard({'wg0':'block'}))
    reconcile(cfg,True)
    run('nft','-f','-',stdin=guard(cfg))


def read():
    data=json.loads(state.read_text()) if state.exists() else {}
    return {'wg0':data['wg0']} if 'wg0' in data else {}


def request(payload):
    with mutex:
        old=read()
        dst=payload.get('target')
        if dst is not None:
            cfg={'wg0':dict(default=dst,rules=payload['rules'])}
            if dst=='direct' and not payload['rules']:
                cfg={}
            devices=links()
            if any(d not in ('direct','block') and not devices.get(d,{}).get('up') for _,d,_,_ in rows(cfg)):
                raise ValueError()
            tmp=state.with_suffix('.tmp')
            tmp.write_text(json.dumps(cfg))
            try:
                apply(cfg)
                os.replace(tmp,state)
            except Exception:
                apply(old)
                raise
        raw=read().get('wg0','direct')
        if isinstance(raw,str):
            raw=dict(default=raw,rules=[])
        return dict(selected=raw['default'],rules=raw['rules'],tunnels=links())


def monitor():
    while True:
        try:
            with mutex:
                cfg=read()
                if cfg:
                    if 'table inet fars_node_out' not in run('nft','list','tables').splitlines():
                        apply(cfg)
                    else:
                        reconcile(cfg)
        except Exception:
            print('WireGuard routing check failed',flush=True)
        time.sleep(10)


if __name__=='__main__' and state.exists():
    run('nft','-f','-',stdin=guard(read()))
