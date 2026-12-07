import { useEffect, useMemo, useRef, useState } from 'react'
import type { JSX } from 'react'
import type { HistoryEntry, SavedQuery } from '@shared/types'
import { errMsg, unwrap } from './api'

export interface TabCloseGuard {
  message: string
  busy?: boolean
  saveLabel?: string
  needsName?: boolean
  save?: (name: string) => Promise<boolean>
}

export function CloseTabDialog({ guard, onKeep, onDiscard, onSave }: {
  guard: TabCloseGuard
  onKeep: () => void
  onDiscard: () => void
  onSave: (name: string) => Promise<void>
}): JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    const node = dialog.current
    node?.showModal()
    return () => node?.close()
  }, [])
  const canSave = guard.save && !saving && (!guard.needsName || name.trim())
  return (
    <dialog ref={dialog} className="dialog close-tab-dialog" aria-labelledby="close-tab-heading" aria-describedby="close-tab-message"
      onCancel={(event) => { event.preventDefault(); if (!saving) onKeep() }}>
      <h3 id="close-tab-heading">Unsaved changes</h3>
      <p id="close-tab-message">{guard.message}</p>
      <form onSubmit={async (event) => {
        event.preventDefault()
        if (!canSave) return
        setSaving(true)
        await onSave(name.trim())
      }}>
        {guard.needsName && <label>Query name<input value={name} disabled={saving} onChange={(event) => setName(event.target.value)} /></label>}
        <div className="row end">
          <button type="button" autoFocus disabled={saving} onClick={onKeep}>Keep editing</button>
          <button type="button" disabled={saving} onClick={onDiscard}>Discard</button>
          {guard.save && <button className="primary" disabled={!canSave}>{saving ? 'Saving…' : guard.saveLabel ?? 'Save and close'}</button>}
        </div>
      </form>
    </dialog>
  )
}

/** window.prompt() is unavailable in Electron, so ask for text with our own dialog. */
export function PromptDialog(props: {
  title: string
  label: string
  initial?: string
  onSubmit: (value: string) => void
  onCancel: () => void
}): JSX.Element {
  const [value, setValue] = useState(props.initial ?? '')
  const submit = (): void => {
    if (value.trim()) props.onSubmit(value.trim())
  }
  return (
    <div className="backdrop" onClick={props.onCancel}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <h3>{props.title}</h3>
        <label>
          {props.label}
          <input
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit()
              if (e.key === 'Escape') props.onCancel()
            }}
          />
        </label>
        <div className="row end">
          <button onClick={props.onCancel}>Cancel</button>
          <button className="primary" disabled={!value.trim()} onClick={submit}>
            Save
          </button>
        </div>
      </div>
    </div>
  )
}

const snippet = (sql: string): string => sql.replace(/\s+/g, ' ').slice(0, 180)

export function LibraryDialog(props: { onPick: (sql: string) => void; onClose: () => void }): JSX.Element {
  const [tab, setTab] = useState<'history' | 'saved'>('history')
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [saved, setSaved] = useState<SavedQuery[]>([])
  const [filter, setFilter] = useState('')
  const [error, setError] = useState<string | null>(null)

  const reload = (): void => {
    unwrap(window.api.historyList()).then(setHistory, (e) => setError(errMsg(e)))
    unwrap(window.api.savedList()).then(setSaved, (e) => setError(errMsg(e)))
  }
  useEffect(reload, [])

  const f = filter.trim().toLowerCase()
  const hist = useMemo(() => history.filter((h) => !f || h.sql.toLowerCase().includes(f)), [history, f])
  const sav = useMemo(() => saved.filter((s) => !f || s.sql.toLowerCase().includes(f) || s.name.toLowerCase().includes(f)), [saved, f])

  return (
    <div className="backdrop" onClick={props.onClose}>
      <div className="dialog library" onClick={(e) => e.stopPropagation()}>
        <div className="row">
          <button className={tab === 'history' ? 'on' : ''} onClick={() => setTab('history')}>
            History ({history.length})
          </button>
          <button className={tab === 'saved' ? 'on' : ''} onClick={() => setTab('saved')}>
            Saved ({saved.length})
          </button>
          <div className="grow" />
          <input className="lib-filter" placeholder="Search" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </div>
        {error && <div className="msg error small">{error}</div>}
        <div className="lib-list">
          {tab === 'history' &&
            hist.map((h) => (
              <div key={h.id} className="lib-item" onClick={() => props.onPick(h.sql)} title="Click to load into the editor">
                <div className="lib-meta">
                  <span className={h.ok ? 'ok' : 'bad'}>{h.ok ? '✓' : '✕'}</span>
                  <span>{new Date(h.at).toLocaleString()}</span>
                  <span className="muted">
                    {h.connName}
                    {h.container ? ` › ${h.container}` : ''} · {h.durationMs} ms
                  </span>
                </div>
                <div className="lib-sql">{snippet(h.sql)}</div>
              </div>
            ))}
          {tab === 'saved' &&
            sav.map((s) => (
              <div key={s.id} className="lib-item" onClick={() => props.onPick(s.sql)} title="Click to load into the editor">
                <div className="lib-meta">
                  <strong>{s.name}</strong>
                  <span className="muted">
                    {s.connName ? `${s.connName}${s.container ? ` › ${s.container}` : ''} · ` : ''}
                    {new Date(s.at).toLocaleDateString()}
                  </span>
                  <button
                    className="lib-del"
                    onClick={(e) => {
                      e.stopPropagation()
                      void unwrap(window.api.savedDelete(s.id)).then(reload, (er) => setError(errMsg(er)))
                    }}
                  >
                    Delete
                  </button>
                </div>
                <div className="lib-sql">{snippet(s.sql)}</div>
              </div>
            ))}
          {((tab === 'history' && hist.length === 0) || (tab === 'saved' && sav.length === 0)) && (
            <div className="msg muted">{tab === 'history' ? 'No history yet.' : 'Nothing saved yet. Use “Save” in the editor toolbar.'}</div>
          )}
        </div>
        <div className="row end">
          {tab === 'history' && history.length > 0 && (
            <button
              onClick={() => window.confirm('Clear all query history?') && void unwrap(window.api.historyClear()).then(reload, (er) => setError(errMsg(er)))}
            >
              Clear history
            </button>
          )}
          <button className="primary" onClick={props.onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
