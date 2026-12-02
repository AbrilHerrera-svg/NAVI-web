import { Router } from "express";
import { obtenerVentas } from "../controllers/ventasController";
import { ROLES_STAFF, requireRole, verificarToken } from "../middleware/auth";

const router = Router();

// GET /api/ventas?periodo=hoy|ayer|semana|mes  (solo personal; los clientes reciben 403)
router.get("/", verificarToken, requireRole(...ROLES_STAFF), obtenerVentas);

export default router;
