import { cx } from '../../lib/cx.js'

const colors = { ingredients: 'bg-aubergine', packaging: 'bg-turmeric', other: 'bg-control', profit: 'bg-coriander' }

/**
 * The price of one portion as a solid pile. Every layer is a box of the same size that is stretched to its amount.
 * It only shows what the words and the price bar beside it already say, so screen readers skip it.
 */
export function CostPile({ price, ingredients, packaging, other }) {
  const costs = [['ingredients', ingredients], ['packaging', packaging], ['other', other]]
  const total = ingredients + packaging + other
  const layers = price > total ? [...costs, ['profit', price - total]] : costs
  const whole = Math.max(price, total, 1)
  return (
    <div aria-hidden="true" className="pile">
      <div className="pile-turn">
        {layers.map(([name, amount], index) => {
          const below = layers.slice(0, index).reduce((sum, [, before]) => sum + before, 0) / whole
          return (
            <div key={name} className="pile-layer" style={{ transform: `translateY(${-below * 100}%) scaleY(${Math.max(amount / whole, 0.0001)})` }}>
              <span className={cx('pile-front', colors[name])} /><span className={cx('pile-side', colors[name])} /><span className={cx('pile-top', colors[name])} />
            </div>
          )
        })}
      </div>
    </div>
  )
}
