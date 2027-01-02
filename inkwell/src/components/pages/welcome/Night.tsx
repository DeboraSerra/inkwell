import type { NightScene } from "@/types/welcome.type";
import { cn } from "cn";

const percent = (place: Readonly<Record<string, number>>) => Object.fromEntries(Object.entries(place).map(([side, value]) => [side, `${value}%`]));

// Each at its own pace, so they never move together.
const pace = (index: number, seconds: number) => ({ animationDuration: `${seconds + index * 0.7}s`, animationDelay: `${index * -1.3}s` });

// What moves over the library's picture: clouds drifting behind the window's bars, a few
// stars and the candles' flames. With reduced motion they're there, but still,
// as they are once paused (Room.tsx).
export const Night = ({ scene: { shape, sky, stars, candles }, className }: Readonly<{ scene: NightScene; className?: string }>) => (
  <div aria-hidden className={cn("@container pointer-events-none absolute inset-0", className)}>
    <div style={{ ...percent(sky), maskImage: `url(${shape})` }} className='absolute overflow-hidden mask-size-[100%_100%]'>
      {stars.map((star, index) => (
        <div
          key={`${star.left} ${star.top}`}
          style={{ ...percent(star), ...pace(index, 3) }}
          className='absolute aspect-square w-[7%] -translate-1/2 bg-[radial-gradient(circle,#fff_9%,#cfe0ff88_16%,#cfe0ff22_38%,transparent_65%)] motion-safe:animate-twinkle group-data-paused/room:[animation-play-state:paused]'
        />
      ))}
      {/* Two of the same strip, so it starts again unseen. */}
      <div className='absolute inset-y-0 left-0 w-[500%] bg-[url(/assets/library/clouds.webp)] bg-size-[50%_100%] motion-safe:animate-drift group-data-paused/room:[animation-play-state:paused]' />
    </div>
    {candles.map((candle, index) => (
      <div key={candle.left} style={percent(candle)} className='absolute size-0'>
        <div style={pace(index, 2.3)} className='absolute size-[28cqw] -translate-x-1/2 -translate-y-[56%] bg-[radial-gradient(circle,#ffb04a66,#ff8a2a22_35%,transparent_68%)] motion-safe:animate-candle-glow group-data-paused/room:[animation-play-state:paused]' />
        <div
          style={pace(index, 1.9)}
          className='absolute bottom-0 left-0 h-[4.6cqw] w-[2cqw] -ml-[1cqw] origin-bottom rounded-[50%_50%_50%_50%/72%_72%_28%_28%] bg-[radial-gradient(ellipse_at_50%_78%,#fffbe6_18%,#ffd873_48%,#ff9a2e_78%,#ff7a1e00_100%)] motion-safe:animate-flicker group-data-paused/room:[animation-play-state:paused]'
        />
      </div>
    ))}
  </div>
);
