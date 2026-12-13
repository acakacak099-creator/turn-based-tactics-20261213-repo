# Ashen Banner — Turn-Based Tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/acakacak099-creator/turn-based-tactics-20261213-repo/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/acakacak099-creator/turn-based-tactics-20261213-repo/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A turn-based tactics campaign in three battles, built for the make.fun
"best turn-based tactics game" bounty. Lead four heroes — Knight, Archer,
Mage and Cleric — across a river ford, the hills of the old road, and the
Warlord's last stand.

- Grid movement with terrain costs; forest, hill and fort give cover,
  rivers block, forts heal.
- Move and attack-range overlays, a damage/hit/counterattack forecast
  before you commit, and a battle log that explains every miss.
- Abilities that combine: Shieldwall, hill archery, mage splash, cleric
  mending, stalker ambushes.
- Enemy AI that picks the best expected trade, secures kills, fears
  counterattacks and prefers cover.

Play locally: `node serve.ts`, then open http://localhost:8080.
Hand in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
