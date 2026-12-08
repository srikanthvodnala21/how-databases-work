import { useMemo, useState } from 'react'
import { Canvas, rrect, text, mono, arrow } from '../../kit/Canvas'
import { Slider } from '../../kit/controls'
import { useStepClock, rng } from '../../kit/anim'
import type { SceneProps } from '../../kit/types'
import { alpha, buildTree, searchPath, levels, hashStr, type BNode } from '../db'

const MODES = ['scan', 'binary', 'btree', 'split', 'range', 'hash'] as const
const KEYS = [...Array(48)].map((_, i) => 3 + i * 2)

export default function Indexes({ step }: SceneProps) {
  const clock = useStepClock(step)
  const mode = MODES[step] ?? 'scan'
  const [target, setTarget] = useState(61)
  const [lo, setLo] = useState(40)
  const root = useMemo(() => buildTree(KEYS, 4), [])
  const shuffled = useMemo(() => {
    const r = rng(3)
    const a = KEYS.slice(0, 32)
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }, [])

  return (
    <div>
      <Canvas
        height={430}
        deps={[mode, target, lo]}
        label="Indexes: scanning every row, binary search on sorted keys, searching a B-tree, splitting a full page, range scans along linked leaves and hash indexes"
        draw={({ ctx, w, h, t, p }) => {
          const lt = clock.local(t)
          const drawTree = (hl: Set<BNode>, leafHl?: (n: BNode, k: number) => boolean, y0 = 40) => {
            const lv = levels(root)
            const pos = new Map<BNode, [number, number, number]>()
            const leaves = lv[lv.length - 1]
            const lw = Math.min(70, (w - 40) / leaves.length - 4)
            const gap = (w - 40 - leaves.length * lw) / Math.max(1, leaves.length - 1)
            leaves.forEach((n, i) => pos.set(n, [20 + i * (lw + gap), y0 + (lv.length - 1) * 90, lw]))
            for (let d = lv.length - 2; d >= 0; d--) lv[d].forEach((n) => {
              const kids = n.children.map((c) => pos.get(c)!)
              const cx = (kids[0][0] + kids[kids.length - 1][0] + kids[kids.length - 1][2]) / 2
              const nw = Math.max(lw, n.keys.length * 24 + 12)
              pos.set(n, [cx - nw / 2, y0 + d * 90, nw])
            })
            lv.forEach((row) => row.forEach((n) => {
              const [x, y, nw] = pos.get(n)!
              n.children.forEach((c, ci) => {
                const [cx, cy, cw] = pos.get(c)!
                ctx.strokeStyle = hl.has(n) && hl.has(c) ? p.warn : alpha(p.muted, 0.4)
                ctx.lineWidth = hl.has(n) && hl.has(c) ? 2.5 : 1
                ctx.beginPath()
                ctx.moveTo(x + ((ci + 0.5) / n.children.length) * nw, y + 28)
                ctx.lineTo(cx + cw / 2, cy)
                ctx.stroke()
              })
            }))
            lv.forEach((row) => row.forEach((n) => {
              const [x, y, nw] = pos.get(n)!
              ctx.fillStyle = hl.has(n) ? alpha(p.warn, 0.25) : n.leaf ? alpha(p.accent, 0.12) : alpha(p.accent2, 0.14)
              ctx.strokeStyle = hl.has(n) ? p.warn : n.leaf ? p.accent : p.accent2
              ctx.lineWidth = 1.5
              rrect(ctx, x, y, nw, 28, 6)
              ctx.fill()
              ctx.stroke()
              const kw = nw / Math.max(1, n.keys.length)
              n.keys.forEach((k, i) => {
                const on = leafHl?.(n, k)
                if (on) {
                  ctx.fillStyle = alpha(p.good, 0.45)
                  ctx.fillRect(x + i * kw + 1, y + 2, kw - 2, 24)
                }
                mono(ctx, String(k), x + (i + 0.5) * kw, y + 14, on ? p.text : p.text, n.leaf ? 9.5 : 10.5)
              })
            }))
            return pos
          }
          if (mode === 'scan' || mode === 'binary') {
            const arr = mode === 'scan' ? shuffled : KEYS.slice(0, 32)
            const tg = arr.includes(target) ? target : arr[11]
            const cw = (w - 40) / arr.length
            const visits: number[] = []
            if (mode === 'scan') {
              for (let i = 0; i < arr.length; i++) {
                visits.push(i)
                if (arr[i] === tg) break
              }
            } else {
              let a = 0
              let b = arr.length - 1
              while (a <= b) {
                const m = (a + b) >> 1
                visits.push(m)
                if (arr[m] === tg) break
                if (arr[m] < tg) a = m + 1
                else b = m - 1
              }
            }
            const k = Math.min(visits.length, Math.floor(lt / (mode === 'scan' ? 0.15 : 0.7)) + 1)
            arr.forEach((v, i) => {
              const vi = visits.slice(0, k).indexOf(i)
              const cur = vi === k - 1
              ctx.fillStyle = cur ? (v === tg ? alpha(p.good, 0.6) : alpha(p.warn, 0.6)) : vi >= 0 ? alpha(p.muted, 0.35) : p.surface2
              rrect(ctx, 20 + i * cw + 1, 90, cw - 2, 40, 4)
              ctx.fill()
              mono(ctx, String(v), 20 + (i + 0.5) * cw, 110, p.text, Math.min(11, cw * 0.45))
            })
            text(ctx, mode === 'scan' ? `Find ${tg} in unsorted data: check one by one` : `Find ${tg} in sorted data: jump to the middle, discard half`, 20, 50, p.text, 14, 'left', 750)
            text(ctx, `${k} comparisons so far`, 20, 170, k > 10 ? p.bad : p.good, 14, 'left', 750)
            const n = 1_000_000_000
            text(ctx, mode === 'scan' ? `For a billion rows: up to ${n.toLocaleString()} checks (on average half).` : `For a billion rows: at most ${Math.ceil(Math.log2(n))} checks. Halving is incredibly powerful.`, 20, 200, p.text, 12.5, 'left', 650)
            text(ctx, mode === 'scan' ? 'This is what a database does without an index.' : 'But keeping one huge sorted array on disk is impractical: inserting means shifting everything. Enter the B-tree.', 20, 224, p.muted, 11.5, 'left')
            return
          }
          if (mode === 'btree') {
            const path = searchPath(root, target)
            const k = Math.min(path.length, Math.floor(lt / 0.9) + 1)
            const hl = new Set(path.slice(0, k))
            drawTree(hl, (n, key) => n.leaf && hl.has(n) && key === target && k === path.length)
            const found = path[path.length - 1].keys.includes(target)
            text(ctx, `WHERE id = ${target}: ${k} of ${path.length} pages read${k === path.length ? (found ? ' → found, row address (page, slot) in the leaf' : ' → not present') : '…'}`, 20, h - 46, k === path.length ? (found ? p.good : p.bad) : p.text, 13, 'left', 750)
            text(ctx, 'Each node is one page. Inner keys say which child to follow. Real pages hold hundreds of keys, so 4 levels index billions of rows.', 20, h - 24, p.muted, 11.5, 'left')
            return
          }
          if (mode === 'split') {
            const ph = Math.min(3, Math.floor(lt / 1.4))
            const node = (x: number, y: number, keys: (number | string)[], col: string, wd = 170) => {
              ctx.fillStyle = alpha(col, 0.15)
              ctx.strokeStyle = col
              ctx.lineWidth = 1.5
              rrect(ctx, x, y, wd, 34, 7)
              ctx.fill()
              ctx.stroke()
              keys.forEach((k, i) => mono(ctx, String(k), x + ((i + 0.5) / keys.length) * wd, y + 17, p.text, 12))
            }
            const cx = w / 2
            text(ctx, ['A leaf page is full (max 4 keys here)', 'Insert 25: no room', 'Split into two half-full pages', 'Push the middle key up to the parent'][ph], 20, 34, p.text, 14, 'left', 750)
            if (ph < 2) {
              node(cx - 85 - 120, 90, ['…', 30, '…'], p.accent2, 130)
              node(cx - 85, 180, [10, 20, 30, 40], ph === 1 ? p.bad : p.accent)
              if (ph === 1) {
                node(cx + 150, 110, [25], p.warn, 60)
                arrow(ctx, cx + 150, 130, cx + 90, 185, p.warn, 2, 8)
              }
            } else {
              node(cx - 85 - 120, 90, ph === 3 ? ['…', 25, 30, '…'] : ['…', 30, '…'], ph === 3 ? p.good : p.accent2, 170)
              node(cx - 200, 200, [10, 20], p.accent, 140)
              node(cx + 20, 200, [25, 30, 40], p.accent, 170)
              arrow(ctx, cx - 70, 200, cx - 90, 128, p.muted, 1.5, 6)
              arrow(ctx, cx + 100, 200, cx - 50, 128, p.muted, 1.5, 6)
              if (ph === 3) text(ctx, '25 now separates the two leaves', cx - 85 - 120 + 180, 108, p.good, 11.5, 'left', 700)
            }
            ;['B-trees grow by splitting. If the parent fills up it splits too, and when the root splits the tree gains a level.', 'Every leaf stays at the same depth, so every lookup costs the same few page reads: the tree is always balanced.', 'The cost: each index must be updated on every INSERT, UPDATE and DELETE, so indexes speed reads but slow writes.'].forEach((l, i) => text(ctx, l, 20, 290 + i * 22, p.muted, 11.5, 'left'))
            return
          }
          if (mode === 'range') {
            const hi = lo + 18
            const path = searchPath(root, lo)
            const hl = new Set(path)
            const lv = levels(root)
            const leaves = lv[lv.length - 1]
            const startIdx = leaves.indexOf(path[path.length - 1])
            const walk = Math.min(leaves.length - startIdx, Math.floor(Math.max(0, lt - 1.5) / 0.6) + 1)
            for (let i = 0; i < walk; i++) {
              const lf = leaves[startIdx + i]
              if (lf.keys[0] > hi) break
              hl.add(lf)
            }
            const pos = drawTree(hl, (n, key) => n.leaf && hl.has(n) && key >= lo && key <= hi)
            const ly = pos.get(leaves[0])![1] + 14
            for (let i = 0; i < leaves.length - 1; i++) {
              const [x, , lw] = pos.get(leaves[i])!
              const [nx] = pos.get(leaves[i + 1])!
              arrow(ctx, x + lw, ly, nx, ly, alpha(p.accent, 0.6), 1, 4)
            }
            text(ctx, `WHERE id BETWEEN ${lo} AND ${hi}: find ${lo} once, then follow the leaf links sideways`, 20, h - 46, p.good, 13, 'left', 750)
            text(ctx, 'Leaves are kept in key order and linked (a B+ tree), so range queries, ORDER BY and prefix searches are cheap.', 20, h - 24, p.muted, 11.5, 'left')
            return
          }
          // hash index
          const B = 8
          const names = ['asha', 'ravi', 'meera', 'john', 'fatima', 'kiran', 'li', 'sam', 'neha', 'omar']
          const k = Math.min(names.length, Math.floor(lt / 0.6) + 1)
          const bw = (w - 60) / B
          const buckets: string[][] = [...Array(B)].map(() => [])
          names.slice(0, k).forEach((n) => buckets[hashStr(n) % B].push(n))
          for (let b = 0; b < B; b++) {
            const x = 30 + b * bw
            ctx.fillStyle = alpha(p.accent, 0.12)
            rrect(ctx, x + 3, 170, bw - 6, 34, 6)
            ctx.fill()
            mono(ctx, `bucket ${b}`, x + bw / 2, 187, p.accent, 10.5)
            buckets[b].forEach((n, i) => {
              ctx.fillStyle = alpha(p.accent2, 0.2)
              rrect(ctx, x + 6, 212 + i * 26, bw - 12, 22, 5)
              ctx.fill()
              mono(ctx, n, x + bw / 2, 223 + i * 26, p.text, 10.5)
            })
          }
          const cur = names[k - 1]
          const hv = hashStr(cur)
          mono(ctx, `hash("${cur}") = ${hv} → ${hv} mod ${B} = ${hv % B}`, 30, 60, p.text, 13, 'left')
          arrow(ctx, 30 + (hv % B + 0.5) * bw, 80, 30 + (hv % B + 0.5) * bw, 166, p.warn, 2, 8)
          ;['A hash index jumps straight to a bucket: one step for “WHERE name = ’ravi’”, regardless of size.', 'But hashing scatters neighbouring keys, so it cannot answer ranges or ORDER BY. That is why B-trees are the default.', 'Two keys in one bucket is a collision; the bucket simply holds a short list.'].forEach((l, i) => text(ctx, l, 20, h - 66 + i * 20, p.muted, 11.5, 'left'))
        }}
      />
      {(mode === 'binary' || mode === 'btree' || mode === 'scan') && (
        <div className="border-t border-line px-4 py-4">
          <Slider label="Key to find" value={target} min={3} max={mode === 'btree' ? 97 : 65} step={2} onChange={(v) => { setTarget(v); clock.restart() }} />
        </div>
      )}
      {mode === 'range' && (
        <div className="border-t border-line px-4 py-4">
          <Slider label="Range start" value={lo} min={3} max={79} step={2} onChange={(v) => { setLo(v); clock.restart() }} />
        </div>
      )}
    </div>
  )
}
