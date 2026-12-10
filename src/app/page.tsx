import Link from "next/link";
import LondonSkyline, { Stars } from "@/components/LondonSkyline";
import PixelCat from "@/components/PixelCat";
import { Leaderboard, ShareQR } from "@/components/HomeWidgets";
import { CATS } from "@/lib/cats";

export default function Home() {
  return (
    <main className="night-sky relative flex flex-col flex-1 w-full max-w-md mx-auto overflow-x-hidden">
      <Stars />
      <section className="relative z-10 px-4 pt-8 flex flex-col gap-5">
        <p className="text-[10px] text-[#ffd200] tracking-widest">FURRARI CAT DERBY</p>
        <h1 className="pixel-title text-[22px] text-white">
          Shake your phone. Race your cat across London.
        </h1>
        <p className="text-[11px] leading-5 text-white/80">
          Add your cat, shake to run, race 3 bot cats or your friends.
        </p>
      </section>

      <div className="relative z-10 h-40 mt-4">
        <LondonSkyline className="absolute inset-0 h-full" />
        <div className="absolute bottom-3 left-0 right-0 flex justify-around">
          {CATS.slice(0, 4).map((c, i) => (
            <PixelCat key={c.id} cat={c} running size={i % 2 ? 44 : 52} />
          ))}
        </div>
      </div>

      <section className="relative z-10 px-4 py-6 flex flex-col gap-4 bg-[#12122e]">
        <Link href="/setup" className="nes-btn is-error big-btn text-center">
          RACE 3 BOT CATS
        </Link>
        <Link href="/character" className="nes-btn is-warning big-btn text-center">
          CREATE YOUR CAT CHARACTER
        </Link>
        <button type="button" className="nes-btn is-disabled big-btn" disabled>
          MULTIPLAYER (soon)
        </button>

        <div className="nes-container is-dark with-title mt-4">
          <p className="title text-[12px]">TOP 10 CATS</p>
          <Leaderboard />
        </div>

        <div className="nes-container is-dark with-title">
          <p className="title text-[12px]">BRING A FRIEND</p>
          <ShareQR />
        </div>

        <p className="text-center text-[8px] text-white/40 pb-4">
          Mind the gap. Please do not throw your phone.
        </p>
      </section>
    </main>
  );
}
