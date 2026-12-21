# Ironclad

Secret orders, bluffing armies and alliances nobody has to keep. 3–6 players, about 45 minutes, everyone on their own laptop or phone.

Play: **https://iskewb.github.io/ironclad/**

One person taps **Create room** and shares the 4-letter code; everyone else joins with it. Start with **Basic mode** (on by default in the lobby) for a first game.

## Setup notes

- Everything is in `index.html`. Game rooms are stored in Firebase Realtime Database under `/ironclad/rooms`, in the same Firebase project as Undercroft.
- `database.rules.json` holds the rules block Ironclad needs. In the Firebase console, add the `"ironclad"` block next to the existing rules (don't replace Undercroft's).
- Add `?local` to the URL (or set `FIREBASE_CONFIG` to `null`) to play in local test mode: several tabs in one browser, no server.
- Music and sound effects are synthesized in the browser with Web Audio, so there are no audio files. They start after the first tap, and the Music and Sound buttons in the header turn them off (remembered per browser).
- `node sim/sim.js 100 4` plays 100 bot games with 4 players, using the rules cut from `index.html`, and prints how often each Jarl wins. Run it after changing a rule or a Jarl.
