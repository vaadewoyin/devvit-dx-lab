export const targetCount = 5;
export const cellCount = 16;
export type Round = {
  day: string;
  targets: number[];
  ranked: boolean;
  board?: {
    leaders: { id: string; score: number }[];
    history: { day: string; score: number }[];
  };
};
