import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  MapPin,
  Star,
  ShieldCheck,
  ArrowLeft,
  CheckCircle,
  Heart,
  BedDouble
} from "lucide-react";
import samplePGData from "../data/pgData";

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1560185008-b033106af5c3?w=1000";

function PGDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [pg, setPg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSaved, setIsSaved] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");

    fetch(`http://localhost:5000/api/pgs/${id}`)
      .then((res) => {
        if (res.status === 404) throw new Error("PG not found");
        if (!res.ok) throw new Error("Unable to load PG details");
        return res.json();
      })
      .then((data) => {
        const sample = samplePGData.find((item) => item.id === Number(data.id));
        setPg({
          ...data,
          id: Number(data.id),
          price: Number(data.price),
          rating: Number(data.rating),
          food: Boolean(data.food),
          verified: Boolean(data.verified),
          image: sample ? sample.image : FALLBACK_IMAGE
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setIsSaved(false);
      return;
    }

    fetch("http://localhost:5000/api/saved", {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        setIsSaved(data.some((item) => String(item.id) === String(id)));
      })
      .catch(() => {});
  }, [id]);

  const handleToggleSave = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login", {
        state: { message: "Please log in to save PGs.", from: `/pg/${id}` }
      });
      return;
    }

    setSaveMessage("");
    try {
      const response = await fetch(`http://localhost:5000/api/saved/${id}`, {
        method: isSaved ? "DELETE" : "POST",
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Could not update saved status.");
      }

      setIsSaved(!isSaved);
      setSaveMessage(!isSaved ? "Added to your Saved PGs." : "Removed from Saved PGs.");
    } catch (err) {
      setSaveMessage(err.message);
    }
  };

  if (loading) {
    return <div className="page-status">Loading PG details...</div>;
  }

  if (error || !pg) {
    return (
      <div className="page-status">
        <p>{error || "PG not found."}</p>
        <Link to="/" className="details-back">
          <ArrowLeft size={18} /> Back to listings
        </Link>
      </div>
    );
  }

  return (
    <div className="details-page">
      <Link to="/" className="details-back">
        <ArrowLeft size={18} /> Back to listings
      </Link>

      <div className="details-card">
        <div className="details-image-box">
          <img src={pg.image} alt={pg.name} className="details-image" />
          {pg.verified && (
            <span className="details-verified">
              <ShieldCheck size={16} /> Verified PG
            </span>
          )}
          <button
            type="button"
            className={`details-save-btn ${isSaved ? "active" : ""}`}
            onClick={handleToggleSave}
          >
            <Heart size={18} fill={isSaved ? "currentColor" : "none"} />
            {isSaved ? "Saved" : "Save PG"}
          </button>
        </div>

        <div className="details-content">
          <div className="details-heading">
            <div>
              <h1>{pg.name}</h1>
              <p className="details-location">
                <MapPin size={17} /> {pg.location}, {pg.city}
              </p>
            </div>

            <span className="details-rating">
              <Star size={17} fill="currentColor" /> {pg.rating}
            </span>
          </div>

          <div className="details-price">
            ₹{Number(pg.price).toLocaleString("en-IN")}
            <span> / month</span>
          </div>

          {pg.description && (
            <p className="details-description">{pg.description}</p>
          )}

          {saveMessage && <p className="details-save-note">{saveMessage}</p>}

          <h3>PG Information</h3>
          <div className="details-info-grid">
            <div className="details-info-box">
              <strong>Category</strong>
              <span>{pg.gender}</span>
            </div>
            <div className="details-info-box">
              <strong>Food</strong>
              <span>{pg.food ? "Available" : "Not included"}</span>
            </div>
            <div className="details-info-box">
              <strong>Room Type</strong>
              <span>{pg.roomType || "Shared / Single"}</span>
            </div>
            <div className="details-info-box">
              <strong>Available Beds</strong>
              <span className="beds-inline">
                <BedDouble size={15} /> {pg.availableBeds > 0 ? `${pg.availableBeds} beds` : "Check availability"}
              </span>
            </div>
            <div className="details-info-box">
              <strong>Location</strong>
              <span>{pg.city}</span>
            </div>
            <div className="details-info-box">
              <strong>Verification</strong>
              <span>{pg.verified ? "Verified" : "Not verified"}</span>
            </div>
          </div>

          <h3>Amenities and Facilities</h3>
          <div className="details-amenities">
            {pg.amenities?.length > 0 ? (
              pg.amenities.map((item) => (
                <span key={item} className="details-amenity">
                  <CheckCircle size={16} /> {item}
                </span>
              ))
            ) : (
              <span className="muted-text">Standard facilities available</span>
            )}
          </div>

          <div className="details-notice">
            <div>
              <h3>Interested in staying here?</h3>
              <p>Send your booking request directly through StayNest.</p>
            </div>

            <Link to={`/book/${pg.id}`} className="book-now-btn">
              Book Now
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PGDetails;
