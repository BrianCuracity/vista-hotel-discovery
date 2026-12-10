import { hotels } from "./catalog.ts";
import { curatedOpportunities } from "./curatedOpportunities.ts";
import { validDate } from "./contentModel.ts";

export const managementHotels = [
  ...hotels.map(hotel => ({ id: hotel.id, name: hotel.name, city: hotel.city, region: hotel.region, country: hotel.country })),
  ...curatedOpportunities.map(opportunity => ({
    id: opportunity.id.split(":")[0], name: opportunity.hotel, city: opportunity.city,
    region: opportunity.region, country: "United States",
  })).filter(opportunity => !hotels.some(hotel => hotel.id === opportunity.id)),
];
export const missionControlStorageKey = "curacity-mission-control-overrides-v1";
export type ManagementChange = {
  kind: "deadline" | "hotel" | "content-update";
  from: string;
  to: string;
  at: string;
};
export type ActivationOverride = {
  hotelId?: string;
  dueDate?: string;
  lastContentUpdate?: string;
  history: ManagementChange[];
};
export type MissionControlState = { version: 1; overrides: Record<string, ActivationOverride> };
export const emptyMissionControl = (): MissionControlState => ({ version: 1, overrides: {} });
export const activationManagementId = (source: "award" | "legacy", id: string) => `${source}:${id}`;

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const timestamp = (value: unknown): value is string => typeof value === "string" && Number.isFinite(Date.parse(value));
export function decodeMissionControl(raw: string | null): MissionControlState {
  if (raw === null) return emptyMissionControl();
  const value: unknown = JSON.parse(raw);
  if (!object(value) || value.version !== 1 || !object(value.overrides)) throw new Error("Invalid Mission Control management data.");
  for (const [id, item] of Object.entries(value.overrides)) {
    if (!id || !object(item) || !Array.isArray(item.history) ||
        (item.hotelId !== undefined && (typeof item.hotelId !== "string" || !managementHotels.some(hotel => hotel.id === item.hotelId))) ||
        (item.dueDate !== undefined && (typeof item.dueDate !== "string" || !validDate(item.dueDate))) ||
        (item.lastContentUpdate !== undefined && (typeof item.lastContentUpdate !== "string" || !validDate(item.lastContentUpdate)))) {
      throw new Error("Invalid Mission Control management data.");
    }
    for (const change of item.history) {
      if (!object(change) || !["deadline", "hotel", "content-update"].includes(String(change.kind)) ||
          typeof change.from !== "string" || typeof change.to !== "string" || !timestamp(change.at)) {
        throw new Error("Invalid Mission Control management history.");
      }
    }
  }
  return value as MissionControlState;
}

export function recordContentUpdate(
  state: MissionControlState, id: string, date: string, published: boolean, originalDate: string | undefined, at: string,
): MissionControlState {
  if (!published) throw new Error("Only published articles can have a Last content update.");
  if (!validDate(date) || date > at.slice(0, 10) || (originalDate && date < originalDate))
    throw new Error("Choose a valid content-update date between original publication and today.");
  const previous = state.overrides[id] ?? { history: [] };
  if (previous.lastContentUpdate === date) return state;
  return { ...state, overrides: { ...state.overrides, [id]: {
    ...previous, lastContentUpdate: date,
    history: [...previous.history, { kind: "content-update", from: previous.lastContentUpdate ?? "", to: date, at }],
  } } };
}

export function extendActivationDeadline(
  state: MissionControlState, id: string, currentDue: string | undefined, nextDue: string, published: boolean, at: string,
): MissionControlState {
  if (published) throw new Error("Published activations cannot have their deadline changed.");
  if (!currentDue || !validDate(currentDue)) throw new Error("There is no recorded requirement deadline to extend.");
  if (!validDate(nextDue) || nextDue <= currentDue) throw new Error("Choose a valid date later than the current requirement deadline.");
  const previous = state.overrides[id] ?? { history: [] };
  return { ...state, overrides: { ...state.overrides, [id]: {
    ...previous, dueDate: nextDue,
    history: [...previous.history, { kind: "deadline", from: currentDue, to: nextDue, at }],
  } } };
}

export function reassignActivationHotel(
  state: MissionControlState, id: string, currentHotelId: string, nextHotelId: string, at: string,
): MissionControlState {
  if (!managementHotels.some(hotel => hotel.id === nextHotelId)) throw new Error("Choose a hotel in the Curacity catalog.");
  if (currentHotelId === nextHotelId) throw new Error("Choose a different hotel.");
  const previous = state.overrides[id] ?? { history: [] };
  return { ...state, overrides: { ...state.overrides, [id]: {
    ...previous, hotelId: nextHotelId,
    history: [...previous.history, { kind: "hotel", from: currentHotelId, to: nextHotelId, at }],
  } } };
}
