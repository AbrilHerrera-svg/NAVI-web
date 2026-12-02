import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { ModifierGroup } from '../../menu/types';
import type { ProductItem, SelectedItemExtra, SelectedItemModifier } from '../types';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import { useExtras } from '../../extras';

interface Props {
  product: ProductItem;
  initialExtras?: SelectedItemExtra[];
  initialModifiers?: SelectedItemModifier[];
  isEditing?: boolean;
  onBack: () => void;
  onConfirm: (extras: SelectedItemExtra[], modifiers: SelectedItemModifier[]) => void;
}

export const OrderExtrasView = ({
  product,
  initialExtras = [],
  initialModifiers = [],
  isEditing = false,
  onBack,
  onConfirm,
}: Props) => {
  const { items: catalogo, loading } = useExtras();
  // Solo los que el staff dejó disponibles aparecen al armar un pedido.
  const availableToppings = catalogo.filter((extra) => extra.available);
  const grupos: ModifierGroup[] = product.modifiers ?? [];

  const [counts, setCounts] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const ex of initialExtras) initial[ex.extraId] = ex.quantity;
    return initial;
  });

  // Opciones elegidas por grupo (groupId -> optionIds). Un grupo de selección única guarda a lo más una.
  const [elegidos, setElegidos] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    for (const mod of initialModifiers) initial[mod.groupId] = [...(initial[mod.groupId] ?? []), mod.optionId];
    return initial;
  });

  const updateCount = (id: string, delta: number) => {
    setCounts((prev) => {
      const current = prev[id] || 0;
      const next = Math.max(0, current + delta);
      return { ...prev, [id]: next };
    });
  };

  const toggleOpcion = (grupo: ModifierGroup, optionId: string) => {
    setElegidos((prev) => {
      const actual = prev[grupo.id] ?? [];
      if (actual.includes(optionId)) return { ...prev, [grupo.id]: actual.filter((id) => id !== optionId) };
      if (!grupo.multipleSelection) return { ...prev, [grupo.id]: [optionId] };
      return { ...prev, [grupo.id]: [...actual, optionId] };
    });
  };

  const modificadoresElegidos: SelectedItemModifier[] = grupos.flatMap((grupo) =>
    (elegidos[grupo.id] ?? []).flatMap((optionId) => {
      const op = grupo.options.find((o) => o.id === optionId);
      return op ? [{ groupId: grupo.id, optionId: op.id, name: op.name, price: op.price }] : [];
    })
  );

  const faltanRequeridos = grupos.some((g) => g.required && (elegidos[g.id] ?? []).length === 0);

  const totalModificadores = modificadoresElegidos.reduce((acc, m) => acc + m.price, 0);

  const totalExtras = availableToppings.reduce(
    (acc, top) => acc + (counts[top.id] || 0) * top.price,
    0
  ) + totalModificadores;

  const handleSave = () => {
    const selectedExtras: SelectedItemExtra[] = availableToppings
      .filter((top) => (counts[top.id] || 0) > 0)
      .map((top) => ({
        extraId: top.id,
        name: top.name,
        price: top.price,
        quantity: counts[top.id],
      }));
    onConfirm(selectedExtras, modificadoresElegidos);
  };

  return (
    <div className="flex-1 space-y-6">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Regresar al pedido"
          title="Regresar al pedido"
          className="mt-1 w-9 h-9 shrink-0 flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
        <h1 className="text-2xl font-bold text-slate-900">{isEditing ? 'Editar extras' : 'Agregar extras'}</h1>
        <p className="text-sm text-slate-400 mt-1">
          {product.name} {product.size ? `${product.size} · ` : ''}${product.price} · elige los toppings
        </p>
        </div>
      </div>

      {grupos.length > 0 && (
        <Card className="shadow-xs space-y-6">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100">
            <span className="font-bold text-sm text-slate-800">Modificadores</span>
            <span className="text-xs text-slate-400">
              {faltanRequeridos ? 'Falta elegir una opción obligatoria' : 'Según el producto'}
            </span>
          </div>
          {grupos.map((grupo) => (
            <div key={grupo.id} className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-700">{grupo.name}</span>
                <span className="text-[11px] text-slate-400">
                  {grupo.multipleSelection ? 'Varios' : 'Uno'}
                  {grupo.required ? ' · Obligatorio' : ''}
                </span>
              </div>
              <ul className="space-y-1">
                {grupo.options.map((op) => {
                  const seleccionada = (elegidos[grupo.id] ?? []).includes(op.id);
                  return (
                    <li key={op.id}>
                      <button
                        type="button"
                        disabled={!op.available}
                        onClick={() => toggleOpcion(grupo, op.id)}
                        className={`w-full flex justify-between items-center text-sm px-3 py-2 rounded-lg border transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
                          seleccionada
                            ? 'border-[#5960A1] bg-[#5960A1]/5 text-[#5960A1] font-semibold'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={`w-4 h-4 border flex items-center justify-center ${
                              grupo.multipleSelection ? 'rounded-sm' : 'rounded-full'
                            } ${seleccionada ? 'border-[#5960A1] bg-[#5960A1]' : 'border-slate-300'}`}
                          />
                          {op.name}
                          {!op.available && <span className="text-[10px] text-rose-500">Agotado</span>}
                        </span>
                        <span className="text-xs font-semibold">{op.price > 0 ? `+$${op.price}` : 'Sin costo'}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </Card>
      )}

      {product.category === 'Bebidas' && (
      <Card className="shadow-xs space-y-6">
        <div className="flex justify-between items-center pb-2 border-b border-slate-100">
          <span className="font-bold text-sm text-slate-800">Toppings extra</span>
          <span className="text-xs text-slate-400">Opcional</span>
        </div>

        {loading && <p className="text-sm text-slate-400">Cargando extras...</p>}
        {!loading && availableToppings.length === 0 && (
          <p className="text-sm text-slate-400">Todavía no hay extras disponibles.</p>
        )}

        <div className="space-y-4">
          {availableToppings.map((top) => {
            const count = counts[top.id] || 0;
            return (
              <div key={top.id} className="flex justify-between items-center py-2 border-b border-slate-50 last:border-none">
                <span className="text-sm text-slate-700 font-medium">{top.name}</span>
                <div className="flex items-center gap-4">
                  <span className="text-xs text-slate-500 font-semibold">${top.price}</span>
                  <div className="flex items-center gap-3 border border-slate-200 rounded-lg px-2 py-1">
                    <button
                      onClick={() => updateCount(top.id, -1)}
                      className="text-slate-400 hover:text-slate-700 text-sm font-bold cursor-pointer"
                    >
                      -
                    </button>
                    <span className="text-xs font-bold text-slate-800 w-4 text-center">{count}</span>
                    <button
                      onClick={() => updateCount(top.id, 1)}
                      className="text-slate-400 hover:text-slate-700 text-sm font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-between items-center pt-4 border-t border-slate-100">
          <span className="font-bold text-sm text-slate-800">
            Total de extras ${totalExtras.toFixed(2)}
          </span>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={onBack} className="px-4 py-2">
              Regresar al pedido
            </Button>
            <Button onClick={handleSave} disabled={faltanRequeridos} className="px-5 py-2 disabled:bg-slate-300 disabled:cursor-not-allowed">
              {isEditing ? 'Guardar cambios' : 'Agregar al pedido'}
            </Button>
          </div>
        </div>
      </Card>
      )}
    </div>
  );
};