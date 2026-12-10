# USE NOW

1. **Running cat:** [Download alizard's CC0 strip](https://opengameart.org/sites/default/files/cat_run.png). Show a 66 x 66 px window and animate `background-position-x` from `0` to `-330px` with `steps(5, end)`.
2. **Race controls:** NES.css (MIT) is already installed. Import `nes.css/css/nes.min.css` once; use `nes-btn is-primary` for Ready and `nes-balloon from-left` for the commentator.
3. **London checkpoint:** [Download the CC0 double-decker](https://opengameart.org/sites/default/files/double%20decker_0.png). Place it behind the runners and scale it at whole-number multiples with `image-rendering: pixelated`.
4. **Cat selection sound:** [Download the CC0 synth meow](https://opengameart.org/sites/default/files/meowing_cat.mp3). Play it on the cat-picker tap, when the browser will allow sound.
5. **iPhone start button:** Call `DeviceMotionEvent.requestPermission()` if present **inside the Ready tap** on HTTPS. Keep "Tap to run" visible even after permission is granted: some phones send no usable samples.

## UI: use what's installed first

| Piece | Install from the project root | What to use |
| --- | --- | --- |
| [NES.css](https://github.com/nostalgic-css/NES.css), MIT | `npm install nes.css` (already in this repo) | `<progress className="nes-progress is-success" value={speed} max={100} aria-label="Speed" />`. For a trading card, put the cat, name and speed inside a `nes-container with-title`. NES.css supplies the frame, not the layout. |
| [8bitcn/ui](https://github.com/TheOrcDev/8bitcn-ui), MIT | In a shadcn project: `npx shadcn@latest add @8bitcn/button @8bitcn/health-bar @8bitcn/card` | [Health bar](https://www.8bitcn.com/docs/components/health-bar) for stamina, [card](https://www.8bitcn.com/docs/components/card) for a racer. No `components.json` here at research time; `npx shadcn@latest init` is a separate setup step. Skip it tonight if NES.css covers the screen. |
| [8bitcn victory screen](https://www.8bitcn.com/docs/blocks/gaming/victory-screen), MIT | `npx shadcn@latest add @8bitcn/victory-screen` | A ready-made end screen. For an actual podium with no install, render three NES containers in a bottom-aligned row, ordered silver / gold / bronze, with heights `5rem / 7rem / 4rem` and visible rank numbers. |
| [Magic UI Confetti](https://magicui.design/docs/components/confetti), [MIT](https://github.com/magicuidesign/magicui) | `npx shadcn@latest add @magicui/confetti` | Optional React wrapper. The repo already has [canvas-confetti](https://github.com/catdad/canvas-confetti) (ISC); on podium entry, call `confetti({ particleCount: 36, shapes: ["square"], disableForReducedMotion: true })` once. |
| [RPGUI](https://github.com/RonenNess/RPGUI), zlib | `npm install rpgui@1.0.3` | Framed panels, buttons and progress bars if you want a fantasy inventory screen. Some widgets need its browser-side JS; don't load a second UI framework just for a health bar. |

## Art: direct files and reuse terms

These downloads can be served locally. [CC0](https://creativecommons.org/publicdomain/zero/1.0/) allows edits and redistribution without an attribution requirement. It doesn't grant rights to third-party logos or meme characters.

| Scene | Download | Licence and usage |
| --- | --- | --- |
| Runner | [PNG strip](https://opengameart.org/sites/default/files/cat_run.png) / [artist page](https://opengameart.org/content/pixel-cat-0) | alizard, CC0. The PNG header is 330 x 66: five horizontal frames, not a grid. Use `.45s steps(5, end) infinite` on the background; leave the sprite still in menus if reduced motion is on. |
| Alternate runner | [Cat sprites ZIP](https://opengameart.org/sites/default/files/cat%20sprite.zip) / [artist page](https://opengameart.org/content/cat-sprites) | Shepardskin, CC0. `cat sprite/catrunx2.gif` is already animated. Use it as an ordinary image if there's no time to wire a sheet. |
| Double-decker | [Bus PNG](https://opengameart.org/sites/default/files/double%20decker_0.png) / [artist page](https://opengameart.org/content/double-decker) | LetargicDev, CC0. For a whole stop with a red bus, [Chasersgaming's CC0 station PNG](https://opengameart.org/sites/default/files/bus_depo_0.png) has the [licence here](https://opengameart.org/content/sprite-city-series-1-bus-station). |
| Westminster | [Big Ben pixel PNG](https://otomusu.com/images/tr_bigben.png) / [artist page](https://otomusu.com/en/pixel-art/landmarks-travel/tr_bigben/) | [Otomusu terms](https://otomusu.com/en/license/): free in games, edits OK, credit optional; no standalone redistribution. AI-assisted. For a CC0 alternative use the [Big Ben SVG](https://upload.wikimedia.org/wikipedia/commons/a/ae/World_landmarks_icons_-_Big_Ben.svg) by [PublicDomainVectors.org](https://commons.wikimedia.org/wiki/File:World_landmarks_icons_-_Big_Ben.svg); rasterize at 24 px wide and display at 48 px. |
| Tube checkpoint | [Train carriage PNG](https://opengameart.org/sites/default/files/spr_train_0_0.png) / [artist page](https://opengameart.org/content/2d-traintramcarriege) | Chasersgaming, CC0. Generic train, not official Tube artwork. Add a plain `WATERLOO` station board to identify the checkpoint without copying the roundel. |
| Spare traffic | [Kenney vehicle ZIP](https://opengameart.org/sites/default/files/pixelCarPack_kenney.zip) / [pack and licence](https://opengameart.org/content/pixel-vehicle-pack) | Kenney, CC0. Individual PNGs and a tilesheet; take one vehicle, not the entire pack, into the game. |

[London Calling! on itch.io](https://cmhassets.itch.io/london-calling) has all three exact landmarks: two Big Bens, two buses and an Underground sign. Its 17 MB ZIP is pay-what-you-want behind **Download Now**. The listing gives no redistribution licence or stable public file URL. Use the cleared alternatives above rather than shipping the pack on the strength of the word "free."

## Four sounds

Download once and serve from the game, not from the artist's CDN during the demo. Keep a mute button. On the podium, let the cheer finish before the roast starts.

| Cue | Audio file | Licence / credit |
| --- | --- | --- |
| Select cat | [Synth meow MP3](https://opengameart.org/sites/default/files/meowing_cat.mp3) | [Traceletz](https://opengameart.org/content/meowing-cat-made-in-labchirp), CC0. Made in LabChirp; the download is about 9 KB. |
| Finish line | [Crowd cheer and claps, MP3 preview](https://cdn.freesound.org/previews/99/99634_1163166-hq.mp3) | 3.7 seconds. Credit: ["small crowd cheering and clapping.wav" by Tomlija](https://freesound.org/people/Tomlija/sounds/99634/), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Note any edits in credits. |
| Starting horn | [Airhorn-short, MP3 preview](https://cdn.freesound.org/previews/68/68999_533680-hq.mp3) | [guitarguy1985](https://freesound.org/people/guitarguy1985/sounds/68999/), CC0. Play just the first blast at low volume; the recording includes its echo. |
| False start | [Spring boing FLAC](https://opengameart.org/sites/default/files/boing.flac) | [Aeva](https://opengameart.org/content/boing), CC0. For a small phone-friendly copy: `ffmpeg -i boing.flac -t 1.5 -ac 1 -b:a 80k boing.mp3`. |

## Five phone tricks

Browser-side JavaScript sketches for the race owner. Function names such as `startCountdown` and `scoreStride` stand for game callbacks. The thresholds are starting values, not measurements from tonight's phones.

1. **Ask on Ready, not on mount.** [Motion permission](https://developer.mozilla.org/en-US/docs/Web/API/DeviceMotionEvent/requestPermission_static) needs a user gesture on browsers that prompt. Start audio unlock in that same handler, before the first `await`. If the motion prompt fails, the round can still start.

   ```js
   async function onReadyTap() {
     const motion = window.DeviceMotionEvent;
     const request = motion?.requestPermission;
     try {
       const answer = request ? request.call(motion) : Promise.resolve("granted");
       void audioContext.resume().catch(() => {});
       if (motion && await answer === "granted") attachMotion();
     } catch { /* Motion blocked; keep the tap control. */ }
     startCountdown();
   }
   ```

2. **Calibrate during the countdown.** [Scream Race](https://github.com/ZeroEnd1/ScreamRace) takes a per-phone baseline. Ask players to hold still for the first half-second. The [gravity-inclusive magnitude](https://developer.mozilla.org/en-US/docs/Web/API/DeviceMotionEvent/accelerationIncludingGravity) barely changes when a stationary phone rotates. Count threshold crossings rather than raw sensor events.

   ```js
   // Reset these for each race; pass counting=true only during SHAKE.
   let rest = 0, samples = 0, armed = true, last = -Infinity;
   function sample(e, calibrating, counting) {
     const a = e.accelerationIncludingGravity;
     if (!a || ![a.x, a.y, a.z].every(Number.isFinite)) return;
     const mag = Math.hypot(a.x, a.y, a.z);
     if (calibrating) { rest += (mag - rest) / ++samples; return; }
     if (!counting || !samples) return;
     const delta = Math.abs(mag - rest), now = performance.now();
     if (delta < 2) armed = true;
     if (armed && delta > 5 && now - last >= 160) {
       armed = false; last = now; scoreStride();
     }
   }
   ```

3. **Make LOOK feel different from SHAKE.** Give each accepted stride a 12 ms tick, then signal LOOK with a double beat: `navigator.vibrate?.([35, 45, 70])`. [Vibration support varies](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate), especially on iPhone. Pair the pattern with a large `LOOK!` label or short sound; never require players to feel it.

4. **Show the lead change without strobing the room.** On entering LOOK, update the rank text even with animation off. If the player moved up, pulse just their rank badge once: `if (!matchMedia("(prefers-reduced-motion: reduce)").matches) badge.animate([{ opacity: 0.65 }, { opacity: 1 }], { duration: 220 });`. Never flash the full screen on every shake. [Reduced-motion preference](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion).

5. **Keep the screen awake through the result.** Request a [screen wake lock](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API) at race start and when the document becomes visible again. Ignore rejection (battery saver is allowed to say no). Release it when the result screen closes.

   ```js
   let lock, racing = true;
   async function keepAwake() {
     if (!racing || document.hidden || (lock && !lock.released) ||
         !("wakeLock" in navigator)) return;
     try {
       const next = await navigator.wakeLock.request("screen");
       if (racing && !document.hidden) lock = next;
       else await next.release();
     } catch { /* The race still works. */ }
   }
   void keepAwake();
   document.addEventListener("visibilitychange", keepAwake);
   function leaveRace() {
     racing = false;
     document.removeEventListener("visibilitychange", keepAwake);
     void lock?.release();
   }
   ```

## What to tell the judges

[Multiplayer Horse Racing Game](https://github.com/IberaSoft/horse-racing) had players shake phones as jockeys at a 2017 hackathon; spectators could place bets. [Scream Race](https://github.com/ZeroEnd1/ScreamRace) has QR joining, motion calibration and a live TV track. [Frosted Derby](https://otyc.itch.io/neko-kokumotsu-frosted-derby) has racing cats; drawing mouse loops gives them a boost.

Show what changes when there's no TV. Hand a judge a phone: shake for five seconds, stop on the double beat, then watch their cat pass a London landmark on that same screen. The three-second **LOOK** window solves a problem they can feel on the first lap: nobody can read the standings while shaking the display. If the photo and commentary flows are live, use the judge's own cat and save the London roast for LOOK.
