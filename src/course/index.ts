import { lazy } from 'react'
import type { Course } from '../kit/types'

export const COURSE: Course = {
  id: 'how-databases-work',
  title: 'How Databases Work',
  highlight: 'Databases',
  tagline: 'What really happens when you run a query: tables, pages, B-trees, query plans, transactions, replication and the new breeds of databases, animated and interactive.',
  intro: 'Seven chapters that open up the engine behind almost every app. Watch a WHERE clause scan rows, see data packed into disk pages, descend a real B-tree, compare a nested loop with a hash join, crash a server mid-transfer, race two shoppers for the last ticket, shard users across servers and search by meaning with vectors.',
  heroScene: lazy(() => import('./scenes/Hero')),
  heroCaption: 'An index lets a database find one row among millions by reading just a handful of pages.',
  disclaimer: 'Educational illustrations: costs, timings and sizes are simplified and approximate; real engines differ in detail.',
  facts: [{ value: '7', label: 'chapters' }, { value: 'live', label: 'B-tree & joins' }],
  chapters: [
    {
      id: 'tables-sql',
      tag: 'SQL',
      title: 'Tables, Keys and SQL',
      summary: 'Why databases exist, tables and types, primary and foreign keys, SELECT with WHERE, JOINs and GROUP BY.',
      minutes: 9,
      sceneTitle: 'Data in rows and columns',
      sceneHint: 'Pick a city and watch the query scan the table',
      scene: lazy(() => import('./scenes/Relational')),
      steps: [
        { title: 'Why not a spreadsheet?', body: 'Files and spreadsheets break down with **many users at once**, **millions of rows**, **crashes**, duplicated facts and rules. A database solves all of these: that is what the rest of this course shows.' },
        { title: 'Tables, rows, columns', body: 'A relational database stores **tables**: each **row** is one thing (a student), each **column** a typed attribute. The database rejects data of the wrong type.' },
        { title: 'Keys link tables', body: 'A **primary key** uniquely identifies a row. A **foreign key** points to a row in another table. Each fact is stored **once** and referenced elsewhere (normalisation).' },
        { title: 'SELECT … WHERE', body: 'SQL describes **what** you want. Here the database checks each row against the WHERE condition and returns the matches. Choose another city.' },
        { title: 'JOIN', body: 'A **JOIN** recombines normalised tables: each enrolment finds its student and its course through the keys.' },
        { title: 'GROUP BY and aggregates', body: '**GROUP BY** collects rows sharing a value; **COUNT, SUM, AVG** reduce each group to one row: instant reports.' },
      ],
      deepDive: `**The relational model** (E. F. Codd, 1970) treats data as relations (sets of tuples) manipulated by a small algebra: selection (WHERE), projection (SELECT columns), join, union and difference. SQL (from IBM's System R, 1970s) became the standard language and is now ISO/IEC 9075.

**Declarative**: you state the result, and the engine decides how. The same SQL can be executed with completely different algorithms as data grows (chapter 4).

**Keys and constraints**: PRIMARY KEY, FOREIGN KEY ... REFERENCES (with ON DELETE CASCADE/RESTRICT), UNIQUE, NOT NULL and CHECK (year BETWEEN 1 AND 4). Constraints are enforced on every write, protecting data from buggy applications.

**Normal forms**: 1NF (atomic values), 2NF/3NF (every non-key column depends on the key, the whole key and nothing but the key). Normalising prevents update anomalies; denormalising (deliberate duplication) can speed reads at the cost of keeping copies in sync.

**Joins**: INNER, LEFT/RIGHT/FULL OUTER (keep unmatched rows with NULLs), CROSS and self-joins. **NULL** means "unknown", which gives SQL three-valued logic (NULL = NULL is not true).

**Beyond basics**: subqueries, window functions (running totals, rankings: \`RANK() OVER (PARTITION BY course ORDER BY grade)\`), common table expressions (WITH ...), views, and stored procedures.`,
      keyPoints: [
        'Databases handle **concurrency, scale, crashes and rules** that files cannot.',
        'Data lives in typed **tables**; **keys** link them without duplication.',
        'SQL is **declarative**: WHERE filters, JOIN combines, GROUP BY aggregates.',
      ],
      quiz: [
        { q: 'What does a foreign key do?', options: ['Encrypts a column', 'References a row in another table and must match an existing key', 'Speeds up every query', 'Stores data in another country'], answer: 1, explain: 'It links tables and keeps references valid.' },
        { q: 'Why normalise data into separate tables?', options: ['To use more disk', 'So each fact is stored once and updates stay consistent', 'Because SQL requires many tables', 'To hide data'], answer: 1, explain: 'Duplicated facts can drift out of sync.' },
        { q: 'Which clause combines rows with the same value into one summary row?', options: ['WHERE', 'ORDER BY', 'GROUP BY', 'JOIN'], answer: 2, explain: 'GROUP BY plus aggregates like COUNT and AVG.' },
      ],
    },
    {
      id: 'storage',
      tag: 'STORAGE',
      title: 'Pages, Disks and Memory',
      summary: 'Storage latency, fixed-size pages, slotted pages, full scans, row versus column stores and the buffer pool.',
      minutes: 9,
      sceneTitle: 'Where the rows actually live',
      sceneHint: 'Grow the table, switch layouts, resize the cache',
      scene: lazy(() => import('./scenes/Storage')),
      steps: [
        { title: 'Disk is slow', body: 'If memory took 100 seconds, an SSD read would take **a day** and a hard-disk seek **four months**. Durable data must live on disk, so databases are designed around **touching disk as little as possible**.' },
        { title: 'Pages', body: 'Tables are stored as **fixed-size pages** (typically 8–16 KB), each holding many rows. The database always reads and writes **whole pages**, and performance is counted in pages touched.' },
        { title: 'Inside a page', body: 'A **slotted page** keeps a slot array at the front and row data at the back, with free space between. Rows are addressed by (page, slot), so they can move within a page. Add rows until it fills.' },
        { title: 'The full scan', body: 'Without an index, finding one row means reading **every page**. Slide the table size: gigabytes read for a single row.' },
        { title: 'Rows or columns?', body: '**Row stores** keep each row together: perfect for fetching or updating records. **Column stores** keep each column together: perfect for analytics that scan a few columns over billions of rows. Switch layouts.' },
        { title: 'The buffer pool', body: 'Databases cache hot pages in RAM. Most requests hit a few popular pages, so even a small **buffer pool** serves most reads from memory. When full, the **least recently used** page is evicted. Give it more frames.' },
      ],
      deepDive: `**Storage hierarchy**: L1 cache ~1 ns, DRAM ~100 ns, NVMe SSD random read ~20–100 µs, HDD seek ~5–10 ms. Sequential access is far faster than random access on every device, especially hard disks, which shaped many database designs (B-trees with wide nodes, write-ahead logs, LSM-trees).

**Pages and files**: PostgreSQL uses 8 KB pages in "heap" files per table; MySQL/InnoDB uses 16 KB pages and stores the table itself as a B+-tree clustered on the primary key. SQLite stores the whole database in a single file of pages.

**Slotted pages**: the header holds the page LSN (for recovery), free-space pointers and checksums. Each slot stores the offset and length of a tuple. Deleting leaves gaps, which are compacted later. Large values overflow to separate pages (TOAST in PostgreSQL).

**Buffer management**: the buffer pool maps page IDs to frames, tracks pin counts and dirty bits, and uses replacement policies such as LRU, CLOCK or LRU-K (which resist one-off scans flushing the cache). Many databases bypass or cooperate with the OS page cache (O_DIRECT).

**Row vs column**: OLTP (transactions) favours row layout; OLAP (analytics) favours columnar layout with compression (run-length, dictionary, delta encoding) and vectorised execution that processes thousands of values per CPU instruction batch. Hybrid HTAP systems try to do both.

**Compression and encoding** in column stores often shrink data 5–10×, which means fewer bytes read, which is often the real bottleneck.`,
      keyPoints: [
        'Disk is thousands of times slower than RAM: **minimise page reads**.',
        'Data is stored in **fixed-size pages**; slotted pages pack variable rows.',
        '**Row stores** suit transactions; **column stores** suit analytics.',
        'The **buffer pool** caches hot pages in memory.',
      ],
      quiz: [
        { q: 'Why do databases read whole pages rather than single rows?', options: ['Rows cannot be smaller than a page', 'Storage devices transfer data in blocks; one read brings many rows', 'To use more memory', 'SQL requires it'], answer: 1, explain: 'Block-oriented I/O makes reading a page as cheap as reading a row.' },
        { q: 'Which layout is best for “average salary across 2 billion rows”?', options: ['Row store', 'Column store', 'Spreadsheet', 'Key-value'], answer: 1, explain: 'Only the needed column is read, and it compresses well.' },
        { q: 'What does the buffer pool do?', options: ['Backs up data', 'Caches frequently used pages in memory', 'Encrypts pages', 'Splits tables'], answer: 1, explain: 'It avoids repeated disk reads for hot data.' },
      ],
    },
    {
      id: 'indexes',
      tag: 'INDEX',
      title: 'Indexes and B-Trees',
      summary: 'Linear scan, binary search, searching a B-tree, page splits, range scans along leaves and hash indexes.',
      minutes: 10,
      sceneTitle: 'Finding one row among billions',
      sceneHint: 'Pick a key to find and watch the path light up',
      scene: lazy(() => import('./scenes/Indexes')),
      steps: [
        { title: 'Checking every row', body: 'Unsorted data means checking rows **one by one**. A billion rows: up to a billion comparisons. Pick another key.' },
        { title: 'Sorted: binary search', body: 'If keys are sorted, jump to the middle and discard half each time: at most **30 checks for a billion rows**. But a sorted array is painful to update on disk.' },
        { title: 'The B-tree', body: 'A **B-tree** is a sorted structure made of pages. Inner pages hold separator keys that say which child to follow; **leaves** hold keys and row addresses. Each step reads **one page**. Pick a key.' },
        { title: 'Growing by splitting', body: 'When a leaf is full, it **splits** in two and pushes a separator up. The tree stays **perfectly balanced**: every lookup costs the same few page reads. Indexes must be maintained on every write.' },
        { title: 'Range scans', body: 'Leaves are kept in order and **linked**. For BETWEEN, ORDER BY or prefix searches, find the start once, then walk sideways. Move the range.' },
        { title: 'Hash indexes', body: 'A **hash** jumps straight to a bucket: great for exact matches, useless for ranges or sorting. That is why the B-tree is the default index almost everywhere.' },
      ],
      deepDive: `**B-trees** (Bayer & McCreight, 1970) are the most important data structure in databases. With a fan-out of ~500 keys per 8 KB page, a 4-level tree indexes 500⁴ ≈ 60 billion keys, and the top levels are almost always cached in RAM, so a lookup usually costs 1–2 actual disk reads.

**B+-trees** (the common variant, shown here) keep all values in the leaves and link leaves for range scans; inner nodes hold only separators, maximising fan-out.

**Index types and options**:

**Clustered** indexes store the table rows in index order (InnoDB's primary key). **Secondary** indexes point to them.
**Composite** indexes on (city, year) help queries filtering by city, or by city and year, but not by year alone (the leftmost-prefix rule).
**Covering** indexes include all the columns a query needs, so the table is never touched (an "index-only scan").
**Partial** indexes cover only matching rows (WHERE active). **Expression** indexes cover values like lower(email).
**Specialised**: GIN (full-text search, JSON), GiST/R-tree (geospatial), BRIN (huge naturally ordered tables), bitmap indexes (analytics), and HNSW for vectors (chapter 7).

**Costs**: every index slows INSERT/UPDATE/DELETE and uses space. Unused indexes are pure overhead. Index the columns used in WHERE, JOIN and ORDER BY of frequent queries, then verify with EXPLAIN.

**Hash indexes** have O(1) expected lookups and are used in in-memory engines and hash joins, but cannot serve ranges. Extendible and linear hashing let hash tables grow on disk gracefully.`,
      keyPoints: [
        'Without an index: **scan every page**.',
        'A **B-tree** finds any key in a few page reads and stays balanced by splitting.',
        'Linked leaves make **range queries** and ORDER BY cheap.',
        'Indexes speed reads but **cost writes and space**.',
      ],
      quiz: [
        { q: 'About how many comparisons does binary search need for a billion sorted keys?', options: ['30', '1,000', '1 million', '1 billion'], answer: 0, explain: 'log₂(10⁹) ≈ 30.' },
        { q: 'What keeps a B-tree balanced?', options: ['Rebuilding it nightly', 'Splitting full nodes and pushing separators upward', 'Sorting the table', 'Hashing keys'], answer: 1, explain: 'Growth happens at the root, so all leaves stay at the same depth.' },
        { q: 'Why can’t a hash index answer WHERE price BETWEEN 100 AND 200?', options: ['Hashes are too slow', 'Hashing scatters neighbouring values across buckets', 'Prices cannot be hashed', 'It can'], answer: 1, explain: 'A hash preserves equality, not order.' },
      ],
    },
    {
      id: 'query-planning',
      tag: 'PLANNER',
      title: 'How a Query Gets Planned',
      summary: 'From SQL text to results, plan trees, index versus scan, nested-loop versus hash joins, join order and EXPLAIN.',
      minutes: 9,
      sceneTitle: 'Choosing the cheapest way',
      sceneHint: 'Slide selectivity; race the join algorithms',
      scene: lazy(() => import('./scenes/Planner')),
      steps: [
        { title: 'From text to rows', body: 'Your SQL is **parsed**, **checked** against the schema, **optimised** into a plan and **executed**. The optimiser is where the magic happens.' },
        { title: 'Plans are trees', body: 'A plan is a tree of **operators**: scans at the leaves, then filters and joins, with rows flowing upward to the result.' },
        { title: 'Index or full scan?', body: 'An index wins when **few rows match**; for many rows, scanning sequentially is cheaper than thousands of random page reads. The optimiser uses **statistics** to estimate which. Slide the selectivity.' },
        { title: 'Join algorithms', body: 'A **nested loop** compares every pair (N × M). A **hash join** builds a hash table on one side and probes it (N + M). Merge joins walk two sorted inputs. Switch algorithms.' },
        { title: 'Join order matters', body: 'Joining tables in a different order gives the same answer with **vastly different work**. Filter early, keep intermediate results small.' },
        { title: 'Reading EXPLAIN', body: '**EXPLAIN ANALYZE** shows the chosen plan with estimated versus actual rows. A big mismatch means **stale statistics**, and a bad plan. Run ANALYZE.' },
      ],
      deepDive: `**Cost-based optimisation** (pioneered by System R, 1979): enumerate candidate plans, estimate each one's cost (I/O pages, CPU per row) from statistics, and pick the cheapest. The statistics are row counts, distinct values, null fractions, most-common values, histograms and correlation between physical and logical order.

**Cardinality estimation** is the weak spot: errors multiply through joins, and correlated columns (city = 'Pune' AND state = 'Maharashtra') break independence assumptions. Extended statistics, sampling and adaptive execution help.

**Join algorithms**:

**Nested loop**: best when the outer input is tiny and the inner side has an index.
**Hash join**: best for large unsorted equi-joins (it needs memory, and spills to disk otherwise).
**Merge join**: best when both inputs are already sorted, for example from indexes.

**Join ordering**: dynamic programming over subsets (System R style) for a moderate number of tables, with heuristics or genetic search (PostgreSQL's GEQO) for many tables.

**Rewrites**: predicate pushdown, subquery unnesting, view merging, constant folding, partition pruning and using indexes for ORDER BY ... LIMIT.

**Execution models**: the classic Volcano iterator model (each operator calls next() on its children), vectorised batches (DuckDB, ClickHouse), and compiled queries (generating machine code per query).

**Practical tuning loop**: find slow queries (slow-query log, pg_stat_statements), EXPLAIN ANALYZE them, check estimates versus actuals, add or adjust indexes, rewrite the query, refresh statistics, and measure again.`,
      keyPoints: [
        'The **optimiser** estimates costs and picks the cheapest plan.',
        'Indexes win for **few matching rows**; scans win for many.',
        '**Hash joins** beat nested loops on big inputs; **join order** matters.',
        'Use **EXPLAIN ANALYZE**; bad estimates lead to bad plans.',
      ],
      quiz: [
        { q: 'When is a full table scan cheaper than an index?', options: ['Never', 'When a large fraction of rows match', 'When the table is empty', 'Only on Sundays'], answer: 1, explain: 'Many random page reads via an index cost more than one sequential pass.' },
        { q: 'A hash join on N and M rows needs roughly…', options: ['N × M steps', 'N + M steps', 'log N steps', 'N² steps'], answer: 1, explain: 'Build once, probe once per row.' },
        { q: 'EXPLAIN ANALYZE shows estimated 12 rows but actual 1,013. The likely cause?', options: ['A bug in SQL', 'Stale or insufficient statistics', 'Too much RAM', 'A missing semicolon'], answer: 1, explain: 'The optimiser’s row estimates come from statistics.' },
      ],
    },
    {
      id: 'transactions',
      tag: 'ACID',
      title: 'Transactions, Crashes and Concurrency',
      summary: 'ACID, all-or-nothing transfers, the write-ahead log, lost updates, deadlocks and MVCC snapshots.',
      minutes: 10,
      sceneTitle: 'Never half-done, never trampled',
      sceneHint: 'Crash a transfer; race two buyers; toggle the fixes',
      scene: lazy(() => import('./scenes/Transactions')),
      steps: [
        { title: 'ACID', body: 'A **transaction** groups statements so they are **Atomic** (all or nothing), **Consistent** (rules hold), **Isolated** (concurrent work doesn’t interfere) and **Durable** (committed means saved).' },
        { title: 'All or nothing', body: 'Transfer ₹500: debit Asha, credit Ravi. If the server **crashes in between**, money vanishes, unless both updates are in one transaction. Toggle it.' },
        { title: 'The write-ahead log', body: 'Before changing data pages, the database **appends the change to a log** and flushes it. After a crash, it **replays the log**. Commits are fast because the log is written sequentially.' },
        { title: 'Race conditions', body: 'Two sessions read “1 ticket left” at the same moment and both sell it. **Locks** or stricter **isolation levels** make the second session wait or fail. Toggle the lock.' },
        { title: 'Deadlocks', body: 'Transaction 1 holds A and wants B; transaction 2 holds B and wants A. Neither can proceed. The database **detects the cycle** and aborts one.' },
        { title: 'MVCC snapshots', body: 'Instead of overwriting, writers create **new row versions**. Each transaction reads a consistent **snapshot**, so readers never block writers. Old versions are cleaned up later.' },
      ],
      deepDive: `**Recovery (ARIES, 1992)**: write-ahead logging with log sequence numbers (LSNs) on pages; at restart, **analysis** finds what was in flight, **redo** replays history from the last checkpoint, and **undo** rolls back uncommitted transactions. Group commit batches many transactions' fsyncs together. Checkpoints bound recovery time.

**Isolation levels** (SQL standard):

**Read uncommitted**: may see others' uncommitted changes (dirty reads).
**Read committed** (the PostgreSQL default): sees only committed data, but values can change between statements.
**Repeatable read / snapshot isolation**: one consistent snapshot per transaction, but vulnerable to "write skew".
**Serializable**: equivalent to some serial order. Implemented with strict two-phase locking, or with Serializable Snapshot Isolation (PostgreSQL), which aborts dangerous patterns.

**Locking**: shared (read) and exclusive (write) locks, row versus table granularity, intention locks, and lock escalation. Two-phase locking (acquire all, then release) guarantees serializability. Deadlocks are found with wait-for graphs or prevented with timeouts and ordering.

**MVCC**: PostgreSQL stores versions in the heap with xmin/xmax transaction IDs (hence VACUUM); InnoDB and Oracle keep undo logs to reconstruct old versions. Long-running transactions hold back cleanup and cause bloat.

**Optimistic concurrency**: read a version number, and update only if it hasn't changed (\`UPDATE … WHERE id = 1 AND version = 7\`). This is common in web apps and avoids holding locks across user think-time.

**Durability settings**: synchronous_commit and innodb_flush_log_at_trx_commit trade a small window of possible loss for speed.`,
      keyPoints: [
        '**Transactions** make groups of changes atomic, isolated and durable.',
        'The **write-ahead log** makes commits durable and enables crash recovery.',
        '**Locks and isolation levels** prevent races; deadlocks are detected and broken.',
        '**MVCC** gives each transaction a snapshot so reads don’t block writes.',
      ],
      quiz: [
        { q: 'A transfer debits one account, then the server crashes before crediting the other. With a transaction, after restart…', options: ['The money is lost', 'The partial change is rolled back', 'Both accounts are credited', 'The database is corrupted'], answer: 1, explain: 'Atomicity: uncommitted work is undone during recovery.' },
        { q: 'Why is the write-ahead log written before data pages?', options: ['It looks nicer', 'So committed changes can be replayed after a crash', 'To save disk space', 'Because pages are read-only'], answer: 1, explain: 'The log is the durable record of every committed change.' },
        { q: 'What does MVCC let readers do?', options: ['Skip authentication', 'Read a consistent snapshot without waiting for writers', 'Delete old rows', 'Write without logging'], answer: 1, explain: 'Writers create new versions; readers see the versions in their snapshot.' },
      ],
    },
    {
      id: 'scaling',
      tag: 'SCALE',
      title: 'Replication, Sharding and CAP',
      summary: 'Leader–follower replication, replication lag, failover, sharding, consistent hashing and the CAP trade-off.',
      minutes: 9,
      sceneTitle: 'More than one machine',
      sceneHint: 'Toggle synchronous replication; change shard and server counts',
      scene: lazy(() => import('./scenes/Scaling')),
      steps: [
        { title: 'Replication', body: 'A **leader** takes writes and streams its log to **followers**, which keep copies. Reads spread across followers, and a copy survives if a machine dies.' },
        { title: 'Replication lag', body: 'With **asynchronous** replication, followers trail slightly, so you may read your own write and see the old value. **Synchronous** replication fixes that at the cost of slower writes. Toggle it.' },
        { title: 'Failover', body: 'When the leader dies, the cluster **agrees** it is gone and **promotes** a follower. Consensus protocols such as **Raft** prevent two leaders (“split brain”).' },
        { title: 'Sharding', body: 'When data outgrows one machine, **split rows across shards** by a key (here a hash of the user). Each shard handles a slice. Change the number of shards and watch most users move.' },
        { title: 'Consistent hashing', body: 'Put servers and keys on a **ring**: each key goes to the next server clockwise. Adding a server moves only **its neighbour’s** keys. Add servers.' },
        { title: 'CAP', body: 'During a **network partition** a distributed database must choose: refuse requests to stay **consistent**, or keep answering and stay **available**, reconciling later. Choose.' },
      ],
      deepDive: `**Replication methods**: physical (streaming the WAL; byte-identical replicas), logical (row changes; can replicate across versions or to other systems, as in change data capture), and statement-based (fragile with non-determinism). **Semi-synchronous** replication waits for at least one replica. **Quorum** systems (Dynamo-style) write to W of N nodes and read from R, with W + R > N for overlap.

**Consistency models** range from linearizable (behaves like one copy) through sequential, causal and read-your-writes to eventual consistency. Stronger models need more coordination, and so more latency.

**Consensus**: Paxos and **Raft** let a cluster agree on a leader and a log even with failures, as long as a majority is up. They are used in etcd, CockroachDB, TiDB, Spanner and Kafka's KRaft. Google Spanner adds TrueTime (atomic clocks and GPS) for globally consistent transactions.

**Sharding strategies**: range-based (good for range scans, risks hot spots), hash-based (even spread, no ranges) and directory-based. Cross-shard joins and transactions need coordination (two-phase commit) and are expensive, so choose a shard key that keeps related data together (e.g. tenant_id).

**Consistent hashing** (Karger et al., 1997) with virtual nodes balances load and minimises movement; it is used in Dynamo, Cassandra, Riak and many caches.

**CAP** (Brewer's conjecture, 2000; proven 2002) is often refined as **PACELC**: if Partitioned, choose A or C; Else, choose Latency or Consistency. Even without failures, stronger consistency costs latency across regions.

**NewSQL / distributed SQL** systems (Spanner, CockroachDB, YugabyteDB, TiDB) combine SQL and transactions with automatic sharding and consensus-based replication.`,
      keyPoints: [
        '**Replication** copies data for reads and resilience; async replicas can be **stale**.',
        '**Failover** promotes a follower; consensus prevents split brain.',
        '**Sharding** splits data across machines; **consistent hashing** limits reshuffling.',
        '**CAP**: during a partition, choose consistency or availability.',
      ],
      quiz: [
        { q: 'Why might you not see your own update right after saving?', options: ['The update failed', 'Your read went to an asynchronous follower that hadn’t caught up', 'The cache was full', 'SQL is eventually consistent by definition'], answer: 1, explain: 'Replication lag causes stale reads.' },
        { q: 'What is the main advantage of consistent hashing?', options: ['Encryption', 'Adding or removing a server moves only a small fraction of keys', 'Faster joins', 'No hashing needed'], answer: 1, explain: 'Only keys near the new node on the ring move.' },
        { q: 'During a network partition, a CP system will…', options: ['Accept conflicting writes', 'Refuse some requests to avoid inconsistent data', 'Delete data', 'Ignore the partition'], answer: 1, explain: 'It sacrifices availability for consistency.' },
      ],
    },
    {
      id: 'beyond-relational',
      tag: 'NoSQL',
      title: 'Beyond Tables: Caches, Documents, Graphs and Vectors',
      summary: 'Key-value caches, document stores, LSM-trees, graph traversal, vector similarity search and choosing a database.',
      minutes: 9,
      sceneTitle: 'The right tool for the data',
      sceneHint: 'Toggle the cache; drag the query in vector space',
      scene: lazy(() => import('./scenes/Beyond')),
      steps: [
        { title: 'Key-value caches', body: 'A **key-value** store like Redis keeps data in memory: microsecond lookups by key. Put one in front of the database and most reads never reach the disk. The catch: invalidating stale entries. Toggle the cache.' },
        { title: 'Documents', body: '**Document databases** store JSON-like documents: a whole order in one record, read in one fetch, with flexible fields. The trade-off: duplication and harder cross-document consistency.' },
        { title: 'LSM-trees', body: 'Write-heavy systems buffer writes in a sorted **memtable**, flush them as immutable sorted files, and **merge** those files in the background. Every write becomes a fast sequential append.' },
        { title: 'Graphs', body: '**Graph databases** store relationships directly, so “friends of friends” is a quick hop rather than a chain of self-joins. Used for social networks, fraud detection and recommendations.' },
        { title: 'Vectors', body: 'AI models turn text into **vectors** where similar meanings sit close together. **Vector search** finds the nearest neighbours: semantic search and AI retrieval (RAG). Drag the query.' },
        { title: 'Choosing', body: 'Each model fits a workload. A solid default is a **relational database**, adding specialised stores (cache, search, analytics, vectors) when a real need appears.' },
      ],
      deepDive: `**"NoSQL"** (late 2000s) grew from web-scale needs: horizontal scaling, flexible schemas and high write throughput, often trading away joins and multi-row transactions. Many systems have since added SQL and transactions back, while relational databases added JSON, full-text and vector support. The lines have blurred.

**Key-value**: Redis (in-memory, rich data structures, optional persistence), Memcached, DynamoDB (managed, partition key plus sort key). **Cache patterns**: cache-aside, write-through and write-behind; TTLs; stampede protection.

**Wide-column / LSM**: Bigtable, HBase and Cassandra. LSM components are the memtable, WAL, SSTables, bloom filters (to skip files that can't contain a key) and compaction strategies (leveled or size-tiered), each trading write, read and space amplification.

**Documents**: MongoDB (BSON, secondary indexes, aggregation pipeline, multi-document transactions since 4.0), Couchbase and Firestore. Design documents around access patterns, and embed versus reference based on how the data is read.

**Graphs**: property graphs (Neo4j, with the Cypher and GQL languages) or RDF triple stores (SPARQL). Index-free adjacency makes traversals proportional to the neighbourhood visited, not the total graph size.

**Search engines** (Elasticsearch, OpenSearch) use inverted indexes for full-text relevance ranking, which is a sibling topic to databases.

**Vector databases**: embeddings with hundreds to thousands of dimensions; approximate nearest-neighbour indexes such as **HNSW** graphs, IVF clustering and product quantisation trade a little recall for big speedups. They are available as extensions (pgvector) or dedicated systems, and are often combined with keyword search ("hybrid search").

**Time-series** (TimescaleDB, InfluxDB) and **analytical** engines (ClickHouse, DuckDB, Snowflake, BigQuery) specialise further. Use the simplest stack that meets your needs.`,
      keyPoints: [
        '**Key-value caches** make hot reads nearly free, if you handle invalidation.',
        '**Documents** fit read-whole-object workloads; **LSM-trees** fit heavy writes.',
        '**Graphs** make relationship traversal cheap; **vectors** enable search by meaning.',
        'Start relational; add specialised stores for proven needs.',
      ],
      quiz: [
        { q: 'What is the hardest part of caching database results?', options: ['Choosing a key name', 'Invalidating cached data when the source changes', 'Buying RAM', 'Writing SQL'], answer: 1, explain: 'Stale cache entries serve outdated data.' },
        { q: 'Why are LSM-trees good for write-heavy workloads?', options: ['They never read', 'Writes are buffered in memory and appended sequentially to disk', 'They use no disk', 'They skip the log'], answer: 1, explain: 'Sequential writes are much faster than random in-place updates.' },
        { q: 'What does a vector database search for?', options: ['Exact text matches', 'The nearest vectors, i.e. most similar meanings', 'Rows with NULLs', 'The newest rows'], answer: 1, explain: 'Similarity search over embeddings.' },
      ],
    },
  ],
}
