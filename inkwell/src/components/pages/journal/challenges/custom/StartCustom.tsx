import { BookDialog } from "@/components/common/BookDialogs";
import { TextField } from "@/components/common/FormFields/TextField";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import type { ChallengeFormat } from "@/generated/prisma/enums";
import { challengePage } from "@/lib/challenge-kinds";
import { journalPath } from "@/lib/journal-pages";
import { startCustom } from "@/server/challenges/challenge.controller";
import { customPrompts, nameProblem, onOneLine, promptsProblem } from "@/server/challenges/custom.rules";
import type { StartCustomResult } from "@/types/challenges.type";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, type SubmitEvent, useId, useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import { FormatField } from "./FormatField";
import { PromptsField } from "./PromptsField";

// Writes a challenge (F26) in two steps, asked by the user: its name and format, then as
// many prompts as the format takes. `children` is the line that opens it.
export const StartCustom = ({ year, className, children }: Readonly<{ year: number; className: string; children: ReactNode }>) => {
  const id = useId();
  const router = useRouter();
  const nameField = useRef<HTMLInputElement>(null);
  const promptsField = useRef<HTMLTextAreaElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isWriting, setIsWriting] = useState(false);
  const [name, setName] = useState("");
  const [format, setFormat] = useState<ChallengeFormat>("CHECKLIST");
  const [prompts, setPrompts] = useState("");
  const [problem, setProblem] = useState<StartCustomResult>({});
  const [isStarting, startStarting] = useTransition();

  // What was typed stays when going back, or closing by mistake.
  const open = (next: boolean) => {
    setIsOpen(next);
    setIsWriting(false);
    setProblem({});
  };
  const goTo = (step: "name" | "prompts", refused: StartCustomResult = {}) => {
    flushSync(() => {
      setIsWriting(step === "prompts");
      setProblem(refused);
    });
    (step === "name" ? nameField : promptsField).current?.focus();
  };
  const start = () => {
    const error = promptsProblem(customPrompts(prompts), format);
    if (error) return goTo("prompts", { error, field: "prompts" });
    startStarting(async () => {
      const result: StartCustomResult = await startCustom(year, { name, format, prompts }).catch(() => ({ error: "The challenge couldn't be started. Try again." }));
      if (result.error) return goTo(result.field ?? "prompts", result);
      open(false);
      if (result.place) router.push(journalPath(year, "challenges", challengePage(result.place)), { scroll: false });
    });
  };
  // Not a form action: React resets those, which would lose what was typed when
  // the server rejects it.
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isStarting) return;
    if (isWriting) return start();
    const error = nameProblem(onOneLine(name));
    goTo(error ? "name" : "prompts", error ? { error, field: "name" } : {});
  };

  return (
    <>
      <button type='button' aria-haspopup='dialog' onClick={() => open(true)} className={className}>
        {children}
      </button>
      <BookDialog
        open={isOpen}
        onOpenChange={open}
        heading='Write a challenge'
        description={
          isWriting
            ? "Step 2 of 2: you choose a finished book for each prompt. Once started, the prompts stay the same."
            : "Step 1 of 2: its name and format. Once started, they stay the same."
        }
        confirmText={isWriting ? "Start" : "Next"}
        formId={`${id}-form`}
        btnDisabled={isStarting}
      >
        <form id={`${id}-form`} onSubmit={handleSubmit} noValidate aria-busy={isStarting}>
          <FieldGroup>
            {isWriting ? (
              <>
                <Button type='button' variant='ghost' size='sm' className='self-start' onClick={() => goTo("name")}>
                  <ArrowLeft aria-hidden />
                  Name and format
                </Button>
                <PromptsField
                  ref={promptsField}
                  value={prompts}
                  onChange={(text) => {
                    setPrompts(text);
                    setProblem({});
                  }}
                  format={format}
                  error={problem.field === "prompts" ? problem.error : undefined}
                />
              </>
            ) : (
              <>
                <TextField
                  ref={nameField}
                  id={`${id}-name`}
                  name='name'
                  label='Name'
                  required
                  autoComplete='off'
                  defaultValue={name}
                  onChange={(event) => setName(event.currentTarget.value)}
                  error={problem.field === "name" ? problem.error : undefined}
                />
                <FormatField value={format} onChange={setFormat} />
              </>
            )}
            {problem.error && !problem.field && (
              <p role='alert' className='text-sm text-destructive'>
                {problem.error}
              </p>
            )}
          </FieldGroup>
        </form>
      </BookDialog>
    </>
  );
};
