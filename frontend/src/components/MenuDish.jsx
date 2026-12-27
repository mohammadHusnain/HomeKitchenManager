import { CategoryPicture } from './CategoryPicture.jsx'
import { Money } from './Money.jsx'
import { NumberInput } from './Inputs.jsx'

const leftText = (count) => (count === 1 ? '1 portion left' : `${count} portions left`)

/** One dish on the public menu. The sample menu on the landing page uses it too. */
export function MenuDish({ dish, quantity, onChange, disabled = false }) {
  const isSoldOut = dish.portions_left === 0
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-4 last:border-b-0">
      <CategoryPicture category={dish.category} className="size-16 shrink-0" />
      <div className="min-w-stepper flex-1">
        <h3 dir="auto" className="text-lg">{dish.dish_name}</h3>
        {dish.description && <p dir="auto" className="text-muted">{dish.description}</p>}
        <p className="flex flex-wrap gap-x-3">
          <Money paisa={dish.price_paisa} className="font-semibold" />
          <span className={dish.portions_left <= 3 ? 'font-semibold text-danger' : 'text-muted'}>{isSoldOut ? 'Sold out' : leftText(dish.portions_left)}</span>
        </p>
      </div>
      {!isSoldOut && (
        <div className="ml-auto w-stepper shrink-0">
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
    </li>
  )
}
