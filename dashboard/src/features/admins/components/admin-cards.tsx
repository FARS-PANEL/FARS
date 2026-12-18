import { useState, useLayoutEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table'
import { Search, ArrowUpDown, RefreshCw, ChevronDown, Users, Shield, Pen } from 'lucide-react'
import type { AdminDetails, AdminsResponse } from '@/service/api'
import { formatBytes } from '@/utils/formatByte'
import { roleLabel } from '@/utils/rbac'

const statusOf = (a: AdminDetails) => a.status || (a.is_disabled ? 'disabled' : 'active')
const usage = (a: AdminDetails) => (a.data_limit ? (100 * (a.used_traffic || 0)) / a.data_limit : 0)
export default function AdminCards({
  response,
  columns,
  edit,
  refresh,
  busy,
  error,
  pageSize,
}: {
  response?: AdminsResponse
  columns: ColumnDef<AdminDetails>[]
  edit?: (a: AdminDetails) => void
  refresh: () => void
  busy: boolean
  error: boolean
  pageSize: number
}) {
  const { t, i18n } = useTranslation()
  const fa = i18n.language.startsWith('fa')
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState(false)
  const [limit, setLimit] = useState(pageSize)
  const [expanded, setExpanded] = useState<string[]>([])
  const query = search.trim().toLowerCase()
  const result = (response?.admins ?? []).filter(a => (filter === 'all' || statusOf(a) === filter) && [a.username, a.created_by_username].some(x => x?.toLowerCase().includes(query)))
  if (sort) result.sort((a, b) => usage(b) - usage(a))
  const table = useReactTable({ autoResetPageIndex: false, data: result.slice(0, limit), columns, getRowId: a => a.username, getCoreRowModel: getCoreRowModel() })
  const list = useRef<HTMLDivElement>(null)
  const [columnCount, setColumnCount] = useState(1)
  useLayoutEffect(() => {
    const element = list.current
    if (!element) return
    const resize = () => {
      const css = getComputedStyle(element)
      const gap = parseFloat(css.columnGap)
      const minimum = parseFloat(css.getPropertyValue('--card-min'))
      setColumnCount(Math.max(1, Math.floor((element.clientWidth + gap) / (minimum + gap))))
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  // Keep the original reading order across the tops of independent columns.
  const rows = table.getRowModel().rows
  const stacks = Array.from({ length: Math.min(rows.length, columnCount) }, () => [] as typeof rows)
  rows.forEach((row, index) => stacks[index % columnCount].push(row))
  const change = () => {
    setExpanded([])
    setLimit(pageSize)
  }
  return (
    <div className="fa-cards">
      <div className="fa-tools">
        <label>
          <Search size={18} />
          <input
            type="search"
            placeholder={fa ? 'جست‌وجو' : 'Search'}
            aria-label={fa ? 'جست‌وجو' : 'Search'}
            value={search}
            onChange={e => {
              change()
              setSearch(e.target.value)
            }}
          />
        </label>
        <button
          aria-label={fa ? 'مرتب‌سازی بر اساس درصد مصرف' : 'Sort by usage'}
          aria-pressed={sort}
          onClick={() => {
            change()
            setSort(!sort)
          }}
        >
          <ArrowUpDown size={18} />
        </button>
        <button aria-label={fa ? 'تازه‌سازی' : 'Refresh'} disabled={busy} onClick={refresh}>
          <RefreshCw size={18} className={busy ? 'animate-spin' : ''} />
        </button>
      </div>
      <div className="fa-chips">
        {(['all', 'active', 'disabled', 'limited'] as const).map(k => (
          <button
            key={k}
            aria-pressed={k === filter}
            onClick={() => {
              change()
              setFilter(k)
            }}
          >
            {k === 'all' ? (fa ? 'همه' : 'All') : t('status.' + k)} <em>{response?.[k === 'all' ? 'total' : k] ?? '—'}</em>
          </button>
        ))}
      </div>
      <div className="fa-list" ref={list}>
        {stacks.map((stack, column) => (
          <div className="fa-stack" key={column}>
            {stack.map(({ original: a, getVisibleCells, index }) => {
              const name = a.username,
                open = expanded.includes(name),
                pct = usage(a),
                used = a.used_traffic || 0,
                cap = a.data_limit || 0
              const state = statusOf(a),
                action = getVisibleCells().find(c => c.column.id === 'actions')
              const hue = state === 'limited' ? 38 : state === 'disabled' ? 215 : ((a.id ?? index) * 73 + 100) % 360
              return (
                <article key={name} data-risk={pct >= 100 ? 'red' : pct >= 85 ? 'amber' : ''} style={{ animationDelay: Math.min(7, index) * 70 + 'ms' }}>
                  <button className="fa-row" aria-expanded={open} onClick={() => setExpanded(open ? expanded.filter(x => x !== name) : [...expanded, name])}>
                    <span className="fa-avatar" style={{ background: 'conic-gradient(hsl(' + hue + ' 80% 60%),hsl(' + (hue + 105) + ' 88% 55%),hsl(' + hue + ' 80% 60%))' }}>
                      <b>{name[0]?.toUpperCase()}</b>
                    </span>
                    <span className="fa-name">
                      <b title={name}>{name}</b>
                      <small title={a.created_by_username || ''}>
                        {fa ? 'توسط' : 'by'} <bdi>{a.created_by_username || '—'}</bdi>
                      </small>
                    </span>
                    <span className="fa-badge" data-status={state}>
                      {t('status.' + state)}
                    </span>
                    <ChevronDown size={17} />
                  </button>
                  <div className="fa-segments" aria-hidden="true">
                    {Array.from({ length: 24 }, (_, i) => (
                      <i
                        key={i}
                        style={
                          i < Math.max(pct > 0 ? 1 : 0, Math.round(pct * 0.24))
                            ? { background: 'hsl(' + (pct >= 100 ? 354 + i * 0.3 : pct >= 70 ? 52 - i * 1.2 : 188 + i * 3) + ' 92% 58%)', animationDelay: i * 20 + 'ms' }
                            : undefined
                        }
                      />
                    ))}
                  </div>
                  <div className="fa-numbers">
                    <span dir="ltr">
                      <b>{formatBytes(used)}</b> / {cap ? formatBytes(cap) : '∞'}
                    </span>
                    {cap > 0 && <b dir="ltr">{Math.round(pct)}%</b>}
                  </div>
                  {open && (
                    <div className="fa-extra">
                      <div className="fa-tiles">
                        <div>
                          <Users size={18} />
                          <span>
                            <small>{t('admins.total.users')}</small>
                            {a.total_users ?? 0}
                          </span>
                        </div>
                        <div>
                          <Shield size={18} />
                          <span>
                            <small>{fa ? 'نقش' : 'Role'}</small>
                            {roleLabel(a)}
                          </span>
                        </div>
                      </div>
                      <div className="fa-numbers">
                        <span>
                          {fa ? 'کل' : 'Total'} <bdi>{formatBytes(a.lifetime_used_traffic ?? used)}</bdi>
                        </span>
                        {cap > 0 && (
                          <span>
                            {fa ? 'مانده' : 'Remaining'} <bdi>{formatBytes(Math.max(0, cap - used))}</bdi>
                          </span>
                        )}
                      </div>
                      <div className="fa-actions">
                        {edit && (
                          <button onClick={() => edit(a)}>
                            <Pen size={16} />
                            {t('edit')}
                          </button>
                        )}
                        {action && flexRender(action.column.columnDef.cell, action.getContext())}
                      </div>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        ))}
      </div>
      <div className="fa-foot" role="status">
        {error
          ? fa
            ? 'خطا در دریافت مدیران'
            : 'Unable to load admins'
          : busy
            ? '…'
            : !result.length
              ? fa
                ? 'مدیری یافت نشد'
                : 'No admins found'
              : fa
                ? 'نمایش ' + table.getRowModel().rows.length + ' از ' + response?.total
                : 'Showing ' + table.getRowModel().rows.length + ' of ' + response?.total}
      </div>
      {limit < result.length && (
        <button className="fa-next" onClick={() => setLimit(limit + pageSize)}>
          {fa ? 'نمایش بیشتر' : 'Show more'}
        </button>
      )}
    </div>
  )
}
