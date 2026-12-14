import express from "express";
import cors from "cors";
import db from "./config/db.js";

import pedidosRoutes from "./routes/pedidos.js";
import productosRoutes from "./routes/productos.js";
import usuariosRoutes from "./routes/usuarios.js";
import categoriasRoutes from "./routes/categorias.js";
 

const app = express();

// Middlewares globales
app.use(cors());
app.use(express.json());


app.get("/", (req, res) => {
  res.json({ message: "Backend funcionando correctamente " });
});

// Chequeo de salud: hace una consulta real a la base. Vercel lo llama una vez por día (ver vercel.json)
// para que la base en la nube siempre tenga actividad y no quede pausada, como pasó con otra app.
app.get("/api/salud", async (req, res) => {
  try {
    await db.query("SELECT 1");
    res.json({ estado: "ok", base: "conectada" });
  } catch (error) {
    console.error("Chequeo de salud: la base no responde", error.message);
    res.status(503).json({ estado: "error", base: "sin conexión" });
  }
});

app.use("/api/categorias", categoriasRoutes);
app.use("/api/productos", productosRoutes);
app.use("/api/usuarios", usuariosRoutes);
app.use("/api/pedidos", pedidosRoutes);

export default app;
