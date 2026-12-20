import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Archive, ArchiveRestore, ArrowRightLeft, RefreshCw, ShieldCheck } from 'lucide-react'
import './finish.css'

const valid = (s: string) => /^\/(?:[A-Za-z0-9_.-]+\/)*[A-Za-z0-9_.-]+\.(?:zip|sql|db|sqlite|sqlite3|dump|backup)$/i.test(s) && !s.split('/').includes('..')
const unit = 'fars-panel-recovery'
const status = 'systemctl show ' + unit + ' -p ActiveState -p Result; journalctl -u ' + unit + ' -n 25 --no-pager -o cat'
const inventory = "find /opt/pasarguard/backup -maxdepth 1 -type f -print 2>/dev/null | grep -Ei '[.](zip|sql|db|sqlite|sqlite3|dump|backup)$' | head -80"
export function Recovery({ run, busy, allowed, output }: { run: (cmd: string) => void; busy: boolean; allowed: boolean; output: string }) {
  const fa = useTranslation().i18n.language.startsWith('fa')
  const tr = (en: string, faText: string) => (fa ? faText : en)
  const [mode, choose] = useState(0)
  const [path, setPath] = useState('')
  const [confirm, setConfirm] = useState('')
  const [checked, save] = useState('')
  const [action, record] = useState('')
  const methods = ['backup', 'restore', 'migrate-pasarguard']
  const labels = [tr('Back up', 'بکاپ'), tr('Restore', 'بازیابی'), tr('Migrate PasarGuard', 'مهاجرت پاسارگارد')]
  const cmd = methods[mode] + (mode ? ' ' + path : '')
  const files = output
    .split(/\r?\n/)
    .map(x => x.trim())
    .filter(valid)
  const success = action === 'check' && /^FARS_CHECK_OK\s*$/m.test(output) && checked === cmd
  const blocked = busy || !allowed
  const ready = !mode || success
  function invoke(kind: string) {
    if (blocked) return
    if (kind === 'check' && (!mode || !valid(path))) return
    if (kind === 'apply' && (!ready || confirm !== 'FARS' || (mode && !valid(path)))) return
    record(kind)
    setConfirm('')
    save(kind === 'check' ? cmd : '')
    if (kind === 'list') return run(mode === 2 ? inventory : inventory.replace('/opt/pasarguard/backup','/opt/fars-panel*/backups'))
    if (kind === 'status') return run(status)
    if (kind === 'check') return run('fars-panel ' + cmd + " --check && printf '\\nFARS_CHECK_%s\\n' OK")
    run('systemd-run --collect --wait --unit=' + unit + ' --property=UMask=0077 -- "$(command -v fars-panel)" ' + cmd + (mode ? ' --yes' : '') + '; journalctl -u ' + unit + ' -n 15 --no-pager -o cat')
  }
  return (
    <section className="repair">
      <header>
        <ShieldCheck />
        <b>{tr('Backup & recovery', 'پشتیبان‌گیری و بازیابی')}</b>
      </header>
      <div className="repair-tabs">
        {[Archive, ArchiveRestore, ArrowRightLeft].map((Icon, i) => (
          <button
            type="button"
            disabled={busy}
            aria-pressed={mode === i}
            key={i}
            onClick={() => {
              choose(i)
              save('')
              setConfirm('')
              record('')
            }}
          >
            <Icon />
            {labels[i]}
          </button>
        ))}
      </div>
      {!allowed && <p role="alert">{tr('Requires the owner’s secure host terminal with root access.', 'ترمینال امن میزبان با دسترسی روت برای مالک لازم است.')}</p>}
      {mode !== 0 && (
        <>
          <label>
            {tr('Trusted backup on server', 'بکاپ مطمئن روی سرور')}
            <input
              dir="ltr"
              disabled={busy}
              value={path}
              placeholder={mode === 2 ? '/opt/pasarguard/backup/backup.zip' : '/opt/fars-panel/backups/fars-panel-YYYYMMDDTHHMMSS.zip'}
              onChange={e => {
                setPath(e.target.value)
                save('')
                setConfirm('')
              }}
            />
          </label>
          {path && !valid(path) && <small>{tr('Enter an absolute backup path without spaces.', 'مسیر کامل فایل بکاپ را بدون فاصله وارد کنید.')}</small>}
          <div>
            <button disabled={blocked} onClick={() => invoke('list')}>
              {tr('Browse server backups', 'فهرست بکاپ‌های سرور')}
            </button>{' '}
            <button disabled={blocked || !valid(path)} onClick={() => invoke('check')}>
              {tr('Check format', 'بررسی فرمت')}
            </button>
          </div>
          {action === 'list' &&
            files.map(f => (
              <button
                dir="ltr"
                key={f}
                onClick={() => {
                  setPath(f)
                  setConfirm('')
                }}
              >
                {f}
              </button>
            ))}
          <progress max={2} value={success ? 2 : valid(path) ? 1 : 0} />
          <small>
            {success
              ? tr('Format accepted. Schema compatibility is not verified.', 'فرمت تأیید شد. سازگاری جداول هنوز بررسی نشده است.')
              : tr('Choose a file and validate its format before running.', 'فایل را انتخاب و قبل از اجرا فرمت را بررسی کنید.')}
          </small>
        </>
      )}
      {ready && (
        <>
          <p>
            {mode
              ? tr('This replaces data. Make a separate backup first.', 'داده‌ها جایگزین می‌شوند. ابتدا یک بکاپ جداگانه بگیرید.')
              : tr('Backup briefly stops services.', 'بکاپ موقتاً سرویس‌ها را متوقف می‌کند.')}{' '}
            {mode === 2 && tr('Migration stops local PasarGuard.', 'مهاجرت پاسارگارد محلی را متوقف می‌کند.')}{' '}
            {tr('Requires systemd. If disconnected, reconnect and check the job.', 'نیازمند systemd است. بعد از قطع ارتباط مجدداً متصل شوید و وضعیت کار را بررسی کنید.')}
          </p>
          <label>
            {tr('Type FARS to confirm', 'برای تأیید FARS بنویسید')}
            <input disabled={blocked} value={confirm} dir="ltr" autoComplete="off" onChange={e => setConfirm(e.target.value)} />
          </label>
          <button className="repair-go" disabled={blocked || confirm !== 'FARS'} onClick={() => invoke('apply')}>
            {labels[mode]}
          </button>
        </>
      )}
      <button disabled={blocked} onClick={() => invoke('status')}>
        <RefreshCw size={15} />
        {tr('Last job status', 'وضعیت آخرین عملیات')}
      </button>
      {busy && <div role="status" className="fp-running"><RefreshCw size={16} className="motion-safe:animate-spin" />{labels[mode]} · {tr('In progress', 'در حال اجرا')}<progress aria-label={labels[mode]} /></div>}
      {output && (
        <pre dir="ltr" role="status">
          {output}
        </pre>
      )}
    </section>
  )
}
