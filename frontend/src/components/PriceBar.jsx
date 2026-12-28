import { cx } from '../lib/cx.js'
import { Money } from './Money.jsx'

const colors = { ingredients: 'bg-aubergine', cost: 'bg-aubergine', packaging: 'bg-turmeric', other: 'bg-control', profit: 'bg-coriander' }

/**
 * Splits a selling price into where the money goes.
 * Send ingredients, packaging and other. For old orders, where only the total cost is known, send cost.
 * If the cost is higher than the price, the bar shows the full cost, marks the price on it and names the loss.
 */
export function PriceBar({ price, ingredients = 0, packaging = 0, other = 0, cost, large = false, priceLabel = 'price' }) {
  const parts = cost === undefined
    ? [['ingredients', 'ingredients', ingredients], ['packaging', 'packaging', packaging], ['other', 'other cost', other]]
    : [['cost', 'cost', cost]]
  const totalCost = parts.reduce((sum, [, , amount]) => sum + amount, 0)
  const profit = price - totalCost
  const isLoss = profit < 0
  if (!isLoss) parts.push(['profit', 'profit', profit])

  const whole = Math.max(price, totalCost, 1)
  const pieces = parts.map(([key, label, amount], index) => ({
    key, label, amount,
    start: parts.slice(0, index).reduce((sum, [, , before]) => sum + before, 0) / whole,
    share: amount / whole,
  }))
  const priceAt = price / whole

  return (
    <div className="min-w-0">
      <div aria-hidden="true" className="relative overflow-x-clip">
        <div className={cx('relative overflow-hidden rounded-control bg-line', large ? 'h-bar-lg' : 'h-bar')}>
          {pieces.map((piece) => (
            <div key={piece.key} className={cx('absolute inset-0 origin-left transition-transform duration-menu', colors[piece.key])} style={{ transform: `translateX(${piece.start * 100}%) scaleX(${piece.share})` }} />
          ))}
          {pieces.slice(1).filter((piece) => piece.share > 0 && piece.start > 0).map((piece) => (
            <div key={piece.key} className="absolute inset-0 border-l-2 border-surface transition-transform duration-menu" style={{ transform: `translateX(${piece.start * 100}%)` }} />
          ))}
        </div>
        {isLoss && (
          <>
            <div className="absolute inset-y-0 left-0 w-full" style={{ transform: `translateX(${priceAt * 100}%)` }}>
              <div className="absolute -inset-y-1 left-0 w-1 -translate-x-1/2 rounded-full bg-ink ring-2 ring-surface" />
            </div>
            <div className="mt-1 h-1 origin-right rounded-full bg-danger" style={{ transform: `scaleX(${1 - priceAt})` }} />
          </>
        )}
      </div>
      <ul className={cx('mt-2 flex flex-wrap gap-x-4 gap-y-1', large ? 'text-base' : 'text-sm')}>
        {pieces.map((piece) => (
          <li key={piece.key} className="flex items-center gap-1">
            <span aria-hidden="true" className={cx('size-2 shrink-0 rounded-full', colors[piece.key])} />
            <span className="whitespace-nowrap"><Money paisa={piece.amount} className="font-semibold" /> {piece.label}</span>
          </li>
        ))}
        {isLoss && (
          <>
            <li className="flex items-center gap-1">
              <span aria-hidden="true" className="h-3 w-1 shrink-0 rounded-full bg-ink" />
              <span className="whitespace-nowrap"><Money paisa={price} className="font-semibold" /> {priceLabel}</span>
            </li>
            <li className="font-semibold whitespace-nowrap text-danger"><Money paisa={-profit} /> loss</li>
          </>
        )}
      </ul>
    </div>
  )
}
