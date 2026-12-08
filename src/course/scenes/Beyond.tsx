import { useMemo, useState } from 'react'
import { Canvas, rrect, text, mono, arrow, glowDot } from '../../kit/Canvas'
import { Toggle } from '../../kit/controls'
import { useStepClock, rng } from '../../kit/anim'
import type { SceneProps } from '../../kit/types'
import { alpha } from '../db'

const MODES = ['cache', 'document', 'lsm', 'graph', 'vector', 'choose'] as const

const DOCS: [string, number, number][] = [
  ['cheap flights to Goa', 0.08, 0.1], ['beach holiday packages', 0.16, 0.2], ['train tickets Mumbai', 0.06, 0.32], ['hotel near the beach', 0.18, 0.44],
  ['learn Python basics', 0.12, 0.62], ['SQL tutorial for beginners', 0.24, 0.72], ['how databases index data', 0.1, 0.84], ['JavaScript arrays', 0.34, 0.86],
  ['paneer butter masala recipe', 0.9, 0.12], ['quick dal recipe', 0.94, 0.26], ['vegan biryani', 0.82, 0.36],
]

export default function Beyond({ step }: SceneProps) {
  const clock = useStepClock(step)
  const mode = MODES[step] ?? 'cache'
  const [cached, setCached] = useState(true)
  const [q, setQ] = useState<[number, number]>([0.46, 0.62])
  const geo = useMemo(() => ({ x: 0, y: 0, s: 1 }), [])

  return (
    <div>
      <Canvas
        height={420}
        deps={[mode, cached, q[0], q[1]]}
        label="Beyond relational tables: key-value caches, document databases, log-structured merge trees, graph databases, vector similarity search and choosing the right database"
        onPointer={(x, y, kind) => {
          if (mode !== 'vector' || kind === 'up') return
          setQ([Math.max(0, Math.min(1, (x - geo.x) / geo.s)), Math.max(0, Math.min(1, (y - geo.y) / geo.s))])
        }}
        draw={({ ctx, w, h, t, p }) => {
          const lt = clock.local(t)
          const box = (x: number, y: number, bw: number, bh: number, label: string, col: string, sub = '') => {
            ctx.fillStyle = alpha(col, 0.14)
            ctx.strokeStyle = col
            ctx.lineWidth = 1.5
            rrect(ctx, x, y, bw, bh, 10)
            ctx.fill()
            ctx.stroke()
            text(ctx, label, x + bw / 2, y + bh / 2 - (sub ? 8 : 0), p.text, 12.5, 'center', 750)
            if (sub) text(ctx, sub, x + bw / 2, y + bh / 2 + 10, p.muted, 10.5)
          }
          if (mode === 'cache') {
            const ax = 30
            const cx = w / 2 - 80
            const dx = w - 190
            box(ax, 140, 140, 60, 'app server', p.text)
            box(cx, 60, 160, 60, 'Redis cache', p.accent2, 'in memory, ~0.2 ms')
            box(dx, 140, 160, 60, 'database', p.accent, 'on disk, ~5–50 ms')
            const r = rng(Math.floor(lt / 1.5))
            const hit = cached && r() < 0.85
            const f = (lt % 1.5) / 1.5
            if (cached) {
              const x = ax + 140 + (cx - ax - 140) * Math.min(1, f * 2)
              glowDot(ctx, x, 120 + (1 - Math.min(1, f * 2)) * 50, 5, hit ? p.good : p.warn)
              if (!hit && f > 0.5) glowDot(ctx, cx + 160 + (dx - cx - 160) * ((f - 0.5) * 2), 120 + (f - 0.5) * 2 * 50, 5, p.warn)
              text(ctx, hit ? 'GET user:42 → HIT' : 'GET user:42 → MISS → query DB, then SET user:42 (TTL 60 s)', w / 2, 250, hit ? p.good : p.warn, 13, 'center', 750)
            } else {
              glowDot(ctx, ax + 140 + (dx - ax - 140) * f, 170, 5, p.warn)
              text(ctx, 'every request goes to the database', w / 2, 250, p.bad, 13, 'center', 750)
            }
            ;['Key-value stores map a key to a value, nothing more, and are blazing fast. Used as caches, session stores,', 'rate limiters and queues. The hard part is invalidation: when the data changes, the cached copy must be', 'deleted or it serves stale results. (“There are only two hard things in computer science…”)'].forEach((l, i) => text(ctx, l, 20, 300 + i * 20, p.muted, 11.5, 'left'))
            return
          }
          if (mode === 'document') {
            const lines = ['{', '  "_id": "order-9001",', '  "customer": { "name": "Asha", "city": "Hyderabad" },', '  "items": [', '    { "sku": "BOOK-12", "qty": 1, "price": 499 },', '    { "sku": "PEN-3",  "qty": 3, "price": 20 }', '  ],', '  "status": "shipped"', '}']
            text(ctx, 'Document database (MongoDB, Firestore): one JSON document per order', 20, 30, p.text, 13, 'left', 750)
            ctx.fillStyle = p.surface2
            rrect(ctx, 20, 44, w * 0.56, 220, 10)
            ctx.fill()
            const k = Math.min(lines.length, Math.floor(lt * 4) + 1)
            lines.slice(0, k).forEach((l, i) => mono(ctx, l, 32, 64 + i * 22, p.accent2, 11, 'left'))
            const rx = w * 0.6 + 10
            text(ctx, 'Relational equivalent', rx, 60, p.accent, 12, 'left', 750)
            ;['orders (id, customer_id, status)', 'customers (id, name, city)', 'order_items (order_id, sku, qty, price)'].forEach((s, i) => mono(ctx, s, rx, 86 + i * 22, p.text, 10.5, 'left'))
            ;['+ read a whole order in one fetch', '+ flexible: fields can vary per document', '– data duplicated (customer in every order)', '– joins and multi-document consistency', '   are harder'].forEach((s, i) => text(ctx, s, rx, 170 + i * 19, s.startsWith('+') ? p.good : p.bad, 11.5, 'left', 650))
            text(ctx, 'Store data the way the app reads it. PostgreSQL’s JSONB columns blend both approaches.', 20, h - 22, p.muted, 11.5, 'left')
            return
          }
          if (mode === 'lsm') {
            const cyc = lt % 10
            const memN = Math.min(4, Math.floor(cyc / 0.5))
            const flushed = cyc > 2.5 ? Math.min(3, Math.floor((cyc - 2.5) / 1.6) + 1) : 0
            const compacted = cyc > 7.5
            box(30, 50, w - 60, 60, '', p.accent2)
            text(ctx, 'memtable (sorted, in memory) + write-ahead log', 44, 64, p.accent2, 11.5, 'left', 750)
            for (let i = 0; i < (flushed < 3 ? memN : 0); i++) {
              ctx.fillStyle = alpha(p.accent2, 0.3)
              rrect(ctx, 44 + i * 70, 76, 60, 24, 5)
              ctx.fill()
              mono(ctx, `k${[7, 2, 9, 4][i]}`, 74 + i * 70, 88, p.text, 11)
            }
            text(ctx, 'level 0 SSTables (immutable sorted files on disk)', 30, 150, p.accent, 11.5, 'left', 750)
            if (!compacted) for (let i = 0; i < flushed; i++) {
              ctx.fillStyle = alpha(p.accent, 0.2)
              rrect(ctx, 30 + i * 150, 162, 140, 34, 6)
              ctx.fill()
              mono(ctx, ['k2 k4 k7 k9', 'k1 k4 k8', 'k3 k7 k9'][i], 40 + i * 150, 179, p.text, 11, 'left')
            }
            text(ctx, 'level 1 (after compaction: merged, duplicates & deleted keys dropped)', 30, 240, p.good, 11.5, 'left', 750)
            if (compacted) {
              ctx.fillStyle = alpha(p.good, 0.2)
              rrect(ctx, 30, 252, w - 60, 34, 6)
              ctx.fill()
              mono(ctx, 'k1 k2 k3 k4 k7 k8 k9  (newest version of each key kept)', 40, 269, p.text, 11, 'left')
            }
            text(ctx, 'Log-structured merge trees (RocksDB, Cassandra, LevelDB) turn every write into a fast sequential append.', 20, h - 46, p.text, 12, 'left', 650)
            text(ctx, 'Great for write-heavy workloads; reads may check several files (bloom filters help). B-trees favour reads instead.', 20, h - 24, p.muted, 11.5, 'left')
            return
          }
          if (mode === 'graph') {
            const nodes: [string, number, number][] = [['You', 0.5, 0.5], ['Asha', 0.3, 0.3], ['Ravi', 0.7, 0.28], ['Meera', 0.28, 0.72], ['John', 0.12, 0.2], ['Li', 0.45, 0.12], ['Kiran', 0.88, 0.15], ['Omar', 0.85, 0.5], ['Zoe', 0.12, 0.85], ['Sam', 0.5, 0.88], ['Neha', 0.72, 0.8]]
            const edges: [number, number][] = [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 5], [2, 6], [2, 7], [3, 8], [3, 9], [7, 10], [9, 10]]
            const gw = w * 0.58
            const X = (v: number) => 20 + v * (gw - 40)
            const Y = (v: number) => 30 + v * (h - 100)
            const dist = Array(nodes.length).fill(-1)
            dist[0] = 0
            const order = [0]
            for (let i = 0; i < order.length; i++) edges.forEach(([a, b]) => {
              const u = order[i]
              const v = a === u ? b : b === u ? a : -1
              if (v >= 0 && dist[v] < 0) {
                dist[v] = dist[u] + 1
                order.push(v)
              }
            })
            const depth = Math.min(2, Math.floor(lt / 1.3))
            edges.forEach(([a, b]) => {
              const on = dist[a] <= depth && dist[b] <= depth && dist[a] >= 0 && dist[b] >= 0
              ctx.strokeStyle = on ? alpha(p.accent, 0.8) : alpha(p.muted, 0.3)
              ctx.lineWidth = on ? 2.5 : 1.2
              ctx.beginPath()
              ctx.moveTo(X(nodes[a][1]), Y(nodes[a][2]))
              ctx.lineTo(X(nodes[b][1]), Y(nodes[b][2]))
              ctx.stroke()
            })
            nodes.forEach(([n, x, y], i) => {
              const d = dist[i]
              const col = d === 0 ? p.warn : d === 1 && depth >= 1 ? p.accent : d === 2 && depth >= 2 ? p.good : p.muted
              glowDot(ctx, X(x), Y(y), 8, col)
              text(ctx, n, X(x), Y(y) - 16, p.text, 11, 'center', 700)
            })
            const rx = gw + 10
            text(ctx, 'Graph databases', rx, 50, p.text, 15, 'left', 750)
            text(ctx, 'Friends of friends you don’t know yet:', rx, 82, p.muted, 11.5, 'left')
            mono(ctx, 'MATCH (me)-[:FRIEND]->()', rx, 108, p.accent2, 11, 'left')
            mono(ctx, '      -[:FRIEND]->(fof)', rx, 126, p.accent2, 11, 'left')
            mono(ctx, 'WHERE NOT (me)-[:FRIEND]->(fof)', rx, 144, p.accent2, 11, 'left')
            mono(ctx, 'RETURN fof', rx, 162, p.accent2, 11, 'left')
            ;['Nodes and relationships are stored', 'directly, so hopping along edges is cheap', 'however big the graph. In SQL each hop', 'is another self-join. Used for social', 'networks, fraud rings, recommendations.'].forEach((l, i) => text(ctx, l, rx, 196 + i * 19, p.muted, 11.5, 'left'))
            text(ctx, depth >= 2 ? 'green = friends of friends (recommendations)' : depth >= 1 ? 'blue = your friends' : '', 20, h - 22, depth >= 2 ? p.good : p.accent, 12, 'left', 700)
            return
          }
          if (mode === 'vector') {
            const s = Math.min(w * 0.52, h - 60)
            geo.x = 20
            geo.y = 30
            geo.s = s
            const X = (v: number) => 20 + v * s
            const Y = (v: number) => 30 + v * s
            ctx.fillStyle = alpha(p.accent, 0.04)
            ctx.fillRect(20, 30, s, s)
            const ranked = DOCS.map((d) => ({ d, dist: Math.hypot(d[1] - q[0], d[2] - q[1]) })).sort((a, b) => a.dist - b.dist)
            const top = new Set(ranked.slice(0, 3).map((r) => r.d))
            DOCS.forEach((d) => {
              glowDot(ctx, X(d[1]), Y(d[2]), top.has(d) ? 7 : 5, top.has(d) ? p.good : p.accent2)
              const right = d[1] > 0.55
              text(ctx, d[0], X(d[1]) + (right ? -9 : 9), Y(d[2]) - 9, top.has(d) ? p.text : p.muted, 10, right ? 'right' : 'left', top.has(d) ? 700 : 500)
            })
            ranked.slice(0, 3).forEach((r) => {
              ctx.strokeStyle = alpha(p.good, 0.6)
              ctx.setLineDash([4, 4])
              ctx.beginPath()
              ctx.moveTo(X(q[0]), Y(q[1]))
              ctx.lineTo(X(r.d[1]), Y(r.d[2]))
              ctx.stroke()
              ctx.setLineDash([])
            })
            glowDot(ctx, X(q[0]), Y(q[1]), 8, p.warn)
            text(ctx, 'your query', X(q[0]) + 12, Y(q[1]) + 4, p.warn, 11, 'left', 750)
            const rx = 50 + s
            text(ctx, 'Vector search', rx, 50, p.text, 15, 'left', 750)
            text(ctx, 'nearest 3 meanings:', rx, 80, p.muted, 11.5, 'left')
            ranked.slice(0, 3).forEach((r, i) => text(ctx, `${i + 1}. ${r.d[0]}`, rx, 104 + i * 20, p.good, 12, 'left', 700))
            ;['An AI model turns text (or images) into', 'vectors so similar meanings land close', 'together (shown in 2-D; real ones have', 'hundreds of dimensions). The database', 'finds the nearest neighbours, using', 'approximate indexes (HNSW) to stay fast.', 'This powers semantic search and RAG.', '', 'Drag the query point.'].forEach((l, i) => text(ctx, l, rx, 180 + i * 19, p.muted, 11.5, 'left'))
            return
          }
          // choose
          const rows: [string, string, string][] = [
            ['Orders, payments, users (must be correct)', 'Relational (PostgreSQL, MySQL)', p.c1],
            ['Sessions, caching, counters', 'Key-value (Redis)', p.c2],
            ['Flexible product catalogues, app data', 'Document (MongoDB, Firestore)', p.c3],
            ['Huge write volume, time series, logs', 'LSM / wide-column (Cassandra), time-series DBs', p.c4],
            ['Dashboards over billions of rows', 'Columnar (ClickHouse, BigQuery)', p.c5],
            ['Relationships many hops deep', 'Graph (Neo4j)', p.c6],
            ['Semantic search, AI retrieval', 'Vector (pgvector, dedicated vector DBs)', p.accent2],
          ]
          rows.forEach(([a, b, col], i) => {
            if (lt < i * 0.3) return
            const y = 30 + i * 46
            ctx.fillStyle = alpha(col, 0.1)
            rrect(ctx, 20, y, w - 40, 38, 8)
            ctx.fill()
            text(ctx, a, 34, y + 19, p.text, 12, 'left', 650)
            arrow(ctx, w * 0.5, y + 19, w * 0.54, y + 19, p.muted, 1.5, 5)
            text(ctx, b, w * 0.56, y + 19, col, 12, 'left', 750)
          })
          text(ctx, 'Start with a relational database; most apps never outgrow it. Add specialised stores when a real need appears.', 20, h - 18, p.good, 12, 'left', 700)
        }}
      />
      {mode === 'cache' && (
        <div className="border-t border-line px-4 py-4">
          <Toggle label="Cache in front of the database" checked={cached} onChange={(v) => { setCached(v); clock.restart() }} />
        </div>
      )}
    </div>
  )
}
