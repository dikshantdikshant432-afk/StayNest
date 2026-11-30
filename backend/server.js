
const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || "staynest_development_secret_change_later";

const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10
});

function authenticateToken(req, res, next) {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Please login first." });
    }

    try {
        req.user = jwt.verify(header.split(" ")[1], JWT_SECRET);
        next();
    } catch (error) {
        return res.status(401).json({ message: "Invalid or expired login." });
    }
}

// Admin access: email must match ADMIN_EMAIL in .env
function adminOnly(req, res, next) {
    const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();

    if (!adminEmail || req.user.email.toLowerCase() !== adminEmail) {
        return res.status(403).json({ message: "Admin access only." });
    }

    next();
}

app.get("/", (req, res) => {
    res.send("StayNest Backend is running!");
});

// GET ALL PG LISTINGS
app.get("/api/pgs", async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT p.pg_id AS id, p.pg_name AS name, p.location, p.city,
            p.gender_allowed AS gender, p.monthly_rent AS price,
            p.food_available AS food, p.description, p.rating, p.verified,
            (SELECT MIN(r.room_type) FROM rooms r WHERE r.pg_id=p.pg_id) AS roomType,
            (SELECT COALESCE(SUM(r.available_beds),0) FROM rooms r WHERE r.pg_id=p.pg_id) AS availableBeds,
            GROUP_CONCAT(DISTINCT a.amenity_name ORDER BY a.amenity_name) AS amenities
            FROM pg_listings p
            LEFT JOIN pg_amenities pa ON p.pg_id=pa.pg_id
            LEFT JOIN amenities a ON pa.amenity_id=a.amenity_id
            GROUP BY p.pg_id ORDER BY p.pg_id
        `);

        res.json(rows.map(pg => ({
            ...pg,
            food: Boolean(pg.food),
            verified: Boolean(pg.verified),
            availableBeds: Number(pg.availableBeds) || 0,
            amenities: pg.amenities ? pg.amenities.split(",") : []
        })));
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Could not fetch PG listings." });
    }
});

// GET ONE PG
app.get("/api/pgs/:id", async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT p.pg_id AS id, p.pg_name AS name, p.location, p.city,
            p.gender_allowed AS gender, p.monthly_rent AS price,
            p.food_available AS food, p.description, p.rating, p.verified,
            (SELECT MIN(r.room_type) FROM rooms r WHERE r.pg_id=p.pg_id) AS roomType,
            (SELECT COALESCE(SUM(r.available_beds),0) FROM rooms r WHERE r.pg_id=p.pg_id) AS availableBeds,
            GROUP_CONCAT(DISTINCT a.amenity_name ORDER BY a.amenity_name) AS amenities
            FROM pg_listings p
            LEFT JOIN pg_amenities pa ON p.pg_id=pa.pg_id
            LEFT JOIN amenities a ON pa.amenity_id=a.amenity_id
            WHERE p.pg_id=?
            GROUP BY p.pg_id
        `, [req.params.id]);

        if (!rows.length) return res.status(404).json({ message: "PG not found." });

        const pg = rows[0];
        res.json({
            ...pg,
            food: Boolean(pg.food),
            verified: Boolean(pg.verified),
            availableBeds: Number(pg.availableBeds) || 0,
            amenities: pg.amenities ? pg.amenities.split(",") : []
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Could not fetch PG details." });
    }
});

