import { planningHotels, tiers, validatePlanning, type Period, type PlanningState, type Slot } from "./planningModel.ts";

/**
 * Demo onboarding supplies the subscription metadata that real hotels arrive
 * with. Run once and persist: never rerandomize a saved hotel or infer awards.
 */
export function initializeDemoHotels(
  state: PlanningState,
  now = new Date(),
  random: () => number = Math.random,
  hotelsWithWork: ReadonlySet<string> = new Set(),
): PlanningState {
  validatePlanning(state);
  if (state.hotelSetupVersion === 1) return state;
  const periods: Period[] = [], slots: Slot[] = [];
  const year = now.getFullYear();
  const at = now.toISOString();
  const pick = (count: number) => {
    const value = random();
    if (!Number.isFinite(value) || value < 0 || value >= 1) throw new Error("Hotel demo setup could not generate valid subscription metadata.");
    return Math.floor(value * count);
  };
  for (const hotel of planningHotels) {
    // Existing boundaries, tier changes, bonuses, slots and stable links win.
    if (state.periods.some(period => period.hotelId === hotel.id)) continue;
    const tier = (["Select", "Premier", "Elite"] as const)[pick(3)];
    const month = pick(now.getMonth() + 1);
    const day = 1 + pick(month === now.getMonth() ? Math.min(28, now.getDate()) : 28);
    const start = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const endDate = new Date(`${start}T12:00:00Z`);
    endDate.setUTCFullYear(endDate.getUTCFullYear() + 1);
    endDate.setUTCDate(endDate.getUTCDate() - 1);
    const period: Period = {
      id: `demo-period-${hotel.id}-${year}`, hotelId: hotel.id, tier, start, end: endDate.toISOString().slice(0, 10), bonuses: [],
      history: [{ at, text: "Demo hotel onboarding: subscription tier and annual start supplied automatically. Illustrative subscription data, not a contract." }],
    };
    periods.push(period);
    // Do not add new planning obligations over pre-existing delivery records.
    // Staff can review that hotel's actual capacity before scheduling its slots.
    if (hotelsWithWork.has(hotel.id)) continue;
    const count = tiers[tier];
    const first = Date.parse(`${start}T12:00:00Z`);
    const length = Date.parse(`${period.end}T12:00:00Z`) - first + 86400000;
    for (let i = 0; i < count; i++) slots.push({
      id: `${period.id}-slot-${i + 1}`, periodId: period.id, hotelId: hotel.id, allocation: "base", systemGenerated: true,
      target: "", planningMonth: new Date(first + Math.floor((i + .5) * length / count / 86400000) * 86400000).toISOString().slice(0, 7),
      topicId: "", interestBy: "", recipients: [], status: "draft",
    });
  }
  return validatePlanning({ ...state, hotelSetupVersion: 1, revision: state.revision + 1,
    periods: [...state.periods, ...periods], slots: [...state.slots, ...slots] });
}
