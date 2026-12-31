import { BookDialog } from "@/components/common/BookDialogs";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { removeChallenge } from "@/server/challenges/challenge.controller";
import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

// Takes a challenge off the journal, after asking. `name` is as in "the tropes challenge".
export const RemoveChallenge = ({
  id,
  name,
  leaves = "Its page leaves your journal.",
}: Readonly<{ id: string; name: string; leaves?: string }>) => {
  const [isAsking, setIsAsking] = useState(false);
  const [, startRemoving] = useTransition();
  const remove = () =>
    startRemoving(async () => {
      const { error } = await removeChallenge(id).catch(() => ({ error: "The challenge couldn't be removed. Try again." }));
      toast.add(error ? { description: error, type: "error" } : { description: `The ${name} challenge is off your journal.` });
    });
  return (
    <>
      <Button type='button' size='icon-sm' variant='ghost' aria-label={`Remove the ${name} challenge`} onClick={() => setIsAsking(true)}>
        <Trash2 aria-hidden />
      </Button>
      <BookDialog
        open={isAsking}
        onOpenChange={setIsAsking}
        heading={`Remove the ${name} challenge?`}
        description={`${leaves} Your books stay where they are.`}
        confirmText='Remove'
        btnVariant='destructive'
        onConfirm={remove}
      />
    </>
  );
};
