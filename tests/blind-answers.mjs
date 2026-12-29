// Written before any model was trained on these questions, and never used for training or tuning.
// [question, 1 = right / 0 = wrong, text]. Messy on purpose, the way students type.
const s = (id, yes, no) => [...yes.map(t => [id, 1, t]), ...no.map(t => [id, 0, t])];
export const BLIND = [
...s('complexity', ['u cut the search space in 2 every time so its log n', 'half the array is discarded with each check', '2 power 20 is about 10 lakh so 20 halvings are enough', 'it is logarithmic, the range keeps halving'],
  ['the computer is very fast', 'it checks 20 items at the same time', 'because it uses hashing to jump to the item', 'it looks at every item but only once']),
...s('hashing', ['if all keys go to the same slot u have to go through the whole chain', 'bad hash function puts everything in one bucket so its a linear search', 'lots of collisions so the list in that bucket gets long', 'every key collides and then we compare with each of them'],
  ['because the table is sorted', 'the hash function takes n time to calculate', 'when the key is not a number', 'it is always O(1) so it cannot happen']),
...s('dp', ['results are saved so we dont recompute the same fib again', 'it remembers fib(k) and just looks it up next time', 'there are only n different subproblems and each one is solved one time', 'plain recursion repeats the same calls but the memo avoids repeating'],
  ['memoisation makes the cpu faster', 'it uses a loop which is faster than recursion', 'because memory is faster than disk', 'it sorts the numbers first']),
...s('threads', ['threads have common memory so no need to change the page table', 'same address space, tlb does not need to be flushed', 'process switch has to change the memory map but thread switch doesnt', 'they already share code and data so less state has to be swapped'],
  ['threads are smaller programs', 'because processes are written in c', 'threads do not have a stack so nothing is saved', 'each thread has separate memory so it is quick']),
...s('deadlock', ['no cycle can happen if all follow one order', 'circular wait is broken', 'a thread with lock 2 will never ask for lock 1 so there is no loop', 'everyone waits in one direction only so the chain has an end'],
  ['the locks become faster', 'because only one thread runs at a time', 'the os kills the waiting thread', 'then threads do not need to wait for locks']),
...s('paging', ['page fault happens and os brings it from disk to ram', 'the os gets a trap, loads the missing page in a free frame and resumes', 'it is fetched from secondary memory then page table entry is updated', 'page fault, maybe another page is swapped out to make space'],
  ['the cpu reads it from the cache', 'the page is created again as empty', 'the program is given a bigger address space']),
...s('normalisation', ['you have to change it in many rows and might miss some', 'update anomaly since teacher name is duplicated', 'some rows will have the old teacher and some the new one', 'redundant data can become inconsistent'],
  ['the student will fail the course', 'because the table has a primary key', 'the teacher has only one row so it is hard to find', 'joins become slow when the teacher changes']),
...s('indexing', ['the index also has to be updated for every new row', 'extra writes are needed to keep the b tree sorted', 'db must put the key in the right place in the index too', 'more indexes means more work on each insert'],
  ['because the insert has to search the whole table', 'index locks the table forever', 'the table becomes read only', 'inserts are faster with an index']),
...s('tcp', ['old frames are of no use so no point resending them', 'udp doesnt wait for lost packets so there is less lag', 'tcp retransmission causes delay in live video', 'loosing a few packets is ok but delay is not'],
  ['udp is more reliable', 'udp sends packets in the right order', 'because video files are very big', 'tcp cannot carry video']),
...s('polymorphism', ['circles draw since the real object is a circle', 'the circle version, decided at runtime', 'dynamic dispatch picks the overridden method of circle', 'java looks at the object not the reference so circle draw is called'],
  ['shapes draw because the variable is shape', 'both run one after another', 'it gives a compile error', 'shape draw, since it is decided at compile time']),
];
