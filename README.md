# How Databases Work

What really happens when you run a query: tables, pages, B-trees, query plans, transactions, replication and the new breeds of databases, animated and interactive.

Seven chapters that open up the engine behind almost every app. Watch a WHERE clause scan rows, see data packed into disk pages, descend a real B-tree, compare a nested loop with a hash join, crash a server mid-transfer, race two shoppers for the last ticket, shard users across servers and search by meaning with vectors.

**Live site:** https://srikanthvodnala21.github.io/how-databases-work/

![Home page](docs/screenshots/home.png)

## What is inside

- **7 animated chapters**, each built around one large interactive scene.
- **42 narrated steps**: press *Auto-play* and each step re-poses the animation to show exactly what the text describes, or step through at your own pace.
- **Hands-on controls** in every scene (sliders, toggles, clickable diagrams) to experiment freely.
- A **deep dive** and **key points** for every chapter, plus **21 quiz questions** with explanations.
- **Progress tracking** saved in your browser (no account, no tracking), **dark and light themes**, keyboard-friendly controls, reduced-motion support and a responsive layout for phones and tablets.

## Chapters

| # | Chapter | What you will see |
|---|---|---|
| 1 | **Tables, Keys and SQL** | Why databases exist, tables and types, primary and foreign keys, SELECT with WHERE, JOINs and GROUP BY. |
| 2 | **Pages, Disks and Memory** | Storage latency, fixed-size pages, slotted pages, full scans, row versus column stores and the buffer pool. |
| 3 | **Indexes and B-Trees** | Linear scan, binary search, searching a B-tree, page splits, range scans along leaves and hash indexes. |
| 4 | **How a Query Gets Planned** | From SQL text to results, plan trees, index versus scan, nested-loop versus hash joins, join order and EXPLAIN. |
| 5 | **Transactions, Crashes and Concurrency** | ACID, all-or-nothing transfers, the write-ahead log, lost updates, deadlocks and MVCC snapshots. |
| 6 | **Replication, Sharding and CAP** | Leader–follower replication, replication lag, failover, sharding, consistent hashing and the CAP trade-off. |
| 7 | **Beyond Tables: Caches, Documents, Graphs and Vectors** | Key-value caches, document stores, LSM-trees, graph traversal, vector similarity search and choosing a database. |

## Screenshots

| | |
|---|---|
| ![Chapter scene](docs/screenshots/chapter-a.png) | ![Chapter scene, light theme](docs/screenshots/chapter-b.png) |

## Run it locally

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check and build into dist/
npm run preview    # serve the production build
```

## How it is built

- **React + TypeScript + Vite**, styled with **Tailwind CSS**, page transitions with **Motion**.
- Every scene is hand-drawn on an HTML **canvas** with a small animation kit (`src/kit`): a DPR-aware `Canvas` that pauses when off screen, a step clock that replays a scene when the narration step changes, and an animated sequence-diagram renderer.
- Course content lives in `src/course/index.ts` (chapters, narration, deep dives, quizzes); scenes live in `src/course/scenes/` and load on demand.
- Hash-based routing, so the static build works on GitHub Pages without any server configuration.

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`, which type-checks, builds and publishes `dist/` to GitHub Pages.

## Contributing

Ideas, corrections and new scenes are welcome. Fork the repository, create a branch, run `npm run build` to make sure everything type-checks, and open a pull request with a screenshot of any visual change.

## Note

Educational illustrations: costs, timings and sizes are simplified and approximate; real engines differ in detail.

## License

[MIT](LICENSE)
