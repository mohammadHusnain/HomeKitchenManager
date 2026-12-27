import { Money } from './Money.jsx'

/** Dishes, delivery and total of one order. */
export function TotalRows({ subtotal, delivery, total }) {
  return (
    <dl className="flex flex-col gap-1 border-t border-line pt-3">
      <div className="flex justify-between gap-4"><dt className="text-muted">Dishes</dt><dd><Money paisa={subtotal} /></dd></div>
      <div className="flex justify-between gap-4"><dt className="text-muted">Delivery</dt><dd>{delivery === 0 ? 'Free' : <Money paisa={delivery} />}</dd></div>
      <div className="flex justify-between gap-4 text-lg font-semibold"><dt>Total</dt><dd><Money paisa={total} /></dd></div>
    </dl>
  )
}
