import { Badge } from './Badge.jsx'
import { Money } from './Money.jsx'
import { NumberInput } from './Inputs.jsx'
import { DishPhoto } from './Photo.jsx'
import { cx } from '../lib/cx.js'

const leftText = (count) => (count === 1 ? '1 portion left' : `${count} portions left`)

/** One dish on the public menu: a row on a phone, a card with a large photo on wider screens. */
export function MenuDish({ dish, quantity, onChange, disabled = false }) {
  const isSoldOut = dish.portions_left === 0
  return (
    <li className={cx('flex min-w-0 gap-4 rounded-card border-2 bg-surface p-3 transition-colors sm:flex-col', quantity > 0 ? 'border-primary' : 'border-surface')}>
      <div className="size-24 shrink-0 overflow-hidden rounded-control sm:aspect-4/3 sm:size-auto">
        <DishPhoto dish={dish} sizes="(min-width: 64rem) 310px, (min-width: 40rem) 45vw, 96px" className={isSoldOut ? 'opacity-50' : undefined} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 sm:px-1 sm:pb-1">
        <div>
          <h3 dir="auto" className="text-lg sm:text-xl">{dish.dish_name}</h3>
          {dish.description && <p dir="auto" className="text-muted">{dish.description}</p>}
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
          <p>
            <Money paisa={dish.price_paisa} className="block text-xl font-medium" />
            {!isSoldOut && <span className={cx('text-sm', dish.portions_left <= 3 ? 'font-semibold text-danger' : 'text-muted')}>{leftText(dish.portions_left)}</span>}
          </p>
          {isSoldOut ? <Badge>Sold out</Badge> : (
            <div className="w-stepper shrink-0">
              <NumberInput
                steps
                aria-label={`Portions of ${dish.dish_name}`}
                name={`portion of ${dish.dish_name}`}
                value={String(quantity)}
                max={dish.portions_left}
                disabled={disabled}
                onChange={(text) => onChange(Math.min(dish.portions_left, Math.max(0, Math.floor(Number(text)) || 0)))}
              />
            </div>
          )}
        </div>
      </div>
    </li>
  )
}
