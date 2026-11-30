import { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  MapPin,
  ShieldCheck,
  Heart,
  SlidersHorizontal,
  GraduationCap,
  CheckCircle2
} from "lucide-react";

import PGCard from "../components/PGCard";
import samplePGData from "../data/pgData";

const HERO_IMAGE = "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=1000";

function Home() {
  const [pgData, setPgData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [search, setSearch] = useState("");
  const [gender, setGender] = useState("All");
  const [food, setFood] = useState(false);
  const [sort, setSort] = useState("recommended");
  const [saved, setSaved] = useState([]);

  const navigate = useNavigate();
  const location = useLocation();

  const loadSavedIds = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setSaved([]);
      return;
    }

    try {
      const response = await fetch("http://localhost:5000/api/saved", {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.dispatchEvent(new Event("authChanged"));
        setSaved([]);
        return;
      }

      if (response.ok) {
        const data = await response.json();
        setSaved(data.map((pg) => Number(pg.id)));
      }
    } catch {
      // Keep browsing functional if saved fetch fails transiently
    }
  }, []);

  // Fetch PG listings from MySQL through the backend
  useEffect(() => {
    fetch("http://localhost:5000/api/pgs")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Unable to load PG listings");
        }
        return response.json();
      })
      .then((data) => {
        const formattedData = data.map((pg) => {
          const sample = samplePGData.find(
            (item) => item.id === Number(pg.id)
          );

          return {
            ...pg,
            id: Number(pg.id),
            price: Number(pg.price),
            rating: Number(pg.rating),
            food: Boolean(pg.food),
            verified: Boolean(pg.verified),
            image: sample ? sample.image : HERO_IMAGE,
            roomType: pg.roomType || (sample ? sample.roomType : "Rooms available"),
            reviews: sample ? sample.reviews : 0,
            amenities: pg.amenities || []
          };
        });

        setPgData(formattedData);
        setLoading(false);
      })
      .catch((err) => {
        console.error("PG Fetch Error:", err);
        setError("Could not connect to the StayNest database. Please check that the backend is running.");
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadSavedIds();
    window.addEventListener("authChanged", loadSavedIds);
    return () => window.removeEventListener("authChanged", loadSavedIds);
  }, [loadSavedIds]);

  useEffect(() => {
    if (location.pathname === "/explore") {
      document.getElementById("explore")?.scrollIntoView({ behavior: "smooth" });
    }
  }, [location.pathname]);

  // Save and unsave PG in MySQL
  const handleSave = async (id) => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login", {
        state: { message: "Please log in to save your favourite PGs.", from: "/" }
      });
      return;
    }

    setActionError("");
    const isAlreadySaved = saved.includes(id);

    try {
      const response = await fetch(`http://localhost:5000/api/saved/${id}`, {
        method: isAlreadySaved ? "DELETE" : "POST",
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.dispatchEvent(new Event("authChanged"));
        navigate("/login", {
          state: { message: "Your session expired. Please log in again.", from: "/" }
        });
        return;
      }

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Could not update saved PG.");
      }

      setSaved((previous) =>
        isAlreadySaved
          ? previous.filter((item) => item !== id)
          : [...previous, id]
      );
    } catch (err) {
      setActionError(err.message);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setGender("All");
    setFood(false);
    setSort("recommended");
  };

  // Search and filters
  const filteredPGs = pgData
    .filter((pg) => {
      const q = search.trim().toLowerCase();
      const searchMatch =
        !q ||
        pg.name.toLowerCase().includes(q) ||
        pg.location.toLowerCase().includes(q) ||
        pg.city.toLowerCase().includes(q);

      const genderMatch = gender === "All" || pg.gender === gender;
      const foodMatch = !food || pg.food;

      return searchMatch && genderMatch && foodMatch;
    })
    .sort((a, b) => {
      if (sort === "low") return a.price - b.price;
      if (sort === "high") return b.price - a.price;
      if (sort === "rating") return b.rating - a.rating;
      return a.id - b.id;
    });

  return (
    <div>
      {/* HERO SECTION */}
      <section className="hero">
        <div className="hero-content">
          <div className="hero-label">
            <GraduationCap size={18} />
            Find your perfect student accommodation
          </div>

          <h1>
            Your next home,
            <br />
            <span>just a search away.</span>
          </h1>

          <p>
            Discover comfortable, affordable and verified PG
            accommodations near your college.
          </p>

          <div className="hero-search">
            <MapPin size={20} />
            <input
              type="text"
              placeholder="Search city, location or PG name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <button
              type="button"
              onClick={() =>
                document.getElementById("explore")?.scrollIntoView({
                  behavior: "smooth"
                })
              }
            >
              <Search size={18} />
              Search
            </button>
          </div>

          <div className="hero-trust">
            <span>
              <ShieldCheck size={17} />
              Verified PG listings
            </span>
            <span>
              <CheckCircle2 size={17} />
              Zero brokerage requests
            </span>
          </div>
        </div>

        <div className="hero-image">
          <img src={HERO_IMAGE} alt="Comfortable modern student PG room" />
        </div>
      </section>

      {/* STATISTICS */}
      <section className="stats">
        <div>
          <strong>{pgData.length}+</strong>
          <span>PG Listings</span>
        </div>

        <div>
          <strong>3</strong>
          <span>Accommodation Types</span>
        </div>

        <div>
          <strong>100%</strong>
          <span>Student Focused</span>
        </div>
      </section>

      {/* EXPLORE PG SECTION */}
      <section className="explore" id="explore">
        <div className="section-heading">
          <span>EXPLORE STAYNEST</span>
          <h2>Find your perfect PG</h2>
          <p>Explore accommodation options from our database.</p>
        </div>

        {/* FILTERS */}
        <div className="filter-bar">
          <div className="gender-filters">
            <SlidersHorizontal size={19} />
            {["All", "Boys", "Girls", "Co-ed"].map((option) => (
              <button
                key={option}
                type="button"
                className={gender === option ? "selected" : ""}
                onClick={() => setGender(option)}
              >
                {option === "All" ? "All Categories" : option}
              </button>
            ))}
          </div>

          <div className="filter-controls">
            <label className="food-filter">
              <input
                type="checkbox"
                checked={food}
                onChange={(e) => setFood(e.target.checked)}
              />
              Food Available
            </label>

            <select
              aria-label="Sort PG listings"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="recommended">Recommended</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>

        <div className="results-count">
          <span>
            <strong>{filteredPGs.length}</strong> PGs found
          </span>
          {(search || gender !== "All" || food || sort !== "recommended") && (
            <button type="button" className="reset-link" onClick={resetFilters}>
              Reset filters
            </button>
          )}
        </div>

        {actionError && <div className="error-message">{actionError}</div>}

        {/* LOADING */}
        {loading && (
          <div className="loading-message">
            Loading PG listings from database...
          </div>
        )}

        {/* ERROR */}
        {!loading && error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {/* PG CARDS */}
        {!loading && !error && filteredPGs.length > 0 && (
          <div className="pg-grid">
            {filteredPGs.map((pg) => (
              <PGCard
                key={pg.id}
                pg={pg}
                saved={saved.includes(pg.id)}
                onSave={() => handleSave(pg.id)}
              />
            ))}
          </div>
        )}

        {/* NO RESULTS */}
        {!loading && !error && filteredPGs.length === 0 && (
          <div className="no-results">
            <Search size={35} />
            <h3>No PGs found</h3>
            <p>Try changing your search or filters.</p>
            <button type="button" onClick={resetFilters}>
              Clear All Filters
            </button>
          </div>
        )}
      </section>

      {/* WHY STAYNEST */}
      <section className="why-us">
        <div className="section-heading">
          <span>WHY STAYNEST</span>
          <h2>Accommodation made easier</h2>
        </div>

        <div className="features">
          <div>
            <ShieldCheck size={30} />
            <h3>Verified Listings</h3>
            <p>Find accommodation listings marked as verified.</p>
          </div>

          <div>
            <Heart size={30} />
            <h3>Student Friendly</h3>
            <p>Explore accommodation options designed for students.</p>
          </div>

          <div>
            <MapPin size={30} />
            <h3>Easy Discovery</h3>
            <p>Search PGs by city, location and accommodation type.</p>
          </div>

          <div>
            <CheckCircle2 size={30} />
            <h3>Direct Requests</h3>
            <p>Submit booking requests directly with transparent monthly rent.</p>
          </div>
        </div>
      </section>

      {/* OWNER SECTION */}
      <section className="owner-section">
        <div>
          <span>FOR STUDENTS &amp; PROFESSIONALS</span>
          <h2>Ready to book your next stay?</h2>
          <p>
            Create a free StayNest account to save your favourite PGs
            and submit booking requests in minutes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/register")}
        >
          Create Free Account
        </button>
      </section>
    </div>
  );
}

export default Home;
