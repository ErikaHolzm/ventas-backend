import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

// En la nube (TiDB Cloud) la conexión va cifrada y por el puerto 4000; en local, XAMPP en el 3306.
const usarSSL = process.env.DB_SSL === "true";

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: usarSSL ? { minVersion: "TLSv1.2", rejectUnauthorized: true } : undefined,
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,
  timezone: "-03:00",
});

// Hora de Uruguay en cada conexión: el servidor de la nube está en UTC, y sin esto
// después de las 21 h "hoy" (CURDATE) ya era mañana y el reporte del día salía vacío.
pool.on("connection", (conexion) => {
  conexion.query("SET time_zone = '-03:00'");
});

export default pool;
