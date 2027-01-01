// How a year's goals went, in words (F40).
export const counted = (count: number, one: string) => `${count.toLocaleString("en-US")} ${one}${count === 1 ? "" : "s"}`;

// A goal is reached once, when its number is met (the user's choice).
export function yearGoalText(finished: number, goal: number, isOver: boolean) {
  if (finished === goal) return "Reached!";
  if (finished > goal) return `Reached, and ${counted(finished - goal, "book")} past it!`;
  return `${counted(goal - finished, "book")} ${isOver ? "short of it" : "to go"}`;
}