// REGISTER
app.post("/api/auth/register", async (req, res) => {
    try {
        const { name, email, password, phone } = req.body;

        if (!name || !name.trim() || !email || !email.trim() || !password) {
            return res.status(400).json({ message: "Name, email and password are required." });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: "Password must contain at least 6 characters." });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanPhone = phone ? phone.trim().slice(0, 15) : null;

        const [existing] = await db.query(
            "SELECT user_id FROM staynest_users WHERE email=?",
            [cleanEmail]
        );

        if (existing.length) {
            return res.status(409).json({ message: "This email is already registered." });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await db.query(
            "INSERT INTO staynest_users (name,email,phone,password) VALUES (?,?,?,?)",
            [cleanName, cleanEmail, cleanPhone, hashedPassword]
        );

        const token = jwt.sign(
            { userId: result.insertId, name: cleanName, email: cleanEmail },
            JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.status(201).json({
            message: "Account created successfully!",
            token,
            user: {
                id: result.insertId,
                name: cleanName,
                email: cleanEmail,
                phone: cleanPhone || ""
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Registration failed." });
    }
});

// LOGIN
app.post("/api/auth/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required." });
        }

        const [rows] = await db.query(
            "SELECT * FROM staynest_users WHERE email=?",
            [email.trim().toLowerCase()]
        );

        if (!rows.length) {
            return res.status(401).json({ message: "Incorrect email or password." });
        }

        const user = rows[0];

        if (!(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: "Incorrect email or password." });
        }

        const token = jwt.sign(
            { userId: user.user_id, name: user.name, email: user.email },
            JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.json({
            message: "Login successful!",
            token,
            user: {
                id: user.user_id,
                name: user.name,
                email: user.email,
                phone: user.phone || ""
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Login failed." });
    }
});

// SAVE PG
app.post("/api/saved/:pgId", authenticateToken, async (req, res) => {
    try {
        const [pg] = await db.query(
            "SELECT pg_id FROM pg_listings WHERE pg_id=?",
            [req.params.pgId]
        );

        if (!pg.length) return res.status(404).json({ message: "PG not found." });

        await db.query(
            "INSERT IGNORE INTO staynest_saved_pgs (user_id,pg_id) VALUES (?,?)",
            [req.user.userId, req.params.pgId]
        );

        res.json({ message: "PG saved successfully!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Could not save PG." });
    }
});

// GET SAVED PGs
app.get("/api/saved", authenticateToken, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT p.pg_id AS id, p.pg_name AS name, p.location, p.city,
            p.gender_allowed AS gender, p.monthly_rent AS price,
            p.food_available AS food, p.description, p.rating, p.verified,
            GROUP_CONCAT(DISTINCT a.amenity_name ORDER BY a.amenity_name) AS amenities
            FROM staynest_saved_pgs s
            JOIN pg_listings p ON s.pg_id=p.pg_id
            LEFT JOIN pg_amenities pa ON p.pg_id=pa.pg_id
            LEFT JOIN amenities a ON pa.amenity_id=a.amenity_id
            WHERE s.user_id=?
            GROUP BY p.pg_id ORDER BY p.pg_id
        `, [req.user.userId]);

        res.json(rows.map(pg => ({
            ...pg,
            food: Boolean(pg.food),
            verified: Boolean(pg.verified),
            amenities: pg.amenities ? pg.amenities.split(",") : []
        })));
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Could not fetch saved PGs." });
    }
});

// REMOVE SAVED PG
app.delete("/api/saved/:pgId", authenticateToken, async (req, res) => {
    try {
        await db.query(
            "DELETE FROM staynest_saved_pgs WHERE user_id=? AND pg_id=?",
            [req.user.userId, req.params.pgId]
        );
        res.json({ message: "PG removed from saved list." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Could not remove saved PG." });
    }
});

// BOOKING REQUEST
app.post("/api/bookings", async (req, res) => {
    try {
        const { name, email, phone, pg_id, check_in_date, duration_months, persons } = req.body;

        const cleanName = name ? String(name).trim() : "";
        const cleanEmail = email ? String(email).trim() : "";
        const cleanPhone = phone ? String(phone).trim() : "";

        if (!cleanName || !cleanEmail || !cleanPhone || !pg_id || !check_in_date) {
            return res.status(400).json({ message: "Please fill in all required fields." });
        }

        if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
            return res.status(400).json({ message: "Enter a valid email." });
        }

        if (!/^\d{10}$/.test(cleanPhone)) {
            return res.status(400).json({ message: "Enter a valid 10-digit phone number." });
        }

        const [pg] = await db.query(
            "SELECT pg_id,pg_name FROM pg_listings WHERE pg_id=?",
            [pg_id]
        );

        if (!pg.length) return res.status(404).json({ message: "PG not found." });

        await db.query(`
            INSERT INTO staynest_booking_requests
            (customer_name,email,phone,pg_id,pg_name,check_in_date,duration_months,persons,status)
            VALUES (?,?,?,?,?,?,?,?,'Pending')
        `, [
            cleanName, cleanEmail, cleanPhone, pg[0].pg_id, pg[0].pg_name,
            check_in_date, Number(duration_months) || 1, Number(persons) || 1
        ]);

        res.status(201).json({ message: "Booking request submitted successfully!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Booking could not be submitted." });
    }
});

// ================= ADMIN APIs =================

// DASHBOARD STATISTICS AND BOOKINGS
app.get("/api/admin/dashboard", authenticateToken, adminOnly, async (req, res) => {
    try {
        const [[pgCount]] = await db.query(
            "SELECT COUNT(*) AS totalPGs FROM pg_listings"
        );

        const [[userCount]] = await db.query(
            "SELECT COUNT(*) AS totalUsers FROM staynest_users"
        );

        const [[bookingCount]] = await db.query(
            "SELECT COUNT(*) AS totalBookings FROM staynest_booking_requests"
        );

        const [bookings] = await db.query(`
            SELECT booking_id,customer_name,email,phone,pg_name,
            check_in_date,duration_months,persons,status,created_at
            FROM staynest_booking_requests
            ORDER BY created_at DESC
        `);

        res.json({
            totalPGs: pgCount.totalPGs,
            totalUsers: userCount.totalUsers,
            totalBookings: bookingCount.totalBookings,
            bookings
        });
    } catch (error) {
        console.error("Admin dashboard error:", error);
        res.status(500).json({ message: "Could not load admin dashboard." });
    }
});

// UPDATE BOOKING STATUS
app.put("/api/admin/bookings/:id", authenticateToken, adminOnly, async (req, res) => {
    try {
        const { status } = req.body;

        if (!["Pending", "Approved", "Rejected"].includes(status)) {
            return res.status(400).json({ message: "Invalid booking status." });
        }

        const [result] = await db.query(
            "UPDATE staynest_booking_requests SET status=? WHERE booking_id=?",
            [status, req.params.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({ message: "Booking not found." });
        }

        res.json({ message: "Booking status updated." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Could not update booking." });
    }
});

// ADD NEW PG
app.post("/api/admin/pgs", authenticateToken, adminOnly, async (req, res) => {
    try {
        const { name, location, city, gender, price, food, description } = req.body;

        if (!name || !location || !city || !gender || !price) {
            return res.status(400).json({ message: "Please fill in all required PG details." });
        }

        if (!["Boys", "Girls", "Co-ed"].includes(gender)) {
            return res.status(400).json({ message: "Select a valid category." });
        }

        const [result] = await db.query(`
            INSERT INTO pg_listings
            (pg_name,location,city,gender_allowed,monthly_rent,food_available,description,rating,verified)
            VALUES (?,?,?,?,?,?,?,0,0)
        `, [
            name.trim(), location.trim(), city.trim(), gender,
            Number(price), food ? 1 : 0, description || ""
        ]);

        res.status(201).json({
            message: "PG added successfully!",
            id: result.insertId
        });
    } catch (error) {
        console.error("Add PG error:", error);
        res.status(500).json({ message: "Could not add PG. Check your database columns." });
    }
});

// DELETE PG
app.delete("/api/admin/pgs/:id", authenticateToken, adminOnly, async (req, res) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [pg] = await connection.query(
            "SELECT pg_id FROM pg_listings WHERE pg_id=?",
            [req.params.id]
        );

        if (!pg.length) {
            await connection.rollback();
            return res.status(404).json({ message: "PG not found." });
        }

        await connection.query("DELETE FROM staynest_saved_pgs WHERE pg_id=?", [req.params.id]);
        await connection.query("DELETE FROM pg_amenities WHERE pg_id=?", [req.params.id]);
        await connection.query("DELETE FROM rooms WHERE pg_id=?", [req.params.id]);
        await connection.query("DELETE FROM review WHERE pg_id=?", [req.params.id]);
        await connection.query("DELETE FROM pg_listings WHERE pg_id=?", [req.params.id]);

        await connection.commit();
        res.json({ message: "PG deleted successfully." });
    } catch (error) {
        await connection.rollback();
        console.error("Delete PG error:", error);
        res.status(500).json({ message: "Could not delete PG. It may be linked to other records." });
    } finally {
        connection.release();
    }
});

// START SERVER
async function startServer() {
    try {
        const connection = await db.getConnection();

        await db.query(`
            CREATE TABLE IF NOT EXISTS staynest_booking_requests (
                booking_id INT AUTO_INCREMENT PRIMARY KEY,
                customer_name VARCHAR(100) NOT NULL,
                email VARCHAR(150) NOT NULL,
                phone VARCHAR(15) NOT NULL,
                pg_id INT NOT NULL,
                pg_name VARCHAR(150) NOT NULL,
                check_in_date DATE NOT NULL,
                duration_months INT DEFAULT 1,
                persons INT DEFAULT 1,
                status VARCHAR(30) DEFAULT 'Pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await db.query(`
            CREATE TABLE IF NOT EXISTS staynest_users (
                user_id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(150) NOT NULL UNIQUE,
                phone VARCHAR(15),
                password VARCHAR(255) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await db.query(`
            CREATE TABLE IF NOT EXISTS staynest_saved_pgs (
                saved_id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                pg_id INT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY unique_saved_pg (user_id,pg_id)
            )
        `);

        connection.release();

        app.listen(process.env.PORT || 5000, () => {
            console.log("MySQL database connected successfully!");
            console.log("StayNest backend running on http://localhost:5000");
        });
    } catch (error) {
        console.error("Database startup failed:", error.message);
    }
}

startServer();
