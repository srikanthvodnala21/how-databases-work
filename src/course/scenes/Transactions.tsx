import { useState } from 'react'
import { Canvas, rrect, text, mono, arrow, glowDot } from '../../kit/Canvas'
import { Toggle } from '../../kit/controls'
import { useStepClock, phase } from '../../kit/anim'
import type { SceneProps } from '../../kit/types'
import { alpha } from '../db'

const MODES = ['acid', 'atomic', 'wal', 'race', 'deadlock', 'mvcc'] as const

export default function Transactions({ step }: SceneProps) {
  const clock = useStepClock(step)
  const mode = MODES[step] ?? 'acid'
  const [txn, setTxn] = useState(false)
  const [lock, setLock] = useState(false)

  return (
    <div>
      <Canvas
        height={420}
        deps={[mode, txn, lock]}
        label="Transactions: the ACID properties, atomic money transfers surviving a crash, the write-ahead log, lost updates between concurrent sessions, deadlocks and multi-version concurrency control"
        draw={({ ctx, w, h, t, p }) => {
          const lt = clock.local(t)
          const acct = (x: number, y: number, name: string, bal: number, col: string) => {
            ctx.fillStyle = alpha(col, 0.12)
            ctx.strokeStyle = col
            ctx.lineWidth = 1.5
            rrect(ctx, x, y, 170, 64, 10)
            ctx.fill()
            ctx.stroke()
            text(ctx, name, x + 14, y + 20, p.text, 12, 'left', 750)
            mono(ctx, `₹${bal.toLocaleString()}`, x + 14, y + 44, col, 15, 'left')
          }
          if (mode === 'acid') {
            const cards: [string, string, string][] = [
              ['Atomicity', 'all or nothing: a transaction never half-happens', p.c1],
              ['Consistency', 'rules (keys, constraints) hold before and after', p.c2],
              ['Isolation', 'concurrent transactions don’t trip over each other', p.c3],
              ['Durability', 'once committed, it survives crashes and power cuts', p.c4],
            ]
            const cw = (w - 70) / 2
            cards.forEach(([a, b, col], i) => {
              const f = phase(lt, i * 0.4, i * 0.4 + 0.6)
              const x = 25 + (i % 2) * (cw + 20)
              const y = 40 + Math.floor(i / 2) * 130
              ctx.globalAlpha = f
              ctx.fillStyle = alpha(col, 0.12)
              ctx.strokeStyle = col
              ctx.lineWidth = 2
              rrect(ctx, x, y, cw, 110, 14)
              ctx.fill()
              ctx.stroke()
              text(ctx, a[0], x + 30, y + 55, col, 40, 'center', 800)
              text(ctx, a, x + 64, y + 40, p.text, 15, 'left', 750)
              text(ctx, b, x + 64, y + 66, p.muted, 11.5, 'left')
              ctx.globalAlpha = 1
            })
            mono(ctx, 'BEGIN;  …several statements…  COMMIT;   (or ROLLBACK;)', 25, h - 30, p.accent2, 12.5, 'left')
            return
          }
          if (mode === 'atomic') {
            const ph = lt
            const debited = ph > 1.2
            const crashed = ph > 2.2
            const recovered = ph > 3.6
            let a = 5000
            let b = 2000
            if (debited) a -= 500
            if (recovered && txn) a = 5000
            acct(40, 70, 'Asha', a, p.accent)
            acct(w - 210, 70, 'Ravi', b, p.accent2)
            b += 0
            mono(ctx, txn ? 'BEGIN;' : '-- no transaction', 40, 190, p.muted, 12, 'left')
            mono(ctx, "UPDATE accounts SET balance = balance - 500 WHERE name = 'Asha';", 40, 214, debited ? p.good : p.text, 11.5, 'left')
            mono(ctx, "UPDATE accounts SET balance = balance + 500 WHERE name = 'Ravi';", 40, 238, crashed ? p.bad : p.text, 11.5, 'left')
            if (txn) mono(ctx, 'COMMIT;', 40, 262, p.muted, 12, 'left')
            if (debited && !crashed) glowDot(ctx, 210 + (w - 420) * ((ph - 1.2) / 1), 102, 6, p.warn)
            if (crashed) {
              ctx.fillStyle = alpha(p.bad, recovered ? 0.08 : 0.2)
              ctx.fillRect(0, 0, w, h)
              text(ctx, '⚡ server crashes before the second update', w / 2, 300, p.bad, 15, 'center', 800)
            }
            if (recovered) {
              text(ctx, txn ? 'Restart: the unfinished transaction is rolled back. Asha still has ₹5,000; nothing was lost.' : 'Restart: ₹500 has vanished. Asha was debited, Ravi was never credited.', w / 2, 332, txn ? p.good : p.bad, 13, 'center', 750)
              text(ctx, `total money: ₹${(a + b).toLocaleString()} (should be ₹7,000)`, w / 2, 358, a + b === 7000 ? p.good : p.bad, 12.5, 'center', 700)
            }
            return
          }
          if (mode === 'wal') {
            const steps = ['1. append change to the log (sequential write)', '2. fsync the log → COMMIT returns ✓', '3. change the page in memory (dirty)', '⚡ crash before the page reached disk', '5. restart: replay the log → page fixed']
            const k = Math.min(steps.length, Math.floor(lt / 1.1) + 1)
            steps.slice(0, k).forEach((s, i) => text(ctx, s, 30, 46 + i * 24, i === 3 ? p.bad : i === 4 ? p.good : p.text, 12.5, 'left', 700))
            const ly = 190
            text(ctx, 'write-ahead log (on disk)', 30, ly - 12, p.accent2, 12, 'left', 750)
            const entries = ['LSN 101 UPDATE acct 1: 5000→4500', 'LSN 102 UPDATE acct 2: 2000→2500', 'LSN 103 COMMIT tx 77']
            entries.forEach((e, i) => {
              const on = k >= 1 && (i < 2 || k >= 2)
              ctx.fillStyle = on ? alpha(p.accent2, 0.2) : p.surface2
              rrect(ctx, 30 + i * ((w - 60) / 3), ly, (w - 60) / 3 - 8, 34, 6)
              ctx.fill()
              mono(ctx, e, 30 + i * ((w - 60) / 3) + 8, ly + 17, on ? p.text : p.muted, 10, 'left')
            })
            const py = 270
            text(ctx, 'data page (in memory / on disk)', 30, py - 12, p.accent, 12, 'left', 750)
            const memOk = k >= 3 && k !== 4
            const diskOk = k >= 5
            ctx.fillStyle = memOk ? alpha(p.warn, 0.2) : p.surface2
            rrect(ctx, 30, py, (w - 80) / 2, 40, 8)
            ctx.fill()
            mono(ctx, `memory: acct 1 = ${memOk ? 4500 : k === 4 ? '(lost)' : 5000}`, 44, py + 20, p.text, 11.5, 'left')
            ctx.fillStyle = diskOk ? alpha(p.good, 0.2) : p.surface2
            rrect(ctx, 50 + (w - 80) / 2, py, (w - 80) / 2, 40, 8)
            ctx.fill()
            mono(ctx, `disk: acct 1 = ${diskOk ? 4500 : 5000}`, 64 + (w - 80) / 2, py + 20, p.text, 11.5, 'left')
            text(ctx, 'Writing the small log sequentially is fast; slow random page writes happen later, in the background (checkpoints).', 30, h - 42, p.muted, 11.5, 'left')
            text(ctx, 'Rule: the log record must reach disk before the change is considered committed. That is the D in ACID.', 30, h - 22, p.muted, 11.5, 'left')
            return
          }
          if (mode === 'race') {
            const rows: [number, string, string][] = lock
              ? [[0, 'A', 'SELECT stock … FOR UPDATE → 1 (locks row)'], [1, 'B', 'SELECT stock … FOR UPDATE → waits…'], [2, 'A', 'UPDATE stock = 0; COMMIT (unlocks)'], [3, 'B', '…gets 0: “sold out”, no sale'], [4, '', '']]
              : [[0, 'A', 'SELECT stock → 1'], [1, 'B', 'SELECT stock → 1'], [2, 'A', 'stock is 1, sell it: UPDATE stock = 0'], [3, 'B', 'stock is 1, sell it: UPDATE stock = 0'], [4, '', '']]
            text(ctx, 'Two customers buy the last concert ticket at the same moment', 20, 34, p.text, 14, 'left', 750)
            text(ctx, 'session A', w * 0.25, 70, p.accent, 12, 'center', 750)
            text(ctx, 'session B', w * 0.75, 70, p.accent2, 12, 'center', 750)
            const k = Math.min(4, Math.floor(lt / 1))
            rows.slice(0, k).forEach(([i, who, s]) => {
              if (!who) return
              const x = who === 'A' ? 20 : w / 2 + 10
              ctx.fillStyle = alpha(who === 'A' ? p.accent : p.accent2, 0.12)
              rrect(ctx, x, 90 + i * 44, w / 2 - 30, 36, 8)
              ctx.fill()
              mono(ctx, s, x + 10, 108 + i * 44, p.text, 11, 'left')
            })
            if (k >= 4) text(ctx, lock ? '✓ One ticket, one sale. B was made to wait for A.' : '✗ Two tickets sold for one seat: a race condition (lost update).', w / 2, 300, lock ? p.good : p.bad, 14, 'center', 750)
            text(ctx, 'Isolation levels (read committed, repeatable read, serializable) and row locks decide what concurrent sessions can see and do.', 20, h - 22, p.muted, 11, 'left')
            return
          }
          if (mode === 'deadlock') {
            const cx = w / 2
            const cy = 190
            const tA: [number, number] = [cx - 180, cy]
            const tB: [number, number] = [cx + 180, cy]
            const rA: [number, number] = [cx, cy - 90]
            const rB: [number, number] = [cx, cy + 90]
            const node = (q: [number, number], s: string, col: string) => {
              ctx.fillStyle = alpha(col, 0.15)
              ctx.strokeStyle = col
              ctx.lineWidth = 2
              rrect(ctx, q[0] - 70, q[1] - 22, 140, 44, 10)
              ctx.fill()
              ctx.stroke()
              text(ctx, s, q[0], q[1], p.text, 12, 'center', 750)
            }
            node(tA, 'transaction 1', p.accent)
            node(tB, 'transaction 2', p.accent2)
            node(rA, 'row: account A', p.c3)
            node(rB, 'row: account B', p.c4)
            const ph = Math.floor(lt / 1.1)
            if (ph >= 1) { arrow(ctx, rA[0] - 70, rA[1] + 10, tA[0] + 20, tA[1] - 24, p.accent, 2, 8); text(ctx, 'holds', (rA[0] + tA[0]) / 2 - 30, (rA[1] + tA[1]) / 2 - 10, p.accent, 11, 'center', 700) }
            if (ph >= 2) { arrow(ctx, rB[0] + 70, rB[1] - 10, tB[0] - 20, tB[1] + 24, p.accent2, 2, 8); text(ctx, 'holds', (rB[0] + tB[0]) / 2 + 30, (rB[1] + tB[1]) / 2 + 12, p.accent2, 11, 'center', 700) }
            if (ph >= 3) { ctx.setLineDash([6, 4]); arrow(ctx, tA[0] + 20, tA[1] + 24, rB[0] - 70, rB[1] - 10, p.bad, 2, 8); ctx.setLineDash([]); text(ctx, 'wants', (tA[0] + rB[0]) / 2 - 30, (tA[1] + rB[1]) / 2 + 12, p.bad, 11, 'center', 700) }
            if (ph >= 4) { ctx.setLineDash([6, 4]); arrow(ctx, tB[0] - 20, tB[1] - 24, rA[0] + 70, rA[1] + 10, p.bad, 2, 8); ctx.setLineDash([]); text(ctx, 'wants', (tB[0] + rA[0]) / 2 + 30, (tB[1] + rA[1]) / 2 - 10, p.bad, 11, 'center', 700) }
            if (ph >= 5) {
              text(ctx, 'Deadlock: each waits for the other, forever. The database detects the cycle', w / 2, h - 46, p.bad, 12.5, 'center', 750)
              text(ctx, 'and aborts one transaction (the app should retry it). Locking rows in a consistent order avoids it.', w / 2, h - 26, p.muted, 11.5)
            }
            return
          }
          // MVCC
          text(ctx, 'Multi-version concurrency control: writers create new row versions instead of overwriting', 20, 32, p.text, 13, 'left', 750)
          const versions: [string, string, string, number][] = [
            ['v1', 'balance = 5000', 'created by tx 90, deleted by tx 102', 0],
            ['v2', 'balance = 4500', 'created by tx 102 (committed at t=3)', 1.6],
          ]
          versions.forEach(([v, val, meta, t0], i) => {
            if (lt < t0) return
            const y = 60 + i * 60
            ctx.fillStyle = alpha(i ? p.good : p.muted, 0.15)
            rrect(ctx, 20, y, w - 40, 46, 8)
            ctx.fill()
            mono(ctx, v, 34, y + 23, p.text, 12, 'left')
            mono(ctx, val, 80, y + 23, p.text, 12.5, 'left')
            text(ctx, meta, w - 34, y + 23, p.muted, 11, 'right')
          })
          const L = 20
          const R = w - 20
          const ty = 230
          ctx.strokeStyle = p.axis
          ctx.beginPath()
          ctx.moveTo(L, ty)
          ctx.lineTo(R, ty)
          ctx.stroke()
          const X = (s: number) => L + (s / 6) * (R - L)
          for (let s = 0; s <= 6; s++) mono(ctx, `t=${s}`, X(s), ty + 14, p.muted, 10)
          const now = Math.min(6, lt)
          glowDot(ctx, X(now), ty, 5, p.warn)
          const lane = (y: number, a: number, b: number, col: string, label: string) => {
            ctx.fillStyle = alpha(col, 0.3)
            rrect(ctx, X(a), y, X(Math.min(b, now)) - X(a), 22, 6)
            ctx.fill()
            text(ctx, label, X(a) + 6, y + 11, p.text, 11, 'left', 650)
          }
          lane(260, 1, 3, p.accent2, 'tx 102 writes 4500, commits at t=3')
          lane(292, 2, 5.5, p.accent, 'tx 101 report (started t=2) reads → 5000')
          lane(324, 4, 6, p.c3, 'tx 103 (started t=4) reads → 4500')
          text(ctx, 'Each transaction sees a consistent snapshot from when it started. Readers never block writers and writers never block readers.', 20, h - 30, p.muted, 11.5, 'left')
          text(ctx, 'Old versions are cleaned up later (VACUUM in PostgreSQL, purge in InnoDB).', 20, h - 12, p.muted, 11.5, 'left')
        }}
      />
      {mode === 'atomic' && (
        <div className="border-t border-line px-4 py-4">
          <Toggle label="Wrap the transfer in a transaction" checked={txn} onChange={(v) => { setTxn(v); clock.restart() }} />
        </div>
      )}
      {mode === 'race' && (
        <div className="border-t border-line px-4 py-4">
          <Toggle label="Lock the row (SELECT … FOR UPDATE)" checked={lock} onChange={(v) => { setLock(v); clock.restart() }} />
        </div>
      )}
    </div>
  )
}
