import { notify } from '../components/ui/notify';
import { useEffect, useState } from 'react';
import {
  OrdersNavHeader,
  OrdersKanbanView,
  OrdersTableView,
  OrdersExceptionsView,
  OrderCancelModal,
  OrderChargeModal,
  useOrders,
  type OrderPaymentMethod,
} from '../features/orders';

interface Props {
  onNavigateToNewOrder?: () => void;
}

export default function OrdersPage({ onNavigateToNewOrder }: Props) {
  const {
    orders,
    exceptions,
    loading,
    error,
    reload,
    advanceStatus,
    changePaymentMethod,
    toggleItemPrepared,
    cancelOrder,
    resolveException,
  } = useOrders();
  const [viewMode, setViewMode] = useState<'tarjetas' | 'lista' | 'excepciones'>('tarjetas');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [originFilter, setOriginFilter] = useState('');
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [chargeOrderId, setChargeOrderId] = useState<string | null>(null);
  // 'cobrar' cobra (método y, en efectivo, monto); 'cambiar' solo cambia el método de un pedido cobrado.
  const [chargeMode, setChargeMode] = useState<'cobrar' | 'cambiar'>('cobrar');
  // Cambia cada vez que se abre el modal, para que empiece limpio (método y monto).
  const [chargeKey, setChargeKey] = useState(0);

  // Cada vez que se entra a Pedidos se vuelven a pedir, para ver los que llegaron desde la app.
  useEffect(() => {
    reload();
  }, [reload]);

  const filteredOrders = orders.filter((o) => {
    const matchesSearch =
      o.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.productsSummary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.customerName?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = !statusFilter || o.status === statusFilter;
    const matchesOrigin = !originFilter || o.origin === originFilter;
    return matchesSearch && matchesStatus && matchesOrigin;
  });

  const handleOpenCancel = (id: string) => {
    setSelectedOrderId(id);
    setCancelModalOpen(true);
  };

  const handleConfirmCancel = async () => {
    const id = selectedOrderId;
    setCancelModalOpen(false);
    setSelectedOrderId(null);
    if (!id) return;
    const result = await cancelOrder(id);
    if (!result.ok && result.reason) notify.error(result.reason);
  };

  // Marcar/desmarcar un producto como preparado; si el servidor falla, se avisa.
  const handleTogglePrepared = async (orderId: string, itemIndex: number) => {
    const result = await toggleItemPrepared(orderId, itemIndex);
    if (!result.ok && result.reason) notify.error(result.reason);
  };

  // Cuándo se pide cobro:
  // - mostrador: al pasar Nuevo → En preparación.
  // - pedidos de la app: ya en Listo y sin cobrar (no antes; en preparación no se cobra).
  // Las demás transiciones se intentan directo y, si el contexto las rechaza, se explica por qué.
  const abrirCobro = (orderId: string) => {
    setChargeMode('cobrar');
    setChargeKey((k) => k + 1);
    setChargeOrderId(orderId);
  };

  const handleAdvanceStatus = async (orderId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;
    const necesitaCobro =
      order.status === 'Nuevo'
        ? order.origin !== 'App'
        : order.origin === 'App' && order.status === 'Listo' && !order.paymentMethod;
    if (necesitaCobro) {
      abrirCobro(orderId);
      return;
    }
    const result = await advanceStatus(orderId);
    if (!result.ok && result.reason) notify.error(result.reason);
  };

  // Cambiar el método de un pedido de la app ya cobrado (ej. el cliente paga distinto al recoger).
  const handleChangePaymentMethod = (orderId: string) => {
    setChargeMode('cambiar');
    setChargeKey((k) => k + 1);
    setChargeOrderId(orderId);
  };

  const handleConfirmCharge = async (method: OrderPaymentMethod) => {
    if (!chargeOrderId) return;
    // Pedidos ya en Listo (cobro de la app o cambio de método): solo se registra el pago.
    // Mostrador al pasar Nuevo → En preparación: el cobro va junto con el cambio de estado.
    const enListo = orders.find((o) => o.id === chargeOrderId)?.status === 'Listo';
    const result =
      chargeMode === 'cambiar' || enListo
        ? await changePaymentMethod(chargeOrderId, method)
        : await advanceStatus(chargeOrderId, method);
    if (!result.ok && result.reason) {
      notify.error(result.reason);
      return;
    }
    setChargeOrderId(null);
  };

  const chargeOrder = orders.find((o) => o.id === chargeOrderId);

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      <OrdersNavHeader
        viewMode={viewMode}
        onChangeView={setViewMode}
        onGoToNewOrder={() => onNavigateToNewOrder?.()}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        exceptionsCount={exceptions.length}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        originFilter={originFilter}
        onOriginFilterChange={setOriginFilter}
      />

      {error && (
        <div role="alert" className="flex items-center justify-between gap-4 text-sm text-rose-700 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
          <span>{error}</span>
          <button onClick={reload} className="font-semibold underline cursor-pointer">
            Reintentar
          </button>
        </div>
      )}

      {loading && orders.length === 0 && <p className="text-sm text-slate-400">Cargando pedidos...</p>}

      {viewMode === 'tarjetas' && (
        <OrdersKanbanView
          orders={filteredOrders}
          onOpenCancelModal={handleOpenCancel}
          onAdvanceStatus={handleAdvanceStatus}
          onToggleItemPrepared={handleTogglePrepared}
          onChangePaymentMethod={handleChangePaymentMethod}
        />
      )}

      {viewMode === 'lista' && (
        <OrdersTableView
          orders={filteredOrders}
          onAdvanceStatus={handleAdvanceStatus}
          onOpenCancelModal={handleOpenCancel}
          onChangePaymentMethod={handleChangePaymentMethod}
        />
      )}

      {viewMode === 'excepciones' && (
        <OrdersExceptionsView exceptions={exceptions} onResolve={resolveException} />
      )}

      <OrderCancelModal
        isOpen={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        onConfirm={handleConfirmCancel}
      />

      <OrderChargeModal
        key={chargeKey}
        isOpen={!!chargeOrder}
        orderNumber={chargeOrder?.orderNumber}
        total={chargeOrder?.total ?? 0}
        mode={chargeMode}
        currentMethod={chargeOrder?.paymentMethod}
        onClose={() => setChargeOrderId(null)}
        onConfirm={handleConfirmCharge}
      />
    </div>
  );
}
