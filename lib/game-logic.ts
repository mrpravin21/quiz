export const BASE_POINTS = 50; // Increased base points for higher stakes
export const MAX_LEVEL = 10;

/**
 * Formula: Exponential Growth
 * Level 1: 100 XP
 * Level 2: 250 XP
 * Level 3: 475 XP ...
 * Level 10: ~5,000 XP
 */
export function getXPNeeded(level: number): number {
  if (level >= MAX_LEVEL) return Infinity; // Cap at level 10
  return Math.floor(100 * Math.pow(level, 1.8)); 
}

export function calculateProgress(currentLevel: number, currentXP: number, correctAnswers: number, timeLeftBonus: number) {
  // Points logic: Base points + bonus for speed
  const earnedXP = (correctAnswers * BASE_POINTS) + (timeLeftBonus * 5);
  
  let totalXP = currentXP + earnedXP;
  let newLevel = currentLevel;
  let leveledUp = false;

  // Level up loop (in case they earn enough to jump 2 levels at once)
  while (newLevel < MAX_LEVEL) {
    const threshold = getXPNeeded(newLevel);
    if (totalXP >= threshold) {
      totalXP -= threshold; // Carry over remainder
      newLevel++;
      leveledUp = true;
    } else {
      break;
    }
  }

  // Cap XP at 0 for the max level
  if (newLevel === MAX_LEVEL) {
    totalXP = Math.max(totalXP, 0); 
  }

  return { 
    newLevel, 
    newXP: totalXP, 
    earnedXP, 
    leveledUp,
    xpToNext: getXPNeeded(newLevel)
  };
}