export type JokeEvent =
  | "start"
  | "shake_fast"
  | "shake_slow"
  | "overtake"
  | "leading"
  | "last_place"
  | "look_caught"
  | "round"
  | "finish_win"
  | "finish_lose"
  | "idle";

export type JokeContext = { name?: string; leader?: string; last?: string; round?: number };

export const JOKES: Record<JokeEvent, string[]> = {
  start: [
    "And they're off! Faster than a Londoner spotting a free seat on the Central line.",
    "Go! Shake like your Oyster card just bounced at the barrier and forty people are tutting.",
    "The race has started. Unlike the Northern line, which is still 'experiencing minor delays'.",
    "Phones out! This is the only time Londoners make eye contact with strangers.",
    "They're off! Every cat here has the zoomies, and it's not even 3am.",
    "Shake it! Remember, if it fits, it sits. If it shakes, it wins.",
    "Ready, steady, go! Somewhere, Keyboard Cat is playing us in.",
    "And go! These cats haven't moved this fast since someone opened a tin of tuna.",
    "We're live! Grumpy Cat has already rated this race one star.",
    "Off they go! First one to the finish gets a Greggs sausage roll. Still warm. Probably.",
    "Start your engines! Or in this case, your deeply confused phones.",
    "Lights out! The cats are running like they heard a cucumber behind them.",
    "And they're away! More drama than the queue outside Primark on Boxing Day.",
  ],
  shake_fast: [
    "{name} is shaking so hard their phone just asked for a union rep.",
    "Steady on, {name}! That's not a phone, it's a cocktail shaker with Wi-Fi.",
    "{name}'s cat is spinning like Maxwell. Somebody cue the music.",
    "Blimey, {name}! You've generated enough energy to power the Elizabeth line.",
    "{name} is going like the clappers. The clappers have filed a complaint.",
    "Easy, {name}! You'll shake the cheezburger right out of that cat.",
    "{name}'s wrist has more stamina than a TfL strike.",
    "Calm down, {name}! It's a cat race, not a Year 6 disco.",
    "{name} is vibrating like a Boris bike over cobblestones.",
    "That's the fastest anyone's moved in London since Pret announced free coffee.",
    "{name} is shaking like a chihuahua at a fireworks display. Respect.",
    "Whoa, {name}! Bongo Cat just asked you for drumming lessons.",
    "{name}'s cat has full 3am zoomies energy. The neighbours downstairs are not pleased.",
    "Easy, tiger! {name}'s going at it like the last Tube home is leaving.",
  ],
  shake_slow: [
    "{name}, that's not shaking, that's gently rocking a baby to sleep.",
    "{name}'s cat has the urgency of a Northern line train at Kennington.",
    "Faster, {name}! Your cat's seen more action in a Pret queue.",
    "{name} is shaking like they're scared of waking the phone up.",
    "If {name} went any slower, they'd be a TfL improvement project.",
    "{name}'s cat isn't racing. It found a box. If it fits, it sits.",
    "Come on, {name}! Even Longcat finished his stretch quicker than this.",
    "{name}, I've seen firmer handshakes from a soggy Greggs pasty.",
    "{name} is moving at the speed of a London rental deposit being returned.",
    "Is {name} shaking or just politely holding the phone in a queue?",
    "{name}'s cat just put its out-of-office on.",
    "{name}, that's Zone 9 energy. Zone 9 doesn't even exist.",
    "My nan shakes the gravy granules harder than that, {name}.",
    "{name}'s cat is loading slower than the Wi-Fi on a Southern train.",
  ],
  overtake: [
    "{name} slips past {last} like a commuter who's spotted a gap on the escalator.",
    "Ooh, {name} squeezes through! Mind the gap, everyone else.",
    "{name} overtakes! Smoother than a fresh flat white from Pret.",
    "{name} just pushed past like it's Oxford Circus at five past six.",
    "What a move by {name}! Cut the queue like they're not even British.",
    "{name} goes up the inside! Cheeky. Very cheeky. I'd queue-jump that too.",
    "{name} overtakes! That's the most aggressive thing to happen at a bus stop all year.",
    "{name} nips past! Like a cat knocking your mug off the table: no warning, no regret.",
    "{name} has found another gear. Nobody knew there was another gear.",
    "{name} breezes by! Faster than a Deliveroo rider on a pavement.",
    "{name} goes past {last} so quick, {last} needs to top up their Oyster.",
    "Huh? Even Huh Cat didn't see {name} coming.",
    "{name} slides through like it's the last seat on the Overground.",
  ],
  leading: [
    "{leader} is out in front, looking smug as Grumpy Cat on a Monday. Wait, that's his normal face.",
    "{leader} leads! Faster than rent goes up in Hackney.",
    "{leader} is on top and enjoying every inch of it.",
    "{leader} is first! Somebody get that cat a cheezburger. It can haz.",
    "{leader} leads like the one person who actually walks on the left on the escalator.",
    "{leader}'s in front, spinning like Maxwell. Everyone else is just a cat.",
    "Look at {leader} go, out in front like a Boris bike nobody docked properly.",
    "{leader} is first! The rest are queueing politely behind, as is tradition.",
    "{leader} is so far ahead they've already reached the Greggs at the finish.",
    "{leader} leads, with the energy of Nyan Cat on a sugar rush.",
    "{leader} is winning. The others are just there to make up numbers, like Croydon.",
    "First place, {leader}! Don't peak too early now.",
  ],
  last_place: [
    "{last} is so far behind, they're technically in Zone 6.",
    "{last} is dead last. Even the rail replacement bus is overtaking.",
    "{last}'s cat has stopped to knock something off a table.",
    "{last} is at the back. It's not the size of the cat, it's how you shake it.",
    "{last} is last. Their cat saw a cardboard box and made a lifestyle choice.",
    "{last} is moving like the Northern line: technically operating, emotionally absent.",
    "{last}'s cat is lying on the track like it's a warm laptop keyboard.",
    "Last place, {last}. Pop Cat opened its mouth to comment, then thought better of it.",
    "{last} is bringing up the rear. Again. It's becoming a personality.",
    "{last}'s cat is so slow, it got a parking ticket.",
    "{last} is at the back like the person who forgot their Oyster and is digging through their bag.",
    "{last}, have you tried using both hands? Or, perhaps, any hands?",
    "{last}'s cat stopped for a Meal Deal. Classic London behaviour.",
  ],
  look_caught: [
    "Freeze! Hands where I can see them, {name}.",
    "Caught you, {name}! Moving like a cat who definitely didn't break that vase.",
    "Stop! {name} has been caught like a cat mid-knock with the mug still wobbling.",
    "Freeze! Stand still like a Londoner pretending not to see someone they know.",
    "Busted, {name}! That's the woman yelling at a cat, and the cat is you.",
    "Stop! Nobody move. Act natural, like a commuter avoiding eye contact.",
    "{name} moved! The ticket inspector has seen everything.",
    "Freeze, {name}! Stiff as a Buckingham Palace guard, please.",
    "Huh? {name} moved during the freeze. Huh Cat is disappointed.",
    "Caught! {name} got flagged faster than a dodgy Oyster top-up.",
    "Statues! {name}, you're about as still as a cat at 3am.",
    "Freeze! This isn't the Central line, {name}, we don't do sudden lurches.",
  ],
  round: [
    "Round {round}! Firm grip, loose wrists, zero shame.",
    "Round {round}! The cats are refreshed, hydrated, and slightly judgemental.",
    "Here comes round {round}! Like a Wetherspoons menu, the options haven't changed.",
    "Round {round}! If you're tired, imagine how the Northern line feels.",
    "Round {round}! Shake it like you're trying to get the last Pringle out.",
    "Round {round}! Smudge the cat has seen the replays and remains unimpressed.",
    "On to round {round}! It's raining in London, so nothing new there.",
    "Round {round}! The cats have had their Dreamies. Let's go.",
    "Round {round}! Remember: a cat always lands on its feet. Your dignity doesn't.",
    "Round {round}! Fresh start, same delays. Proper TfL experience.",
    "Round {round}! Bongo Cat is warming up the drums.",
  ],
  finish_win: [
    "{name} wins! Somebody alert the BBC, and also their mum.",
    "{name} is champion! The cat has officially been upgraded to a cheezburger.",
    "Victory for {name}! That wrist deserves a rest and a proper cuppa.",
    "{name} wins! Faster than the Elizabeth line, and it actually turned up.",
    "{name} takes the crown! Maxwell is spinning in celebration.",
    "{name} is the winner! Greggs sausage rolls are on you, mate.",
    "{name} wins! Even Grumpy Cat cracked half a smile. Almost.",
    "Champion! {name} shook it harder than anyone in London, and that's saying something.",
    "{name} wins it! Nyan Cat is leaving a rainbow trail in your honour.",
    "{name} wins! Somebody get that wrist an ice pack and a sponsorship deal.",
    "{name} victorious! You can finally afford a one-bed in Zone 4. Just kidding.",
  ],
  finish_lose: [
    "It's over, {name}. Lots of enthusiasm, very little stamina.",
    "Unlucky, {name}. Your cat's already back in its box, sulking.",
    "{name} loses! More delays than the Northern line, and less to show for it.",
    "Not your day, {name}. Have you tried turning your cat off and on again?",
    "Beaten, {name}! Back to the Pret queue with you.",
    "{name}, your cat finished like a cancelled Southeastern train.",
    "Better luck next time, {name}. Keyboard Cat is playing you off.",
    "{name} lost. On the bright side, it's raining anyway.",
    "Tough one, {name}. Your cat says it wasn't trying. Classic cat.",
    "{name} lost to {leader}. Grumpy Cat says: good.",
    "Commiserations, {name}. Your cat sat in the box. It fit. It sat.",
  ],
  idle: [
    "Hello? {name}, your cat has gone on a tea break.",
    "{name}, are you shaking or just thinking about it?",
    "{name}'s cat is staring at a wall. Classic cat behaviour, honestly.",
    "Earth to {name}! Your cat is lying in a sunbeam. In London. Rare sight.",
    "{name} has gone quiet. Probably queueing for something.",
    "{name}'s phone is so still, it thinks it's on a desk at work.",
    "{name}, your cat just knocked your motivation off the table.",
    "Is {name} still there, or did they leave the race like a lad leaving a group chat?",
    "{name}'s cat is buffering like the TfL Go app at Bank.",
    "{name}, your cat's been sitting so long it qualifies for a pension.",
    "Nothing from {name}. Even Longcat is getting impatient, and he's very long.",
    "Oi, {name}! This isn't a Wetherspoons, you can't just sit there all day.",
  ],
};

