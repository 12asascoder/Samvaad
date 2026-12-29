// Deliberately awkward answers: negations, reversed claims, typos, gibberish. [question, 1 = right, text]
// Never add these to the training set; they show where the checker breaks.
export const TRICKY = [
['complexity',0,'it does not halve the items, it checks all of them'],['complexity',0,'each step doubles the number of items left'],['complexity',1,'evry step removes haf of the items'],['complexity',0,'the items are halved so it takes n steps'],
['hashing',0,'there are no collisions so it takes O(n)'],['hashing',1,'many colisions in the same bucket'],['hashing',0,'each key has its own bucket so we check them one by one'],['hashing',1,'not every key gets its own bucket'],
['dp',0,'it does not store results so it is fast'],['dp',0,'memoisation computes every subproblem again and again'],['dp',1,'it doesnt compute the same thing twice'],
['threads',0,'threads do not share the address space'],['threads',0,'processes share memory but threads do not'],['threads',1,'no need to swich the address space'],
['deadlock',0,'a circular wait forms so there is no deadlock'],['deadlock',1,'cirular wait is not possible'],['deadlock',0,'the same order makes a cycle'],
['paging',0,'a page fault does not happen'],['paging',0,'the page is moved from ram to disk'],['paging',1,'page falt'],['paging',1,'it is not found so the os loads it from the disk'],
['normalisation',0,'the teacher is stored once so it is inconsistent'],['normalisation',1,'not all rows may get updated'],
['indexing',0,'the index does not need to be updated'],['indexing',1,'indx must be updated as well'],['indexing',0,'the index is updated for you so there is no extra work'],
['tcp',0,'udp resends lost packets so there is no delay'],['tcp',0,'tcp has less delay than udp'],['tcp',1,'udp does not wait'],
['polymorphism',0,'not circle, shape draw runs'],['polymorphism',1,'not shape, it is the circle one'],['polymorphism',0,'circle draw because the variable type is shape'],
['tcp',0,'asdf qwer zxcv'],['deadlock',0,'i dont know'],['paging',0,'paging'],['hashing',0,'deadlock makes the packet go'],
];
