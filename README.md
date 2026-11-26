# Cinder Peak Courier

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/hadiba924-prog/best-flight-game-20261126-0057/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/hadiba924-prog/best-flight-game-20261126-0057/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

Cinder Peak Courier is an original 3D flight game that runs fully offline in a desktop browser. You are the island's sunset airmail courier, flying a small prop plane around a volcanic island at dusk, threading rings, landing on short strips, and getting the mail through before the light — and the weather — turns on you.

Built for the make.fun bounty: https://make.fun/bounty/best-flight-game-20261126-0057

## How to play

Open `game/index.html` in desktop Chrome, or serve the `game/` folder with any static server (for example `python3 -m http.server` from inside `game/`). There is no build step and no network request is made at any point; every sound effect is synthesised live with WebAudio, so the game works with the network unplugged. A keyboard is required — the plane is flown entirely from the keys listed below, and a mouse or gamepad is not needed.

## Missions

There are three missions, each with its own timer, scoring and end screen:

- **Ring Run** — thread all 8 amber rings around the island against the clock. Smooth, banked turns beat raw speed; every ring you clip adds time to your score.
- **Island Hop** — land the mail at Ember Bay, Ash Ridge and Palm South, in that order. Each stop hands you a fresh leg and a new heading to chase.
- **Storm Cargo** — deliver one crate to Palm South on only 55% fuel while storm gusts shove the plane sideways. Throttle discipline matters more than speed here.

## Controls

- **Up / Down** — pitch
- **Left / Right** — bank
- **A / D** — rudder
- **W / S** — throttle up / down
- **Shift / Ctrl** — full / idle throttle
- **Space** — airbrake
- **C** — chase / cockpit camera
- **M** — mute
- **P** — pause
- **R** — restart

## Fuel and damage

Fuel burns faster the harder you push the throttle, so a flat-out climb across the island costs far more than a gentle cruise. Watch the gauge on long legs: running dry means a dead-stick glide to the nearest strip.

Damage grows on hard arrivals and when storm gusts slam the airframe. At 100% damage the airframe gives up and the flight is over. Every touchdown is judged on descent rate, speed and bank — come in slow, level and gentle for a clean landing, or expect a crash and the repair bill that comes with it.
