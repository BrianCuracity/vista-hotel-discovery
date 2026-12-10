import { topics } from "./catalog";
import { DestinationOptionGroups } from "./DestinationOptions";
import { announcementCategories, requiresScope, requiresTopic, ruleInstruction, type ContentIntent, type RulePlan } from "./contentRules";

// Shared by planning and optional publication overrides; inputs never clear
// another type's intent or silently change the selected hotels.
export function ContentRuleFields({ plan, onChange, disabled = false, requiredOnly = false }: {
  plan: RulePlan; onChange: (patch: Partial<RulePlan>) => void; disabled?: boolean; requiredOnly?: boolean;
}) {
  const intent = plan.intent ?? {};
  const updateIntent = (patch: Partial<ContentIntent>) => onChange({ intent: { ...intent, ...patch } });
  return <>
    <p className="fv-rule-instruction">{ruleInstruction(plan.purpose.type)}</p>
    {plan.purpose.type === "other" && <label>Describe the purpose (required)<input disabled={disabled} maxLength={180} value={plan.purpose.other} onChange={(event) => onChange({ purpose: { ...plan.purpose, other: event.target.value } })} /></label>}
    {(!requiredOnly || requiresTopic(plan) || requiresScope(plan)) && <label>{requiresTopic(plan) ? "Topic for this piece (required)" : requiresScope(plan) ? "Topic for this piece (topic and/or destination required)" : "Topic for this piece (optional)"}<select disabled={disabled} value={plan.topicId ?? ""} onChange={(event) => onChange({ topicId: event.target.value || undefined })}><option value="">No topic selected</option>{topics.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
    {(!requiredOnly || plan.purpose.type === "destination" || requiresScope(plan)) && <label>{plan.purpose.type === "destination" ? "Destination for this guide (required)" : requiresScope(plan) ? "Destination focus (topic and/or destination required)" : "Destination focus (optional)"}<select disabled={disabled} value={plan.destinationId ?? ""} onChange={(event) => onChange({ destinationId: event.target.value || undefined })}><option value="">No destination selected</option><DestinationOptionGroups /></select></label>}
    {plan.purpose.type === "news" && <>
      <label>Announcement category (required)<select disabled={disabled} value={intent.announcementCategory ?? ""} onChange={(event) => updateIntent({ announcementCategory: event.target.value })}><option value="">Choose a category</option>{announcementCategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      {intent.announcementCategory === "other" && <label>Specific announcement (required)<input disabled={disabled} maxLength={500} value={intent.announcementOther ?? ""} onChange={(event) => updateIntent({ announcementOther: event.target.value })} /></label>}
      <label>News hook (required)<textarea disabled={disabled} maxLength={1000} value={intent.newsHook ?? ""} onChange={(event) => updateIntent({ newsHook: event.target.value })} placeholder="What is being announced, and why does it matter? Include timing if relevant." /></label>
    </>}
    {plan.purpose.type === "feature" && <label>Story angle (required)<textarea disabled={disabled} maxLength={1000} value={intent.storyAngle ?? ""} onChange={(event) => updateIntent({ storyAngle: event.target.value })} placeholder="Describe the people, history, design, or trend you will explore." /></label>}
    {plan.purpose.type === "practical" && <label>Question this piece will answer (required)<textarea disabled={disabled} maxLength={1000} value={intent.question ?? ""} onChange={(event) => updateIntent({ question: event.target.value })} placeholder="What will readers learn how to do or understand?" /></label>}
    {["news", "feature", "practical", "other"].includes(plan.purpose.type) && <p className="fv-intent-note">This is your editorial intent, not verified hotel information. Curacity does not verify announcements, people, policies, or article quality.</p>}
  </>;
}
