import { z } from "zod";
import { CATEGORIAS_MENU } from "../lib/categorias";

const categoria = z.enum(CATEGORIAS_MENU);

const opcionSchema = z
  .object({
    id: z.string().trim().min(1).max(100).regex(/^[a-z0-9_]+$/, "Usa minúsculas, números y guion bajo"),
    name: z.string().trim().min(1).max(120),
    price: z.number().nonnegative(),
    available: z.boolean(),
  })
  .strict();

const modificadorBase = z
  .object({
    name: z.string().trim().min(1).max(120),
    appliesToCategories: z.array(categoria).min(1).max(CATEGORIAS_MENU.length),
    multipleSelection: z.boolean(),
    required: z.boolean(),
    active: z.boolean(),
    options: z.array(opcionSchema).min(1).max(50),
  })
  .strict();

export const crearModificadorSchema = modificadorBase;

export const actualizarModificadorSchema = modificadorBase
  .partial()
  .refine((datos) => Object.keys(datos).length > 0, { message: "No hay campos para actualizar" });
