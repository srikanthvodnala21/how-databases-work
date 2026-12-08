/** Shared helpers and sample data for the databases course. */

const hex = (h: string): [number, number, number] => {
  const s = h.replace('#', '')
  const f = s.length === 3 ? s.split('').map((c) => c + c).join('') : s
  return [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)]
}
export function alpha(c: string, a: number) {
  const A = hex(c)
  return `rgba(${A[0]},${A[1]},${A[2]},${a})`
}

export type Row = (string | number)[]
export interface Table { name: string; cols: string[]; rows: Row[] }

export const STUDENTS: Table = {
  name: 'students',
  cols: ['id', 'name', 'city', 'year'],
  rows: [
    [1, 'Asha', 'Hyderabad', 2],
    [2, 'Ravi', 'Pune', 3],
    [3, 'Meera', 'Hyderabad', 1],
    [4, 'John', 'Chennai', 2],
    [5, 'Fatima', 'Pune', 1],
    [6, 'Kiran', 'Hyderabad', 3],
    [7, 'Li', 'Chennai', 1],
  ],
}
export const COURSES: Table = {
  name: 'courses',
  cols: ['code', 'title', 'credits'],
  rows: [
    ['DB101', 'Databases', 4],
    ['AI201', 'Machine Learning', 4],
    ['NW110', 'Networks', 3],
  ],
}
export const ENROL: Table = {
  name: 'enrolments',
  cols: ['student_id', 'course', 'grade'],
  rows: [
    [1, 'DB101', 'A'],
    [1, 'AI201', 'B'],
    [2, 'DB101', 'B'],
    [3, 'NW110', 'A'],
    [4, 'AI201', 'A'],
    [5, 'DB101', 'C'],
    [6, 'AI201', 'B'],
    [6, 'NW110', 'A'],
    [7, 'DB101', 'A'],
  ],
}

/** A B+-tree-like structure of sorted keys, built bottom-up for drawing. */
export interface BNode { keys: number[]; children: BNode[]; leaf: boolean }

export function buildTree(keys: number[], order = 4): BNode {
  const sorted = [...keys].sort((a, b) => a - b)
  let level: BNode[] = []
  for (let i = 0; i < sorted.length; i += order - 1) level.push({ keys: sorted.slice(i, i + order - 1), children: [], leaf: true })
  while (level.length > 1) {
    const next: BNode[] = []
    for (let i = 0; i < level.length; i += order) {
      const kids = level.slice(i, i + order)
      next.push({ keys: kids.slice(1).map((k) => firstKey(k)), children: kids, leaf: false })
    }
    level = next
  }
  return level[0]
}
function firstKey(n: BNode): number {
  return n.leaf ? n.keys[0] : firstKey(n.children[0])
}

/** Path of nodes visited when searching for key. */
export function searchPath(root: BNode, key: number): BNode[] {
  const path: BNode[] = [root]
  let n = root
  while (!n.leaf) {
    let i = 0
    while (i < n.keys.length && key >= n.keys[i]) i++
    n = n.children[i]
    path.push(n)
  }
  return path
}

/** Nodes of the tree grouped by depth (root first). */
export function levels(root: BNode): BNode[][] {
  const out: BNode[][] = []
  let cur = [root]
  while (cur.length) {
    out.push(cur)
    cur = cur.flatMap((n) => n.children)
  }
  return out
}

export function hashStr(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
