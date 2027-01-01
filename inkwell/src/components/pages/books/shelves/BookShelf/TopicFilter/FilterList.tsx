import { cn } from "cn";
import { X } from "lucide-react";
import type { ReactNode } from "react";

// A toggle button, so it's reachable by keyboard and announced as pressed.
export const FilterChip = ({
  children,
  selected = false,
  onToggle,
}: Readonly<{ children: ReactNode; selected?: boolean; onToggle: () => void }>) => {
  return (
    <li>
      <button
        type='button'
        aria-pressed={selected}
        onClick={onToggle}
        className={cn(
          "rounded-sm border border-chip-border px-2 py-1 text-xs flex items-center gap-1 cursor-pointer focus-ring",
          selected && "border-chip-selected bg-chip-selected/15",
        )}
      >
        {children} {selected && <X aria-hidden='true' size={12} />}
      </button>
    </li>
  );
};

// A section of the filter popup: its name beside its chips, or above them on phones.
export const FilterSection = ({ name, children }: Readonly<{ name: string; children: ReactNode }>) => (
  <div className='flex flex-col gap-2 p-2 sm:flex-row'>
    <p className='text-xs font-medium text-muted-foreground sm:w-14 sm:shrink-0 sm:pt-1'>{name}</p>
    {children}
  </div>
);

export const FilterList = ({ children, label }: Readonly<{ children: ReactNode; label: string }>) => {
  return (
    <ul aria-label={label} className='flex gap-1 flex-wrap'>
      {children}
    </ul>
  );
};
