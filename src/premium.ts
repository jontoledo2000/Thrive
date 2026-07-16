export const FREE_LIMITS = {
  sports: ["running"],
  modes: ["impulso"],
  maxReminders: 1,
  maxSavedQuotes: 10,
  canChangeTheme: false,
  canChangeIcon: false,
  canShare: false,
};

export const PREMIUM_FEATURES = {
  sports: ["running", "gym", "yoga", "cycling", "pilates", "crossfit"],
  modes: ["calma", "impulso", "humor", "militar"],
  maxReminders: 5,
  maxSavedQuotes: Infinity,
  canChangeTheme: true,
  canChangeIcon: true,
  canShare: true,
};

export function canAccessSport(sport: string, isPremium: boolean): boolean {
  if (isPremium) return true;
  return FREE_LIMITS.sports.includes(sport);
}

export function canAccessMode(mode: string, isPremium: boolean): boolean {
  if (isPremium) return true;
  return FREE_LIMITS.modes.includes(mode);
}
