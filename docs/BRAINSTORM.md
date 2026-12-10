# Furrari Cat Derby: brainstorm

Written 19:25 UK on build night, with about 50 minutes left. Build minutes assume the solo bot race, the Mistral roast Edge Function and the leaderboard table already exist. Wow is 1 (shrug) to 5 (people show their neighbour).

## 15 ideas

| # | Idea | What happens | Wow | Build min | Supabase feature |
|---|------|--------------|-----|-----------|------------------|
| 1 | Stat roasts | The commentator gets real numbers from Postgres before it writes a line: "You are the 41st cat to lose to Grumpy tonight", "third loss in a row, Dave". Works on a voter's first race because it uses tonight's totals, and gets personal once you have history. | 4 | 12 | Postgres (counts via RPC) + Edge Functions |
| 2 | The Daily Meow | The result screen is a pixel tabloid front page. Mistral writes the headline from the race result ("MAXWELL SPINS PAST BIG BEN, GRUMPY UNIMPRESSED") and your cat is the cover photo. Built to be screenshotted. | 4 | 15 | Edge Functions, Postgres (saved headlines) |
| 3 | Rail replacement bus | One random round per race is a TUBE STRIKE. Every cat boards a red bus, shakes count for half, and the commentator apologises for the inconvenience. | 4 | 10 | Realtime Broadcast (host puts the strike round in the start event); solo runs on the phone |
| 4 | Meow Mob | One admin button broadcasts on a global channel and every phone that has the site open meows and flashes at the same moment. Made for the stage demo if we reach the top 3. | 5 | 15 | Realtime Broadcast (global channel) |
| 5 | Ghost of the champion | Solo mode adds a fourth lane: the ghost of the current record holder, replayed from their saved per-round shake counts. Solo play becomes a race against a real person. | 5 | 20 | Postgres (jsonb trace on the result row) |
| 6 | Mind the gap | Shaking during LOOK costs you. The Tube doors close, the announcer says "mind the gap", and any cat still moving drops back a step. Red light, green light with a Tube voice. | 4 | 15 | Realtime Broadcast (penalty event) |
| 7 | Borough wars | Pick your borough when you sign in. A second leaderboard ranks Hackney against Camden against Croydon by total wins. | 4 | 20 | Postgres (view + group by), Auth |
| 8 | Live record ticker | When someone sets a new top speed, a banner slides onto every open homepage: "Biscuit just hit 9.2 shakes a second". | 3 | 15 | Realtime Postgres Changes |
| 9 | Supabase bot cats | Rename the bots: Postgres Paws, Edge Fur-nction, RLS (Really Lazy Sprinter), Realtime Whiskers. The roasts pick up the names for free. | 3 | 5 | None directly; it is a wink at the judges |
| 10 | Cucumber heckling | Finished or waiting players throw things at the racers. Fish gives a small boost, a cucumber makes the cat jump and lose a step. | 4 | 15 | Realtime Broadcast |
| 11 | Cat passport | Pixtral already names your cat. Add stats (speed, sass, nap resistance) and a one-line backstory, and render it as a pixel passport you can share by link. | 4 | 20 | Storage (public image), Edge Functions, Postgres |
| 12 | Congestion charge | Whoever leads entering the last round pays the charge: their shakes count 15% less for that round. It keeps the finish close and the commentator names the victim. | 3 | 10 | Realtime Broadcast (multiplayer), none in solo |
| 13 | Meow for turbo | Meow or shout into the mic during SHAKE for a short boost, measured by mic volume. Loud, silly, good in a hall. | 4 | 15 | Realtime Broadcast (other phones hear a meow) |
| 14 | Your cat's London twin | Embed the Pixtral description of each uploaded cat and show "your cat's twin is Biscuit from the 19:52 race" next to their photo. | 5 | 25 | Postgres with pgvector, Storage, Edge Functions |
| 15 | Polite queue bonus | Finishing exactly second earns a "very British" badge and its own leaderboard column. The commentator says "sorry" every time you overtake. | 3 | 10 | Postgres (extra column), Edge Functions |

## Top 3 to build next

Ranked by wow per minute, by whether a voter playing alone sees it inside a 20 second race, and by how little it can break the core loop. Each one fits in 20 minutes.

1. **Stat roasts (12 min).** The Edge Function runs one count query and adds two numbers to the prompt it already sends Mistral. Every voter hears it, and it is the clearest "this is a real database" moment in the game. If the query fails, the function sends the prompt it sends today.
2. **The Daily Meow (15 min).** One more Mistral call at the finish and a styled result card. It gives people something to screenshot and share, which is how votes travel. Fallback is a list of five pre-written headlines.
3. **Rail replacement bus (10 min).** It lives in the round scheduler and one sprite swap, so it cannot take the backend down. It adds a London joke to every race and makes replays feel different.

If we make the top 3 and present on stage, build **Meow Mob** (idea 4) before the demo. It is the only idea here that works on the whole room at once.

## Parked on purpose

Ideas 5 and 14 have the highest wow but touch the race engine or need pgvector set up, so they are after-the-deadline work. Idea 6 needs clean motion data; a phone in a shaking hand may never look still, so test it on real devices before it ships.
