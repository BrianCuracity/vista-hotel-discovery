/** Extracted from CuratedResults.tsx; routing, images and interest store stubbed
 * at the sandbox boundary. Keep this baseline unchanged while exploring. */
type Item = { hotel: string; city: string; region: string; type: string; topic: string; image: string; standout: string; claimBy: string };
export function CurrentCard({ item, open, expressInterest }: { item: Item; open: () => void; expressInterest: () => void }) {
  return <article className="co-card">
    <div className="co-photo"><img src={item.image} alt={`Illustrative ${item.topic.toLowerCase()} scene, not a photograph of ${item.hotel}`} /></div>
    <div className="co-copy">
      <div className="co-title"><div><span className="co-topic">{item.topic}</span><h2 aria-label={item.hotel}><a className="co-property-link" aria-label={`View hotel & topic: ${item.hotel}, ${item.topic}`} href="#detail" onClick={event => { event.preventDefault(); open(); }}>{item.hotel}</a></h2><p>{item.city}, {item.region}, United States <i /> {item.type}</p></div><span className="co-city">{item.city}</span></div>
      <div className="co-standout"><span>What stands out</span><p>{item.standout}</p></div>
      <div className="co-bottom">
        <div className="co-dates"><div><span>Express interest by</span><strong>{item.claimBy}</strong></div></div>
        <div className="co-actions"><button type="button" className="co-claim" onClick={expressInterest}>I'm interested</button></div>
      </div>
    </div>
  </article>;
}
