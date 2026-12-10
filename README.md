# Furrari Cat Derby

**Shake your phone. Race your cat across London.**

A phone-only pixel racing game built in 90 minutes at Supabase Builder Day London (10 December 2026). There is no big screen. Your phone is the controller and the display: pick a cat, shake to run, and try to beat the others past Big Ben while an AI commentator roasts whoever is last.

## How a race works

1. Pick a meme cat (Nyan, Grumpy, Pop Cat, Maxwell or Huh cat) or upload a photo of your own. Mistral Pixtral looks at the photo and turns your cat into a named character.
2. Tap **Enable shaking**. iPhones need that tap before a web page can read the motion sensor, and it unlocks sound too.
3. **SHAKE!** for 5 seconds. You cannot read a screen while shaking, so the phone ticks on every shake and turns green, amber or red to show your position.
4. **LOOK!** for 3 seconds. The cats run across pixel London past Big Ben, a red bus and the Tube, and you see your rank.
5. Three rounds, then the podium. The whole race takes under 30 seconds.

## Features

- **Solo mode:** race 3 bot cats whose difficulty adapts to how fast you shake.
- **Multiplayer rooms:** 3 to 10 players, synced live.
- **Your cat as a racer:** upload a photo and get a named character back.
- **Roast commentator:** Mistral writes London and tech jokes about the race, and ElevenLabs reads them out. "Your cat is moving slower than the Northern line on a Sunday."
- **Leaderboard:** top shake speed and wins, with Google login.
- **Online player count** on the homepage.
- **Tap to run** fallback for phones without a motion sensor or with permission denied.

## Supabase features used

| Feature | What it does here |
|---------|-------------------|
| **Postgres** | Players, rooms, race results and the leaderboard (top speed, wins), protected by row-level security. |
| **Realtime** | Broadcast carries shake counts and race positions inside a room. Presence powers the online count and shows who is in a lobby. |
| **Storage** | Uploaded cat photos. |
| **Edge Functions** | Call Mistral (roast lines, Pixtral cat characters) and ElevenLabs (voice), so the API keys never reach the browser. |
| **Auth** | Google login, which ties leaderboard entries to a player. You can race without signing in. |

## Tech stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS 4 and NES.css for the retro UI
- Supabase: `@supabase/supabase-js` and `@supabase/ssr`
- Mistral (text and Pixtral vision) and ElevenLabs text-to-speech, both called from Edge Functions
- Howler for sound, canvas-confetti for the podium, react-qr-code for the join code
- Browser APIs: DeviceMotion for shakes, Vibration on Android, Screen Wake Lock
- Sprites are animated with CSS `steps()`. There is no game engine.
- Hosted on Vercel

## Run it locally

You need Node.js 22 or newer and a Supabase project.

```bash
git clone https://github.com/Ibad-10/furrari-cat-derby.git
cd furrari-cat-derby
npm install
```

Create `.env.local` in the project root:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
```

Then start the dev server:

```bash
npm run dev
```

Open http://localhost:3000. On a laptop, use the tap-to-run button.

Notes:

- **Shaking needs HTTPS on a phone.** iOS only grants motion permission on a secure origin, so test on a deployed URL (Vercel) or through an HTTPS tunnel. Plain `http://<laptop-ip>:3000` will not get motion events on an iPhone.
- **Backend setup.** The database schema and Edge Functions live in `supabase/`. With the Supabase CLI: `supabase link --project-ref <ref>`, `supabase db push`, `supabase functions deploy`.
- **AI keys.** The Mistral and ElevenLabs keys are Edge Function secrets, set with `supabase secrets set`. The exact variable names are in the function source. Without them the game still runs, using pre-written roast lines and the browser's built-in speech.
- **Google login.** Turn on the Google provider in Supabase Auth and add your site URL to the redirect list.

## Docs

- [`docs/PLAN.md`](docs/PLAN.md): scope, timeline and who built what
- [`docs/BRAINSTORM.md`](docs/BRAINSTORM.md): 15 ideas we did not have time for, ranked

## Credits and licences

Art, sound and fonts come from this list of free assets. Thank you to the people who made them.

Home page song ("meow meow meow", `public/music/meow-sad.mp3`): Music generated with ElevenLabs.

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
