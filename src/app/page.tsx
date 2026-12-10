import LondonSkyline, { Stars } from "@/components/LondonSkyline";
import { Leaderboard, ShareQR } from "@/components/HomeWidgets";
import OnlineCount from "@/components/OnlineCount";
import { CatParade, PopIn, ShimmerTitle } from "@/components/fx";
import { GameButton, Panel } from "@/components/ui";
import { CATS } from "@/lib/cats";

export default function Home() {
  return (
    <main className="night-sky relative flex flex-col flex-1 w-full max-w-md mx-auto overflow-x-hidden home">
      <Stars />
      <section className="relative z-10 px-4 pt-6 flex flex-col items-center gap-3 text-center home-hero">
        <OnlineCount />
        <PopIn>
          <h1 className="home-title mt-2">
            <ShimmerTitle>FURRARI</ShimmerTitle>
            <br />
            <span className="pixel-title home-sub text-white">CAT DERBY</span>
          </h1>
        </PopIn>
        <p className="text-[9px] leading-5 text-[#ffd200] blink home-tag">SHAKE YOUR PHONE. RACE ACROSS LONDON.</p>
      </section>

      <div className="relative z-10 h-44 mt-2 home-art">
        <div className="skyline-far" aria-hidden />
        <LondonSkyline className="absolute inset-0 h-full" />
        <CatParade cats={CATS} size={42} className="absolute bottom-2 left-0" />
      </div>
      <div className="road relative z-10 home-road" aria-hidden />

      <section className="relative z-10 px-4 pt-7 pb-6 flex flex-col gap-5 bg-[#0b0d2a] home-cta">
        <GameButton href="/arcade" color="red" size="lg" wiggle>
          ▶ PLAY SOLO
        </GameButton>
        <GameButton href="/setup" color="blue" size="lg">
          CLASSIC MODE
        </GameButton>
        <GameButton href="/room" color="blue" size="lg">
          MULTIPLAYER ROOM
        </GameButton>
        <GameButton href="/character" color="gold" size="lg">
          MAKE YOUR CAT
        </GameButton>
      </section>

      <section className="relative z-10 px-4 pb-6 flex flex-col gap-5 bg-[#0b0d2a] home-panels">
        <Panel title="TOP CATS OF LONDON" className="mt-4">
          <Leaderboard />
        </Panel>

        <Panel title="BRING A FRIEND" tone="blue" className="mt-2">
          <ShareQR />
        </Panel>

        <p className="text-center text-[8px] leading-4 text-white/40 pb-4">
          MIND THE GAP. PLEASE DO NOT THROW YOUR PHONE.
          <br />
          INSERT CAT TO CONTINUE
        </p>
      </section>
    </main>
  );
}
