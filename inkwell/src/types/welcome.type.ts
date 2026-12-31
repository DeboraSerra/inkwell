// A place on the library's picture, in percentages of it.
type Spot = { left: number; top: number };

// What moves in one of the library's pictures (F32a): where its sky is, whose shape is
// `shape`, the stars that twinkle in it, in percentages of the sky, and its candles' wicks.
export type NightScene = { shape: string; sky: Spot & { width: number; height: number }; stars: readonly Spot[]; candles: readonly Spot[] };
