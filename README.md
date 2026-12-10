# Furrari Cat Derby

**Shake your phone. Race meme cats across London.**

[![Play live](https://img.shields.io/badge/play-furrari--cat--derby.vercel.app-ff2d55?style=for-the-badge)](https://furrari-cat-derby.vercel.app)
[![Supabase Builder Day London](https://img.shields.io/badge/Supabase-Builder%20Day%20London-3ecf8e?style=for-the-badge&logo=supabase&logoColor=white)](https://github.com/Ibad-10/furrari-cat-derby)

Your phone is the controller. Pick a meme cat (or upload your own), then shake as hard as you can to send it sprinting along a winding pixel route past Big Ben, red buses and the Tube. There's a catch: Mr Whiskers runs a Squid Game style red light / green light. Shake on green, freeze on red, or get sent back. Grab fish for a boost, dodge cucumbers, chase yarn for combos, and leave a Nyan trail behind you, while a human-voiced commentator roasts whoever is last. Play solo against computer cats or open a room and race your friends live.

## Screenshots

| | Home | Arcade | Room | Character |
|---|---|---|---|---|
| **Phone** | <img src="docs/screenshots/phone-home.png" width="160"> | <img src="docs/screenshots/phone-arcade.png" width="160"> | <img src="docs/screenshots/phone-room.png" width="160"> | <img src="docs/screenshots/phone-character.png" width="160"> |
| **Laptop** | <img src="docs/screenshots/laptop-home.png" width="220"> | <img src="docs/screenshots/laptop-arcade.png" width="220"> | <img src="docs/screenshots/laptop-room.png" width="220"> | <img src="docs/screenshots/laptop-character.png" width="220"> |

## Features

- **Phaser arcade race.** A winding London route with fish boosts, cucumbers to dodge, yarn pickups, combo streaks and a Nyan rainbow trail.
- **Red light / green light.** Mr Whiskers turns around at random. Shaking on red costs you ground.
- **Shake detection.** DeviceMotion with the iOS permission prompt, a keyboard and tap fallback for laptops and denied sensors, and a pre-race shake test so you know it works before the gun.
- **Multiplayer rooms.** Join by code or QR, race live, and see how many people are online, all through Supabase Realtime (broadcast + presence).
- **Computer cats.** Fill a solo race or a half-empty room with bots.
- **Leaderboard.** Wins and top shake speed, stored in Postgres.
- **Bring your own cat.** Upload a photo; Mistral vision writes a persona and the game prints it as a trading card.
- **Commentary.** ElevenLabs voices: 55 pre-recorded jokes plus live Mistral roasts of the actual race.
- **Device-aware guidance.** Phones get shake instructions, laptops get keyboard hints.

## Architecture

```mermaid
flowchart LR
  P[Phone / laptop browser] --> V[Next.js 16 on Vercel]
  V --> DB[(Supabase Postgres<br/>rooms · players · race_results · roast_lines<br/>leaderboard view)]
  V --> ST[Supabase Storage<br/>bucket: cats]
  V <--> RT[Supabase Realtime<br/>broadcast + presence]
  V --> EF1[Edge Function: roast]
  V --> EF2[Edge Function: cat-persona]
  EF1 --> M[Mistral]
  EF2 --> M
  EF1 --> E[ElevenLabs TTS]
  EF1 --> DB
  EF2 --> ST
```

API keys for Mistral and ElevenLabs live only as Edge Function secrets and never reach the browser.

## Tech stack

| Layer | Tools |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| UI | Tailwind CSS 4, nes.css, Motion |
| Game | Phaser 3 |
| Audio and effects | Howler, canvas-confetti |
| Backend | Supabase: Postgres, Realtime, Storage, Edge Functions |
| AI | Mistral (text + vision), ElevenLabs (voice and music) |
| Hosting | Vercel |
| Built with | Several Devin CLI agents (Opus, Fable, Astra) working in parallel, orchestrated by Devin |

## Run it locally

You need Node.js 22+ and a Supabase project.

```bash
git clone https://github.com/Ibad-10/furrari-cat-derby.git
cd furrari-cat-derby
npm install
```

Create `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
```

Set up the backend with the Supabase CLI:

```bash
supabase link --project-ref <your-project-ref>
supabase db push
supabase secrets set MISTRAL_API_KEY=<your-mistral-key> ELEVENLABS_API_KEY=<your-elevenlabs-key>
supabase functions deploy roast
supabase functions deploy cat-persona
```

Then `npm run dev` and open http://localhost:3000. Shaking on a phone needs HTTPS (iOS only grants motion permission on a secure origin), so test motion on the Vercel URL or through an HTTPS tunnel. On a laptop, use the keyboard or tap.

## Project structure

```
src/
  app/          routes: home, setup, character, arcade, race, room
  components/   React UI
  game/         Phaser scenes and race logic
  lib/          Supabase client, shake detection, audio
supabase/
  functions/    roast, cat-persona (Edge Functions)
  migrations/   SQL schema and policies
public/         sprites, cat photos, music, voice lines
docs/           plan, research, brainstorm, screenshots
```

## Docs

- [`docs/PLAN.md`](docs/PLAN.md): scope, timeline and who built what
- [`docs/BRAINSTORM.md`](docs/BRAINSTORM.md): ideas we didn't have time for
- [`docs/RESEARCH.md`](docs/RESEARCH.md), [`docs/CREDITS.md`](docs/CREDITS.md)

## Credits and licences

Art, sound and fonts come from this list of free assets. Thank you to the people who made them.

Music: the "Meow Meow Meow Sad Song" clip (YouTube [owXEtkF4uB8](https://www.youtube.com/watch?v=owXEtkF4uB8)), supplied by the team, plus an original track made with ElevenLabs Music. Voices: ElevenLabs.

| Asset | Author / source | Licence |
|-------|-----------------|---------|
| [pixel cat](https://opengameart.org/content/pixel-cat-0) (5-frame run cycle) | OpenGameArt | CC0 |
| [Pet Cats Pack](https://luizmelo.itch.io/pet-cat-pack) | LuizMelo | CC0 |
| [16px Free Pixel Animation: Cat](https://zeenaz.itch.io/free-pixel-animation-cat-6-loops) | Zeenaz | CC0 |
| [Skyline Background](https://opengameart.org/content/skyline-background) | OpenGameArt | CC0 |
| [City Parallax pixel art](https://opengameart.org/content/city-parallax-pixel-art) | OpenGameArt | CC0 |
| [Pixel City Background](https://opengameart.org/content/pixel-city-background) | OpenGameArt | Public domain |
| [Big Ben silhouette](https://freesvg.org/big-ben-tower-in-london-silhouette-vector-image) | FreeSVG | CC0 |
| [Background Elements Redux](https://kenney.nl/assets/background-elements-redux) | Kenney | CC0 |
| [Interface Sounds](https://kenney.nl/assets/interface-sounds) | Kenney | CC0 |
| [UI Pack](https://kenney.nl/assets/ui-pack) | Kenney | CC0 |
| [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) font | Google Fonts | SIL OFL 1.1 |
| Pixelify Sans, Silkscreen, VT323 fonts | Google Fonts | SIL OFL 1.1 |

Libraries: Next.js, React, Howler, NES.css and react-qr-code are MIT. canvas-confetti is ISC. The Supabase client libraries are MIT.

Nyan Cat, Grumpy Cat, Pop Cat, Maxwell and Huh cat are internet memes that belong to their creators. They appear here as a fan tribute in a non-commercial hackathon project.

Built with Supabase, Mistral and ElevenLabs.

## Credits: real cat photos

The photos in `public/cats/photo-*.jpg` come from Wikimedia Commons and were cropped to 256x256 squares by `scripts/fetch-cat-photos.mjs`.

| Racer | Title | Author | Licence | Source |
|---|---|---|---|---|
| grumpy | Grumpy Cat (14556024763) (cropped).jpg | Gage Skidmore from Peoria, AZ, United States of America | CC BY-SA 2.0 | https://commons.wikimedia.org/wiki/File:Grumpy_Cat_(14556024763)_(cropped).jpg |
| pop | Kitten Meowing (8572400024).jpg | Jennifer C. | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Kitten_Meowing_(8572400024).jpg |
| maxwell | Split face tortoiseshell cat.jpg | Hammersfan | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Split_face_tortoiseshell_cat.jpg |
| huh | "Hidden Cat Surprised" (26346585262).jpg | Lihoman... | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:%22Hidden_Cat_Surprised%22_(26346585262).jpg |
| nyan | Brown tabby cat portrait close up 02.jpg | Catzyofficial | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Brown_tabby_cat_portrait_close_up_02.jpg |
| keyboard | Cat lying on keyboard.jpg | Breawycker | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Cat_lying_on_keyboard.jpg |
| smudge | Close up of a black and white cat's face.jpg | Smirkybec | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Close_up_of_a_black_and_white_cat%27s_face.jpg |
| bongo | Ginger, close up (3332843208).jpg | Gage Skidmore from Peoria, AZ, United States of America | CC BY-SA 2.0 | https://commons.wikimedia.org/wiki/File:Ginger,_close_up_(3332843208).jpg |
