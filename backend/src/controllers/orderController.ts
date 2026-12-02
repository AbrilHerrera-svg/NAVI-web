import type { Request, Response } from "express";
import {
  listarPedidos,
  buscarPedido,
  crearPedido,
  actualizarPedido,
  listarPedidosPorCliente,
} from "../models/orderModel";
import { buscarUsuarioPorUid } from "../models/userModel";
import { enviarNotificacion, mensajePorEstadoPedido } from "../services/notificaciones";
import { categoriaPedidoDe, type CategoriaMenu } from "../lib/categorias";
import { ErrorCarrito, calcularMinutosPrepCarrito, calcularTotalCarrito, totalCoincide } from "../services/precios";

// Hora de entrega = ahora + minutos de preparación, en formato HH:mm (el que usa el panel).
const horaDeEntrega = (minutos: number) => {
  const fecha = new Date(Date.now() + minutos * 60_000);
  return `${String(fecha.getHours()).padStart(2, "0")}:${String(fecha.getMinutes()).padStart(2, "0")}`;
};

// Fija product.category según la categoría real del menú, para que el cliente
// (que antes mandaba Bebidas para todo lo que no era cocina o postre) no pueda
// clasificar mal un producto.
const normalizarCarrito = <T extends { product: { categoryLabel: CategoriaMenu } }>(cart: T[]) =>
  cart.map((item) => ({
    ...item,
    product: { ...item.product, category: categoriaPedidoDe(item.product.categoryLabel) },
  }));

export const getPedidos = async (_req: Request, res: Response) => {
  try {
    res.json(await listarPedidos());
  } catch (error) {
    console.log(error);
    res.status(500).json({ mensaje: "Error en el servidor" });
  }
};

// Pedidos del cliente que llama (la app móvil): solo los suyos, filtrados
// por su propio uid de Firebase Auth, nunca por un id que mande el cliente.
export const getMisPedidos = async (req: Request, res: Response) => {
  try {
    res.json(await listarPedidosPorCliente(req.uid!));
  } catch (error) {
    console.log(error);
    res.status(500).json({ mensaje: "Error en el servidor" });
  }
};

export const getPedido = async (req: Request, res: Response) => {
  try {
    const pedido = await buscarPedido(req.params.id);
    if (!pedido) {
      res.status(404).json({ mensaje: "Pedido no encontrado" });
      return;
    }
    res.json(pedido);
  } catch (error) {
    console.log(error);
    res.status(500).json({ mensaje: "Error en el servidor" });
  }
};

export const postPedido = async (req: Request, res: Response) => {
  try {
    // Solo los pedidos creados desde la app quedan ligados al uid del
    // cliente; los de mostrador los registra el staff y no tienen dueño.
    // Sin carrito no hay forma de comprobar el total: el pedido se rechaza.
    if (!req.body.cart) {
      res.status(400).json({ mensaje: "El pedido debe incluir el carrito" });
      return;
    }

    const customerUid = req.body.origin === "App" ? req.uid : undefined;
    req.body.cart = normalizarCarrito(req.body.cart);

    // El total se recalcula con los precios de la base; el que manda el cliente solo se compara.
    const totalReal = await calcularTotalCarrito(req.body.cart);
    if (!totalCoincide(totalReal, req.body.total)) {
      res.status(400).json({ mensaje: "El total no coincide con los precios actuales", totalReal });
      return;
    }
    req.body.total = totalReal;

    // Pedidos de la app: la hora de entrega la calcula el servidor a partir del menú.
    // Los de mostrador los fija el staff a mano, así que no se tocan.
    if (req.body.origin === "App") {
      req.body.dueTime = horaDeEntrega(await calcularMinutosPrepCarrito(req.body.cart));
    }

    const pedido = await crearPedido(req.body, customerUid);
    res.status(201).json(pedido);
  } catch (error) {
    if (error instanceof ErrorCarrito) {
      res.status(400).json({ mensaje: error.message });
      return;
    }
    console.log(error);
    res.status(500).json({ mensaje: "Error en el servidor" });
  }
};

