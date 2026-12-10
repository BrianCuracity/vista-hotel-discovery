import { Hotel } from "./data";
import { DiscoveryScope, Region, regionForHotel, regions } from "./discovery";
import { Pairing } from "./matching";

type RegionSelection = Region | "All regions";

// Simplified coastline from Natural Earth data, distributed as GeoJSON at
// https://github.com/johan/world.geo.json/blob/master/countries/USA.geo.json
// Hawaii is drawn as an inset; markers indicate approximate region centers, not addresses.
const mainland = "M505,65L508,74L513,76L539,80L554,85L566,83L590,87L604,82L657,105L659,109L662,111L661,113L668,111L669,115L672,118L679,120L677,123L693,130L699,159L684,183L685,187L690,189L694,189L712,181L728,178L748,170L744,161L751,158L780,158L785,152L810,136L861,136L863,132L874,128L879,121L884,108L896,96L901,100L911,98L918,102L918,124L928,134L930,139L914,147L882,157L872,170L871,179L876,187L883,188L881,182L886,185L885,190L840,197L827,201L850,198L854,202L833,206L823,206L824,204L819,209L824,210L820,221L809,234L808,230L800,225L803,233L807,236L807,242L793,261L792,261L797,250L789,244L787,230L784,237L787,248L777,245L788,250L789,266L793,267L797,288L787,300L771,305L761,315L753,316L746,322L744,327L727,338L711,355L709,366L711,378L723,403L723,410L731,428L729,446L726,456L721,458L714,456L711,449L705,445L688,412L691,402L687,393L675,379L669,377L654,384L643,376L634,372L617,374L603,372L591,373L585,375L588,380L588,386L591,390L588,392L582,389L577,392L565,392L554,383L541,385L530,382L507,386L493,398L478,405L470,413L466,420L466,432L467,439L470,445L464,445L441,437L434,418L425,409L412,388L401,382L389,382L379,395L366,390L358,385L350,368L327,350L301,350L301,356L258,357L200,337L202,334L165,337L163,329L153,320L146,318L144,313L135,312L130,308L116,306L112,304L110,295L95,279L82,256L83,252L64,233L62,220L54,211L58,198L57,184L52,172L58,157L62,127L59,106L50,84L52,81L74,87L82,102L86,98L83,84L78,71L500,71L500,65L505,65Z";
const hawaii = "M173,513L170,516L166,514L166,509L163,503L164,501L167,498L166,495L167,494L179,498L182,500L187,506L187,507L173,513Z M163,487L157,488L153,485L151,484L151,483L153,481L160,483L165,485L163,487Z M150,478L150,480L139,480L141,478L150,478Z M133,476L132,477L124,476L121,472L126,469L133,476Z M101,465L99,467L93,464L94,462L97,461L101,461L101,465Z";

const markets: { region: Region; x: number; y: number }[] = [
  { region: "Northeast", x: 845, y: 188 },
  { region: "Mid-Atlantic", x: 745, y: 269 },
  { region: "Southeast", x: 680, y: 365 },
  { region: "Midwest", x: 615, y: 185 },
  { region: "Mountain West", x: 251, y: 206 },
  { region: "Pacific", x: 164, y: 333 },
  { region: "Hawaii", x: 145, y: 490 },
];

