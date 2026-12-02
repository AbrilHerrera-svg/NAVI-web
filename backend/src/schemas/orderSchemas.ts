import { z } from "zod";
import { CATEGORIAS_MENU } from "../lib/categorias";

const productoSchema = z
  .object({
    id: z.string().trim().min(1).max(200),
    name: z.string().trim().min(1).max(120),
    // Opcional: el servidor lo recalcula siempre a partir de categoryLabel (ver orderController).
    category: z.enum(["Bebidas", "Cocina", "Postres"]).optional(),
    // Categoría real del menú (menuItems.category); debe existir en la base.
    categoryLabel: z.enum(CATEGORIAS_MENU),
    size: z.string().trim().max(30).optional(),
    price: z.number().nonnegative(),
  })
  .strict();

const extraSchema = z
  .object({
    extraId: z.string().trim().min(1).max(200),
    name: z.string().trim().min(1).max(120),
    price: z.number().nonnegative(),
    quantity: z.number().int().positive(),
  })
  .strict();

// Opción elegida de un grupo de modificadores (productModifiers). El precio lo vuelve a
// validar el servidor contra la base (ver services/precios.ts).
const modificadorSchema = z
  .object({
    groupId: z.string().trim().min(1).max(200),
    optionId: z.string().trim().min(1).max(100),
    name: z.string().trim().min(1).max(120),
    price: z.number().nonnegative(),
  })
  .strict();

const cartItemSchema = z
  .object({
    product: productoSchema,
    quantity: z.number().int().positive(),
    extras: z.array(extraSchema).max(50),
    modifiers: z.array(modificadorSchema).max(50).optional(),
    prepared: z.boolean().optional(),
  })
  .strict();

export const crearPedidoSchema = z
  .object({
    origin: z.enum(["App", "Mostrador"]),
    receivedTime: z.string().trim().max(30),
    dueTime: z.string().trim().max(30),
    customerName: z.string().trim().max(120).optional(),
    productsSummary: z.string().trim().max(500),
    total: z.number().nonnegative(),
    paymentMethod: z.enum(["Efectivo", "Terminal de tarjeta", "Transferencia"]).optional(),
    cart: z.array(cartItemSchema).max(100).optional(),
  })
  .strict();

// Mensaje manual del staff a UN pedido (ej. "tu pedido se retrasó 10 min"),
// no una promoción general a todos los clientes.
export const notificarPedidoSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    body: z.string().trim().min(1).max(300),
  })
  .strict();

export const actualizarPedidoSchema = z
  .object({
    status: z.enum(["Nuevo", "En preparación", "Listo", "Recogido", "Cancelado"]).optional(),
    paymentMethod: z.enum(["Efectivo", "Terminal de tarjeta", "Transferencia"]).optional(),
    customerName: z.string().trim().max(120).optional(),
    cart: z.array(cartItemSchema).max(100).optional(),
  })
  .strict()
  .refine((datos) => Object.keys(datos).length > 0, { message: "No hay campos para actualizar" });
