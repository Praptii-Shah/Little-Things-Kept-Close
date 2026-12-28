export interface RitualCountdown {
  isUnlocked: boolean;
  year: number;
  targetDate: Date;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

// First scheduled Ritual opening: December 1, 2027 at midnight local time.
const FIRST_UNLOCK_DATE = new Date(2027, 11, 1, 0, 0, 0, 0);

/**
 * The Year-End Ritual stays sealed until December 2027, and after that opens
 * exclusively during December of each calendar year.
 */
export function isRitualUnlocked(now: Date = new Date()): boolean {
  if (now.getTime() < FIRST_UNLOCK_DATE.getTime()) {
    return false;
  }
  return now.getMonth() === 11;
}

/**
 * Returns the next December 1 unlock timestamp (December 1, 2027 while sealed
 * before the first opening).
 */
export function getRitualUnlockTarget(now: Date = new Date()): Date {
  if (now.getTime() < FIRST_UNLOCK_DATE.getTime()) {
    return FIRST_UNLOCK_DATE;
  }
  return new Date(now.getFullYear(), 11, 1, 0, 0, 0, 0);
}

export function getRitualCountdown(now: Date = new Date()): RitualCountdown {
  const targetDate = getRitualUnlockTarget(now);
  const year = targetDate.getFullYear();

  if (isRitualUnlocked(now)) {
    return {
      isUnlocked: true,
      year,
      targetDate,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }

  const diffMs = Math.max(0, targetDate.getTime() - now.getTime());
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    isUnlocked: false,
    year,
    targetDate,
    days,
    hours,
    minutes,
    seconds,
  };
}
