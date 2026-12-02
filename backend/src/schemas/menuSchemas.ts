import { z } from "zod";

const productoBase = z
  .object({
    name: z.string().trim().min(1).max(120),
    category: z.string().trim().min(1).max(60),
    priceMed: z.number().nonnegative().optional(),
    priceGde: z.number().nonnegative().optional(),
    priceSingle: z.number().nonnegative().optional(),
    prepTime: z.string().trim().max(30),
    available: z.boolean(),
    status: z.enum(["Activo", "Inactivo", "Archivado"]),
    weekendOnly: z.boolean().optional(),
  })
  .strict();

// Un producto nuevo debe tener al menos un precio mayor a 0
export const crearProductoSchema = productoBase.refine(
  (datos) => (datos.priceMed ?? 0) > 0 || (datos.priceGde ?? 0) > 0 || (datos.priceSingle ?? 0) > 0,
  { message: "Indica al menos un precio mayor a 0", path: ["priceMed"] }
);

export const actualizarProductoSchema = productoBase.partial().refine((datos) => Object.keys(datos).length > 0, {
  message: "No hay campos para actualizar",
});
