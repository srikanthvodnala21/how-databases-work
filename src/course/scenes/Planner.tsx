import { useState } from 'react'
import { Canvas, rrect, text, mono, arrow, glowDot } from '../../kit/Canvas'
import { Slider, Segmented, Toggle } from '../../kit/controls'
import { useStepClock } from '../../kit/anim'
import type { SceneProps } from '../../kit/types'
import { alpha } from '../db'

const MODES = ['pipeline', 'tree', 'selectivity', 'joins', 'order', 'explain'] as const

export default function Planner({ step }: SceneProps) {
  const clock = useStepClock(step)
  const mode = MODES[step] ?? 'pipeline'
  const [sel, setSel] = useState(2)
  const [algo, setAlgo] = useState<'nested' | 'hash'>('nested')
  const [stats, setStats] = useState(false)

  return (
    <div>
      <Canvas
        height={420}
        deps={[mode, sel, algo, stats]}
        label="Query planning: the path from SQL text to results, a plan tree, index scan versus full scan by selectivity, nested-loop versus hash joins, join order and reading EXPLAIN output"
        draw={({ ctx, w, h, t, p }) => {
          const lt = clock.local(t)
          if (mode === 'pipeline') {
            const stages: [string, string][] = [
              ['SQL text', "SELECT name FROM students WHERE city = 'Pune'"],
              ['Parser', 'checks grammar → syntax tree'],
              ['Analyser', 'do the table and columns exist? types? permissions?'],
              ['Optimiser', 'considers many plans, estimates each one’s cost, picks the cheapest'],
              ['Executor', 'runs the plan, pulling rows through operators'],
              ['Result', '2 rows: Ravi, Fatima'],
            ]
            const k = Math.min(stages.length, Math.floor(lt / 0.7) + 1)
            stages.forEach(([a, b], i) => {
              if (i >= k) return
              const y = 34 + i * 60
              ctx.fillStyle = alpha(i === 3 ? p.accent2 : p.accent, i === k - 1 ? 0.25 : 0.1)
              ctx.strokeStyle = i === 3 ? p.accent2 : p.accent
              ctx.lineWidth = 1.5
              rrect(ctx, 30, y, w - 60, 44, 10)
              ctx.fill()
              ctx.stroke()
              text(ctx, a, 48, y + 22, p.text, 13, 'left', 750)
              ;(i === 0 || i === 5 ? mono : text)(ctx, b, 170, y + 22, p.muted, 12, 'left')
              if (i < k - 1 && i < stages.length - 1) arrow(ctx, w / 2, y + 44, w / 2, y + 60, p.muted, 1.5, 6)
            })
            return
          }
          if (mode === 'tree') {
            mono(ctx, "SELECT s.name FROM students s JOIN enrolments e ON e.student_id = s.id WHERE e.course = 'DB101';", 20, 26, p.accent2, 11, 'left')
            const nodes: [string, string, number, number][] = [
              ['Project', 'keep only name', w / 2, 70],
              ['Hash Join', 'e.student_id = s.id', w / 2, 150],
              ['Seq Scan', 'students (7 rows)', w * 0.3, 240],
              ['Filter', "course = 'DB101'", w * 0.7, 240],
              ['Index Scan', 'enrolments_course_idx', w * 0.7, 320],
            ]
            const edges: [number, number][] = [[0, 1], [1, 2], [1, 3], [3, 4]]
            edges.forEach(([a, b]) => {
              ctx.strokeStyle = alpha(p.muted, 0.6)
              ctx.lineWidth = 1.5
              ctx.beginPath()
              ctx.moveTo(nodes[a][2], nodes[a][3] + 20)
              ctx.lineTo(nodes[b][2], nodes[b][3] - 20)
              ctx.stroke()
              const f = ((lt * 0.6 + b * 0.2) % 1)
              glowDot(ctx, nodes[b][2] + (nodes[a][2] - nodes[b][2]) * f, nodes[b][3] - 20 + (nodes[a][3] - nodes[b][3] + 40) * f, 3.5, p.warn)
            })
            nodes.forEach(([a, b, x, y]) => {
              ctx.fillStyle = p.surface2
              ctx.strokeStyle = p.accent
              ctx.lineWidth = 1.5
              rrect(ctx, x - 100, y - 20, 200, 40, 10)
              ctx.fill()
              ctx.stroke()
              text(ctx, a, x, y - 6, p.text, 12.5, 'center', 750)
              text(ctx, b, x, y + 10, p.muted, 10.5)
            })
            text(ctx, 'The plan is a tree of operators. Rows flow upward (orange dots): scans read tables, joins combine, filters drop rows.', 20, h - 22, p.muted, 11.5, 'left')
            return
          }
          if (mode === 'selectivity') {
            const L = 70
            const R = w - 220
            const T = 40
            const B = h - 70
            const pages = 10_000
            const rows = 1_000_000
            const seqCost = (_s: number) => pages * 1
            const idxCost = (s: number) => 3 + ((s / 100) * rows) * 0.4
            const maxC = 40_000
            const X = (s: number) => L + (s / 10) * (R - L)
            const Y = (c: number) => B - (Math.min(c, maxC) / maxC) * (B - T)
            ctx.strokeStyle = p.axis
            ctx.beginPath()
            ctx.moveTo(L, T)
            ctx.lineTo(L, B)
            ctx.lineTo(R, B)
            ctx.stroke()
            for (let s = 0; s <= 10; s += 2) mono(ctx, `${s}%`, X(s), B + 14, p.muted, 10)
            text(ctx, 'rows matching the WHERE clause →', R, B + 32, p.muted, 10.5, 'right')
            text(ctx, 'estimated cost (page reads)', L, T - 14, p.muted, 10.5, 'left')
            const line = (f: (s: number) => number, col: string) => {
              ctx.strokeStyle = col
              ctx.lineWidth = 2.5
              ctx.beginPath()
              for (let s = 0; s <= 10; s += 0.05) (s ? ctx.lineTo : ctx.moveTo).call(ctx, X(s), Y(f(s)))
              ctx.stroke()
            }
            line(seqCost, p.accent)
            line(idxCost, p.accent2)
            const sv = sel
            const best = idxCost(sv) < seqCost(sv) ? 'index' : 'seq'
            glowDot(ctx, X(sv), Y(idxCost(sv)), 6, p.accent2)
            glowDot(ctx, X(sv), Y(seqCost(sv)), 6, p.accent)
            const rx = R + 20
            text(ctx, 'full (sequential) scan', rx, 60, p.accent, 12, 'left', 750)
            text(ctx, 'reads all 10,000 pages in order', rx, 78, p.muted, 10.5, 'left')
            text(ctx, 'index scan', rx, 110, p.accent2, 12, 'left', 750)
            text(ctx, 'tree lookup + one random page', rx, 128, p.muted, 10.5, 'left')
            text(ctx, 'read per matching row', rx, 144, p.muted, 10.5, 'left')
            text(ctx, `${sv}% match → ${best === 'index' ? 'use the index' : 'scan the table'}`, rx, 190, p.good, 13, 'left', 750)
            text(ctx, 'Indexes win for needles,', rx, 226, p.muted, 11, 'left')
            text(ctx, 'scans win for haystacks.', rx, 244, p.muted, 11, 'left')
            text(ctx, 'The optimiser estimates how many rows match (from statistics) and picks the cheaper plan. (1 M rows, illustrative costs)', 20, h - 20, p.muted, 11, 'left')
            return
          }
          if (mode === 'joins') {
            const A = 8
            const Bn = 8
            const ka = [3, 7, 1, 5, 2, 8, 4, 6]
            const kb = [5, 9, 2, 7, 3, 11, 1, 4]
            const cs = 34
            const ax = 40
            const ay = 70
            const bx = w - 40 - cs
            text(ctx, 'students (outer)', ax, ay - 20, p.accent, 12, 'left', 750)
            text(ctx, 'enrolments (inner)', bx + cs, ay - 20, p.accent2, 12, 'right', 750)
            let comps = 0
            let matches = 0
            if (algo === 'nested') {
              const total = A * Bn
              const k = Math.min(total, Math.floor(lt * 10))
              comps = k
              const i = Math.min(A - 1, Math.floor(k / Bn))
              const j = k % Bn
              for (let q = 0; q < k; q++) if (ka[Math.floor(q / Bn)] === kb[q % Bn]) matches++
              ka.forEach((v, r) => {
                ctx.fillStyle = r === i ? alpha(p.warn, 0.5) : alpha(p.accent, 0.15)
                rrect(ctx, ax, ay + r * (cs + 4), cs, cs, 6)
                ctx.fill()
                mono(ctx, String(v), ax + cs / 2, ay + r * (cs + 4) + cs / 2, p.text, 12)
              })
              kb.forEach((v, r) => {
                ctx.fillStyle = r === j && k < total ? alpha(p.warn, 0.5) : alpha(p.accent2, 0.15)
                rrect(ctx, bx, ay + r * (cs + 4), cs, cs, 6)
                ctx.fill()
                mono(ctx, String(v), bx + cs / 2, ay + r * (cs + 4) + cs / 2, p.text, 12)
              })
              if (k < total) arrow(ctx, ax + cs + 4, ay + i * (cs + 4) + cs / 2, bx - 4, ay + j * (cs + 4) + cs / 2, ka[i] === kb[j] ? p.good : alpha(p.muted, 0.6), 1.5, 6)
              text(ctx, 'Nested loop: for every outer row, check every inner row: N × M comparisons.', 20, h - 46, p.text, 12.5, 'left', 700)
            } else {
              const buckets = 4
              const bw = 80
              const hx = w / 2 - (buckets * (bw + 8)) / 2
              const build = Math.min(Bn, Math.floor(lt * 4))
              const probe = Math.max(0, Math.min(A, Math.floor((lt - 2.5) * 3)))
              comps = build + probe
              kb.forEach((v, r) => {
                ctx.fillStyle = r < build ? alpha(p.accent2, 0.35) : alpha(p.accent2, 0.12)
                rrect(ctx, bx, ay + r * (cs + 4), cs, cs, 6)
                ctx.fill()
                mono(ctx, String(v), bx + cs / 2, ay + r * (cs + 4) + cs / 2, p.text, 12)
              })
              for (let b = 0; b < buckets; b++) {
                const x = hx + b * (bw + 8)
                ctx.fillStyle = alpha(p.c3, 0.12)
                rrect(ctx, x, ay, bw, 26, 6)
                ctx.fill()
                mono(ctx, `#${b}`, x + bw / 2, ay + 13, p.c3, 11)
                kb.slice(0, build).filter((v) => v % buckets === b).forEach((v, i) => mono(ctx, String(v), x + bw / 2, ay + 46 + i * 20, p.text, 12))
              }
              ka.forEach((v, r) => {
                const hit = r < probe && kb.includes(v)
                if (r < probe && hit) matches++
                ctx.fillStyle = r === probe - 1 ? alpha(p.warn, 0.5) : r < probe ? alpha(hit ? p.good : p.muted, 0.3) : alpha(p.accent, 0.15)
                rrect(ctx, ax, ay + r * (cs + 4), cs, cs, 6)
                ctx.fill()
                mono(ctx, String(v), ax + cs / 2, ay + r * (cs + 4) + cs / 2, p.text, 12)
              })
              if (probe > 0 && probe <= A) {
                const v = ka[probe - 1]
                arrow(ctx, ax + cs + 4, ay + (probe - 1) * (cs + 4) + cs / 2, hx + (v % buckets) * (bw + 8) + bw / 2, ay + 30, p.warn, 1.5, 6)
              }
              text(ctx, 'Hash join: build a hash table on the inner (step 1), then probe it once per outer row: N + M steps.', 20, h - 46, p.text, 12.5, 'left', 700)
            }
            text(ctx, `${comps} steps, ${matches} matches so far. For 1 M × 1 M rows: nested loop 10¹² vs hash join ~2 × 10⁶.`, 20, h - 24, p.muted, 11.5, 'left')
            return
          }
          if (mode === 'order') {
            const plans: [string, string, number, number][] = [
              ['(orders ⋈ customers) ⋈ countries', 'join the two big tables first', 5_000_000, 5_000_000],
              ['(customers ⋈ countries) ⋈ orders', 'filter customers to one country first', 20_000, 50_000],
              ['(orders ⋈ countries) ⋈ customers', 'no join condition → cross product!', 5_000_000 * 200, 5_000_000],
            ]
            text(ctx, "SELECT … FROM orders JOIN customers … JOIN countries … WHERE country = 'India'", 20, 30, p.accent2, 12, 'left', 700)
            text(ctx, 'orders: 5 M rows   customers: 1 M rows   countries: 200 rows   (Indian customers: 20,000)', 20, 54, p.muted, 11.5, 'left')
            const L = 20
            const bw = w - 260
            plans.forEach(([n, d, mid], i) => {
              const y = 90 + i * 90
              const f = Math.min(1, Math.max(0, (lt - i * 0.5) / 0.8))
              text(ctx, n, L, y, p.text, 13, 'left', 750)
              text(ctx, d, L, y + 18, p.muted, 11, 'left')
              const lg = Math.log10(mid)
              ctx.fillStyle = p.surface2
              rrect(ctx, L, y + 30, bw, 18, 5)
              ctx.fill()
              ctx.fillStyle = i === 1 ? p.good : p.bad
              rrect(ctx, L, y + 30, (bw * f * lg) / 10, 18, 5)
              ctx.fill()
              mono(ctx, `intermediate rows: ${mid.toLocaleString()}`, L + bw + 10, y + 39, i === 1 ? p.good : p.bad, 10.5, 'left')
            })
            text(ctx, 'Same answer, wildly different work. With n tables there are more than n! orders, so optimisers search them cleverly (dynamic programming).', 20, h - 22, p.muted, 11, 'left')
            return
          }
          // explain
          const est = stats ? 980 : 12
          const act = 1013
          const plan = stats
            ? ['Hash Join  (cost=31.5..410.2 rows=980) (actual time=0.9..7.8 rows=1013)', '  -> Seq Scan on orders  (rows=48000) (actual rows=48000)', '  -> Hash  (rows=41)', '       -> Index Scan on customers_city_idx  (rows=41) (actual rows=44)', 'Execution time: 8.1 ms']
            : ['Nested Loop  (cost=0.8..96.4 rows=12) (actual time=0.1..2140.6 rows=1013)', '  -> Index Scan on customers_city_idx  (rows=1) (actual rows=44)', '  -> Seq Scan on orders  (rows=12) (actual rows=1013 loops=44)', '        Filter: customer_id = c.id', 'Execution time: 2141.3 ms']
          mono(ctx, "EXPLAIN ANALYZE SELECT … FROM customers c JOIN orders o ON … WHERE c.city = 'Pune';", 20, 30, p.accent2, 11.5, 'left')
          ctx.fillStyle = p.surface2
          rrect(ctx, 20, 50, w - 40, 150, 10)
          ctx.fill()
          plan.forEach((l, i) => mono(ctx, l, 34, 72 + i * 26, i === plan.length - 1 ? (stats ? p.good : p.bad) : p.text, 11.5, 'left'))
          text(ctx, `estimated ${est} rows vs actual ${act}`, 20, 230, Math.abs(est - act) / act > 0.5 ? p.bad : p.good, 13.5, 'left', 750)
          ;(stats
            ? ['After ANALYZE refreshed the statistics, the estimate is close, the optimiser picks a hash join, and the query runs ~260× faster.']
            : ['Stale statistics: the optimiser thinks only 12 rows match, so a nested loop with repeated scans looked cheap. It was not.', 'Reading EXPLAIN (estimated vs actual rows) is the first step in tuning any slow query.']
          ).forEach((l, i) => text(ctx, l, 20, 260 + i * 20, p.muted, 11.5, 'left'))
        }}
      />
      {mode === 'selectivity' && (
        <div className="border-t border-line px-4 py-4">
          <Slider label="Rows matching" value={sel} min={0.1} max={10} step={0.1} onChange={setSel} unit="%" />
        </div>
      )}
      {mode === 'joins' && (
        <div className="border-t border-line px-4 py-4">
          <Segmented value={algo} onChange={(v) => { setAlgo(v); clock.restart() }} options={[{ value: 'nested', label: 'Nested loop' }, { value: 'hash', label: 'Hash join' }]} />
        </div>
      )}
      {mode === 'explain' && (
        <div className="border-t border-line px-4 py-4">
          <Toggle label="Run ANALYZE (refresh statistics)" checked={stats} onChange={setStats} />
        </div>
      )}
    </div>
  )
}
