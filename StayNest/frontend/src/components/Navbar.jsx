import { Link, useLocation, useNavigate } from "react-router-dom";
import { House, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";

function getStoredUser() {
  try {
    const storedUser = localStorage.getItem("user");
    return storedUser ? JSON.parse(storedUser) : null;
  } catch {
    localStorage.removeItem("user");
    return null;
  }
}

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState(() => getStoredUser());
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const updateUser = () => {
      setUser(getStoredUser());
    };

    updateUser();
    window.addEventListener("authChanged", updateUser);
    window.addEventListener("storage", updateUser);

    return () => {
      window.removeEventListener("authChanged", updateUser);
      window.removeEventListener("storage", updateUser);
    };
  }, []);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.dispatchEvent(new Event("authChanged"));
    setMenuOpen(false);
    if (location.pathname === "/saved") {
      navigate("/");
    }
  };

  return (
    <nav className="navbar">
      <Link to="/" className="logo" onClick={() => setMenuOpen(false)}>
        <span className="logo-icon"><House size={22} /></span>
        <span>Stay<span>Nest</span></span>
      </Link>

      <div className={`nav-links ${menuOpen ? "open" : ""}`}>
        <Link to="/" onClick={() => setMenuOpen(false)}>Home</Link>
        <Link to="/explore" onClick={() => setMenuOpen(false)}>Explore PGs</Link>

        {user ? (
          <>
            <Link to="/saved" onClick={() => setMenuOpen(false)}>Saved PGs</Link>
            <span className="nav-user">Hi, {user.name}</span>
            <button type="button" className="nav-logout" onClick={logout}>
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" onClick={() => setMenuOpen(false)}>Login</Link>
            <Link to="/register" onClick={() => setMenuOpen(false)}>Register</Link>
          </>
        )}
      </div>

      {!user && (
        <Link to="/register" className="nav-button" onClick={() => setMenuOpen(false)}>
          Get Started
        </Link>
      )}

      <button
        type="button"
        className="menu-toggle"
        aria-label="Toggle navigation menu"
        onClick={() => setMenuOpen(!menuOpen)}
      >
        {menuOpen ? <X /> : <Menu />}
      </button>
    </nav>
  );
}

export default Navbar;
