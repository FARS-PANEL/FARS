runtime_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
mode=${FARS_METHOD:-}
if [[ ${1:-} == method ]];then
  exec python3 "$runtime_dir/manage.py" "$@"
fi
if [[ ${1:-} == install && ${2:-} == --method ]];then
  mode=${3:?Choose docker, native or binary}
  shift 3
  set -- install "$@"
fi
if [[ -z $mode && -t 0 ]];then
  if command -v python3 >/dev/null;then
    mode=$(python3 - "$runtime_dir" "${FARS_INSTALL_DIR:-/opt/fars-panel}" <<'METHOD'
import os,sys,termios,tty,shutil,select
def menu(title,items,info,review=False):
    with open('/dev/tty','r+b',buffering=0) as f:
        fd=f.fileno()
        def show(s):f.write((s+'\n').encode())
        pos=0
        while True:
            w=max(20,min(76,os.get_terminal_size(fd).columns-2))
            def row(msg,active=False):
                msg=''.join(c for c in msg if c.isprintable())
                show('\033[96m│\033[0m'+('\033[1;97;46m' if active else '')+' '+msg[:w-4].ljust(w-3)+'\033[0;96m│\033[0m')
            def line(a,b):show('\033[96m'+a+'─'*(w-2)+b+'\033[0m')
            show('\033[2J\033[H\033[1;96mFARS '+title+'   /   INSTALLER\033[0m')
            osname=next((x.split('=',1)[1].strip().strip('"') for x in open('/etc/os-release') if x.startswith('PRETTY_NAME=')),'Linux')
            show(osname+'  '+os.uname().machine+'  '+str(shutil.disk_usage('/').free//2**30)+' GB free')
            line('╭','╮')
            row('Review installation' if review else ('Choose installation method' if title=='PANEL' else 'Node configuration'))
            for i,item in enumerate(items):row(('❯ ' if i==pos else '  ')+str(i+1)+'  '+item,i==pos)
            line('├','┤')
            for item in info:row(item)
            line('╰','╯')
            show('↑ ↓  Enter  1-'+str(len(items))+'  Q Quit'+('  N Next' if title=='NODE' else ''))
            state=termios.tcgetattr(fd)
            try:
                tty.setcbreak(fd)
                key=f.read(1)
                if key==b'\x1b':
                    for _ in range(2):
                        if select.select([fd],[],[],.25)[0]:key=f.read(1)
            finally:termios.tcsetattr(fd,termios.TCSADRAIN,state)
            if key in (b'q',b'Q',b''):raise SystemExit(1)
            if key in (b'A',b'B'):pos=(pos+(1 if key==b'B' else -1))%len(items)
            elif key in (b'\r',b'\n'):return pos
            elif title=='NODE' and key.lower()==b'n':return len(items)-1
            elif key.isdigit() and 1<=int(key)<=len(items):return int(key)-1

from pathlib import Path
import re
def version(root):
    p=Path(root)/'app/version.py'
    if p.is_file():
        m=re.search(r'__version__\s*=\s*"([0-9.]+)"',p.read_text())
        if m:return m[1]
    return 'Unknown'
info=['Installed   '+version(sys.argv[2]),'Target      '+version(Path(sys.argv[1]).parent.parent),'Back up before upgrading']
options=['Docker    Containers (recommended)','Native    Python environment','Binary    Standalone executable']
while True:
    choice=menu('PANEL',options,info)
    if menu('PANEL',['Continue','Back'],[options[choice]]+info,True)==0:break
print(choice+1)
METHOD
    ) || exit 1
  else
  printf '\nFARS PANEL 1.5.0 | Installation method\n  1) Docker\n  2) Native (systemd)\n  3) Binary (compiled locally + systemd)\n  0) Cancel\n'
  read -r -p 'Select [1]: ' mode || exit 1
  fi
fi
case "${mode:-docker}" in
  0) exit 0 ;;
  1|docker)
    if [[ -f /opt/fars-runtime/state.json ]];then exec python3 "$runtime_dir/manage.py" method docker;fi ;;
  2|native) exec python3 "$runtime_dir/manage.py" method native ;;
  3|binary) exec python3 "$runtime_dir/manage.py" method binary ;;
  *) echo 'Invalid installation method' >&2;exit 2 ;;
esac