const STORE = "furrari.jokebag.v1";
const memory: { bags: Partial<Record<JokeEvent, number[]>>; last?: string } = { bags: {} };

function load() {
  try {
    const raw = typeof window !== "undefined" ? window.sessionStorage.getItem(STORE) : null;
    if (raw) Object.assign(memory, JSON.parse(raw));
  } catch {}
}
let loaded = false;

function save() {
  try {
    if (typeof window !== "undefined") window.sessionStorage.setItem(STORE, JSON.stringify(memory));
  } catch {}
}

function shuffled(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function fillJoke(line: string, ctx: JokeContext = {}): string {
  return line
    .replaceAll("{name}", ctx.name || "mate")
    .replaceAll("{leader}", ctx.leader || ctx.name || "the leader")
    .replaceAll("{last}", ctx.last || ctx.name || "the back marker")
    .replaceAll("{round}", String(ctx.round ?? 1));
}

export function pickJokeRaw(event: JokeEvent): string {
  if (!loaded) {
    loaded = true;
    load();
  }
  const all = JOKES[event];
  let bag = (memory.bags[event] ?? []).filter((i) => i < all.length);
  if (!bag.length) {
    bag = shuffled(all.length);
    if (all.length > 1 && all[bag[bag.length - 1]] === memory.last) bag.unshift(bag.pop()!);
  }
  let idx = bag.pop()!;
  if (all[idx] === memory.last && bag.length) {
    const swap = bag.pop()!;
    bag.push(idx);
    idx = swap;
  }
  memory.bags[event] = bag;
  memory.last = all[idx];
  save();
  return all[idx];
}

export function pickJoke(event: JokeEvent, ctx: JokeContext = {}): string {
  return fillJoke(pickJokeRaw(event), ctx);
}
