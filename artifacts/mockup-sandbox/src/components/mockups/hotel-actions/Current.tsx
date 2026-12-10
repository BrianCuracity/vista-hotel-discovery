import { useState } from "react";
import "./_group.css";
export function Current(){
 const hotel={id:"mercer-house",name:"The Mercer House"};
 const location="New York City, New York, USA"; const criteria={};
 const criteriaToParams=(_:object)=>"";
 const [saved,setSaved]=useState(false); const [status,setStatus]=useState("");
 const onSave=(_:string)=>{setSaved(!saved);setStatus(saved?"Hotel removed from saved hotels.":"Hotel bookmarked for later. No draft created.")};
 const navigate=(_:string)=>setStatus("Preview: an unclaimed draft opens with this hotel selected. Claiming comes later.");
 return <div className="hd-app action-preview"><section className="hd-detail-hero"><img className="hd-image" src="/__mockup/images/mercer-dining.jpg" alt="Illustrative hotel dining room" />
      <div className="hd-detail-copy"><p className="hd-eyebrow">A hotel worth knowing</p><h1>{hotel.name}</h1><p>{location}</p>
        <div className="hd-detail-tools">
          <button className="hd-primary-button" onClick={() => {
            const params = new URLSearchParams({ hotel: hotel.id, returnTo: `/hotels/${encodeURIComponent(hotel.id)}?${criteriaToParams(criteria)}` });
            navigate(`/content/new?${params}`);
          }}>Start a content piece</button>
          <button className="hd-save-detail" aria-pressed={saved} onClick={() => onSave(hotel.id)}>{saved ? "Unsave hotel" : "Save hotel"}</button>
        </div>
        <p className="hd-detail-action-note">Start an unclaimed draft with this hotel selected, not production. Save hotel only bookmarks it for later; it creates no project, deadline, or reservation.</p>
      </div>
</section>{status && <p className="preview-feedback" role="status">{status}</p>}</div>
}
