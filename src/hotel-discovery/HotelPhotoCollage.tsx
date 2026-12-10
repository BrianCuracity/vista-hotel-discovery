import { DiscoveryImage } from "./DiscoveryComponents";
import { propertyGallery } from "./propertyPhotos";
import "./hotelPhotoCollage.css";

const supportingImages = [
  { src: new URL("../../attached_assets/discovery/architecture-exterior.jpg", import.meta.url).href, label: "architecture" },
  { src: new URL("../../attached_assets/discovery/dining-garden.jpg", import.meta.url).href, label: "dining" },
  { src: new URL("../../attached_assets/discovery/wellness-pool.jpg", import.meta.url).href, label: "wellness" },
  { src: new URL("../../attached_assets/discovery/culture-gallery.jpg", import.meta.url).href, label: "culture" },
  { src: new URL("../../attached_assets/discovery/adventure-forest.jpg", import.meta.url).href, label: "outdoor scenery" },
];

export default function HotelPhotoCollage({ image, hotel }: { image: string; hotel: string }) {
  const gallery = propertyGallery(hotel);
  const photos = gallery?.photos ?? [{ src: image, label: "hotel experience" }, ...supportingImages.filter(photo => photo.src !== image).slice(0, 4)];
  return <>
    <section className="db-photo-collage" aria-label={`${gallery ? "Property" : "Illustrative"} five-image collage for ${hotel}`}>
      {photos.map((photo, index) => <figure className={index === 0 ? "db-collage-photo db-collage-photo--hero" : "db-collage-photo"} key={photo.src}>
        <DiscoveryImage src={photo.src} alt={gallery ? `${hotel} — ${photo.label}` : `Illustrative ${photo.label}, not a photograph of ${hotel}`} fallbackLabel={gallery ? "Property photo unavailable" : "Illustrative image unavailable"} />
      </figure>)}
    </section>
    <p className="db-collage-note">{gallery ? <>Property photography · <a href={gallery.source} target="_blank" rel="noreferrer">Source: {hotel}</a> · Reuse rights require confirmation.</> : "Illustrative imagery only · none of these images depict this property."}</p>
  </>;
}
