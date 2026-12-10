# Furrari Cat Derby: plan to 20:18

Building ends at 20:18 UK. This was written at 19:25, so the plan covers the last 53 minutes. Source of truth for the game design is the brief (`CAT_DERBY_BRIEF.pdf`).

Three event rules drive the order of work:

- Voters open the link alone on their own phone. Solo against bots has to work before anything else matters.
- The preview (homepage video, title, description) is frozen when we submit, and resubmitting resets votes to zero. We submit once, as early as the solo race works.
- Too few commits is the usual reason an entry gets flagged. Every agent commits small and often.

## Scope (MoSCoW)

### Must (without these we have no entry)

- Homepage with the headline "Shake your phone. Race your cat across London." and one button: Race 3 bot cats.
- Meme cat picker: Nyan, Grumpy, Pop Cat, Maxwell, Huh cat. Nickname field, no signup needed to play.
- "Enable shaking" button (iOS needs a tap for motion permission, and the same tap unlocks audio). Tap-to-run fallback when motion is missing or denied.
- Race loop: countdown, then SHAKE! 5 s and LOOK! 3 s, three times. Three bot cats. Pixel London track with Big Ben, a red bus and the Tube.
- Podium with rank and a rematch button.
- Live on Vercel over HTTPS, public repo, Supabase project connected.
- One Supabase feature working end to end: race results written to Postgres.

### Should (this is what earns votes)

- Google login (Supabase Auth) and the leaderboard: top speed and wins.
- Roast commentator: Mistral line from an Edge Function, shown as a caption, voiced by ElevenLabs. Fallback is browser `speechSynthesis` with pre-written lines.
- Photo upload to Storage, then Pixtral turns the photo into a named character. Meme cats stay available if upload fails.
- Adaptive bot difficulty, so a first-time player can win and a good one still has to work.
- Feedback while shaking: tick per shake, green/amber/red full-screen colour, Android buzz.
- Online player count (Realtime Presence).

### Could (only once Must and Should work on a real phone)

- Multiplayer rooms through Supabase Realtime, 3 to 10 players, host broadcasts positions at each LOOK.
- Last-place alarm and emoji storm.
- QR code on the homepage for laptop-to-phone handoff.
- The top 3 from `BRAINSTORM.md`: stat roasts, The Daily Meow, rail replacement bus.

### Won't (tonight)

- Spectator page `/room/[code]/watch` and admin mode.
- Background removal on cat photos. The circular crop is enough.
- Phaser or any game engine. CSS `steps()` sprites only.
- Host migration when the host leaves a room.
- pgvector cat twins, ghost races, borough wars.

## Timeline

| Clock (UK) | Work | Exit check |
|------------|------|------------|
| 19:25-19:40 | Finish the solo loop: homepage, cat picker, shake and tap input, SHAKE/LOOK rounds, bots, podium. Deploy to Vercel. | A full bot race plays on one iPhone and one Android from the Vercel link. |
| 19:40 | Submit. Check the homepage first because the preview is frozen from here. | Entry is live with the headline visible. |
| 19:40-19:55 | Leaderboard and Google login. Roast Edge Function with captions and voice. Photo upload and Pixtral. | A race result shows on the leaderboard. A roast is heard or read during a race. |
| 19:55-20:08 | Multiplayer rooms and online count. In parallel: sound, colour feedback, adaptive bots. | Three phones finish a race in one room. If that fails by 20:05, hide the room buttons and ship solo only. |
| 20:08-20:14 | Bug fixes from phone testing. Top 3 brainstorm ideas only if everything above is green. | No red errors in a full solo race on both phone types. |
| 20:14-20:18 | Code freeze. Final commit and push. Check the live URL, the public repo and the Supabase connection. | All three load in a private browser window. |

Nothing new starts after 20:08. A half-merged feature at 20:17 is worse than a missing one.

## Agent split

Each agent owns its own files so two agents never edit the same file. Shared types go in one file that the game core agent owns; other agents ask for changes there.

| Agent | Owns | Delivers |
|-------|------|----------|
| Game core | Race screen, shake and tap input, round scheduler, bots, podium | The solo loop, then adaptive bots and shake feedback |
| Backend | `supabase/` schema and RLS, auth, leaderboard page | Results table, Google login, leaderboard, Storage bucket |
| AI | Edge Functions for Mistral roasts, Pixtral cat naming and ElevenLabs voice, plus the client hooks that call them | Roast lines with captions and audio, named cat from a photo, fallbacks |
| Multiplayer | Room pages, Realtime channel code, presence | Online count first (small, visible), then rooms |
| Docs (this agent) | `docs/`, `README.md` | Brainstorm, plan, README. Never touches `src/`, `package.json` or `supabase/` |

Rules for all agents:

- `git pull --rebase` before every push. Commit after each working step.
- API keys live in Edge Function secrets only. Nothing secret under `NEXT_PUBLIC_`.
- Every network feature has a fallback that keeps the race playable: pre-written roasts, meme cats, tap to run.

## Risks to watch

| Risk | What we do |
|------|------------|
| Rooms need 3 players, and a voter alone or in a pair cannot find 2 more | Solo stays the main button. Consider filling empty room seats with bots so a room can start with 1 or 2 humans. |
| iOS blocks motion or audio without a tap | One "Enable shaking" button requests motion and starts audio. |
| ElevenLabs is slow or runs out of credits | Lines stay under 15 words, the next line is fetched during LOOK, and `speechSynthesis` covers failures. |
| Realtime free plan limit of 100 messages a second | Phones send batched shake counts at most 4 times a second, only during SHAKE. |
| Google login redirect fails on the Vercel domain | Add the Vercel URL to the Supabase Auth redirect list before testing. Play never requires login. |
| Venue wifi drops | Solo mode runs fully on the phone. Results are written after the podium and the race does not wait for them. |
| Submitting late to polish the homepage | Submit at the first working bot race. Votes started early beat a prettier preview. |
