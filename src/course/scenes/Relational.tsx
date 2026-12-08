import { useState } from 'react'
import { Canvas, rrect, text, mono, arrow } from '../../kit/Canvas'
import { Segmented } from '../../kit/controls'
import { useStepClock } from '../../kit/anim'
import type { SceneProps } from '../../kit/types'
import { STUDENTS, COURSES, ENROL, alpha, type Table } from '../db'
import { drawTable } from '../draw'

const MODES = ['why', 'tables', 'keys', 'select', 'join', 'group'] as const
const CITIES = ['Hyderabad', 'Pune', 'Chennai'] as const

export default function Relational({ step }: SceneProps) {
  const clock = useStepClock(step)
  const mode = MODES[step] ?? 'why'
  const [city, setCity] = useState<(typeof CITIES)[number]>('Hyderabad')

  return (
    <div>
      <Canvas
        height={430}
        deps={[mode, city]}
        label="Relational databases: why not a spreadsheet, tables of rows and columns, primary and foreign keys, a SELECT with WHERE, a JOIN and a GROUP BY"
        draw={({ ctx, w, h, t, p }) => {
          const lt = clock.local(t)
          const sql = (s: string, y = 26, size = 12.5) => {
            ctx.fillStyle = alpha(p.accent2, 0.1)
            rrect(ctx, 16, y - 16, w - 32, 30, 8)
            ctx.fill()
            mono(ctx, s, 28, y, p.accent2, size, 'left')
          }
          if (mode === 'why') {
            const probs: [string, string][] = [
              ['Two people edit at once', 'whose change wins? (transactions)'],
              ['Ten million rows', 'search in milliseconds, not minutes (indexes)'],
              ['Power cut mid-save', 'never half-written (durability)'],
              ['Same data in many places', 'one fact stored once, linked by keys'],
              ['Rules', '“every order must have a customer” (constraints)'],
              ['Many apps and servers', 'shared over the network, with permissions'],
            ]
            text(ctx, 'A spreadsheet works until…', 30, 36, p.text, 15, 'left', 750)
            probs.forEach(([a, b], i) => {
              if (lt < i * 0.4) return
              const y = 70 + i * 52
              ctx.fillStyle = alpha(p.bad, 0.08)
              rrect(ctx, 30, y, w * 0.4, 40, 8)
              ctx.fill()
              text(ctx, a, 44, y + 20, p.text, 12, 'left', 700)
              arrow(ctx, 40 + w * 0.4, y + 20, w * 0.48, y + 20, p.muted, 1.5, 6)
              ctx.fillStyle = alpha(p.good, 0.1)
              rrect(ctx, w * 0.49, y, w * 0.48, 40, 8)
              ctx.fill()
              text(ctx, b, w * 0.49 + 14, y + 20, p.good, 12, 'left', 650)
            })
            return
          }
          if (mode === 'tables') {
            const f = Math.min(1, lt / 2)
            const partial: Table = { ...STUDENTS, rows: STUDENTS.rows.slice(0, Math.max(1, Math.round(STUDENTS.rows.length * f))) }
            drawTable(ctx, p, partial, 30, 60, { colW: [50, 90, 110, 60] })
            const x = 30
            const yb = 60 + 24 * 8 + 30
            text(ctx, '↑ column (attribute): every row has the same columns, each with a type', x, yb, p.muted, 11.5, 'left')
            text(ctx, '→ row (record): one student', x, yb + 20, p.muted, 11.5, 'left')
            const rx = 30 + 310 + 40
            text(ctx, 'Column types', rx, 70, p.text, 14, 'left', 750)
            ;[['id', 'INTEGER'], ['name', 'TEXT (VARCHAR)'], ['city', 'TEXT'], ['year', 'SMALLINT, 1–4']].forEach(([a, b], i) => {
              mono(ctx, a, rx, 100 + i * 24, p.accent, 12, 'left')
              mono(ctx, b, rx + 70, 100 + i * 24, p.text, 12, 'left')
            })
            ;['A relational database stores data in tables.', 'The database enforces the types, so “two”', 'can never sneak into a number column.', 'Edgar Codd proposed the model in 1970.'].forEach((l, i) => text(ctx, l, rx, 210 + i * 19, p.muted, 11.5, 'left'))
            return
          }
          if (mode === 'keys') {
            const sH = drawTable(ctx, p, { ...STUDENTS, rows: STUDENTS.rows.slice(0, 6) }, 20, 40, { colW: [36, 70, 92, 44], rowH: 22 })
            const ex = w - 250
            drawTable(ctx, p, { ...ENROL, rows: ENROL.rows.slice(0, 8) }, ex, 40, { colW: [86, 70, 54], rowH: 22, headColor: p.accent2 })
            const hi = Math.floor(lt / 1.2) % 6
            const sid = STUDENTS.rows[hi][0]
            ctx.fillStyle = alpha(p.warn, 0.25)
            ctx.fillRect(20, 40 + 22 * (hi + 1), 242, 22)
            ENROL.rows.slice(0, 8).forEach((r, i) => {
              if (r[0] !== sid) return
              ctx.fillStyle = alpha(p.warn, 0.25)
              ctx.fillRect(ex, 40 + 22 * (i + 1), 210, 22)
              arrow(ctx, ex - 4, 40 + 22 * (i + 1.5), 266, 40 + 22 * (hi + 1.5), p.warn, 1.5, 6)
            })
            const y = 40 + sH + 30
            text(ctx, 'Primary key (students.id): unique, never null, identifies one row.', 20, y, p.accent, 12, 'left', 700)
            text(ctx, 'Foreign key (enrolments.student_id): must match an existing students.id.', 20, y + 22, p.accent2, 12, 'left', 700)
            text(ctx, 'Each fact is stored once. Asha’s city lives in one row; enrolments just point to her. Changing it updates every view.', 20, y + 48, p.muted, 11.5, 'left')
            text(ctx, 'Splitting data like this to avoid duplication is called normalisation.', 20, y + 68, p.muted, 11.5, 'left')
            return
          }
          if (mode === 'select') {
            sql(`SELECT name, year FROM students WHERE city = '${city}';`)
            const k = Math.floor(lt / 0.45)
            const match = (i: number) => STUDENTS.rows[i][2] === city
            drawTable(ctx, p, STUDENTS, 20, 76, {
              colW: [40, 80, 100, 50],
              rowColor: (i) => (i < k ? (match(i) ? p.good : undefined) : i === k ? p.warn : undefined),
              rowAlpha: (i) => (i < k && !match(i) ? 0.35 : 1),
            })
            const res: Table = { name: 'result', cols: ['name', 'year'], rows: STUDENTS.rows.filter((_, i) => i < k && match(i)).map((r) => [r[1], r[3]]) }
            const rx = Math.max(330, w * 0.55)
            drawTable(ctx, p, res, rx, 76, { colW: [100, 60], headColor: p.good, title: `result (${res.rows.length} rows)` })
            if (k < STUDENTS.rows.length) arrow(ctx, 300, 76 + 24 * (k + 1.5), rx - 10, 76 + 24 * (res.rows.length + 1.5), p.warn, 1.5, 7)
            text(ctx, 'SQL says what you want, not how to get it. Here the database checks every row (a full scan); chapter 3 makes it fast.', 20, h - 22, p.muted, 11.5, 'left')
            return
          }
          if (mode === 'join') {
            sql('SELECT name, title FROM students JOIN enrolments ON student_id = id JOIN courses ON code = course;', 26, 11)
            const sub: Table = { name: 'students', cols: ['id', 'name'], rows: STUDENTS.rows.slice(0, 4).map((r) => [r[0], r[1]]) }
            drawTable(ctx, p, sub, 16, 80, { colW: [32, 62], rowH: 22 })
            const eRows = ENROL.rows.slice(0, 5)
            drawTable(ctx, p, { name: 'enrolments', cols: ['student_id', 'course'], rows: eRows.map((r) => [r[0], r[1]]) }, 150, 80, { colW: [88, 62], rowH: 22, headColor: p.accent2 })
            drawTable(ctx, p, { name: 'courses', cols: ['code', 'title'], rows: COURSES.rows.map((r) => [r[0], r[1]]) }, 330, 80, { colW: [58, 130], rowH: 22, headColor: p.c3 })
            const k = Math.min(eRows.length, Math.floor(lt / 0.9) + 1)
            const out: (string | number)[][] = []
            eRows.slice(0, k).forEach((r, i) => {
              const si = STUDENTS.rows.findIndex((s) => s[0] === r[0])
              const ci = COURSES.rows.findIndex((c) => c[0] === r[1])
              out.push([STUDENTS.rows[si][1], COURSES.rows[ci][1]])
              if (i === k - 1) {
                ctx.fillStyle = alpha(p.warn, 0.25)
                ctx.fillRect(150, 80 + 22 * (i + 1), 150, 22)
                ctx.fillRect(16, 80 + 22 * (si + 1), 94, 22)
                ctx.fillRect(330, 80 + 22 * (ci + 1), 188, 22)
                arrow(ctx, 148, 80 + 22 * (i + 1.5), 112, 80 + 22 * (si + 1.5), p.warn, 1.5, 6)
                arrow(ctx, 302, 80 + 22 * (i + 1.5), 328, 80 + 22 * (ci + 1.5), p.warn, 1.5, 6)
              }
            })
            const ry = 80 + 22 * 7 + 30
            drawTable(ctx, p, { name: 'result', cols: ['name', 'title'], rows: out }, 16, ry, { colW: [80, 150], rowH: 20, headColor: p.good })
            ;['A JOIN matches rows across tables using', 'the keys: each enrolment finds its student', 'and its course.', '', 'Data stays normalised on disk and is', 'combined only when you ask.'].forEach((l, i) => text(ctx, l, 290, ry + 10 + i * 19, p.muted, 11.5, 'left'))
            return
          }
          // group by
          sql('SELECT course, COUNT(*), AVG(points) FROM enrolments GROUP BY course;')
          const pts: Record<string, number> = { A: 4, B: 3, C: 2 }
          const groups = COURSES.rows.map((c) => ({ code: c[0] as string, rows: ENROL.rows.filter((r) => r[1] === c[0]) }))
          const cols = [p.c1, p.c2, p.c3]
          const f = Math.min(1, lt / 2.5)
          ENROL.rows.forEach((r, i) => {
            const gi = groups.findIndex((g) => g.code === r[1])
            const k = groups[gi].rows.indexOf(r)
            const x0 = 30
            const y0 = 70 + i * 26
            const x1 = w * 0.42 + gi * ((w * 0.55) / 3)
            const y1 = 90 + k * 26
            const x = x0 + (x1 - x0) * f
            const y = y0 + (y1 - y0) * f
            ctx.fillStyle = alpha(cols[gi], 0.2)
            rrect(ctx, x, y, 120, 22, 5)
            ctx.fill()
            mono(ctx, `${r[0]} ${r[1]} ${r[2]}`, x + 8, y + 11, cols[gi], 11, 'left')
          })
          if (f >= 1) groups.forEach((g, gi) => {
            const x = w * 0.42 + gi * ((w * 0.55) / 3)
            const avg = g.rows.reduce((a, r) => a + pts[r[2] as string], 0) / g.rows.length
            text(ctx, g.code, x, 72, cols[gi], 13, 'left', 750)
            ctx.fillStyle = alpha(cols[gi], 0.12)
            rrect(ctx, x, 90 + g.rows.length * 26 + 10, 120, 46, 8)
            ctx.fill()
            mono(ctx, `COUNT = ${g.rows.length}`, x + 8, 90 + g.rows.length * 26 + 24, p.text, 11, 'left')
            mono(ctx, `AVG = ${avg.toFixed(2)}`, x + 8, 90 + g.rows.length * 26 + 42, p.text, 11, 'left')
          })
          text(ctx, 'GROUP BY gathers rows with the same value, then aggregates (COUNT, SUM, AVG…) collapse each group to one row. (Grades A/B/C = 4/3/2 points.)', 20, h - 22, p.muted, 11, 'left')
        }}
      />
      {mode === 'select' && (
        <div className="border-t border-line px-4 py-4">
          <Segmented value={city} onChange={(v) => { setCity(v); clock.restart() }} options={CITIES.map((c) => ({ value: c, label: c }))} />
        </div>
      )}
    </div>
  )
}