export function Geography({
  hotels, pairings, reviewed, selected, onSelect, onStart, onAll, onTopics,
}: {
  hotels: Hotel[];
  pairings: Pairing[];
  reviewed: Set<string>;
  selected: RegionSelection;
  onSelect: (region: RegionSelection) => void;
  onStart: (scope: DiscoveryScope) => void;
  onAll: () => void;
  onTopics: () => void;
}) {
  const regionHotels = hotels.filter((hotel) => selected === "All regions" || regionForHotel(hotel) === selected);
  const regionPairings = pairings.filter((pairing) => selected === "All regions" || regionForHotel(pairing.hotel) === selected);
  const remaining = regionPairings.filter((pairing) => !reviewed.has(pairing.id)).length;

  const chooseRegion = (region: RegionSelection) => {
    onSelect(region);
  };

  return (
    <main className="shell discovery-page">
      <div className="discovery-nav" aria-label="Explore opportunities">
        <button onClick={onAll}>All opportunities</button>
        <span aria-current="page">By place</span>
        <button onClick={onTopics}>By topic</button>
      </div>
      <div className="eyebrow">Explore by place</div>
      <h1>Start with <em>somewhere.</em></h1>
      <p className="lede">Pick a region to see its hotels, then explore topics at each property.</p>
      <div className="region-filters" role="group" aria-label="Choose a region">
        {(["All regions", ...regions] as RegionSelection[]).map((region) => (
          <button key={region} className={selected === region ? "selected" : ""} aria-pressed={selected === region} onClick={() => chooseRegion(region)}>
            {region} <span>{region === "All regions" ? hotels.length : hotels.filter((hotel) => regionForHotel(hotel) === region).length}</span>
          </button>
        ))}
      </div>
      <div className="map-frame">
        <div className="map-canvas">
          <svg viewBox="0 0 1000 600" preserveAspectRatio="none" role="img" aria-label="Map of U.S. hotel regions, with Hawaii shown as an inset. Use the region buttons or markers to filter the hotel list.">
            <path d={mainland} className="map-land" />
            <path d={hawaii} className="map-land" />
            <path d="M52 448H225V538H52Z" className="map-inset" />
            <text x="66" y="558" className="map-label">HAWAII / INSET</text>
            <text x="55" y="37" className="map-label">UNITED STATES / REGIONAL HOTEL GROUPS</text>
          </svg>
          {markets.map((item) => {
            const count = hotels.filter((hotel) => regionForHotel(hotel) === item.region).length;
            return <button
              key={item.region}
              type="button"
              className={`map-marker ${selected === item.region ? "active" : ""} ${selected !== "All regions" && selected !== item.region ? "muted" : ""}`}
              style={{ left: `${item.x / 10}%`, top: `${item.y / 6}%` }}
              aria-label={`${item.region}: ${count} ${count === 1 ? "hotel" : "hotels"}. Show region.`}
              title={`${item.region} · ${count} ${count === 1 ? "hotel" : "hotels"}`}
              onClick={() => onSelect(item.region)}
            >{count}</button>;
          })}
        </div>
        <div className="map-footer"><span><i /> {hotels.length} hotels in this prototype</span><span>Markers group hotels by region · Hawaii shown as an inset</span></div>
      </div>
      <div className="discovery-results">
        <div>
          <div className="eyebrow">{selected === "All regions" ? "The full map" : selected}</div>
          <h2>{selected === "All regions" ? "Hotels across the map" : `Hotels in ${selected}`}</h2>
          <p>{regionHotels.length} {regionHotels.length === 1 ? "hotel" : "hotels"} shown · {regionPairings.length} {regionPairings.length === 1 ? "hotel topic" : "hotel topics"}.</p>
        </div>
        <div className="discovery-result-actions">
          <button className="button" disabled={!remaining} onClick={() => onStart(selected === "All regions" ? { kind: "all" } : { kind: "region", value: selected })}>
            {remaining ? `Review ${remaining} ${remaining === 1 ? "opportunity" : "opportunities"} →` : "All topics reviewed"}
          </button>
        </div>
      </div>
      <div className="place-grid">
        {regionHotels.map((hotel) => {
          const hotelPairings = pairings.filter((pairing) => pairing.hotel.id === hotel.id);
          const hotelRemaining = hotelPairings.filter((pairing) => !reviewed.has(pairing.id)).length;
          return <article className="place-card" key={hotel.id}>
            <img src={hotel.heroImage} alt={`View of ${hotel.name}`} loading="lazy" />
            <div className="place-card-body">
              <span className="place-location">{hotel.location}</span>
              <h3>{hotel.name}</h3>
              <p>{hotelPairings.length} {hotelPairings.length === 1 ? "topic" : "topics"}: {hotelPairings.map((item) => item.topic.name).join(", ")}.</p>
              <div className="place-actions">
                {hotelRemaining > 0 && <button className="text-button" onClick={() => onStart({ kind: "hotel", value: hotel.id })}>Review this hotel ↗</button>}
                {hotelPairings.length > 0 && hotelRemaining === 0 && <span className="place-reviewed">Reviewed</span>}
                <a href={hotel.sourceUrl} target="_blank" rel="noopener noreferrer">Official property ↗</a>
              </div>
            </div>
          </article>;
        })}
      </div>
      <p className="demo-note">Map markers indicate approximate region centers, not property addresses. Hotel identities are real; topics are illustrative.</p>
    </main>
  );
}