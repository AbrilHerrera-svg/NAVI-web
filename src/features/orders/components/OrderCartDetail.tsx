import type { CartItem } from '../types';

// Desglose de un pedido: por cada producto con extras o modificadores, muestra sus add-ons.
// Los renglones sin extras no se muestran (el resumen de productos ya los nombra).
export const OrderCartDetail = ({ cart }: { cart?: CartItem[] }) => {
  if (!cart) return null;

  return (
    <>
      {cart.map((item, idx) => {
        const modificadores = item.modifiers ?? [];
        if (item.extras.length === 0 && modificadores.length === 0) return null;
        return (
          <div key={idx} className="mt-1.5 pl-2 border-l-2 border-[#5960A1]/30">
            <p className="text-[11px] font-semibold text-slate-600">
              {item.quantity} × {item.product.name} {item.product.size || ''}
            </p>
            {modificadores.map((mod, mIdx) => (
              <p key={`m-${mIdx}`} className="text-[11px] text-[#5960A1]">
                • {mod.name}
              </p>
            ))}
            {item.extras.map((ex, eIdx) => (
              <p key={`e-${eIdx}`} className="text-[11px] text-[#5960A1]">
                + {ex.name} ×{ex.quantity}
              </p>
            ))}
          </div>
        );
      })}
    </>
  );
};
