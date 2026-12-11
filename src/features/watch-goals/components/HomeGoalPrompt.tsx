import { useWatchGoal } from '../watch-goals';
import { homeGoalPromptYear } from '../goal-season';
import { WatchGoalCard } from './WatchGoalCard';

/** Home invitation to set a goal, only in the weeks around New Year and only when none is set. */
export function HomeGoalPrompt({ now = new Date() }: { now?: Date }) {
  const year = homeGoalPromptYear(now);
  if (year === null) {
    return null;
  }

  return <HomeGoalPromptForYear year={year} now={now} />;
}

function HomeGoalPromptForYear({ year, now }: { year: number; now: Date }) {
  const query = useWatchGoal(year);
  if (!query.data || query.data.goal) {
    return null;
  }

  return <WatchGoalCard year={year} now={now} />;
}
