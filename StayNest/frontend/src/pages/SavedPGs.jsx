import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heart, MapPin, Trash2 } from "lucide-react";
import samplePGData from "../data/pgData";

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=900";

function SavedPGs() {
  const [pgs, setPgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const loadSavedPGs = useCallback(async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login", {
        state: { message: "Please log in to view your saved PGs.", from: "/saved" }
      });
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("http://localhost:5000/api/saved", {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.dispatchEvent(new Event("authChanged"));
        navigate("/login", {
          state: { message: "Session expired. Please log in again.", from: "/saved" }
        });
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Unable to load saved PGs");
        return;
      }

      setPgs(data);
    } catch {
      setError("Could not connect to the server.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadSavedPGs();
    window.addEventListener("authChanged", loadSavedPGs);
    return () => window.removeEventListener("authChanged", loadSavedPGs);
  }, [loadSavedPGs]);

  const removePG = async (id) => {
    const token = localStorage.getItem("token");

    try {
      const response = await fetch(`http://localhost:5000/api/saved/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.ok) {
        setPgs((previous) => previous.filter((pg) => pg.id !== id));
      } else {
        const data = await response.json();
        setError(data.message || "Could not remove PG");
      }
    } catch {
      setError("Could not connect to the server.");
    }
  };

  return (
    <div className="saved-page">
      <div className="saved-header">
        <div>
          <h1>Your Saved PGs</h1>
          <p>Accommodations you bookmarked for quick comparison and booking.</p>
        </div>
        <Link to="/" className="saved-explore-link">
          Explore More PGs
        </Link>
      </div>

      {error && <div className="error-message">{error}</div>}

      {loading && (
        <div className="loading-message">Loading your saved PGs...</div>
      )}

      {!loading && !error && pgs.length === 0 && (
        <div className="no-results">
          <Heart size={35} />
          <h3>No saved PGs yet</h3>
          <p>Tap the heart icon on any PG listing to save it here.</p>
          <Link to="/" className="saved-empty-btn">
            Browse PG Listings
          </Link>
        </div>
      )}

      {!loading && pgs.length > 0 && (
        <div className="saved-list">
          {pgs.map((pg) => {
            const sample = samplePGData.find((item) => item.id === Number(pg.id));
            return (
              <div className="saved-card" key={pg.id}>
                <div className="saved-card-left">
                  <img
                    src={sample ? sample.image : FALLBACK_IMAGE}
                    alt={pg.name}
                    className="saved-thumb"
                  />
                  <div>
                    <h3>{pg.name}</h3>
                    <p className="saved-location">
                      <MapPin size={14} /> {pg.location}, {pg.city}
                    </p>
                    <div className="saved-meta">
                      <span>{pg.gender}</span>
                      {pg.food && <span>Food Included</span>}
                      <strong>₹{Number(pg.price).toLocaleString("en-IN")}/month</strong>
                    </div>
                  </div>
                </div>

                <div className="saved-actions">
                  <Link to={`/pg/${pg.id}`} className="saved-view-btn">
                    View Details
                  </Link>
                  <Link to={`/book/${pg.id}`} className="saved-book-btn">
                    Book Now
                  </Link>
                  <button
                    type="button"
                    className="saved-remove-btn"
                    onClick={() => removePG(pg.id)}
                  >
                    <Trash2 size={15} /> Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default SavedPGs;
