
import React, { useEffect, useState } from "react";

const API = "http://localhost:5000";

async function readResponse(response) {
  const text = await response.text();

  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Server returned an invalid response. Check backend connection.");
  }
}

function AdminDashboard() {
  const [data, setData] = useState({
    totalPGs: 0,
    totalUsers: 0,
    totalBookings: 0,
    bookings: []
  });

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [form, setForm] = useState({
    name: "",
    location: "",
    city: "",
    gender: "Boys",
    price: "",
    food: false,
    description: ""
  });

  const token = localStorage.getItem("token");

  const loadDashboard = async () => {
    try {
      const response = await fetch(`${API}/api/admin/dashboard`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const result = await readResponse(response);

      if (!response.ok) {
        throw new Error(result.message || "Unable to load dashboard.");
      }

      setData(result);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const addPG = async (e) => {
    e.preventDefault();

    if (saving) return;

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch(`${API}/api/admin/pgs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(form)
      });

      const result = await readResponse(response);

      if (!response.ok) {
        throw new Error(result.message || "Could not add PG.");
      }

      setMessage("PG added successfully!");

      setForm({
        name: "",
        location: "",
        city: "",
        gender: "Boys",
        price: "",
        food: false,
        description: ""
      });

      await loadDashboard();
      setRefreshKey((previous) => previous + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      const response = await fetch(`${API}/api/admin/bookings/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });

      const result = await readResponse(response);

      if (!response.ok) {
        throw new Error(result.message || "Could not update booking.");
      }

      setMessage("Booking status updated!");
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  };

  const deletePG = async (id) => {
    if (!window.confirm("Are you sure you want to delete this PG?")) return;

    try {
      const response = await fetch(`${API}/api/admin/pgs/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });

      const result = await readResponse(response);

      if (!response.ok) {
        throw new Error(result.message || "Could not delete PG.");
      }

      setMessage("PG deleted successfully!");
      await loadDashboard();
      setRefreshKey((previous) => previous + 1);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="admin-page">
      <div className="admin-header">
        <div>
          <span className="section-tag">STAYNEST MANAGEMENT</span>
          <h1>Admin Dashboard</h1>
          <p>Manage PG listings and student booking requests.</p>
        </div>
      </div>

      {error && <p className="admin-error">{error}</p>}
      {message && <p className="admin-message">{message}</p>}

      <div className="admin-stats">
        <div className="admin-stat">
          <h3>Total PGs</h3>
          <strong>{data.totalPGs}</strong>
        </div>

        <div className="admin-stat">
          <h3>Registered Users</h3>
          <strong>{data.totalUsers}</strong>
        </div>

        <div className="admin-stat">
          <h3>Booking Requests</h3>
          <strong>{data.totalBookings}</strong>
        </div>
      </div>

      <section className="admin-section">
        <h2>Add New PG</h2>

        <form
          className="admin-form"
          onSubmit={addPG}
          style={{ position: "relative", zIndex: 5, pointerEvents: "auto" }}
        >
          <input
            placeholder="PG Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />

          <input
            placeholder="Location"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            required
          />

          <input
            placeholder="City"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            required
          />

          <select
            value={form.gender}
            onChange={(e) => setForm({ ...form, gender: e.target.value })}
          >
            <option value="Boys">Boys</option>
            <option value="Girls">Girls</option>
            <option value="Co-ed">Co-ed</option>
          </select>

          <input
            type="number"
            min="1"
            placeholder="Monthly Rent"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            required
          />

          <label className="admin-food">
            <input
              type="checkbox"
              checked={form.food}
              onChange={(e) => setForm({ ...form, food: e.target.checked })}
            />
            Food Available
          </label>

          <textarea
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />

          <button
            type="submit"
            disabled={saving}
            style={{
              position: "relative",
              zIndex: 10,
              pointerEvents: "auto",
              cursor: saving ? "wait" : "pointer"
            }}
          >
            {saving ? "Adding PG..." : "Add PG Listing"}
          </button>
        </form>
      </section>

      <section className="admin-section">
        <h2>Booking Requests</h2>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>PG</th>
                <th>Check-in</th>
                <th>Persons</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {data.bookings.map((booking) => (
                <tr key={booking.booking_id}>
                  <td>
                    {booking.customer_name}
                    <br />
                    <small>{booking.email}</small>
                  </td>
                  <td>{booking.pg_name}</td>
                  <td>{String(booking.check_in_date).slice(0, 10)}</td>
                  <td>{booking.persons}</td>
                  <td>{booking.status}</td>
                  <td>
                    <select
                      value={booking.status}
                      onChange={(e) =>
                        updateStatus(booking.booking_id, e.target.value)
                      }
                    >
                      <option>Pending</option>
                      <option>Approved</option>
                      <option>Rejected</option>
                    </select>
                  </td>
                </tr>
              ))}

              {data.bookings.length === 0 && (
                <tr>
                  <td colSpan="6">No booking requests yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="admin-section">
        <h2>Manage PG Listings</h2>

        <div className="admin-list">
          <PGManagement
            key={refreshKey}
            onDelete={deletePG}
          />
        </div>
      </section>
    </main>
  );
}

function PGManagement({ onDelete }) {
  const [pgs, setPgs] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API}/api/pgs`)
      .then(async (response) => {
        const result = await readResponse(response);
        if (!response.ok) throw new Error("Could not load PG listings.");
        return result;
      })
      .then(setPgs)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <p>{error}</p>;
  if (pgs.length === 0) return <p>No PG listings available.</p>;

  return pgs.map((pg) => (
    <div className="admin-pg-row" key={pg.id}>
      <span>
        <strong>{pg.name}</strong>
        <small>{pg.city} · ₹{pg.price}/month</small>
      </span>

      <button type="button" onClick={() => onDelete(pg.id)}>
        Delete
      </button>
    </div>
  ));
}

export default AdminDashboard;
