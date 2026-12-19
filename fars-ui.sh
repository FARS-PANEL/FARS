#!/usr/bin/env bash
# FARS PANEL terminal interface. Source from Bash or run with "demo".
ui_init(){
  local width
  width=$(tput cols 2>/dev/null || echo 80)
  [[ $width =~ ^[1-9][0-9]{0,3}$ ]] || width=80
  UI_W=$((width>90 ? 90 : width))
  UI_COLOR=0
  R='' B='' D='' BLUE='' CYAN='' GREEN='' RED='' BG='' WHITE=''
  if [[ -t 1 && -z ${NO_COLOR+x} && ${TERM:-dumb} != dumb ]]; then
    UI_COLOR=1
    R=$'\e[0m'; B=$'\e[1m'; D=$'\e[38;5;109m'; BLUE=$'\e[38;5;75m'
    CYAN=$'\e[38;5;44m'; GREEN=$'\e[38;5;42m'; RED=$'\e[38;5;203m'
    BG=$'\e[48;5;26m'; WHITE=$'\e[38;5;255m'
  fi
  case ${LC_ALL:-${LC_CTYPE:-${LANG:-}}} in
    *UTF-8*|*utf8*|*UTF8*)
      tick=✔; cross=✘; arrow=›; dot=●; now=◉; todo=○; dash=──; fill=█; empty=░
      corners=(╭ ╮ ╰ ╯ ─ │); frames=(⠋ ⠙ ⠹ ⠸ ⠼ ⠴ ⠦ ⠧ ⠇ ⠏) ;;
    *) tick=+; cross=X; arrow='>'; dot='*'; now=@; todo=o; dash=--; fill='#'; empty=.
       corners=(+ + + + - '|'); frames=('|' '/' '-' '\') ;;
  esac
  current=''; spin_pid=''; UI_TOTAL=5
}
ui_rep(){ local buf; printf -v buf '%*s' "$2" ''; printf '%s' "${buf// /$1}"; }
ui_banner(){
  local i tint='' desc="Fast, clean panel installer"
  [[ $1 != 'FARS NODE' ]] || desc='Node installer'
  (( UI_W>=44 )) || desc='Installer'
  local lines=('' "$B$WHITE$1$R" "${D}v$2$R" "$D$desc$R" '')
  local widths=(10 2 7 2 2) colors=(75 69 105 99 135)
  printf '\n'
  for i in 0 1 2 3 4; do
    if ((UI_COLOR)); then printf -v tint '\033[38;5;%sm' "${colors[i]}"; fi
    printf '  %s%s%s%*s%s\n' "$tint" "$(ui_rep "$fill" "${widths[i]}")" "$R" "$((13-widths[i]))" '' "${lines[i]}"
  done
}
ui_step(){
  local i
  printf '\n  '
  for ((i=1;i<=UI_TOTAL;i++)); do
    if ((i<$1)); then printf '%s' "$GREEN$dot"; elif ((i==$1)); then printf '%s' "$CYAN$now"; else printf '%s' "$D$todo"; fi
    if ((i<UI_TOTAL)); then printf ' %s%s ' "$D" "$dash"; fi
  done
  printf '%s\n  %s %02d %s  %s%s%s\n\n' "$R" "$BG$WHITE$B" "$1" "$R" "$B" "$2" "$R"
}
ui_stop(){
  if [[ -n $spin_pid ]]; then
    kill "$spin_pid" 2>/dev/null || :
    wait "$spin_pid" 2>/dev/null || :
    spin_pid=''
    printf '\r\033[K\033[?25h%s' "$R" >&3
  fi
}
finish_step(){
  [[ -n $current ]] || return 0
  ui_stop
  local icon=$tick color=$GREEN tag=OK gap
  if [[ ${1:-OK} != OK ]]; then icon=$cross; color=$RED; tag=FAIL; fi
  gap=$((UI_W-8-${#current}-${#tag}))
  if ((gap<2)); then gap=2; fi
  printf '  %s%s%s %s %s%s%s %s%s%s\n' "$color" "$icon" "$R" "$current" "$D" "$(ui_rep . "$gap")" "$R" "$color$B" "$tag" "$R" >&3
  current=''
}
step(){
  finish_step
  local n=0 limit=$((UI_W-14))
  ((limit>=10)) || limit=10
  current=$1
  if ((${#current}>limit)); then current="${current:0:limit-3}..."; fi
  printf '\n[%s]\n' "$1" >>"$log"
  if ((UI_COLOR)); then
    printf '\033[?25l' >&3
    (trap 'exit 0' TERM INT
     while :; do
       printf '\r  %s%s%s %s %s%ss%s\033[K' "$CYAN" "${frames[n % ${#frames[@]}]}" "$R" "$current" "$D" "$((n/10))" "$R" >&3
       n=$((n+1)); sleep .1
     done) </dev/null &
    spin_pid=$!
  else
    printf '   %s ...\n' "$current" >&3
  fi
}
ui_menu(){
  local sel=1 key seq i ans
  local opts=("Domain SSL  /  Let's Encrypt (validation on 80)" 'IPv4 SSL    /  Self-signed (browser warning)' 'No SSL      /  Local HTTP only')
  if ((UI_W<54)); then opts=('Domain SSL / verify: 80' 'IPv4 SSL / self-signed' 'No SSL / local HTTP'); fi
  printf '  %sHow should the panel be secured?%s\n\n' "$B" "$R"
  while :; do
    for i in 1 2 3; do
      if ((UI_COLOR && i==sel)); then
        printf '  %s%s %s%d) %s%s\n' "$CYAN" "$arrow" "$R$B" "$i" "${opts[i-1]}" "$R"
      else
        printf '    %s%d) %s%s\n' "$D" "$i" "${opts[i-1]}" "$R"
      fi
    done
    if (( !UI_COLOR || UI_W<32 )) || [[ ! -t 0 ]]; then
      while :; do
        printf '  Select [1-3]: '
        IFS= read -r ans || return 1
        if [[ $ans =~ ^[123]$ ]]; then sel=$ans; break; fi
      done
      break
    fi
    printf '  %s1-3 / j k / arrows + Enter%s' "$D" "$R"
    IFS= read -rsn1 key || return 1
    case $key in
      '') printf '\r\033[K'; break ;;
      [123]) sel=$key ;;
      j) sel=$((sel+1)) ;;
      k) sel=$((sel-1)) ;;
      $'\e') IFS= read -rsn2 -t .2 seq || :
        case $seq in '[A') sel=$((sel-1));; '[B') sel=$((sel+1));; esac ;;
    esac
    sel=$(((sel+2)%3+1))
    printf '\r\033[K\033[3A'
  done
  UI_CHOICE=$sel
  printf '\n'
}
ui_ask(){
  local ans=''
  printf '  %s%s%s %s' "$BLUE" "$arrow" "$R" "$1"
  if [[ -n $2 ]]; then printf ' %s[%s]%s' "$D" "$2" "$R"; fi
  printf ': '
  if [[ ${4:-} == secret ]]; then IFS= read -rs ans || return 1; printf '\n'
  else IFS= read -r ans || return 1; fi
  printf -v "$3" '%s' "$ans"
}
ui_box(){
  local line width=0
  for line in "$@"; do if ((${#line}>width)); then width=${#line}; fi; done
  if ((width+7>UI_W)); then printf '  %s\n' "$@"; return; fi
  printf '\n  %s%s%s%s%s\n' "$GREEN" "${corners[0]}" "$(ui_rep "${corners[4]}" "$((width+2))")" "${corners[1]}" "$R"
  for line in "$@"; do printf '  %s%s%s %-*s %s%s%s\n' "$GREEN" "${corners[5]}" "$R" "$width" "$line" "$GREEN" "${corners[5]}" "$R"; done
  printf '  %s%s%s%s%s\n' "$GREEN" "${corners[2]}" "$(ui_rep "${corners[4]}" "$((width+2))")" "${corners[3]}" "$R"
}
ui_install_log(){
  [[ ${show_install_log:-yes} == yes && -s $log ]] || return 0
  printf '\n  %s%sInstallation log | last 20 lines%s\n' "$B" "$CYAN" "$R"
  if ! python3 - "$log" <<'PYLOG'
from pathlib import Path
import re,sys
with Path(sys.argv[1]).open('rb') as f:
    size=f.seek(0,2)
    f.seek(max(0,size-65536))
    if size>65536: f.readline()
    rows=f.read().decode('utf8','replace').splitlines()[-20:]
secret=re.compile(r'pass(word|wd)?|secret|token|key|auth|credential|cookie|bearer|session|dsn|uuid|signon|://\S*@|[?&]\w+=|[\w+/-]{28,}|[A-Za-z0-9_]+\s*=',re.I)
for row in rows:
    row=re.sub(r'\x1b\[[0-9;?]*[a-zA-Z]','',row)
    row=''.join(c for c in row if c.isprintable()).strip()
    if row:
        print('  '+('[redacted]' if secret.search(row) else row[:240]))
PYLOG
  then printf '  Log preview unavailable.\n'; fi
  printf '  Full log: %s\n\n' "$log"
}
ui_done(){ local w=$((UI_W>48 ? 26 : 12)); printf '\n  %s%s%s  All done\n' "$GREEN" "$(ui_rep "$fill" "$w")" "$R"; }
ui_demo(){
  exec 3>&1
  log=/dev/null
  trap ui_stop EXIT
  ui_banner 'FARS PANEL' 1.3.2
  ui_step 1 Prerequisites
  for item in 'System prerequisites' 'Docker + Compose v2' 'Preparing release files'; do step "$item"; sleep .3; finish_step; done
  ui_step 2 'Panel security'
  ui_menu
  ui_step 3 'MySQL account'
  printf '  Password: generated (demo)\n'
  ui_step 4 'Panel settings'
  step "Saving settings"; sleep .3; finish_step
  step "Starting services"; sleep .3; finish_step
  ui_box 'FARS PANEL / Demo'  'Port 8000' 'Path /dashboard/' 'Command fars-panel'
  ui_step 5 'Node (optional)'
  step "FARS Node"; sleep .3; finish_step
  ui_done
}
ui_init
if [[ ${BASH_SOURCE[0]} == "$0" && ${1:-} == demo ]]; then ui_demo; fi
