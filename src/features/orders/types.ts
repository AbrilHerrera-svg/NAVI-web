import type { ModifierGroup } from '../menu/types';

export interface ExtraOption {
  id: string;
  name: string;
  price: number;
}

export interface ProductItem {
  id: string;
  name: string;
  category: 'Bebidas' | 'Cocina' | 'Postres';
  categoryLabel: string;
  size?: string;
  price: number;
  // Grupos de modificadores que aplican al producto (leídos de /api/menu).
  modifiers?: ModifierGroup[];
}

export interface SelectedItemExtra {
  extraId: string;
  name: string;
  price: number;
  quantity: number;
}

// Una opción elegida de un grupo de modificadores (por unidad del producto).
export interface SelectedItemModifier {
  groupId: string;
  optionId: string;
  name: string;
  price: number;
}

export interface CartItem {
  product: ProductItem;
  quantity: number;
  extras: SelectedItemExtra[];
  modifiers?: SelectedItemModifier[];
  // Marcado por cocina/barra cuando ese renglón ya está preparado. El pedido solo puede
  // pasar a "Listo" cuando todos sus renglones están preparados.
  prepared?: boolean;
}

export type OrderStatus = 'Nuevo' | 'En preparación' | 'Listo' | 'Recogido' | 'Cancelado';
export type OrderOrigin = 'App' | 'Mostrador';
export type OrderPaymentMethod = 'Efectivo' | 'Terminal de tarjeta' | 'Transferencia';

export interface OrderItemRecord {
  id: string;
  orderNumber: string;
  origin: OrderOrigin;
  receivedTime: string;
  dueTime: string;
  dueStatusLabel?: string;
  dueStatusColor?: 'normal' | 'warning' | 'urgent' | 'ready';
  customerName?: string;
  productsSummary: string;
  total: number;
  status: OrderStatus;
  primaryActionLabel?: string;
  primaryActionColor?: 'default' | 'success';
  // Método con el que se cobró. Obligatorio para marcar el pedido como cobrado
  // (transición Nuevo → En preparación); sin método no se puede cobrar.
  paymentMethod?: OrderPaymentMethod;
  // Carrito estructurado del pedido, usado para descontar/restituir inventario al cobrar
  // o cancelar. Los pedidos sin receta registrada (ej. platillos de cocina) quedan sin
  // efecto en inventario aunque tengan línea aquí.
  cart?: CartItem[];
}

// Deriva la acción principal del pedido a partir de su estado actual,
// para que el botón siempre coincida con el estado real del servidor.
// Pedidos de la app: se aprueban (Nuevo → En preparación), se preparan y, ya listos, se cobran
// antes de entregarlos (Listo → Recogido). Mostrador cobra al crear la preparación.
export const getPrimaryAction = (
  status: OrderStatus,
  origin?: OrderOrigin,
  paymentMethod?: OrderPaymentMethod
): { label: string; color: 'default' | 'success' } | null => {
  switch (status) {
    case 'Nuevo':
      return origin === 'App'
        ? { label: 'Aprobar', color: 'default' }
        : { label: 'Cobrar', color: 'success' };
    case 'En preparación':
      return { label: 'Marcar listo', color: 'default' };
    case 'Listo':
      return origin === 'App' && !paymentMethod
        ? { label: 'Cobrar', color: 'success' }
        : { label: 'Entregar', color: 'default' };
    default:
      return null;
  }
};

export interface OrderExceptionItem {
  id: string;
  type: 'Producto agotado' | 'Pago rechazado' | 'No recogido' | 'Pedido duplicado';
  tag: string;
  tagColor: 'danger' | 'warning' | 'info' | 'ready';
  orderRef: string;
  description: string;
  metaLabel: string;
  metaValue: string;
  primaryAction: string;
  secondaryAction?: string;
}

// Lo que se manda en POST /api/orders (el backend asigna orderNumber y status "Nuevo").
export interface CreateOrderPayload {
  origin: OrderOrigin;
  receivedTime: string;
  dueTime: string;
  customerName?: string;
  productsSummary: string;
  total: number;
  paymentMethod?: OrderPaymentMethod;
  cart?: CartItem[];
}

// Lo que se manda en PUT /api/orders/:id (actualización parcial, al menos un campo).
export interface UpdateOrderPayload {
  status?: OrderStatus;
  paymentMethod?: OrderPaymentMethod;
  customerName?: string;
  cart?: CartItem[];
}
