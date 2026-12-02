import { Router } from "express";
import { getModificadores, postModificador, putModificador, deleteModificador } from "../controllers/modifierController";
import { ROLES_STAFF, requireRole } from "../middleware/auth";
import { validateBody, validateIdParam } from "../middleware/validate";
import { crearModificadorSchema, actualizarModificadorSchema } from "../schemas/modifierSchemas";

const router = Router();

// GET lo usa el flujo de pedidos para mostrar las opciones de cada producto;
// crear/editar/borrar modificadores es de staff.
router.get("/", getModificadores);
router.post("/", requireRole(...ROLES_STAFF), validateBody(crearModificadorSchema), postModificador);
router.put("/:id", requireRole(...ROLES_STAFF), validateIdParam("id"), validateBody(actualizarModificadorSchema), putModificador);
router.delete("/:id", requireRole(...ROLES_STAFF), validateIdParam("id"), deleteModificador);

export default router;
