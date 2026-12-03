# word-ladder-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/wayangprint/word-ladder-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/wayangprint/word-ladder-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Word Ladder — The Word That Grows. A small, complete, original word game for the make.fun "Build a Word Game People Want to Play" bounty. Solve a word and the next word grows one letter longer; miss and it shrinks one letter shorter. Climb from 3 letters to the 9-letter boss word, against a melting timer, with Wordle-style letter feedback, combos and a relic draft. Two modes: Story and Endless. No libraries, no network, no assets: every pixel is DOM + CSS and every word is bundled in the game.

## How to play

| Control | Action |
| --- | --- |
| Type letters | Fill the word slots |
| Enter | Submit a guess |
| Backspace | Delete a letter |
| Mouse | Click the on-screen keyboard and buttons |
| Esc | Close the how-to-play panel |

**Goal:** guess the word from its clue (first letter free, 3 guesses per word). Green = right letter, right spot; yellow = in the word, wrong spot; grey = not in it. Each solved word climbs one rung — the next word is one letter longer. Each failed word (out of guesses, or timer melted) costs a heart and slips one rung down — the next word is one letter shorter. After rungs 2, 4 and 6, draft one relic: Hint Lens, Time Freeze, Second Chance, Double Points or Free Guess. Story ends when you solve the 9-letter boss word; Endless climbs until your hearts run out. Best score is saved in the browser.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no network.

---

<sub>Entered on [make.fun](https://make.fun/?ref=tkv25np3&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
