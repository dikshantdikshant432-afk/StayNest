import { MapPin, Star, Heart, ShieldCheck, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=900";

function PGCard({ pg, saved, onSave }) {
  const fullLocation =
    pg.city && !pg.location?.toLowerCase().includes(pg.city.toLowerCase())
      ? `${pg.location}, ${pg.city}`
      : pg.location;

  return (
    <div className="pg-card">
      <div className="pg-image">
        <img src={pg.image || FALLBACK_IMAGE} alt={pg.name} />

        {pg.verified && (
          <span className="verified">
            <ShieldCheck size={14} /> Verified
          </span>
        )}

        <button
          type="button"
          aria-label={saved ? `Remove ${pg.name} from saved` : `Save ${pg.name}`}
          className={`heart-button ${saved ? "active" : ""}`}
          onClick={() => onSave(pg.id)}
        >
          <Heart size={19} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="pg-content">
        <div className="pg-title-row">
          <h3>{pg.name}</h3>
          <span className="pg-rating">
            <Star size={15} fill="currentColor" /> {pg.rating}
          </span>
        </div>

        <p className="pg-location">
          <MapPin size={15} /> {fullLocation}
        </p>

        <div className="pg-tags">
          <span>{pg.gender}</span>
          <span>{pg.roomType || "Rooms available"}</span>
          {pg.food && <span>Food Included</span>}
        </div>

        <div className="pg-amenities">
          {(pg.amenities || []).slice(0, 3).map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>

        <div className="pg-footer">
          <div>
            <strong>₹{Number(pg.price).toLocaleString("en-IN")}</strong>
            <small>/month</small>
          </div>

          <Link className="details-button" to={`/pg/${pg.id}`}>
            Details <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default PGCard;
