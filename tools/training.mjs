// Hand-written example answers for the typed question of each concept.
// yes / no train the model. testYes / testNo are never trained on; they only measure it.
const s = x => x.trim().split('\n').map(l => l.trim()).filter(Boolean);
const T = (yes, no, testYes, testNo) => ({ yes: s(yes), no: s(no), testYes: s(testYes), testNo: s(testNo) });
export const TRAINING = {
complexity: T(`
each comparison removes half of the remaining items
it halves the search space every step
the array is divided in half each time so it takes log n steps
log base 2 of 10 lakh is about 20
because it is O(log n)
every step throws away half the list
half of the elements are eliminated after each comparison
it takes logarithmic time
the range becomes half after every comparison
we compare with the middle and ignore the other half
since the data is sorted we can discard half each time
the number of items left is halved again and again until one is left
it only looks at one half and then half of that
2 to the power 20 is around one million
the search range shrinks by half at each step
time grows with log n not n
after 20 halvings only one item is left
`, `
because it checks every item one by one
it compares all the items
the computer is fast
it checks items from both ends
it uses a hash function to find the item
the list is small
it takes O(n) time
it skips random items
it compares with the first 20 items only
because the array is not sorted
it searches many items in parallel
the items are stored in cache
it doubles the number of items each time
it is a linear search
it sorts the list again each time
it remembers where the item is
it uses less memory
`, `
the middle element tells us which half to ignore so the size halves each time
it is log n because the list is cut in half at every step
half the remaining elements are removed with every comparison
each check leaves only half of the list
`, `
it goes through all items one at a time
because computers are fast at comparing
it uses hashing
it only checks the first few items
`),
hashing: T(`
many keys can collide in the same bucket
all keys hash to the same bucket so we search one by one
because of collisions
too many collisions make the chain long
if every key lands in one slot it becomes a linked list
all the elements are in one chain and we have to check each one
a poor hash function puts all keys in the same index
the bucket becomes a long list which has to be searched
when all keys have the same hash value we have to scan them all
in the worst case all n keys are in one bucket
it has to compare with every key in the chain
collisions make it a linear search
keys pile up in the same place and are checked one after another
with linear probing long clusters form so many slots are checked
the same hash for many keys means a linear scan
lookup goes through the whole linked list in that bucket
`, `
because the array is sorted
the hash function is slow
hash function takes O(n) time
the table is too big
when the key is a string
because it uses binary search
the memory is full
the keys are not sorted
the computer is slow
each key has its own bucket
there are no collisions
because the hash is encrypted
when the table is empty
the keys are spread evenly across buckets
hash tables use recursion
it always takes constant time
because the disk is slow
the key is deleted
`, `
every key falls in the same bucket so it is like searching a list
collisions cause a long chain that must be scanned
if the hash function is bad all keys go to one index
many keys in one bucket have to be checked one by one
`, `
the hash function is very slow to compute
because the table must be sorted first
the table has too much memory
all keys are in different buckets
`),
dp: T(`
memoisation stores the results so each subproblem is solved only once
it saves the answers and reuses them
the same subproblems are not computed again
each fibonacci number is calculated only once
we store the result and look it up next time
plain recursion computes the same values many times
it avoids repeated calculations
there are only n subproblems and each is solved once
because of overlapping subproblems which are cached
the results are cached so there is no recomputation
previously computed values are reused
recursion without memo recalculates the same calls again and again
each call for the same n returns the saved value
it remembers earlier answers
duplicate work is removed by storing values
every value from 1 to n is computed one time
the recursion tree has repeated calls and memoisation removes them
`, `
memoisation makes the processor faster
because recursion is always slow
it uses a loop instead of recursion
it uses less memory
it sorts the numbers
it uses binary search
it runs in parallel
because it does not use recursion
it divides the problem in half each time
the compiler optimises it
it skips some fibonacci numbers
it solves the same subproblem many times
it uses a formula
the numbers become smaller
it calls the function more times
it stores the code in memory
because linear is less than exponential
it guesses the answer
`, `
the answers are saved so the same call is not calculated twice
each subproblem is computed once and then reused
without memo the same values are recomputed many times
stored results are looked up instead of being solved again
`, `
because it uses a loop which is quick
it makes the computer run faster
it uses less memory than recursion
it divides the input into halves
`),
threads: T(`
threads share the same address space
threads of a process share memory so the page table does not change
no need to switch the address space
the tlb does not have to be flushed
the memory mapping stays the same
a process switch must change the page tables
threads share code data and heap so less has to be switched
only registers and stack pointer are changed for threads
process switching needs a new address space to be loaded
cached translations stay valid between threads of the same process
since they share memory there is less to save and restore
both threads use the same page table
switching process flushes the tlb and caches which is costly
thread switch does not change virtual memory
the threads are in the same address space so the context is smaller
less context has to be saved because memory is shared
`, `
threads are smaller
threads have their own memory
threads run faster than processes
because threads do not have a stack
processes are heavy programs
threads do not need the cpu
each thread has its own address space
because threads never wait
threads do not need switching
processes share memory
the operating system does not know about threads
threads run on the gpu
because a process has only one thread
threads have higher priority
threads do not use registers
nothing is saved when threads switch
processes are stored on disk
because threads are new technology
`, `
they share one address space so the page tables stay the same
switching between processes has to change the memory mapping
the tlb entries are still useful because memory is shared
threads share memory so less context is switched
`, `
because threads are small and light
every thread has separate memory
threads do not have registers or a stack
processes are slower programs
`),
deadlock: T(`
circular wait cannot happen
there can be no cycle of waiting
it breaks the circular wait condition
no thread holding a later lock waits for an earlier lock
a cycle is impossible when all take locks in the same order
one of the four conditions is broken
threads cannot wait for each other in a circle
the circular wait condition is prevented
if one thread has the first lock the others wait before taking anything
nobody holds b while waiting for a
all threads wait in the same direction so no loop is formed
the thread with the highest lock can always finish
two threads will never hold the lock that the other one needs
it is not possible for each to wait for the other
there is no cycle in the wait graph
whoever gets the first lock can get the rest and finish
`, `
the locks are faster
only one thread can run at a time
threads do not need locks
the threads run in order one after another
the operating system stops them
the locks are released quickly
because there is mutual exclusion
it gives priority to one thread
the cpu has more cores
threads do not wait for anything
it uses the bankers algorithm
the locks are shared by all threads
each thread has its own lock
the threads finish at the same time
it creates a circular wait
because it is a rule
the os takes the lock away
there is hold and wait
`, `
circular wait is not possible because the order is the same
no cycle can form among the waiting threads
a thread never waits for an earlier lock while holding a later one
it removes the circular wait condition
`, `
because only one thread runs at a time
the operating system removes the lock
locks become quicker to take
the threads do not wait
`),
paging: T(`
a page fault occurs
the operating system loads the page from disk
a page fault happens and the os brings the page into memory
the page is brought from disk into a free frame
the os loads the page updates the page table and restarts the instruction
it causes a page fault and the page is swapped in
the mmu raises a page fault trap
the missing page is fetched from secondary storage
the process waits while the page is read from disk
if there is no free frame another page is replaced
the page table is updated after loading the page
the page is copied from the hard disk to ram
the kernel handles the fault and loads the page
an interrupt occurs and the page is loaded into main memory
the page is loaded on demand
the instruction is run again after the page is loaded
`, `
the program crashes
the program stops forever
the computer restarts
the page is deleted
the data is lost
the cpu ignores it
it reads directly from disk without using ram
nothing happens
the page is created again
the process is killed
the program uses another page instead
there is a deadlock
the ram becomes bigger
the page is sent to the disk
the tlb stores the page
the operating system closes the program
`, `
page fault, then the os loads the page from the disk into ram
the os brings the missing page into a frame
a page fault trap occurs and the page table is updated
it is loaded from secondary memory
`, `
the program crashes and closes
the page is lost
the computer has to restart
the cpu ignores the page
`),
normalisation: T(`
the teacher is stored in many rows so all of them must be updated
if one row is missed the data becomes inconsistent
it causes an update anomaly
the same data is repeated so some rows may have the old teacher
we have to update many rows and may miss one
different rows may show different teachers for the same course
duplicate data leads to update anomalies
every student row has to be changed
some rows may still have the old name
the same fact is stored many times and the copies can disagree
because of redundancy
a partial update leaves wrong data
one change needs many updates
if we forget a row the table contradicts itself
repeated values must all be changed together
`, `
the student will lose marks
the teacher leaves the college
the table will be deleted
the primary key changes
the table becomes slow to read
the database will crash
there is only one row to update
because the teacher is stored in one place
the student name also changes
the course id changes
it needs more joins
the table has no key
teachers do not like it
the data is encrypted
it breaks the foreign key
the student is removed from the course
because the table is in 3nf
the disk is full
`, `
many rows must be updated and if one is missed the data is inconsistent
update anomaly because the teacher is repeated
the copies of the teacher name may not match
some rows could keep the old teacher
`, `
the database crashes when the teacher changes
because the primary key is changed
the student will be removed
only one row has to be changed
`),
indexing: T(`
the index must be updated on every insert
each insert has to add an entry to the index too
the database has to update both the table and the index
extra work is needed to keep the index sorted
the b tree has to be updated and sometimes split
every new row must be added to the index as well
more writes are needed for each insert
the index has to be maintained
the new key must be placed in the right position in the index
all the indexes on the table need to be changed
it writes to the table and also to the index
the tree may need to be rebalanced after an insert
keeping the index in order takes time
an insert has to do additional writes
maintaining the index costs time
the index also stores the value so it is written twice
`, `
the table becomes bigger
because the index searches the whole table
the index deletes old rows
the index makes the table read only
inserts do not use the index
because searching is slow
the index is stored on another computer
the row is checked by the user
the index sorts the whole table again from the start each time
because the disk is old
the index does not change on insert
the database is locked forever
an index has no effect on inserts
because of duplicate keys
the query is wrong
it uses a hash function
because the primary key is missing
insert has to read all rows
`, `
because the index has to be updated for every insert
the new value is also added to the index in sorted order
each insert writes to the index as well as the table
the tree must be maintained on every write
`, `
because it has to scan all the rows
the index does not allow new rows
the table becomes too big
the disk is slow
`),
tcp: T(`
late packets are useless in a live call
tcp resends lost packets which causes delay
udp has less delay
udp does not wait for lost packets
speed matters more than perfect delivery
a few lost packets are acceptable but delay is not
udp has low latency because there is no retransmission
retransmitting old video is pointless
tcp waits for missing data and the video freezes
udp has no handshake and no acknowledgements so it is faster
real time data needs low latency
losing one frame is better than waiting
udp keeps sending without waiting for acknowledgement
tcp would stop and resend which makes the call lag
small loss is fine in video but lag is not
it is better to skip a lost packet than to wait for it
`, `
udp is more secure
udp gives better video quality
udp delivers packets in order
udp checks that every packet arrives
tcp cannot send video
tcp is only for text
video files are large
udp uses less electricity
udp sets up a connection first
udp resends lost packets
tcp loses more packets
udp guarantees delivery
because udp is newer
tcp has less delay
udp compresses the video
tcp is only used for email
udp makes the internet faster
`, `
old packets are useless so resending them only adds delay
udp has lower latency because it does not resend
a small loss is better than lag in a live call
tcp would wait for lost packets
`, `
udp makes sure all packets arrive
udp is safer and more reliable
tcp cannot be used for video
because the video is a large file
`),
polymorphism: T(`
circles draw because the object is a circle
the draw method of circle runs
circle draw runs because the method is chosen at run time
the actual object type decides the method
it is decided at runtime by the type of the object
dynamic method dispatch calls the overridden version
the object is a circle so its version is called
java uses the real object not the reference type
the overridden method in the child class runs
runtime polymorphism so the circle version is used
the reference type is shape but the object is circle so circle runs
late binding picks the circle method
the method in circle overrides the one in shape
it calls the child class method because of overriding
the jvm checks the object at run time
the subclass version runs since the object belongs to the subclass
`, `
shapes draw because the variable is of type shape
shape draw runs
the parent method runs
it is decided at compile time by the variable type
both methods run
it gives an error
it does not compile
none of them runs
the reference type decides the method
because of overloading
the compiler picks the shape method
the first one that was written runs
the parent class always has priority
it runs randomly
shape draw because shape is the parent class
the variable type decides which method is called
because circle is private
we need a cast to call draw
`, `
the circle version runs because the object is a circle
circle draw, since java checks the real object at run time
the overridden method of the child class is called
it is dynamic dispatch so the circle method runs
`, `
the shape version because the variable is shape
it will not compile
both draw methods run
the compiler chooses the parent method
`),
};
