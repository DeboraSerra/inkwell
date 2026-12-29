import { useId } from "react";

// Blades of grass along the ground, drawn once and repeated.
const BLADES = [
  { d: "M3 12q-2-6-3-9", color: 1 },
  { d: "M8 12q1-5 3-8", color: 2 },
  { d: "M13 12q0-6-1-10", color: 3 },
  { d: "M18 12q2-6 1-9", color: 1 },
  { d: "M23 12q-2-4-4-7", color: 2 },
  { d: "M28 12q1-6 3-10", color: 3 },
  { d: "M33 12q-1-5 0-8", color: 1 },
];

export const Grass = ({ className }: Readonly<{ className?: string }>) => {
  const id = useId();
  return (
    <svg aria-hidden className={className}>
      <pattern id={id} width='35' height='13' patternUnits='userSpaceOnUse'>
        {BLADES.map(({ d, color }) => (
          <path
            key={d}
            d={d}
            fill='none'
            strokeWidth='1.7'
            stroke={`var(--grass-${color})`}
          />
        ))}
        <rect y='11.5' width='35' height='1.5' fill='var(--shelf)' />
      </pattern>
      <rect width='100%' height='13' fill={`url(#${id})`} />
    </svg>
  );
};
