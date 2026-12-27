import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "cn";

// The photo, or the reader's initial when there's none or it doesn't load. On a
// phone the initial is small, unless `large` keeps the photo's place.
export const ProfilePhoto = ({
  initial,
  url,
  large,
}: Readonly<{ initial: string; url: string | null; large: boolean }>) => (
  <Avatar className={cn("size-12 md:size-28", large && "size-18")}>
    {/* Google's photo host can refuse requests that carry a referrer. */}
    {url && <AvatarImage src={url} alt='Your profile' referrerPolicy='no-referrer' />}
    <AvatarFallback className={cn("bg-primary/15 text-xl font-semibold text-primary md:text-4xl", large && "text-2xl")}>
      {initial.toUpperCase()}
    </AvatarFallback>
  </Avatar>
);
