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

/** Last day (January) on which Home still invites the user to set this year's goal. */
export const HOME_PROMPT_UNTIL_JANUARY_DAY = 31;

/**
 * The year Home should invite a goal for: next year from December 15, this year during January.
 * Null the rest of the year, so Home stays quiet.
 */
export function homeGoalPromptYear(now: Date): number | null {
  if (now.getMonth() === 11 && now.getDate() >= NEXT_YEAR_GOAL_FROM_DAY) {
    return now.getFullYear() + 1;
  }

  if (now.getMonth() === 0 && now.getDate() <= HOME_PROMPT_UNTIL_JANUARY_DAY) {
    return now.getFullYear();
  }

  return null;
}
