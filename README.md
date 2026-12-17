# Smack a Karen! — Christmas Rush

A single-player, pass-the-device arcade game. From this directory run
`python3 -m http.server 3000` and visit port 3000 in a modern browser.
The game uses Canvas and Web Audio with no build or external assets.

Move with WASD, arrows or the on-screen buttons. Movement or a swing starts
the 90-second round. Run along the storefronts and line up in depth and press Space or Smack
to hit the nearest shopper within 32 world units (depth counts 1.4×). Speech bubbles mark targets. The outline shows who will take the hit.
Shoppers choose less crowded aisles and move faster as they get angrier.
Orange, red and purple complaints pay 100, 200 and 400 points respectively.
The gold strip counts down each four-second stage. After purple expires
the shopper calms down and another starts complaining. Chain hits within four seconds
to build a multiplier up to ×5. Quiet shoppers cost 200 and reset the chain.
P or Escape pauses. Play Again starts a fresh turn. Best score is local
to this browser and origin if storage is available.

## Test

Run `node --test` with Node 20+ for collision and scoring checks.
For a browser smoke test, start moving right for about 0.2 seconds,
then press Space for 100. Pause and resume, wait for closing time, play
again and reload. Confirm the score resets and the best remains.

## Development plan

1. Baseline — validate a timed round, target recognition, shelf navigation,
   sound, combos, restart and local best in the side-scrolling comic shop.
2. Phase 2 adds roaming, escalating complaints and target outlines. Playtest with several people taking turns. Record accidental hits and
   whether first-time players can identify the nearest target. Tune reach if mistakes cluster around close shoppers.
3. Try power-ups, security patrols and breakable displays.
4. Add named party turns and a shared results board. Test ties and rematches.
5. Try a small 3D aisle with knockback and gamepad controls before committing
   to a full 3D store. Compare readability and frame rate against this version.

For the automated browser check, run `python3 smoke.py` while serving on port 3000. It needs Python Playwright and Chromium at /usr/bin/chromium and advances animation frames manually.

## Tablet play

Hold the D-pad with your left thumb and slide to change direction. Corners
move diagonally. Tap Smack with your right thumb while running. The glove
connects after a short wind-up, targeting the closest shopper at contact.
Run `python3 tablet.py` with the same server and dependencies as smoke.py
to exercise simultaneous touches across six viewports. Run `python3 bundle.py`
to generate the standalone Christmas-Rush-3B.html in the current directory.

## Comic edition

The camera follows along a continuous shopping promenade. Up moves toward
the shelves and down toward the foreground. Yellow arrows point to complaints
outside the camera view. A gold ring marks the shopper in reach and a red
ring warns of a penalty. The player wears a Santa hat and has a mint ring.
The renderer projects 2D world coordinates onto a perspective floor with
depth sorting and a separate scrolling background. No WebGL is required.

## Christmas Chaos

Four shopper types escalate through different complaints. Knock a complaining
shopper into a gift stack to earn a flat 150 bonus. Six stacks reset each
round. At ×3 and ×5, a successful hit travels farther and triggers a brief
camera zoom. The results panel counts broken stacks.

Before an upgrade, run `node --check game.js`, `node --test`, then
`python3 smoke.py`, `python3 tablet.py` and `python3 stress.py` against
the local server. Repeat after changes. The stress suite checks malformed
storage, rapid input, low frame rates, blur, round expiry, reset and a staged
combo collision. Pass the bundled HTML path to stress.py to run the timing
and input checks on the single-file edition.

## Phase 3B — Security patrol

Touch players use a D-pad and two buttons. On desktop, use WASD or arrows,
Space for Smack and Shift for Dash. Dash follows movement or your last
direction for 0.16 seconds and recharges in 1.2 seconds.

Landing a smack alerts nearby guards for three seconds. Dash through a
guard to avoid a catch. Getting caught costs 100 points and drops your
combo. Walk over ICE to freeze guards or 2× to double successful hit
points. Each lasts six seconds and reappears after 18 seconds.
Gift bonuses and penalties stay fixed.
