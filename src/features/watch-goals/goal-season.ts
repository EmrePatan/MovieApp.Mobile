/** From December 15 the next year's goal card appears next to this year's. */
export const NEXT_YEAR_GOAL_FROM_DAY = 15;

export function shouldOfferNextYearGoal(activeYear: number, now: Date): boolean {
  return (
    activeYear === now.getFullYear() &&
    now.getMonth() === 11 &&
    now.getDate() >= NEXT_YEAR_GOAL_FROM_DAY
  );
}

/** Selectable years: this year and next. A deep link may ask for last year, which the server still accepts. */
export function selectableGoalYears(currentYear: number, requested?: number): number[] {
  const years = [currentYear, currentYear + 1];
  if (requested === currentYear - 1) {
    years.unshift(requested);
  }

  return years;
}
