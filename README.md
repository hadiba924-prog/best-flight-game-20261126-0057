# Cinder Peak Courier

![Best flight game](https://make.fun/badge/best-flight-game-20261126-0057.svg)
![Rank](https://make.fun/badge/best-flight-game-20261126-0057/hadiba924-prog/best-flight-game-20261126-0057/rank.svg)
![Reward](https://make.fun/badge/best-flight-game-20261126-0057/hadiba924-prog/best-flight-game-20261126-0057/reward.svg)

A complete original 3D flight game that plays fully offline in a desktop browser. You are the island's sunset airmail courier: fly a small prop plane around a volcanic island at dusk, thread glowing rings, hop between three airstrips, or nurse half a tank of fuel through a storm to deliver medicine before dark.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static server). No network request is made — every file the game loads sits under `game/`, and all sound is synthesised in WebAudio.

Pick one of three sorties on the start screen, then fly:

| Mission | Goal |
| --- | --- |
| **Ring Run** | Thread all 8 amber rings around the island against the clock. Smooth banked turns win. |
| **Island Hop** | Land the mail on Ember Bay, Ash Ridge and Palm South, in order. |
| **Storm Cargo** | Deliver one crate to Palm South with 55% fuel while storm gusts shove the plane. |

## Controls

- **↑ / ↓** pitch · **← / →** bank · **A / D** rudder
- **W / S** throttle up / down · **Shift / Ctrl** full / idle throttle · **Space** airbrake
- **C** chase / cockpit camera (mouse-drag nudges the chase camera) · **M** mute · **P** pause · **R** restart

## What makes a sortie a decision

- **Fuel** burns with throttle — full power everywhere leaves you gliding.
- **Damage** grows on hard arrivals and, in the storm, on violent gusts. At 100% the airframe gives up.
- **Landings read as landings**: slow, level and on the strip, or a crash that bends the plane and costs damage. A gentle touchdown on the wrong strip still counts as a landing — just not the one the mail needed.
- **Score** rewards rings (+250), landings (+400), delivery (+900) and time bonuses.

## The island

One coherent low-poly sunset: a beach-ringed island with a smoking volcano (Cinder Peak), a harbour town with lit windows and a lighthouse, three lit airstrips, a low sun over the sea, and clouds drifting pink in the dusk. The courier plane is built from parts — fuselage, wings, tail, spinning propeller, red/green/white navigation lights — and the HUD is lit like real instruments: altitude, airspeed, heading, throttle, fuel, damage, an attitude ball, a mission timer and a target arrow.

## Structure

```
game/
  index.html            page, HUD, menu and end screens
  style.css             sunset HUD / menu / end-screen look
  vendor/three.min.js   vendored three.js r160 (minified build)
  src/
    config.js           tuning, places, missions, palette
    input.js            keyboard + mouse state
    world.js            island, sky, sea, town, volcano, runways, rings
    aircraft.js         plane mesh + arcade flight model
    hud.js              gauges, attitude ball, messages, screens
    missions.js         the three sorties, scoring, fuel, damage
    audio.js            synthesised engine, wind, chimes, thuds
    render.js           renderer, sunset lighting, chase/cockpit camera
    shots.js            canned setups for the maker's screenshots (?shot=1..4)
    main.js             state machine + frame loop
screenshots/            four real renders of the game's own code
main.ts                 copies game/ + screenshots/ to the output dir,
                        writes dossier.json with buildDossier
vendor/makefun-game.ts  make.fun's dossier library (kit copy, unchanged)
```

## License

MIT — see [LICENSE](LICENSE). Original game, original names, no copied assets.
