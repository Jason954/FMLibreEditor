// A projection of a player's attributes once his ability has reached his potential: an estimate of the editor's own,
// never written to the game. What the ability sum (see `abilityFit.ts`) counts for the position grows, each attribute
// in proportion to its weight there and to what his age leaves it, until the sum has gained what is between his current
// and potential ability. What the sum does not count, and the feet, stay as they are.
//
// No imports but the sum, so that it runs in Node.

import { MODEL, POSITION_ROLES, roleSum, WEAK_FOOT, type AbilityModel } from "./abilityFit.ts";

/** The groups of attributes that grow at different ages. */
export type GrowthGroup = "technical" | "mental" | "physical";

/** How fast a group still grows at an age, as [age, share] points, straight between them. */
const GROWTH: Readonly<Record<GrowthGroup, readonly (readonly [number, number])[]>> = {
  technical: [[18, 1], [21, 1], [24, 0.8], [28, 0.45], [32, 0.2]],
  mental: [[18, 0.7], [21, 0.85], [24, 1], [28, 0.8], [32, 0.55]],
  physical: [[18, 1.2], [21, 0.9], [24, 0.55], [28, 0.2], [32, 0.05]],
};

export function growthAt(group: GrowthGroup, age: number): number {
  const points = GROWTH[group];
  if (age <= points[0][0]) {
    return points[0][1];
  }
  for (let i = 1; i < points.length; i++) {
    const [to, high] = points[i];
    if (age <= to) {
      const [from, low] = points[i - 1];
      return low + ((high - low) * (age - from)) / (to - from);
    }
  }
  return points[points.length - 1][1];
}

export interface ProjectionInput {
  /** As stored, 0–100, by key. */
  attributes: Readonly<Record<string, number>>;
  /** The key of the position's rating ("st", "mc"...). */
  position: string;
  currentAbility: number;
  potentialAbility: number;
  age: number | null;
  groupOf: (key: string) => GrowthGroup;
}

export interface Projection {
  /** As stored, 0–100, by key: every attribute given, grown or not. */
  attributes: Record<string, number>;
  /** False when even every counted attribute at its best would not gain what the potential asks for. */
  reached: boolean;
}

/** The projection; null for a position the sum does not know. */
export function project(input: ProjectionInput, model: AbilityModel = MODEL): Projection | null {
  const role = POSITION_ROLES[input.position];
  const sum = role === undefined ? undefined : model.sums[role];
  if (sum === undefined) {
    return null;
  }
  const gain = input.potentialAbility - input.currentAbility;
  const heaviest = Math.max(...Object.values(sum.weights));
  const pace = Object.entries(sum.weights)
    .filter(([key, weight]) => key !== WEAK_FOOT && weight > 0 && input.attributes[key] !== undefined)
    .map(([key, weight]) => [key, (weight / heaviest) * growthAt(input.groupOf(key), input.age ?? 21)] as const);
  // Each attribute closes a share of what it is short of 100, the faster the higher its pace.
  const after = (time: number) => {
    const grown: Record<string, number> = { ...input.attributes };
    for (const [key, speed] of pace) {
      const from = input.attributes[key];
      grown[key] = from + Math.max(0, 100 - from) * (1 - Math.exp(-time * speed));
    }
    return grown;
  };
  if (gain <= 0) {
    return { attributes: { ...input.attributes }, reached: true };
  }
  const start = roleSum(role, input.attributes, model);
  const gained = (time: number) => roleSum(role, after(time), model) - start;
  let low = 0;
  let high = 1;
  while (gained(high) < gain && high < 1024) {
    high *= 2;
  }
  const reached = gained(high) >= gain;
  for (let i = 0; i < 50 && reached; i++) {
    const middle = (low + high) / 2;
    if (gained(middle) < gain) {
      low = middle;
    } else {
      high = middle;
    }
  }
  const grown = after(high);
  for (const key of Object.keys(grown)) {
    grown[key] = Math.round(grown[key]);
  }
  return { attributes: grown, reached };
}
