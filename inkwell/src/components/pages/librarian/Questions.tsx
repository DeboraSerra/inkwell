"use client";

import { Frame } from "@/components/common/Frame";
import { Button } from "@/components/ui/button";
import { pickByAnswers } from "@/server/librarian/librarian.controller";
import { countMatches, questionsFor } from "@/server/librarian/librarian.rules";
import type {
  BookTraits,
  LibrarianAnswers,
  LibrarianQuestion,
} from "@/types/librarian.type";
import { ChevronLeft, RotateCcw } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { usePick } from "@/hooks/use-pick";
import { answerLabel, QUESTION_TEXT } from "@/lib/answer-text";
import { PickButtons } from "./PickButtons";
import { PickResult } from "./PickResult";

// One question at a time, each with an "Any", then a book from the TBR that
// meets every answer.
export function Questions({
  books,
  forChallenges,
}: Readonly<{ books: BookTraits[]; forChallenges: boolean }>) {
  const pick = usePick();
  const [answers, setAnswers] = useState<LibrarianAnswers>({});
  const [step, setStep] = useState(0);
  const [isAsking, setIsAsking] = useState(true);
  const questionId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const summary = useRef<HTMLParagraphElement>(null);
  const hasMoved = useRef(false);

  // The button used is gone in the next step, so the focus goes to what the
  // step starts with. Not on the first one, which would take it on page load.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the step changes
  useEffect(() => {
    if (hasMoved.current) (heading.current ?? summary.current)?.focus();
  }, [step, isAsking]);

  const questions = questionsFor(books, answers);
  // The TBR can change under the page, leaving fewer questions.
  const question = questions[Math.min(step, questions.length - 1)];
  if (isAsking && !question) return null;

  const findBook = (given: LibrarianAnswers) =>
    pick.pick((picked) => pickByAnswers(given, picked, forChallenges));

  const finish = (given: LibrarianAnswers) => {
    hasMoved.current = true;
    setIsAsking(false);
    findBook(given);
  };

  const answer = (id: LibrarianQuestion, value?: string) => {
    // Later answers were only offered because of this one.
    const later = new Set<string>(
      questions.slice(step + 1).map((question) => question.id),
    );
    const earlier = Object.fromEntries(
      Object.entries(answers).filter(([name]) => !later.has(name)),
    );
    // An "Any" is kept as undefined, to show it was chosen when going back.
    const given = {
      ...(value === answers[id] ? answers : earlier),
      [id]: value,
    };
    setAnswers(given);
    if (step + 1 >= questionsFor(books, given).length) finish(given);
    else goTo(step + 1);
  };

  const goTo = (next: number) => {
    hasMoved.current = true;
    setStep(next);
  };

  const askAgain = () => {
    if (pick.isBusy) return;
    pick.clear();
    setAnswers({});
    setIsAsking(true);
    goTo(0);
  };

  const saidAny = isAsking && question.id in answers && !answers[question.id];

  const labels = (ids: LibrarianQuestion[]) =>
    ids
      .flatMap((id) => (answers[id] ? [answerLabel(id, answers[id])] : []))
      .join(", ");
  const given = labels(questions.map(({ id }) => id));
  const matches = countMatches(books, answers);
  const matching = `${matches} ${matches === 1 ? "book matches" : "books match"}.`;
  const isOnlyMatch = matches === 1;

  return (
    <Frame title='Answer a few questions'>
      {isAsking ? (
        <>
          <div>
            <p className='text-sm text-muted-foreground'>
              Question {Math.min(step, questions.length - 1) + 1},{" "}
              {question.left} books to choose from
            </p>
            <h3
              id={questionId}
              ref={heading}
              tabIndex={-1}
              className='w-fit rounded-sm font-medium focus-ring'
            >
              {QUESTION_TEXT[question.id]}
            </h3>
          </div>
          <ul aria-labelledby={questionId} className='flex flex-wrap gap-2'>
            {question.options.map((option) => (
              <li key={option}>
                <Button
                  variant={
                    answers[question.id] === option ? "default" : "outline"
                  }
                  aria-pressed={answers[question.id] === option}
                  onClick={() => answer(question.id, option)}
                >
                  {answerLabel(question.id, option)}
                </Button>
              </li>
            ))}
            <li>
              <Button
                variant={saidAny ? "default" : "outline"}
                aria-pressed={saidAny}
                onClick={() => answer(question.id)}
              >
                Any
              </Button>
            </li>
          </ul>
          <div className='flex flex-wrap gap-2 empty:hidden'>
            {step > 0 && (
              <Button variant='ghost' onClick={() => goTo(step - 1)}>
                <ChevronLeft aria-hidden /> Back
              </Button>
            )}
            {given && (
              <Button variant='ghost' onClick={() => finish(answers)}>
                Pick a book now
              </Button>
            )}
          </div>
        </>
      ) : (
        <>
          <p
            ref={summary}
            tabIndex={-1}
            className='w-fit rounded-sm text-muted-foreground focus-ring'
          >
            {given
              ? `You asked for: ${given}.`
              : "You said any to every question, so it can be any book."}
          </p>
          <p
            role='status'
            className={pick.missed.length > 0 ? undefined : "sr-only"}
          >
            {pick.missed.length > 0 &&
              `This is the closest match. It doesn't match: ${labels(pick.missed)}.`}
          </p>
          <PickResult
            pick={pick}
            startedOverText={
              isOnlyMatch
                ? matching
                : "You've seen every match, so it started over."
            }
            matchesText={matching}
          />
          <PickButtons
            pick={pick}
            onPick={() => findBook(answers)}
            hasOthers={!isOnlyMatch}
          >
            <Button variant='ghost' onClick={askAgain}>
              <RotateCcw aria-hidden /> Start again
            </Button>
          </PickButtons>
        </>
      )}
    </Frame>
  );
}
