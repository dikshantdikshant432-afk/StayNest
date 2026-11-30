import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";

function getPrefilledUser() {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function Booking() {
  const { id } = useParams();
  const existingUser = getPrefilledUser();

  const [pg, setPg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: existingUser?.name || "",
    email: existingUser?.email || "",
    phone: existingUser?.phone || "",
    check_in_date: "",
    duration_months: "1",
    persons: "1"
  });

  useEffect(() => {
    setLoading(true);
    setLoadError("");

    fetch(`http://localhost:5000/api/pgs/${id}`)
      .then((res) => {
        if (res.status === 404) throw new Error("PG not found.");
        if (!res.ok) throw new Error("Could not load PG information.");
        return res.json();
      })
      .then((data) => setPg(data))
      .catch((err) => setLoadError(err.message || "Could not load PG information."))
      .finally(() => setLoading(false));
  }, [id]);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage("");
    setIsSuccess(false);

    try {
      const response = await fetch("http://localhost:5000/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ...form,
          pg_id: id
        })
      });

      const responseText = await response.text();
      let data;

      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Server returned an unexpected response (${response.status}). Check the backend booking route.`
        );
      }

      if (!response.ok) {
        throw new Error(data.message || "Booking failed.");
      }

      setIsSuccess(true);
      setMessage(data.message);

      setForm({
        name: existingUser?.name || "",
        email: existingUser?.email || "",
        phone: existingUser?.phone || "",
        check_in_date: "",
        duration_months: "1",
        persons: "1"
      });
    } catch (error) {
      setIsSuccess(false);
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="page-status">Loading PG information...</div>;
  }

  if (loadError || !pg) {
    return (
      <div className="page-status">
        <p>{loadError || "PG not found."}</p>
        <Link to="/" className="details-back">
          <ArrowLeft size={18} /> Back to listings
        </Link>
      </div>
    );
  }

  return (
    <div className="booking-page">
      <Link to={`/pg/${id}`} className="details-back">
        <ArrowLeft size={18} /> Back to PG details
      </Link>

      <div className="booking-card">
        <h1>Book Your Stay</h1>
        <p className="booking-subtitle">
          Complete the form below to submit your booking request.
        </p>

        <div className="booking-pg-summary">
          <div>
            <h3>{pg.name}</h3>
            <p>{pg.location}, {pg.city}</p>
          </div>
          <strong>
            ₹{Number(pg.price).toLocaleString("en-IN")} / month
          </strong>
        </div>

        <form className="booking-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter your full name"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Enter your email"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="phone">Phone Number</label>
              <input
                id="phone"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="10-digit mobile number"
                pattern="[0-9]{10}"
                maxLength={10}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="check_in_date">Preferred Move-in Date</label>
              <input
                id="check_in_date"
                type="date"
                name="check_in_date"
                value={form.check_in_date}
                onChange={handleChange}
                min={new Date().toISOString().split("T")[0]}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="duration_months">Duration of Stay</label>
              <select
                id="duration_months"
                name="duration_months"
                value={form.duration_months}
                onChange={handleChange}
              >
                <option value="1">1 Month</option>
                <option value="3">3 Months</option>
                <option value="6">6 Months</option>
                <option value="12">12 Months</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="persons">Number of Persons</label>
            <select
              id="persons"
              name="persons"
              value={form.persons}
              onChange={handleChange}
            >
              <option value="1">1 Person</option>
              <option value="2">2 Persons</option>
              <option value="3">3 Persons</option>
            </select>
          </div>

          <button type="submit" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit Booking Request"}
          </button>
        </form>

        {message && (
          <div className={`booking-feedback ${isSuccess ? "success" : "error"}`}>
            {isSuccess ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span>{message}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default Booking;
