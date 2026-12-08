import { useState } from 'react'
import { Canvas, rrect, text, mono, glowDot } from '../../kit/Canvas'
import { Slider, Segmented } from '../../kit/controls'
import { useStepClock, rng } from '../../kit/anim'
import type { SceneProps } from '../../kit/types'
import { alpha } from '../db'

const MODES = ['latency', 'pages', 'slotted', 'scan', 'rowcol', 'buffer'] as const
const LAT: [string, number, string][] = [
  ['CPU cache', 1, 'c1'],
  ['RAM', 100, 'c2'],
  ['NVMe SSD read', 100_000, 'c3'],
  ['hard disk seek', 10_000_000, 'c4'],
  ['network round trip (other region)', 100_000_000, 'c5'],
]

export default function Storage({ step }: SceneProps) {
  const clock = useStepClock(step)
  const mode = MODES[step] ?? 'latency'
  const [rowsM, setRowsM] = useState(10)
  const [layout, setLayout] = useState<'row' | 'col'>('row')
  const [slots, setSlots] = useState(4)

  return (
    <div>
      <Canvas
        height={420}
        deps={[mode, rowsM, layout, slots]}
        label="How databases store data: storage latency, fixed-size pages, the slotted page layout, full table scans, row versus column storage and the buffer pool cache"
        draw={({ ctx, w, h, t, p }) => {
          const lt = clock.local(t)
          if (mode === 'latency') {
            const L = 250
            const bw = w - L - 140
            text(ctx, 'How long it takes to fetch data (log scale)', 20, 30, p.text, 14, 'left', 750)
            LAT.forEach(([n, ns, c], i) => {
              const y = 62 + i * 52
              const f = Math.min(1, Math.max(0, (lt - i * 0.3) / 0.6))
              text(ctx, n, L - 12, y + 12, p.text, 12, 'right', 650)
              ctx.fillStyle = p.surface2
              rrect(ctx, L, y, bw, 24, 6)
              ctx.fill()
              ctx.fillStyle = p[c as 'c1']
              rrect(ctx, L, y, Math.max(4, (bw * f * (Math.log10(ns) + 0.5)) / 8.5), 24, 6)
              ctx.fill()
              const human = ns * 1 // 1 ns → 1 s scale
              const hs = human < 60 ? `${human} s` : human < 3600 ? `${(human / 60).toFixed(1)} min` : human < 86400 ? `${(human / 3600).toFixed(1)} h` : human < 3.156e7 ? `${(human / 86400).toFixed(1)} days` : `${(human / 3.156e7).toFixed(1)} years`
              mono(ctx, ns < 1000 ? `${ns} ns` : ns < 1e6 ? `${ns / 1000} µs` : `${ns / 1e6} ms`, L + bw + 10, y + 6, p.text, 11, 'left')
              text(ctx, `≈ ${hs} if 1 ns were 1 s`, L + bw + 10, y + 22, p.muted, 10, 'left')
            })
            text(ctx, 'Data lives on disk (it must survive power cuts), but disk is thousands of times slower than memory.', 20, h - 42, p.text, 12, 'left', 650)
            text(ctx, 'Almost every database design decision is about touching the disk as rarely as possible.', 20, h - 22, p.muted, 11.5, 'left')
            return
          }
          if (mode === 'pages') {
            const n = 12
            const per = 4
            const pw = (w - 80) / 3
            text(ctx, 'table file on disk = a sequence of fixed-size pages (8 KB in PostgreSQL, 16 KB in MySQL InnoDB)', 20, 30, p.text, 12.5, 'left', 700)
            for (let pg = 0; pg < 3; pg++) {
              const x = 20 + pg * (pw + 20)
              ctx.strokeStyle = p.accent
              ctx.lineWidth = 2
              rrect(ctx, x, 60, pw, 200, 10)
              ctx.stroke()
              text(ctx, `page ${pg}`, x + 10, 76, p.accent, 11.5, 'left', 750)
            }
            const k = Math.min(n, Math.floor(lt / 0.35))
            for (let i = 0; i < k; i++) {
              const pg = Math.floor(i / per)
              const x = 20 + pg * (pw + 20) + 12
              const y = 92 + (i % per) * 40
              ctx.fillStyle = alpha(p.accent2, 0.2)
              rrect(ctx, x, y, pw - 24, 32, 6)
              ctx.fill()
              mono(ctx, `row ${i + 1}`, x + 10, y + 16, p.text, 11, 'left')
            }
            if (lt > 5) {
              ctx.fillStyle = alpha(p.warn, 0.18)
              rrect(ctx, 20 + pw + 20, 60, pw, 200, 10)
              ctx.fill()
              text(ctx, 'need row 6? the whole page 1 is read into memory', 20 + pw * 1.5 + 20, 280, p.warn, 12, 'center', 700)
            }
            text(ctx, 'Disks read in blocks, so the database groups rows into pages and always reads or writes whole pages.', 20, h - 42, p.text, 12, 'left', 650)
            text(ctx, 'Performance is mostly counted in page reads: fewer pages touched = faster query.', 20, h - 22, p.muted, 11.5, 'left')
            return
          }
          if (mode === 'slotted') {
            const x = 40
            const y = 50
            const W = w - 80
            const H = 70
            ctx.strokeStyle = p.accent
            ctx.lineWidth = 2
            rrect(ctx, x, y, W, H, 8)
            ctx.stroke()
            ctx.fillStyle = alpha(p.accent, 0.25)
            ctx.fillRect(x, y, 70, H)
            text(ctx, 'header', x + 35, y + H / 2, p.text, 11, 'center', 700)
            const sw = 26
            const tupleW = (W - 70) / 9
            for (let i = 0; i < slots; i++) {
              const sx = x + 70 + i * sw
              ctx.fillStyle = alpha(p.c3, 0.5)
              ctx.fillRect(sx + 2, y + 6, sw - 4, H - 12)
              mono(ctx, String(i + 1), sx + sw / 2, y + H / 2, p.text, 10)
              const tx = x + W - (i + 1) * tupleW
              ctx.fillStyle = alpha(p.accent2, 0.35)
              ctx.fillRect(tx + 2, y + 6, tupleW - 4, H - 12)
              mono(ctx, `row ${i + 1}`, tx + tupleW / 2, y + H / 2, p.text, 10.5)
              ctx.strokeStyle = alpha(p.c3, 0.7)
              ctx.lineWidth = 1.2
              ctx.beginPath()
              ctx.moveTo(sx + sw / 2, y + H)
              ctx.quadraticCurveTo((sx + tx) / 2 + tupleW / 2, y + H + 40 + i * 10, tx + tupleW / 2, y + H)
              ctx.stroke()
            }
            const freeL = x + 70 + slots * sw
            const freeR = x + W - slots * tupleW
            if (freeR > freeL) {
              ctx.fillStyle = alpha(p.good, 0.12)
              ctx.fillRect(freeL, y + 6, freeR - freeL, H - 12)
              text(ctx, `free space ${Math.round(((freeR - freeL) / (W - 70)) * 8)} KB`, (freeL + freeR) / 2, y + H / 2, p.good, 11, 'center', 700)
            } else text(ctx, 'page full → new rows go to another page', x + W / 2, y - 14, p.bad, 12, 'center', 750)
            ;['Slot array (teal) grows from the front; row data grows from the back; free space sits in the middle.', 'Each slot points to where its row starts. Rows can move or grow inside the page without changing their address', '(page number, slot number), which is what indexes store. Rows vary in length, so this keeps space usage tight.'].forEach((l, i) => text(ctx, l, 40, 230 + i * 22, p.muted, 11.5, 'left'))
            return
          }
          if (mode === 'scan') {
            const rows = rowsM * 1e6
            const rowsPerPage = 80
            const pages = Math.ceil(rows / rowsPerPage)
            const mbps = 2000
            const secs = (pages * 8) / 1024 / mbps
            const cells = 400
            const cols = 40
            const cs = Math.min((w - 40) / cols, 20)
            const k = Math.floor(((lt * 0.4) % 1) * cells)
            for (let i = 0; i < cells; i++) {
              ctx.fillStyle = i < k ? alpha(p.warn, 0.7) : p.surface2
              ctx.fillRect(20 + (i % cols) * cs, 50 + Math.floor(i / cols) * cs, cs - 2, cs - 2)
            }
            const y = 50 + (cells / cols) * cs + 30
            text(ctx, `${rowsM} million rows ≈ ${pages.toLocaleString()} pages ≈ ${((pages * 8) / 1024 / 1024).toFixed(1)} GB`, 20, y, p.text, 14, 'left', 750)
            text(ctx, `Full scan from a fast SSD (~2 GB/s): about ${secs < 1 ? (secs * 1000).toFixed(0) + ' ms' : secs.toFixed(1) + ' s'}, to find maybe one row.`, 20, y + 26, secs > 1 ? p.bad : p.warn, 13, 'left', 700)
            text(ctx, 'Without an index, WHERE id = 42 must read every page (each square = many pages). Run that thousands of times per second and the server melts.', 20, y + 54, p.muted, 11.5, 'left')
            return
          }
          if (mode === 'rowcol') {
            const R = 6
            const C = 5
            const cs = Math.min(46, (w * 0.45) / C)
            const colNames = ['id', 'name', 'city', 'year', 'score']
            const ox = 30
            const oy = 70
            text(ctx, 'SELECT AVG(score) FROM students', ox, 40, p.accent2, 12.5, 'left', 700)
            for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
              const order = layout === 'row' ? r * C + c : c * R + r
              const x = ox + (order % 10) * (cs + 2)
              const y = oy + 30 + Math.floor(order / 10) * (cs + 2)
              const needed = c === 4
              const read = layout === 'row' ? true : needed
              const f = (lt * 6) % (R * C + 10)
              const scanned = order < f
              ctx.fillStyle = scanned && read ? alpha(needed ? p.good : p.bad, 0.55) : alpha([p.c1, p.c2, p.c3, p.c4, p.c5][c], 0.25)
              ctx.fillRect(x, y, cs, cs)
              text(ctx, `${colNames[c][0]}${r + 1}`, x + cs / 2, y + cs / 2, p.text, 10, 'center', 650)
            }
            text(ctx, layout === 'row' ? 'Row store: each row’s values sit together on disk' : 'Column store: each column’s values sit together', ox, oy + 6, p.text, 12.5, 'left', 750)
            const useful = layout === 'row' ? 'reads all 30 values to use 6 (red = wasted)' : 'reads only the 6 score values'
            text(ctx, useful, ox, oy + 30 + 3 * (cs + 2) + 24, layout === 'row' ? p.bad : p.good, 12.5, 'left', 700)
            ;['Row stores (PostgreSQL, MySQL) suit transactions: fetch or update one whole row at a time.', 'Column stores (ClickHouse, BigQuery, Snowflake) suit analytics: scan a few columns over billions of rows,', 'and similar values in a column compress extremely well.'].forEach((l, i) => text(ctx, l, ox, oy + 30 + 3 * (cs + 2) + 56 + i * 20, p.muted, 11.5, 'left'))
            return
          }
          // buffer pool
          const N = 6
          const r = rng(7)
          const reqs = [...Array(60)].map(() => (r() < 0.7 ? Math.floor(r() * 5) : 5 + Math.floor(r() * 15)))
          const k = Math.min(reqs.length, Math.floor(lt * 3))
          let pool: number[] = []
          let hits = 0
          let last: { pg: number; hit: boolean; evict?: number } | null = null
          for (let i = 0; i < k; i++) {
            const pg = reqs[i]
            const idx = pool.indexOf(pg)
            if (idx >= 0) {
              hits++
              pool.splice(idx, 1)
              pool.unshift(pg)
              last = { pg, hit: true }
            } else {
              let ev: number | undefined
              if (pool.length >= slots + 2) ev = pool.pop()
              pool.unshift(pg)
              last = { pg, hit: false, evict: ev }
            }
          }
          pool = pool.slice(0, Math.max(N, slots + 2))
          text(ctx, `Buffer pool: ${slots + 2} page frames in RAM (most recently used on the left)`, 20, 36, p.text, 13, 'left', 750)
          const fw = Math.min(80, (w - 40) / (slots + 2) - 8)
          for (let i = 0; i < slots + 2; i++) {
            const x = 20 + i * (fw + 8)
            ctx.fillStyle = pool[i] !== undefined ? alpha(pool[i] < 5 ? p.good : p.accent2, 0.25) : p.surface2
            rrect(ctx, x, 56, fw, 60, 8)
            ctx.fill()
            if (pool[i] !== undefined) mono(ctx, `page ${pool[i]}`, x + fw / 2, 86, p.text, 11.5)
          }
          if (last) {
            text(ctx, last.hit ? `request page ${last.pg}: HIT (served from memory, ~100 ns)` : `request page ${last.pg}: MISS (read from disk, ~100 µs)${last.evict !== undefined ? `, evicted page ${last.evict}` : ''}`, 20, 150, last.hit ? p.good : p.bad, 13, 'left', 750)
            glowDot(ctx, 30, 180, 5, last.hit ? p.good : p.bad)
          }
          text(ctx, `hit rate: ${k ? ((hits / k) * 100).toFixed(0) : 0}% of ${k} requests`, 44, 180, p.text, 13, 'left', 700)
          ;['Databases keep hot pages cached in memory. Most queries touch the same popular pages (green: pages 0–4 get', '70% of requests), so a modest cache serves most reads without touching the disk. When full, the least recently', 'used page is evicted. Changed (“dirty”) pages are written back later. Grow the pool to raise the hit rate.'].forEach((l, i) => text(ctx, l, 20, 230 + i * 20, p.muted, 11.5, 'left'))
        }}
      />
      {mode === 'scan' && (
        <div className="border-t border-line px-4 py-4">
          <Slider label="Table size" value={rowsM} min={1} max={500} step={1} onChange={setRowsM} unit="M rows" />
        </div>
      )}
      {mode === 'rowcol' && (
        <div className="border-t border-line px-4 py-4">
          <Segmented value={layout} onChange={(v) => { setLayout(v); clock.restart() }} options={[{ value: 'row', label: 'Row store' }, { value: 'col', label: 'Column store' }]} />
        </div>
      )}
      {(mode === 'slotted' || mode === 'buffer') && (
        <div className="border-t border-line px-4 py-4">
          <Slider label={mode === 'slotted' ? 'Rows in the page' : 'Extra buffer frames'} value={slots} min={1} max={mode === 'slotted' ? 8 : 6} step={1} onChange={(v) => { setSlots(v); clock.restart() }} />
        </div>
      )}
    </div>
  )
}
