import { db } from "../config/firebase";

// Error de validación del carrito (precio, extra o total que no coincide con la base).
// El controlador lo responde como 400, no como 500.
export class ErrorCarrito extends Error {}

type ItemCarrito = {
  product: { id: string; name: string; categoryLabel: string; size?: string; price: number };
  quantity: number;
  extras: { extraId: string; name: string; price: number; quantity: number }[];
};

type ProductoMenu = {
  category?: string;
  status?: string;
  priceMed?: number;
  priceGde?: number;
  priceSingle?: number;
};

type ExtraCatalogo = { price?: number; available?: boolean };

const aCentavos = (monto: number) => Math.round(monto * 100);
const sonIguales = (a: number, b: number) => Math.abs(a - b) < 0.005;

// Firestore no admite "/" en un id de documento; se rechaza antes de consultar.
const referencias = (ids: string[], coleccion: string) => {
  for (const id of ids) {
    if (id.includes("/") || id.length === 0) throw new ErrorCarrito(`Identificador inválido: ${id}`);
  }
  return ids.map((id) => db.collection(coleccion).doc(id));
};

// Recalcula el total del carrito con los precios de la base (menuItems y extras),
// nunca con los que manda el cliente. Lanza ErrorCarrito si algún precio, extra o
// categoría no coincide. Total = Σ(precio × cantidad) + Σ(extras × cantidad del extra) × cantidad del producto.
export const calcularTotalCarrito = async (cart: ItemCarrito[]): Promise<number> => {
  const idsProductos = [...new Set(cart.map((item) => item.product.id))];
  const idsExtras = [...new Set(cart.flatMap((item) => item.extras.map((extra) => extra.extraId)))];

  const snapsProductos = idsProductos.length ? await db.getAll(...referencias(idsProductos, "menuItems")) : [];
  const snapsExtras = idsExtras.length ? await db.getAll(...referencias(idsExtras, "extras")) : [];

  const productos = new Map(snapsProductos.map((s) => [s.id, s.data() as ProductoMenu | undefined]));
  const extras = new Map(snapsExtras.map((s) => [s.id, s.data() as ExtraCatalogo | undefined]));

  let centavos = 0;

  for (const item of cart) {
    const { product } = item;
    const producto = productos.get(product.id);

    if (!producto) throw new ErrorCarrito(`El producto no existe en el menú: ${product.name}`);
    if (producto.status === "Archivado") throw new ErrorCarrito(`El producto ya no está disponible: ${product.name}`);
    if (producto.category !== product.categoryLabel) {
      throw new ErrorCarrito(`La categoría de ${product.name} no coincide con el menú`);
    }

    const tamano = product.size;
    if (tamano !== undefined && tamano !== "MED" && tamano !== "GDE") {
      throw new ErrorCarrito(`Tamaño inválido para ${product.name}`);
    }

    const precioEsperado =
      tamano === "MED" ? producto.priceMed : tamano === "GDE" ? producto.priceGde : producto.priceSingle;
    if (typeof precioEsperado !== "number" || !sonIguales(precioEsperado, product.price)) {
      throw new ErrorCarrito(`Precio incorrecto para ${product.name}`);
    }

    let centavosExtras = 0;
    for (const extra of item.extras) {
      const catalogo = extras.get(extra.extraId);
      if (!catalogo) throw new ErrorCarrito(`El extra no existe: ${extra.name}`);
      if (catalogo.available !== true) throw new ErrorCarrito(`El extra ya no está disponible: ${extra.name}`);
      if (typeof catalogo.price !== "number" || !sonIguales(catalogo.price, extra.price)) {
        throw new ErrorCarrito(`Precio incorrecto para el extra ${extra.name}`);
      }
      centavosExtras += aCentavos(extra.price) * extra.quantity;
    }

    centavos += aCentavos(product.price) * item.quantity + centavosExtras * item.quantity;
  }

  return centavos / 100;
};

export const totalCoincide = (calculado: number, enviado: unknown) =>
  typeof enviado === "number" && sonIguales(calculado, enviado);
