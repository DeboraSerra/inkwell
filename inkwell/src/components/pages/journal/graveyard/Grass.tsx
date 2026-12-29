import { EARTH, GRASS_BLADES, GRASS_HEIGHT, GRASS_WIDTH } from "@/lib/grass-blades";
import { useId } from "react";

// Grass growing from the earth, as wide as `className` makes it.
export const Grass = ({ className }: Readonly<{ className?: string }>) => {
  const id = useId();
  return (
    <svg aria-hidden height={GRASS_HEIGHT} className={className}>
      <pattern id={id} width={GRASS_WIDTH} height={GRASS_HEIGHT} patternUnits='userSpaceOnUse'>
        <path d={EARTH} fill='var(--earth)' />
        {GRASS_BLADES.map(({ color, d }) => (
          <path key={color} d={d} fill={`var(--grass-${color})`} />
        ))}
      </pattern>
      <rect width='100%' height={GRASS_HEIGHT} fill={`url(#${id})`} />
    </svg>
  );
};
