import { Button } from "@/components/ui/button";
import { cn } from "cn";
import { X } from "lucide-react";
import Link from "next/link";
import type { MouseEvent } from "react";

// Back to the cover from any page (F16). Its place stays on the cover, or the notebook
// would move up as it closes.
export const CloseNotebook = ({
  path,
  isClosed,
  onOpen,
}: Readonly<{ path: string; isClosed: boolean; onOpen: (event: MouseEvent, path: string) => void }>) => (
  <Button
    variant='ghost'
    size='icon-sm'
    aria-label='Close notebook'
    nativeButton={false}
    render={<Link href={path} scroll={false} />}
    onClick={(event) => onOpen(event, path)}
    className={cn(isClosed && "invisible")}
  >
    <X aria-hidden />
  </Button>
);
