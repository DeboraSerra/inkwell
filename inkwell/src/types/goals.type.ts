import type { GOAL_KINDS } from "@/server/goals/goal.rules";

// The year a goal is for, with its first and last days.
export type GoalYear = { year: number; startDate: Date; endDate: Date };

// Books in the year, books in each month, or percentage read each day.
export type GoalKind = (typeof GOAL_KINDS)[number];

// A year's goals, null for those not set.
export type YearGoals = Record<GoalKind, number | null>;

export type GoalsOfYear = { year: number; goals: YearGoals };

// A year's goals and how they went (F40), for the notebook. By month, from January:
// the books finished, and the days that reached the daily goal.
export type GoalsReached = { goals: YearGoals; finished: number; monthBooks: number[]; monthDays: number[]; bestStreak: number };

export type SetGoalResult = { error?: string };

// `errors` are by the goal that has one.
export type SaveGoalsResult = { error?: string; errors?: Partial<Record<GoalKind, string>> };
