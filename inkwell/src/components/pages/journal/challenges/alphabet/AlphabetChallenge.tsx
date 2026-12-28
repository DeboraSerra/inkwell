"use client";

import { BookDialog } from "@/components/common/BookDialogs";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import {
  changeChallengeLook,
  removeChallenge,
} from "@/server/challenges/challenge.controller";
import type { Challenge, ChallengeResult } from "@/types/challenges.type";
import { cn } from "cn";
import { Trash2 } from "lucide-react";
import { useId, useOptimistic, useState, useTransition } from "react";
import { AlphabetCard } from "./AlphabetCard";

// The app's switch as it is outside the notebook, such as the wishlist's (asked by
// the user), whose colors the notebook's paper would change. The first is the
// app's see-through gray over its dark background.
const APP_SWITCH = cn(
  "data-unchecked:bg-[color-mix(in_srgb,white_14.4%,var(--color-big-stone-950))] data-checked:bg-anzac-500",
  "*:data-[slot=switch-thumb]:bg-merino-100 *:data-[slot=switch-thumb]:data-checked:bg-big-stone-950",
);

// The alphabet's own page (11g2), with a switch between the covers and the titles
// of its books. Once it's removed the page is gone, and the
// address goes back to picking a challenge.
export const AlphabetChallenge = ({
  challenge,
}: Readonly<{ challenge: Challenge }>) => {
  const [isRemoving, setIsRemoving] = useState(false);
  const [, startRemoving] = useTransition();
  const id = useId();
  const [look, showLook] = useOptimistic(challenge.look);
  const [, startChanging] = useTransition();
  const changeLook = (next: Challenge["look"]) =>
    startChanging(async () => {
      showLook(next);
      const { error }: ChallengeResult = await changeChallengeLook(
        challenge.id,
        next,
      ).catch(() => ({
        error: "The challenge couldn't be changed. Try again.",
      }));
      if (error) toast.add({ description: error, type: "error" });
    });
  const remove = () =>
    startRemoving(async () => {
      const { error } = await removeChallenge(challenge.id).catch(() => ({
        error: "The challenge couldn't be removed. Try again.",
      }));
      toast.add(
        error
          ? { description: error, type: "error" }
          : { description: "The alphabet challenge is off your journal." },
      );
    });

  return (
    <>
      <div className='mb-1 flex items-center justify-center gap-2'>
        {/* Each word picks its own look, so clicking the one shown changes nothing. */}
        <Label
          htmlFor={`${id}-look`}
          onClick={(event) => look === "COVERS" && event.preventDefault()}
          className='text-xl leading-6 font-normal'
        >
          Covers
        </Label>
        <Switch
          id={`${id}-look`}
          aria-labelledby={`${id}-titles`}
          checked={look === "TITLES"}
          onCheckedChange={(isOn) => changeLook(isOn ? "TITLES" : "COVERS")}
          className={APP_SWITCH}
        />
        <Label
          id={`${id}-titles`}
          htmlFor={`${id}-look`}
          onClick={(event) => look === "TITLES" && event.preventDefault()}
          className='text-xl leading-6 font-normal'
        >
          Titles
        </Label>
        <Button
          type='button'
          size='icon-sm'
          variant='ghost'
          aria-label='Remove the alphabet challenge'
          onClick={() => setIsRemoving(true)}
        >
          <Trash2 aria-hidden />
        </Button>
      </div>
      <AlphabetCard challenge={{ ...challenge, look }} />
      <BookDialog
        open={isRemoving}
        onOpenChange={setIsRemoving}
        heading='Remove the alphabet challenge?'
        description='Its page leaves your journal. Your books stay where they are.'
        confirmText='Remove'
        btnVariant='destructive'
        onConfirm={remove}
      />
      <p className='mt-3 text-center'>
        {challenge.filled} of {challenge.squares.length} letters
      </p>
    </>
  );
};
