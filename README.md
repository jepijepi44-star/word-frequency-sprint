# Fastest Top-10 Word Frequency Sprint in Node

![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)
![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/jepijepi44-star/word-frequency-sprint/rank.svg)
![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/jepijepi44-star/word-frequency-sprint/reward.svg)

Entry for the make.fun bounty [Fastest Top-10 Word Frequency Sprint in Node](https://make.fun/c/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636).

`main.ts` (Node 22, standard library only) reads the one file in the input
directory and writes the ten most frequent lowercase a–z words with their
counts, highest count first, ties in ascending byte order.

How it stays fast: one pass over the raw bytes. Each word is FNV-1a hashed
while it is scanned and probed into an open-addressing table whose slots hold
only the word's offset, length and count inside the input buffer — no string
is allocated per occurrence, and hash collisions are settled by comparing the
bytes themselves, so colliding or very long words still count exactly. The
table doubles past 70% load. The best ten are then selected straight from the
table, comparing bytes only where a tie at the cut needs it, and just those
words are decoded for output.

MIT licensed.
