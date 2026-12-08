import { rrect, text, mono } from '../kit/Canvas'
import type { Palette } from '../kit/theme'
import { alpha, type Table } from './db'

export interface TableStyle {
  /** per-row highlight colour (or undefined) */
  rowColor?: (i: number) => string | undefined
  /** per-row opacity */
  rowAlpha?: (i: number) => number
  colW?: number[]
  rowH?: number
  title?: string
  headColor?: string
}

/** Draw a database table as a grid; returns its height. */
export function drawTable(ctx: CanvasRenderingContext2D, p: Palette, tb: Table, x: number, y: number, st: TableStyle = {}) {
  const rh = st.rowH ?? 24
  const cw = st.colW ?? tb.cols.map(() => 80)
  const W = cw.reduce((a, b) => a + b, 0)
  text(ctx, st.title ?? tb.name, x, y - 10, st.headColor ?? p.accent, 12, 'left', 750)
  ctx.fillStyle = alpha(st.headColor ?? p.accent, 0.16)
  rrect(ctx, x, y, W, rh, 6)
  ctx.fill()
  let cx = x
  tb.cols.forEach((c, j) => {
    text(ctx, c, cx + 8, y + rh / 2, p.text, 11, 'left', 750)
    cx += cw[j]
  })
  tb.rows.forEach((r, i) => {
    const ry = y + rh * (i + 1)
    const a = st.rowAlpha ? st.rowAlpha(i) : 1
    ctx.globalAlpha = a
    const hc = st.rowColor?.(i)
    ctx.fillStyle = hc ? alpha(hc, 0.22) : i % 2 ? p.surface : p.surface2
    ctx.fillRect(x, ry, W, rh)
    let cx2 = x
    r.forEach((v, j) => {
      mono(ctx, String(v), cx2 + 8, ry + rh / 2, hc ?? p.text, 11, 'left')
      cx2 += cw[j]
    })
    ctx.globalAlpha = 1
  })
  ctx.strokeStyle = p.border
  ctx.lineWidth = 1
  ctx.strokeRect(x, y, W, rh * (tb.rows.length + 1))
  return rh * (tb.rows.length + 1)
}
