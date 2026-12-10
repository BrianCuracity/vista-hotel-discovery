import { useEffect, useState, type FormEvent } from "react";
import { validDate } from "./contentModel";

type Props = {
  url?: string;
  recordedAt?: string;
  blocked?: boolean;
  collectLaunchDate?: boolean;
  onSubmit: (url: string, launchDate?: string) => boolean | Promise<boolean>;
  onCorrect?: (url: string) => boolean | Promise<boolean>;
  onSuccess?: () => void;
};

const recordedLabel = (value?: string) => {
  if (!value || !Number.isFinite(Date.parse(value))) return "";
  const date = value.slice(0, 10);
  if (!validDate(date)) return "";
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
};

export default function PublicationUrlForm({ url, recordedAt, blocked = false, collectLaunchDate = false, onSubmit, onCorrect, onSuccess }: Props) {
  const isPublished = !!url;
  const [editing, setEditing] = useState(!isPublished);
  const [value, setValue] = useState(url ?? "");
  const [message, setMessage] = useState("");
  const [savedUrl, setSavedUrl] = useState(url ?? "");
  const [launchDate, setLaunchDate] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (url) {
      setSavedUrl(url);
      setValue(url);
      setEditing(false);
    }
  }, [url]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const clean = value.trim();
    try {
      const parsed = new URL(clean);
      if (!["http:", "https:"].includes(parsed.protocol) || !parsed.hostname || parsed.username || parsed.password) throw new Error();
    } catch {
      setMessage("Enter a valid public HTTP(S) article URL.");
      return;
    }
    const save = isPublished ? onCorrect : onSubmit;
    if (collectLaunchDate && !isPublished && launchDate && (!validDate(launchDate) || launchDate > new Date().toISOString().slice(0, 10))) {
      setMessage("Enter a valid launch date that is not in the future.");
      return;
    }
    if (!save || blocked) return;
    setSaving(true);
    let ok = false;
    try { ok = await (isPublished ? save(clean) : onSubmit(clean, launchDate || undefined)); }
    finally { setSaving(false); }
    if (!ok) {
      setMessage("The URL was not saved. Check the storage message above and try again.");
      return;
    }
    setSavedUrl(clean);
    setValue(clean);
    setEditing(false);
    setMessage(isPublished ? "URL correction saved." : "Publication recorded. This records the live URL; it does not publish the article.");
  };

  if (!editing && savedUrl) {
    const label = recordedLabel(recordedAt);
    return <section className="aa-publish-form aa-publication-record" aria-label="Published article">
      <p className="aa-kicker">{message.includes("recorded.") ? "Publication recorded" : "Published article"}</p>
      {label && <p>Recorded {label}. This is the date saved in the workspace, not a claim about the article’s actual publication date.</p>}
      <a className="aa-published-link" href={savedUrl} target="_blank" rel="noopener noreferrer">Open live article</a>
      {onCorrect && <button type="button" className="aa-secondary" disabled={blocked} onClick={() => { setValue(savedUrl); setMessage(""); setEditing(true); }}>Edit URL</button>}
      {message && <div className="aa-alert success" role="status">{message}</div>}
      {onSuccess && message.includes("recorded.") && <button type="button" className="aa-secondary aa-return-past" onClick={onSuccess}>Return to Past activations</button>}
    </section>;
  }

  return <form className="aa-publish-form" onSubmit={submit}>
    {collectLaunchDate && !isPublished && <label>Article launch date (optional)
      <input type="date" aria-label="Article launch date" value={launchDate} max={new Date().toISOString().slice(0, 10)} disabled={blocked} onChange={event => setLaunchDate(event.target.value)} />
    </label>}
    <label htmlFor="aa-published-url">Published article URL</label>
    <input id="aa-published-url" type="url" inputMode="url" placeholder="https://publication.com/article" value={value}
      onChange={event => { setValue(event.target.value); setMessage(""); }} required disabled={blocked} />
    <p>Enter the public link to the live article. Recording this URL does not publish your article or transfer editorial control.</p>
    <div className="aa-url-actions">
      <button className="aa-action" disabled={blocked || saving || !value.trim()}>{saving ? "Saving…" : isPublished ? "Save URL" : "Record publication"}</button>
      {isPublished && <button type="button" className="aa-secondary" disabled={blocked} onClick={() => { setValue(savedUrl); setMessage(""); setEditing(false); }}>Cancel</button>}
    </div>
    {message && <div className="aa-alert error" role={message.startsWith("Enter") ? "alert" : "status"}>{message}</div>}
  </form>;
}
