import { useMemo } from 'react'
import { Canvas, rrect, mono, text } from '../../kit/Canvas'
import type { SceneProps } from '../../kit/types'
import { alpha, buildTree, levels, searchPath, type BNode } from '../db'

const KEYS = [...Array(27)].map((_, i) => 10 + i * 3)
const TARGETS = [43, 82, 16, 61, 22, 94]

/** A query descends a B-tree, a few pages light up, and the row is returned. */
export default function Hero(_: SceneProps) {
  const root = useMemo(() => buildTree(KEYS, 4), [])
  return (
    <Canvas
      height={330}
      label="A database query descending a B-tree index, touching only a few pages to find one row"
      draw={({ ctx, w, h, t, p }) => {
        const cyc = Math.floor(t / 3.2)
        const lt = t % 3.2
        const target = TARGETS[cyc % TARGETS.length]
        const path = searchPath(root, target)
        const k = Math.min(path.length, Math.floor(lt / 0.55) + 1)
        const hl = new Set<BNode>(path.slice(0, k))
        const lv = levels(root)
        const leaves = lv[lv.length - 1]
        const lw = Math.min(90, (w - 40) / leaves.length - 6)
        const gap = (w - 40 - leaves.length * lw) / Math.max(1, leaves.length - 1)
        const top = 56
        const dy = (h - 110) / (lv.length - 1)
        const pos = new Map<BNode, [number, number, number]>()
        leaves.forEach((n, i) => pos.set(n, [20 + i * (lw + gap), top + (lv.length - 1) * dy, lw]))
        for (let d = lv.length - 2; d >= 0; d--) lv[d].forEach((n) => {
          const kids = n.children.map((c) => pos.get(c)!)
          const cx = (kids[0][0] + kids[kids.length - 1][0] + kids[kids.length - 1][2]) / 2
          pos.set(n, [cx - 50, top + d * dy, 100])
        })
        lv.forEach((row) => row.forEach((n) => {
          const [x, y, nw] = pos.get(n)!
          n.children.forEach((c, ci) => {
            const [cx, cy, cw] = pos.get(c)!
            const on = hl.has(n) && hl.has(c)
            ctx.strokeStyle = on ? p.accent2 : alpha(p.muted, 0.35)
            ctx.lineWidth = on ? 3 : 1
            ctx.beginPath()
            ctx.moveTo(x + ((ci + 0.5) / n.children.length) * nw, y + 26)
            ctx.lineTo(cx + cw / 2, cy)
            ctx.stroke()
          })
        }))
        lv.forEach((row) => row.forEach((n) => {
          const [x, y, nw] = pos.get(n)!
          const on = hl.has(n)
          ctx.fillStyle = on ? alpha(p.accent2, 0.3) : alpha(p.accent, 0.12)
          ctx.strokeStyle = on ? p.accent2 : alpha(p.accent, 0.6)
          ctx.lineWidth = 1.5
          rrect(ctx, x, y, nw, 26, 6)
          ctx.fill()
          ctx.stroke()
          mono(ctx, n.keys.join(' '), x + nw / 2, y + 13, p.text, n.leaf ? 9.5 : 11)
        }))
        mono(ctx, `SELECT * FROM orders WHERE id = ${target};`, w / 2, 22, p.accent, 13)
        if (k === path.length) text(ctx, `found in ${path.length} page reads, out of ${leaves.length + lv.slice(0, -1).flat().length}`, w / 2, h - 16, p.good, 12, 'center', 750)
      }}
    />
  )
}
