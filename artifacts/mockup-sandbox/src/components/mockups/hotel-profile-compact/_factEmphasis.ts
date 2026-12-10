import type { PracticalFact } from "./_propertyReference";

/** Presentation-only spans: facts and downloaded text stay unchanged. */
export function factTextParts(fact: PracticalFact): { text: string; emphasized: boolean }[] {
  const fieldLabels = fact.label === "Property Profile" || fact.label === "Seasonality & Pricing"
    ? fact.value.match(/^[^\n:]+:/gm) ?? []
    : [];
  const terms = new Set([...fieldLabels, ...(fact.emphasis ?? [])].filter(Boolean));
  if (!terms.size) return [{ text: fact.value, emphasized: false }];
  const pattern = [...terms].sort((a, b) => b.length - a.length)
    .map(term => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  return fact.value.split(new RegExp(`(${pattern})`, "g")).filter(Boolean)
    .map(text => ({ text, emphasized: terms.has(text) }));
}
