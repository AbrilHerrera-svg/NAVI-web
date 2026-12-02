import { Timestamp } from "firebase-admin/firestore";
import { db } from "../config/firebase";

// ---------- tipos de lo que hay en Firestore (ver "Esquema de Base de Datos") ----------

export interface ItemOrden {
  cantidad: number;
  itemID: string;
  nombre: string;
  notas: string;
  precioUnitario: number;
}

export interface Orden {
  id: string;
  clienteNombre: string;
  creadoEn: Date | null;
  estado: string;
  horaRecoleccion: Date | null;
  items: ItemOrden[];
  mesaNumero: number | null;
  metodoPago: string;
  pagado: boolean;
  subtotal: number;
  tipo: string;
  total: number;
}

export interface PlatilloMenu {
  id: string;
  nombre: string;
  categoria: string;
  disponible: boolean;
  precio: number;
  tiempoPrepMinutos: number | null;
}

export interface Insumo {
  id: string;
  insumo: string;
  stockActual: number;
  stockMinimo: number;
  unidad: string;
  costoUnitario: number;
}

export interface CorteCaja {
  id: string;
  fechaApertura: Date | null;
  fechaCierre: Date | null;
  diferencia: number;
  fondoInicial: number;
}

// ---------- helpers de lectura segura ----------

const aFecha = (valor: unknown): Date | null => {
  if (valor instanceof Timestamp) return valor.toDate();
  if (valor instanceof Date) return valor;
  return null;
};

const aNumero = (valor: unknown): number =>
  typeof valor === "number" && Number.isFinite(valor) ? valor : 0;

const aTexto = (valor: unknown): string => (typeof valor === "string" ? valor : "");

// Los pedidos de la app móvil no mandan "cart", solo un resumen con formato
// "Nombre x2, Otro x1" (ver servicio_pedidos.dart). Lo convertimos en renglones.
// No hay id ni precio por producto, así que el nombre hace de id.
const desglosarResumen = (resumen: string): ItemOrden[] =>
  resumen
    .split(",")
    .map((parte) => parte.trim())
    .filter((parte) => parte.length > 0)
    .map((parte) => {
      const coincidencia = parte.match(/^(.*)\sx(\d+)$/);
      const nombre = (coincidencia ? coincidencia[1] : parte).trim();
      const cantidad = coincidencia ? Number(coincidencia[2]) : 1;
      return { cantidad, itemID: nombre, nombre, notas: "", precioUnitario: 0 };
    });

// ---------- consultas ----------

// Pedidos creados entre "desde" (incluido) y "hasta" (excluido)
export const ordenesEntre = async (desde: Date, hasta: Date): Promise<Orden[]> => {
  const snap = await db
    .collection("orders")
    .where("creadoEn", ">=", Timestamp.fromDate(desde))
    .where("creadoEn", "<", Timestamp.fromDate(hasta))
    .get();

  return snap.docs.map((doc) => {
    const d = doc.data();
    // Los pedidos se guardan con los campos de orderModel/orderController:
    // "cart" trae { product, quantity } por renglón (si el pedido es de la app,
    // solo viene "productsSummary" y no hay desglose por producto).
    const carrito = Array.isArray(d.cart) ? (d.cart as Record<string, unknown>[]) : [];
    const items: ItemOrden[] =
      carrito.length > 0
        ? carrito.map((linea) => {
            const producto = (linea.product ?? {}) as Record<string, unknown>;
            return {
              cantidad: aNumero(linea.quantity),
              itemID: aTexto(producto.id),
              nombre: aTexto(producto.name),
              notas: "",
              precioUnitario: aNumero(producto.price),
            };
          })
        : desglosarResumen(aTexto(d.productsSummary));

    return {
      id: doc.id,
      clienteNombre: aTexto(d.customerName),
      creadoEn: aFecha(d.creadoEn),
      estado: aTexto(d.status),
      horaRecoleccion: null,
      items,
      mesaNumero: null,
      metodoPago: aTexto(d.paymentMethod),
      pagado: d.pagado === true,
      subtotal: aNumero(d.total),
      tipo: aTexto(d.origin),
      total: aNumero(d.total),
    };
  });
};

export const menuCompleto = async (): Promise<PlatilloMenu[]> => {
  // La colección real del menú es "menuItems" (ver menuModel.ts)
  const snap = await db.collection("menuItems").get();
  return snap.docs.map((doc) => {
    const d = doc.data();
    const minutos = typeof d.prepTime === "string" ? parseInt(d.prepTime, 10) : NaN;
    return {
      id: doc.id,
      nombre: aTexto(d.name),
      categoria: aTexto(d.category),
      // si el campo no existe se asume disponible
      disponible: d.available !== false,
      precio: aNumero(d.priceSingle),
      tiempoPrepMinutos: Number.isFinite(minutos) ? minutos : null,
    };
  });
};

export const inventarioCompleto = async (): Promise<Insumo[]> => {
  const snap = await db.collection("inventory").get();
  return snap.docs.map((doc) => {
    const d = doc.data();
    return {
      id: doc.id,
      insumo: aTexto(d.insumo),
      stockActual: aNumero(d.stockActual),
      stockMinimo: aNumero(d.stockMinimo),
      unidad: aTexto(d.unidad),
      costoUnitario: aNumero(d.costoUnitario),
    };
  });
};

// El corte de caja más reciente (por fecha de apertura)
export const ultimoCorteDeCaja = async (): Promise<CorteCaja | null> => {
  const snap = await db
    .collection("cash_cuts")
    .orderBy("fechaApertura", "desc")
    .limit(1)
    .get();

  const doc = snap.docs[0];
  if (!doc) return null;
  const d = doc.data();
  return {
    id: doc.id,
    fechaApertura: aFecha(d.fechaApertura),
    fechaCierre: aFecha(d.fechaCierre),
    diferencia: aNumero(d.diferencia),
    fondoInicial: aNumero(d.fondoInicial),
  };
};