// Cambia estado, método de pago, etc. — un solo endpoint de actualización
// parcial, igual que users/menu. Si cambia el estado y el pedido es de un
// cliente de la app (tiene customerUid), le avisamos por push.
export const putPedido = async (req: Request, res: Response) => {
  try {
    const pedidoAntes = req.body.status
      ? ((await buscarPedido(req.params.id)) as {
          customerUid?: string;
          orderNumber?: string;
          origin?: string;
          pagado?: boolean;
        } | null)
      : null;

    // Los pedidos de la app se cobran ya listos: no pueden entregarse sin cobro.
    const cobraEnEstaActualizacion = Boolean(req.body.paymentMethod);
    if (
      req.body.status === "Recogido" &&
      pedidoAntes?.origin === "App" &&
      !pedidoAntes.pagado &&
      !cobraEnEstaActualizacion
    ) {
      res.status(400).json({ mensaje: "Cobra el pedido antes de entregarlo" });
      return;
    }

    // Cobrar = el panel manda paymentMethod; a partir de ahí el pedido cuenta
    // como venta. Se marca en el servidor para que el cliente no pueda fijarlo.
    // Si cambia el carrito, el total se recalcula desde la base (no se acepta el del cliente).
    if (req.body.cart) {
      req.body.cart = normalizarCarrito(req.body.cart);
      req.body.total = await calcularTotalCarrito(req.body.cart);
    }
    const cambios = req.body.paymentMethod ? { ...req.body, pagado: true } : req.body;
    await actualizarPedido(req.params.id, cambios);

    if (req.body.status && pedidoAntes?.customerUid) {
      const cliente = await buscarUsuarioPorUid(pedidoAntes.customerUid);
      if (cliente?.fcmToken) {
        await enviarNotificacion(
          cliente.fcmToken,
          `Pedido ${pedidoAntes.orderNumber ?? ""}`.trim(),
          mensajePorEstadoPedido(req.body.status),
          { pedidoId: req.params.id }
        );
      }
    }

    res.json({ ok: true });
  } catch (error) {
    if (error instanceof ErrorCarrito) {
      res.status(400).json({ mensaje: error.message });
      return;
    }
    console.log(error);
    res.status(500).json({ mensaje: "Error en el servidor" });
  }
};

// Un cliente de la app cancela su propio pedido, solo mientras siga "Nuevo"
// (todavía no entra a preparación). El staff cancela desde putPedido
// (status: "Cancelado") en vez de borrar el documento.
export const deletePedido = async (req: Request, res: Response) => {
  try {
    const pedido = (await buscarPedido(req.params.id)) as
      | { customerUid?: string; status?: string }
      | null;

    if (!pedido) {
      res.status(404).json({ mensaje: "Pedido no encontrado" });
      return;
    }

    if (pedido.customerUid !== req.uid) {
      res.status(403).json({ mensaje: "No puedes cancelar un pedido que no es tuyo" });
      return;
    }

    if (pedido.status !== "Nuevo") {
      res.status(400).json({ mensaje: "Este pedido ya no se puede cancelar" });
      return;
    }

    await actualizarPedido(req.params.id, { status: "Cancelado" });
    res.json({ ok: true });
  } catch (error) {
    console.log(error);
    res.status(500).json({ mensaje: "Error en el servidor" });
  }
};

// Mensaje manual del staff a UN pedido (no una promoción a todos). Solo
// sirve si el pedido es de un cliente de la app (tiene customerUid y token).
export const postNotificarPedido = async (req: Request, res: Response) => {
  try {
    const pedido = (await buscarPedido(req.params.id)) as { customerUid?: string } | null;
    if (!pedido) {
      res.status(404).json({ mensaje: "Pedido no encontrado" });
      return;
    }

    if (!pedido.customerUid) {
      res.status(400).json({ mensaje: "Este pedido no es de un cliente de la app" });
      return;
    }

    const cliente = await buscarUsuarioPorUid(pedido.customerUid);
    if (!cliente?.fcmToken) {
      res.status(400).json({ mensaje: "El cliente no tiene notificaciones activas" });
      return;
    }

    await enviarNotificacion(cliente.fcmToken, req.body.title, req.body.body, {
      pedidoId: req.params.id,
    });
    res.json({ ok: true });
  } catch (error) {
    console.log(error);
    res.status(500).json({ mensaje: "Error en el servidor" });
  }
};
