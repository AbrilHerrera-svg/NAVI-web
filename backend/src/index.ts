import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import authRoutes from "./routes/authRoutes";
import userRoutes from "./routes/userRoutes";
import menuRoutes from "./routes/menuRoutes";
import inventoryRoutes from "./routes/inventoryRoutes";
import orderRoutes from "./routes/orderRoutes";
import taskRoutes from "./routes/taskRoutes";
import cashRegisterRoutes from "./routes/cashRegisterRoutes";
import settingsRoutes from "./routes/settingsRoutes";
import extraRoutes from "./routes/extraRoutes";
import modifierRoutes from "./routes/modifierRoutes";
import ventasRoutes from "./routes/ventasRoutes";
import { verificarToken } from "./middleware/auth";

const app = express();
const PORT = process.env.PORT || 3000;

// cabeceras de seguridad (CSP, no-sniff, etc.)
app.use(helmet());

// permitir que el front (vite) y la app móvil en modo web hagan peticiones.
// En prod se restringe a CLIENT_ORIGIN; en dev se acepta cualquier puerto de
// localhost/127.0.0.1 (Flutter Web elige uno distinto cada vez que corres
// `flutter run`). Apps nativas (Android/iOS) no mandan Origin, así que esto
// no les afecta.
const origenesPermitidos = /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/;

app.use(
  cors({
    origin: (origen, callback) => {
      if (process.env.CLIENT_ORIGIN) {
        callback(null, origen === process.env.CLIENT_ORIGIN);
        return;
      }
      callback(null, !origen || origenesPermitidos.test(origen));
    },
  })
);

// limita el tamaño del body para evitar payloads gigantes (DoS)
app.use(express.json({ limit: "100kb" }));

// limita intentos por IP para frenar fuerza bruta / abuso
const limiteGeneral = rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false });
app.use(limiteGeneral);

// rutas (login y refresh tienen su propio límite, más estricto, dentro de authRoutes)
app.use("/api/auth", authRoutes);

// todo lo demás requiere una sesión de Firebase Auth válida
app.use("/api/users", verificarToken, userRoutes);
app.use("/api/menu", verificarToken, menuRoutes);
app.use("/api/inventory", verificarToken, inventoryRoutes);
app.use("/api/orders", verificarToken, orderRoutes);
app.use("/api/tasks", verificarToken, taskRoutes);
app.use("/api/cash-register", verificarToken, cashRegisterRoutes);
app.use("/api/settings", verificarToken, settingsRoutes);
app.use("/api/extras", verificarToken, extraRoutes);
app.use("/api/modifiers", verificarToken, modifierRoutes);
app.use("/api/ventas", ventasRoutes); // ya trae su propio verificarToken

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});