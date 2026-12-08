import { useState } from 'react'
import { Canvas, rrect, text, mono, glowDot } from '../../kit/Canvas'
import { Slider, Segmented, Toggle } from '../../kit/controls'
import { useStepClock } from '../../kit/anim'
import type { SceneProps } from '../../kit/types'
import { alpha, hashStr } from '../db'

const MODES = ['replicas', 'lag', 'failover', 'shards', 'ring', 'cap'] as const
const USERS = ['asha', 'ravi', 'meera', 'john', 'fatima', 'kiran', 'li', 'sam', 'neha', 'omar', 'zoe', 'arjun', 'priya', 'dev', 'mia', 'tom']

export default function Scaling({ step }: SceneProps) {
  const clock = useStepClock(step)
  const mode = MODES[step] ?? 'replicas'
  const [syncRep, setSyncRep] = useState(false)
  const [nShards, setNShards] = useState(4)
  const [ringN, setRingN] = useState(4)
  const [cap, setCap] = useState<'cp' | 'ap'>('cp')

  return (
    <div>
      <Canvas
        height={420}
        deps={[mode, syncRep, nShards, ringN, cap]}
        label="Scaling databases: leader-follower replication, replication lag, automatic failover, sharding by hash, consistent hashing and the CAP trade-off during a network partition"
        draw={({ ctx, w, h, t, p }) => {
          const lt = clock.local(t)
          const db = (x: number, y: number, label: string, col: string, sub = '', dead = false) => {
            ctx.globalAlpha = dead ? 0.35 : 1
            ctx.fillStyle = alpha(col, 0.15)
            ctx.strokeStyle = col
            ctx.lineWidth = 2
            ctx.beginPath()
            ctx.ellipse(x, y - 22, 44, 10, 0, 0, Math.PI * 2)
            ctx.fill()
            ctx.stroke()
            ctx.fillRect(x - 44, y - 22, 88, 44)
            ctx.beginPath()
            ctx.moveTo(x - 44, y - 22)
            ctx.lineTo(x - 44, y + 22)
            ctx.ellipse(x, y + 22, 44, 10, 0, Math.PI, 0, true)
            ctx.lineTo(x + 44, y - 22)
            ctx.stroke()
            text(ctx, label, x, y + 2, p.text, 11.5, 'center', 750)
            if (sub) text(ctx, sub, x, y + 48, p.muted, 10.5)
            ctx.globalAlpha = 1
          }
          if (mode === 'replicas') {
            const lx = w / 2
            db(lx, 90, 'leader', p.accent, 'all writes')
            const fx = [w * 0.18, w * 0.5, w * 0.82]
            fx.forEach((x, i) => {
              db(x, 280, `follower ${i + 1}`, p.accent2, 'read-only copies')
              const f = ((lt * 0.7 + i * 0.15) % 1)
              glowDot(ctx, lx + (x - lx) * f, 120 + (250 - 120) * f, 4, p.warn)
            })
            text(ctx, 'app writes →', lx - 60, 50, p.accent, 11, 'right', 700)
            text(ctx, 'The leader streams its log (the WAL) to followers, which replay it. Reads can be spread across followers,', 20, h - 42, p.text, 12, 'left', 650)
            text(ctx, 'and if the leader’s machine dies a follower already has (almost) all the data.', 20, h - 22, p.muted, 11.5, 'left')
            return
          }
          if (mode === 'lag') {
            db(w * 0.25, 120, 'leader', p.accent)
            db(w * 0.75, 120, 'follower', p.accent2)
            const lagS = syncRep ? 0 : 0.8
            const wt = 0.8
            const arrive = wt + (syncRep ? 0.3 : 1.6)
            const readAt = wt + 0.6 + (syncRep ? 0.3 : 0)
            text(ctx, 'You change your profile photo, then reload the page', w / 2, 30, p.text, 13, 'center', 750)
            if (lt > wt) {
              const f = Math.min(1, (lt - wt) / (arrive - wt))
              glowDot(ctx, w * 0.25 + 44 + (w * 0.5 - 88) * f, 120, 5, p.warn)
            }
            mono(ctx, `leader: photo = ${lt > wt ? 'new.jpg' : 'old.jpg'}`, w * 0.25, 190, p.text, 11.5)
            mono(ctx, `follower: photo = ${lt > arrive ? 'new.jpg' : 'old.jpg'}`, w * 0.75, 190, p.text, 11.5)
            if (lt > readAt) {
              const stale = readAt < arrive
              text(ctx, stale ? 'Reload hits the follower before the change arrives → you see the OLD photo' : 'Write waits until the follower confirms → the reload sees the NEW photo', w / 2, 250, stale ? p.bad : p.good, 13, 'center', 750)
            }
            text(ctx, syncRep ? 'Synchronous replication: no stale reads, but every write waits for a network round trip (and stalls if the follower is down).' : `Asynchronous replication: fast writes, but followers lag (here ~${lagS + 0.8}s). Reads may be stale.`, 20, h - 42, p.muted, 11.5, 'left')
            text(ctx, 'Common fix: “read your own writes”: send a user’s reads to the leader for a few seconds after they write.', 20, h - 22, p.muted, 11.5, 'left')
            return
          }
          if (mode === 'failover') {
            const dead = lt > 1.2
            const promoted = lt > 3.2
            db(w * 0.5, 90, 'leader', p.accent, dead ? '✗ crashed' : 'serving writes', dead)
            db(w * 0.25, 270, promoted ? 'NEW leader' : 'follower 1', promoted ? p.good : p.accent2, promoted ? 'promoted' : '')
            db(w * 0.75, 270, 'follower 2', p.accent2, promoted ? 'now follows the new leader' : '')
            const steps = ['1. heartbeats from the leader stop', '2. the cluster agrees it is dead (consensus, e.g. Raft)', '3. the most up-to-date follower is promoted', '4. clients are redirected; writes resume (seconds)']
            steps.forEach((s, i) => {
              if (lt < 1.2 + i * 0.7) return
              text(ctx, s, 20, 40 + i * 20, i === 3 ? p.good : p.text, 11.5, 'left', 650)
            })
            if (dead && !promoted) text(ctx, '…writes are briefly unavailable', w / 2, 170, p.bad, 12, 'center', 700)
            text(ctx, 'Danger: a leader that is merely slow may come back and also accept writes (“split brain”). Consensus and fencing prevent it.', 20, h - 22, p.muted, 11, 'left')
            return
          }
          if (mode === 'shards') {
            const sw = (w - 40) / nShards
            for (let s = 0; s < nShards; s++) {
              const x = 20 + s * sw
              ctx.fillStyle = alpha([p.c1, p.c2, p.c3, p.c4, p.c5, p.c6, p.accent, p.accent2][s], 0.12)
              rrect(ctx, x + 4, 60, sw - 8, 270, 10)
              ctx.fill()
              text(ctx, `shard ${s}`, x + sw / 2, 80, p.text, 12, 'center', 750)
            }
            const k = Math.min(USERS.length, Math.floor(lt * 4))
            const counts = Array(nShards).fill(0)
            USERS.slice(0, k).forEach((u) => {
              const s = hashStr(u) % nShards
              const i = counts[s]++
              ctx.fillStyle = alpha(p.text, 0.08)
              rrect(ctx, 20 + s * sw + 12, 96 + i * 24, sw - 24, 20, 5)
              ctx.fill()
              mono(ctx, u, 20 + s * sw + sw / 2, 106 + i * 24, p.text, 10.5)
            })
            if (k > 0) mono(ctx, `hash("${USERS[k - 1]}") mod ${nShards} = ${hashStr(USERS[k - 1]) % nShards}`, 20, 40, p.accent2, 12, 'left')
            text(ctx, 'Too much data or traffic for one machine? Split rows across machines by a shard key. Each shard is a smaller database.', 20, h - 42, p.text, 12, 'left', 650)
            text(ctx, 'Queries for one user hit one shard. Queries across all users must ask every shard. Change the shard count: most users move!', 20, h - 22, p.muted, 11.5, 'left')
            return
          }
          if (mode === 'ring') {
            const cx = w * 0.32
            const cy = h / 2 - 6
            const R = Math.min(h * 0.38, w * 0.24)
            ctx.strokeStyle = alpha(p.muted, 0.5)
            ctx.lineWidth = 3
            ctx.beginPath()
            ctx.arc(cx, cy, R, 0, Math.PI * 2)
            ctx.stroke()
            const nodeAng = (n: number) => ((hashStr(`node-${n}`) % 3600) / 3600) * Math.PI * 2
            const cols = [p.c1, p.c2, p.c3, p.c4, p.c5, p.c6]
            const nodes = [...Array(ringN)].map((_, i) => ({ i, a: nodeAng(i) })).sort((a, b) => a.a - b.a)
            const owner = (a: number, ns: typeof nodes) => (ns.find((n) => n.a >= a) ?? ns[0]).i
            const prevNodes = [...Array(Math.max(1, ringN - 1))].map((_, i) => ({ i, a: nodeAng(i) })).sort((a, b) => a.a - b.a)
            let moved = 0
            USERS.forEach((u) => {
              const a = ((hashStr(u) % 3600) / 3600) * Math.PI * 2
              const o = owner(a, nodes)
              const was = owner(a, prevNodes)
              if (o !== was) moved++
              glowDot(ctx, cx + Math.cos(a) * R, cy + Math.sin(a) * R, o !== was ? 6 : 4, cols[o % cols.length])
              text(ctx, u, cx + Math.cos(a) * (R + 26), cy + Math.sin(a) * (R + 26), p.muted, 9.5, 'center', 600)
            })
            nodes.forEach(({ i, a }) => {
              ctx.fillStyle = cols[i % cols.length]
              rrect(ctx, cx + Math.cos(a) * R - 12, cy + Math.sin(a) * R - 12, 24, 24, 6)
              ctx.fill()
              text(ctx, `N${i}`, cx + Math.cos(a) * R, cy + Math.sin(a) * R, '#fff', 10, 'center', 800)
            })
            const rx = w * 0.64
            text(ctx, 'Consistent hashing', rx, 50, p.text, 15, 'left', 750)
            ;['Servers and keys are hashed onto a ring.', 'Each key belongs to the next server', 'clockwise.', '', 'Adding a server only takes keys from its', 'neighbour; everything else stays put.'].forEach((l, i) => text(ctx, l, rx, 84 + i * 19, p.muted, 11.5, 'left'))
            text(ctx, `${ringN} servers: adding N${ringN - 1} moved ${moved} of ${USERS.length} keys`, rx, 220, p.good, 12.5, 'left', 750)
            text(ctx, `(simple mod-N hashing would move ~${Math.round(USERS.length * (1 - 1 / ringN))})`, rx, 242, p.muted, 11, 'left')
            text(ctx, 'Used by DynamoDB, Cassandra and caches.', rx, 280, p.muted, 11, 'left')
            return
          }
          // CAP
          const ax = w * 0.22
          const bx = w * 0.78
          db(ax, 110, 'node A', p.accent, 'India')
          db(bx, 110, 'node B', p.accent2, 'Europe')
          const cut = lt > 1
          ctx.strokeStyle = cut ? p.bad : p.good
          ctx.lineWidth = 3
          ctx.setLineDash(cut ? [6, 8] : [])
          ctx.beginPath()
          ctx.moveTo(ax + 50, 110)
          ctx.lineTo(bx - 50, 110)
          ctx.stroke()
          ctx.setLineDash([])
          if (cut) text(ctx, '✂ network partition', w / 2, 92, p.bad, 12.5, 'center', 750)
          if (lt > 2) {
            text(ctx, 'A user in Europe writes “seats left = 0” to node B…', w / 2, 200, p.text, 12.5, 'center', 650)
          }
          if (lt > 3) {
            const cp = cap === 'cp'
            ctx.fillStyle = alpha(cp ? p.accent : p.accent2, 0.12)
            rrect(ctx, 30, 225, w - 60, 90, 12)
            ctx.fill()
            text(ctx, cp ? 'Choose Consistency (CP)' : 'Choose Availability (AP)', w / 2, 248, cp ? p.accent : p.accent2, 14, 'center', 800)
            text(ctx, cp ? 'Node B refuses the write (or node A refuses reads) until the link heals.' : 'Both nodes keep accepting reads and writes; node A still says “seats left = 3”.', w / 2, 274, p.text, 12, 'center', 650)
            text(ctx, cp ? 'Correct, but part of the system is unavailable.' : 'Always up, but answers can conflict and must be reconciled later.', w / 2, 296, p.muted, 11.5)
          }
          text(ctx, 'CAP: when the network partitions, a distributed database must give up either consistency or availability. Banks lean CP; shopping carts AP.', 20, h - 22, p.muted, 11, 'left')
        }}
      />
      {mode === 'lag' && (
        <div className="border-t border-line px-4 py-4">
          <Toggle label="Synchronous replication" checked={syncRep} onChange={(v) => { setSyncRep(v); clock.restart() }} />
        </div>
      )}
      {mode === 'shards' && (
        <div className="border-t border-line px-4 py-4">
          <Slider label="Number of shards" value={nShards} min={2} max={6} step={1} onChange={(v) => { setNShards(v); clock.restart() }} />
        </div>
      )}
      {mode === 'ring' && (
        <div className="border-t border-line px-4 py-4">
          <Slider label="Servers on the ring" value={ringN} min={2} max={6} step={1} onChange={setRingN} />
        </div>
      )}
      {mode === 'cap' && (
        <div className="border-t border-line px-4 py-4">
          <Segmented value={cap} onChange={(v) => { setCap(v); clock.restart() }} options={[{ value: 'cp', label: 'Consistency (CP)' }, { value: 'ap', label: 'Availability (AP)' }]} />
        </div>
      )}
    </div>
  )
}
