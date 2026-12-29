# Facts for a teacher to verify

Generated from `docs/app/js/content.js`. The lessons were written by an AI assistant and **no teacher has checked them**.
Please also read the questions, listener dialogues and diagrams in the app itself.

## Time complexity

- [ ] f(n) = O(g(n)) means f(n) ≤ c·g(n) for some positive constants c and n₀ and all n ≥ n₀.
- [ ] A loop that doubles its counter up to n runs about log₂ n times.
- [ ] Comparing all pairs of n items takes n(n−1)/2 comparisons, about 500 crore for n = 1,00,000.
- [ ] log₂ of 10 lakh is about 20.
- [ ] Binary search needs sorted data and takes O(log n) comparisons in the worst case.
- [ ] Comparison sorting takes O(n log n) time with algorithms such as heapsort, which works in place.
- [ ] A hash set gives O(1) average lookups, so duplicate checking is O(n) on average.

## Hash tables

- [ ] With chaining, the load factor is the number of keys divided by the number of buckets.
- [ ] Average lookup is O(1) with a good hash function and bounded load factor; the worst case is O(n).
- [ ] Linear probing suffers from primary clustering.
- [ ] Java requires equal objects to have equal hash codes.
- [ ] Since Java 8, HashMap converts long buckets into balanced trees when the table is large enough.
- [ ] Hash tables do not keep keys in sorted order, so range queries suit balanced trees better.

## Dynamic programming

- [ ] Dynamic programming suits problems with overlapping subproblems and optimal substructure.
- [ ] Plain recursive Fibonacci takes exponential time; memoised Fibonacci takes O(n) steps.
- [ ] With coins 1, 3 and 4 and amount 6, greedy uses 3 coins and the best answer is 2.
- [ ] There are 8 ways to climb 5 stairs taking 1 or 2 at a time.
- [ ] Fewest-coins DP takes O(amount × number of coin types) time.
- [ ] Merge sort is divide and conquer; its subproblems do not overlap.

## Processes and threads

- [ ] Threads of a process share code, heap, global data and open files; each has its own stack, registers and program counter.
- [ ] Switching threads within one process does not change the address space.
- [ ] count++ is not atomic, so unsynchronised increments can be lost.
- [ ] Two successful fork() calls in a row give 4 processes in total.
- [ ] An unhandled segmentation fault in one thread normally ends the whole process.
- [ ] Running sites in separate processes improves isolation but uses more memory.

## Deadlock

- [ ] The four necessary conditions are mutual exclusion, hold and wait, no preemption and circular wait.
- [ ] Taking locks in one global order prevents circular wait among those locks.
- [ ] With n processes each needing up to m units of one resource, n(m−1)+1 units guarantee no deadlock (here 3 × 1 + 1 = 4).
- [ ] The Banker’s algorithm is deadlock avoidance.
- [ ] A cycle in a resource allocation graph means deadlock when each resource has one instance; with several instances it only makes deadlock possible.
- [ ] A thread dump can show threads waiting on each other’s locks.

## Virtual memory and paging

- [ ] A 4 KB page needs a 12-bit offset.
- [ ] The TLB caches recent page-table entries.
- [ ] On a page fault the operating system loads the page, updates the page table and restarts the instruction.
- [ ] FIFO page replacement can show Belady’s anomaly; LRU and optimal replacement cannot.
- [ ] With 4 KB pages, address 8200 is page 2, offset 8.
- [ ] Thrashing means spending more time moving pages than doing useful work.

## Normalisation

- [ ] 1NF requires single values in each cell.
- [ ] 2NF forbids partial dependency of a non-key column on a composite candidate key.
- [ ] 3NF forbids transitive dependency of non-key columns on a key.
- [ ] In BCNF, the left side of every non-trivial functional dependency is a superkey.
- [ ] A lossless BCNF decomposition always exists, but it may not preserve all dependencies; a lossless, dependency-preserving 3NF decomposition always exists.
- [ ] For R(A, B, C) with A → B and B → C, the only candidate key is A.

## Database indexing

- [ ] A B+ tree index has a high fan-out, so large tables need only a few levels.
- [ ] An index on (last_name, first_name) helps queries on last_name, but not efficiently on first_name alone.
- [ ] Indexes add work to inserts, deletes and updates of the indexed columns.
- [ ] Wrapping a column in a function usually stops a plain index on it from being used for a range search.
- [ ] A table’s rows can be stored in only one order, so it has at most one clustered index.
- [ ] Indexes on columns where a large share of rows match give little benefit.

## TCP and UDP

- [ ] The TCP handshake is SYN, SYN-ACK, ACK.
- [ ] The UDP header is 8 bytes; the TCP header is at least 20 bytes.
- [ ] Flow control protects the receiver; congestion control protects the network.
- [ ] TCP detects loss by a retransmission timeout or by three duplicate ACKs.
- [ ] Ordinary small DNS lookups normally use UDP, usually on port 53.
- [ ] QUIC runs over UDP, provides reliable streams, and is used by HTTP/3.

## Polymorphism

- [ ] Java chooses an overloaded method at compile time and an overridden instance method at run time.
- [ ] C++ needs virtual functions for run-time polymorphism.
- [ ] Deleting a derived object through a base pointer without a virtual destructor is undefined behaviour in C++.
- [ ] Java static methods are hidden, not overridden.
- [ ] Changing only the return type does not overload a method in Java or C++.
- [ ] Code that calls a shared interface does not need to change when a new implementing class is added.
