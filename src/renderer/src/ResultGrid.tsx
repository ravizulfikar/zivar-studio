import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { JSX } from 'react'
import type { QueryResult } from '@shared/types'
import { CellPanel, type CellMode } from './CellPanel'
import { CellViewer } from './CellViewer'
import { fmt } from './cellFormat'

const PAGE_SIZE = 1000
const CELL_MOVES: Partial<Record<string, [number, number]>> = {
  ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1]
}

export { fmt }

interface Props {
  result: QueryResult
  filter: string
  /** Show the selected cell large, under the grid. */
  textPanel?: boolean
}

export function ResultGrid({ result, filter, textPanel = false }: Props): JSX.Element {
  const [selected, setSelected] = useState<number | null>(null)
  const [viewing, setViewing] = useState<{ column: string; value: unknown } | null>(null)
  const [cell, setCell] = useState<{ r: number; c: number } | null>(null)
  const [mode, setMode] = useState<CellMode>('text')
  const [panelH, setPanelH] = useState(180)
  const [page, setPage] = useState(0)
  const grid = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => { setPage(0) }, [result, filter])
  useLayoutEffect(() => {
    setSelected(null)
    setCell(null)
    setViewing(null)
    if (grid.current) grid.current.scrollTop = 0
  }, [result, filter, page])

  const rows = useMemo(() => {
    const f = filter.trim().toLowerCase()
    if (!f) return result.rows
    return result.rows.filter((r) => r.some((v) => v != null && fmt(v).toLowerCase().includes(f)))
  }, [result, filter])

  if (result.columns.length === 0) {
    return (
      <div className="msg">
        OK{result.affected !== undefined ? ` — ${result.affected} row(s) affected` : ''} ({result.durationMs} ms)
      </div>
    )
  }

  const offset = page * PAGE_SIZE
  const shown = rows.slice(offset, offset + PAGE_SIZE)
  const startDrag = (e: React.MouseEvent): void => {
    e.preventDefault()
    const startY = e.clientY
    const startH = panelH
    const move = (ev: MouseEvent): void => setPanelH(Math.max(90, Math.min(520, startH + startY - ev.clientY)))
    const up = (): void => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseup', up)
    }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
  }
  const cellValue = cell && shown[cell.r] ? shown[cell.r][cell.c] : undefined

  return (
    <div className="result-col">
      <div className="grid-wrap" ref={grid}>
        <table className="grid">
          <thead>
            <tr>
              <th className="rownum" />
              {result.columns.map((c, i) => (
                <th key={i}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, r) => (
              <tr key={r} className={selected === r ? 'sel' : ''} onClick={() => setSelected(r)}>
                <td className="rownum">{selected === r ? '▶' : offset + r + 1}</td>
                {row.map((v, c) => (
                  <td
                    key={c}
                    className={`${v === null || v === undefined ? 'null' : ''} ${cell?.r === r && cell.c === c ? 'cell-sel' : ''}`}
                    tabIndex={(cell?.r ?? 0) === r && (cell?.c ?? 0) === c ? 0 : -1}
                    title={`${fmt(v)}\n(Enter or right-click to inspect)`}
                    onFocus={() => { setCell({ r, c }); setSelected(r) }}
                    onClick={() => setCell({ r, c })}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        setViewing({ column: result.columns[c], value: v })
                        return
                      }
                      const delta = CELL_MOVES[event.key]
                      if (!delta) return
                      event.preventDefault()
                      const tbody = event.currentTarget.closest('tbody')
                      if (c + delta[1] >= 0) tbody?.rows[r + delta[0]]?.cells[c + delta[1] + 1]?.focus()
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault()
                      setViewing({ column: result.columns[c], value: v })
                    }}
                  >
                    {fmt(v)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {viewing && <CellViewer column={viewing.column} value={viewing.value} onClose={() => setViewing(null)} />}
        {rows.length === 0 && <div className="msg muted">{filter.trim() ? 'No matching rows.' : 'No rows.'}</div>}
      </div>
      {rows.length > 0 && <div className="statusline result-pager" aria-label="Query result pagination">
        <span role="status">{(offset + 1).toLocaleString()}–{(offset + shown.length).toLocaleString()} of {rows.length.toLocaleString()} {filter.trim() ? 'matching rows' : 'rows'}</span>
        <div className="row">
          {cell && <button onClick={() => setViewing({ column: result.columns[cell.c], value: cellValue })}>Inspect cell</button>}
          {rows.length > PAGE_SIZE && <>
            <button disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
            <button disabled={offset + PAGE_SIZE >= rows.length} onClick={() => setPage(page + 1)}>Next</button>
          </>}
        </div>
      </div>}
      {textPanel && (
        <>
          <div className="hsplit" onMouseDown={startDrag} title="Drag to resize" />
          <CellPanel column={cell ? result.columns[cell.c] : null} value={cellValue} mode={mode} onMode={setMode} height={panelH} />
        </>
      )}
    </div>
  )
}
