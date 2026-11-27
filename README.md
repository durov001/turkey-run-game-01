# ROAST RUN

[![make.fun bounty](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![make.fun rank](https://make.fun/badge/turkey-run-game-01/durov001/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![make.fun reward](https://make.fun/badge/turkey-run-game-01/durov001/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

**Outrun the farmer. Dodge the oven. Escape the table.**

A turkey escape game for the [make.fun turkey-run-game-01 bounty](https://make.fun/bounty/turkey-run-game-01): a three-lane runner across five stages — Farmyard, Barn, Cornfield, Farmhouse Hall, Kitchen — 2,000 metres to the kitchen door. The farmer chases, searches and corners the turkey; carving knives fall, oven grates glow, and haystacks hide you — at a price.

- **Controls:** ←/→ switch lane · ↑/Space jump · ↓ slide (hold ↓ by a haystack to hide) · G GOBBLE BURST · P pause · R restart
- **Mechanics:** 3 feather lives, corn (+10) and cranberry (+25) pickups, gravy shield, GOBBLE BURST meter, stage-gate fences with one open gap, farmer AI (CHASE / SEARCH / SPOTTED)
- **Tech:** vanilla 2D canvas, no engine, no network, procedural WebAudio sounds, deterministic `?shot=` screenshots

Play it locally: `node serve.ts`, then open http://localhost:8080.
