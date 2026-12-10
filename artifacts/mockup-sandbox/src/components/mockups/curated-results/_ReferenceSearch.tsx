// UniversalSearch extracted verbatim; catalog search adapter is sandbox-local.
import {useEffect,useId,useMemo,useRef,useState,type KeyboardEvent} from "react";
import {SearchGlyph} from "./_ReferenceComponents";
import {fixtures} from "./_fixtures";
export type SearchCriteria={topic?:string;destination?:string;query?:string;hotelId?:string};
type SearchSuggestion={id:string;label:string;description:string;group:"Topics"|"Destinations"|"Hotels"|"Suggested combined searches";criteria:SearchCriteria};
const parseSearch=(query:string):SearchCriteria => ({query});
const getSuggestions=(value:string):SearchSuggestion[]=>fixtures.filter((f,i,all)=>all.findIndex(x=>x.hotel.id===f.hotel.id)===i&&value&&f.hotel.name.toLowerCase().includes(value.toLowerCase())).map(f=>({id:f.hotel.id,label:f.hotel.name,description:f.hotel.city,group:"Hotels",criteria:{hotelId:f.hotel.id}}));
export function UniversalSearch({ onSearch, initialValue = "" }: { onSearch: (criteria: ReturnType<typeof parseSearch>) => void; initialValue?: string }) {
  const [value, setValue] = useState(initialValue);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const suggestions = useMemo(() => getSuggestions(value.trim()), [value]);
  useEffect(() => { setValue(initialValue); setOpen(false); setActiveIndex(-1); }, [initialValue]);
  useEffect(() => {
    if (open && activeIndex >= 0) document.getElementById(`${listId}-option-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open, listId]);
  const groups: SearchSuggestion["group"][] = ["Topics", "Destinations", "Hotels", "Suggested combined searches"];
  const selectSuggestion = (suggestion: SearchSuggestion) => {
    setValue(suggestion.label);
    setOpen(false);
    setActiveIndex(-1);
    onSearch(suggestion.criteria);
  };
  const submit = () => {
    if (activeIndex >= 0 && suggestions[activeIndex]) {
      selectSuggestion(suggestions[activeIndex]);
      return;
    }
    setOpen(false);
    onSearch(parseSearch(value));
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && suggestions.length) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => (index + 1) % suggestions.length);
    } else if (event.key === "ArrowUp" && suggestions.length) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => index <= 0 ? suggestions.length - 1 : index - 1);
    } else if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    } else if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    }
  };
  return (
    <div className="hd-search-wrap" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) { setOpen(false); setActiveIndex(-1); }
    }}>
      <form className="hd-search" role="search" onSubmit={(event) => { event.preventDefault(); submit(); }}>
        <SearchGlyph />
        <input
          ref={inputRef}
          role="combobox"
          value={value}
          placeholder="Search hotels, topics, or destinations"
          aria-label="Search hotels, topics, or destinations"
          aria-autocomplete="list"
          aria-expanded={open && suggestions.length > 0}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open && activeIndex >= 0 ? `${listId}-option-${activeIndex}` : undefined}
          onChange={(event) => { setValue(event.target.value); setActiveIndex(-1); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
        <button className="hd-search-submit" type="submit">Explore</button>
      </form>
      {open && suggestions.length > 0 && (
        <div className="hd-suggestions" id={listId} role="listbox" aria-label="Search suggestions">
          {groups.map((group) => {
            const groupItems = suggestions.map((item, index) => ({ item, index })).filter(({ item }) => item.group === group);
            if (!groupItems.length) return null;
            return <div className="hd-suggestion-group" key={group}>
              <div className="hd-suggestion-heading">{group}</div>
              {groupItems.map(({ item, index }) => (
                <button className="hd-suggestion" type="button" tabIndex={-1} role="option" aria-selected={activeIndex === index} id={`${listId}-option-${index}`} key={`${item.group}-${item.id}`} onMouseDown={(event) => event.preventDefault()} onClick={() => selectSuggestion(item)}>
                  <span><strong>{item.label}</strong><small>{item.description}</small></span>
                  <span className="hd-suggestion-type">{item.group === "Suggested combined searches" ? "Combined" : "Explore"}</span>
                </button>
              ))}
            </div>;
          })}
        </div>
      )}
      <p className="hd-hero-note">Search by what makes a stay exceptional—or by where it is.</p>
    </div>
  );
}

