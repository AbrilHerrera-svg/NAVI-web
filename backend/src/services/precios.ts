import { db } from "../config/firebase";

// Error de validación del carrito (precio, extra o total que no coincide con la base).
// El controlador lo responde como 400, no como 500.
export class ErrorCarrito extends Error {}

type ItemCarrito = {
  product: { id: string; name: string; categoryLabel: string; size?: string; price: number };
  quantity: number;
  extras: { extraId: string; name: string; price: number; quantity: number }[];
  modifiers?: { groupId: string; optionId: string; name: string; price: number }[];
};

type ProductoMenu = {
  category?: string;
  status?: string;
  priceMed?: number;
  priceGde?: number;
  priceSingle?: number;
  prepTime?: string;
};

type ExtraCatalogo = { price?: number; available?: boolean };

type GrupoModificadorCatalogo = {
  name?: string;
  active?: boolean;
  multipleSelection?: boolean;
  required?: boolean;
  appliesToCategories?: string[];
  options?: { id: string; price?: number; available?: boolean }[];
};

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

  // El catálogo de modificadores es chico: se leen los activos completos para poder exigir
  // los obligatorios que aplican a cada producto, aunque el cliente no los haya mandado.
  const gruposSnap = await db.collection("productModifiers").where("active", "==", true).get();
  const grupos = new Map(gruposSnap.docs.map((d) => [d.id, d.data() as GrupoModificadorCatalogo]));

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

    // Modificadores: cada opción se valida contra su grupo y se cobra por unidad del producto.
    const categoria = producto.category ?? "";
    const conteo = new Map<string, number>();
    const vistos = new Set<string>();
    let centavosModificadores = 0;

    for (const mod of item.modifiers ?? []) {
      const grupo = grupos.get(mod.groupId);
      if (!grupo) throw new ErrorCarrito(`El modificador no existe o está inactivo: ${mod.name}`);
      if (!grupo.appliesToCategories?.includes(categoria)) {
        throw new ErrorCarrito(`El modificador ${mod.name} no aplica a ${product.name}`);
      }
      const opcion = grupo.options?.find((o) => o.id === mod.optionId);
      if (!opcion) throw new ErrorCarrito(`La opción no existe: ${mod.name}`);
      if (opcion.available !== true) throw new ErrorCarrito(`La opción ya no está disponible: ${mod.name}`);
      if (typeof opcion.price !== "number" || !sonIguales(opcion.price, mod.price)) {
        throw new ErrorCarrito(`Precio incorrecto para la opción ${mod.name}`);
      }
      const clave = `${mod.groupId}/${mod.optionId}`;
      if (vistos.has(clave)) throw new ErrorCarrito(`Opción repetida: ${mod.name}`);
      vistos.add(clave);
      conteo.set(mod.groupId, (conteo.get(mod.groupId) ?? 0) + 1);
      centavosModificadores += aCentavos(opcion.price);
    }

    for (const [groupId, grupo] of grupos) {
      if (!grupo.appliesToCategories?.includes(categoria)) continue;
      const seleccionadas = conteo.get(groupId) ?? 0;
      if (grupo.multipleSelection !== true && seleccionadas > 1) {
        throw new ErrorCarrito(`Solo se puede elegir una opción en ${grupo.name ?? "un grupo"}`);
      }
      if (grupo.required === true && seleccionadas === 0) {
        throw new ErrorCarrito(`Falta elegir ${grupo.name ?? "un modificador"} para ${product.name}`);
      }
    }

    centavos +=
      aCentavos(product.price) * item.quantity +
      centavosExtras * item.quantity +
      centavosModificadores * item.quantity;
  }

  return centavos / 100;
};

// Minutos de preparación del carrito: el máximo prepTime ("10 min") de los productos
// pedidos, leído de menuItems. Los productos se preparan en paralelo, así que manda el más lento.
export const calcularMinutosPrepCarrito = async (cart: ItemCarrito[]): Promise<number> => {
  const idsProductos = [...new Set(cart.map((item) => item.product.id))];
  if (idsProductos.length === 0) return 0;

  const snaps = await db.getAll(...referencias(idsProductos, "menuItems"));
  let maximo = 0;
  for (const snap of snaps) {
    const prepTime = (snap.data() as ProductoMenu | undefined)?.prepTime;
    const minutos = typeof prepTime === "string" ? parseInt(prepTime, 10) : NaN;
    if (Number.isFinite(minutos) && minutos > maximo) maximo = minutos;
  }
  return maximo;
};

export const totalCoincide = (calculado: number, enviado: unknown) =>
  typeof enviado === "number" && sonIguales(calculado, enviado);
