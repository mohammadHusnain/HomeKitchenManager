import { useState } from 'react'
import { dishCosting, suggestedPrice } from '@shared/costing.js'
import { fieldErrors, marginSchema } from '@shared/schemas.js'
import { Alert } from '../../components/Alert.jsx'
import { Button } from '../../components/Button.jsx'
import { Card } from '../../components/Card.jsx'
import { Field } from '../../components/Field.jsx'
import { NumberInput } from '../../components/Inputs.jsx'
import { Money } from '../../components/Money.jsx'
import { PriceBar } from '../../components/PriceBar.jsx'
import { StatNumber } from '../../components/StatNumber.jsx'
import { api } from '../../lib/api.js'
import { formatPercent } from '../../lib/money.js'

/** Turns what is typed into numbers for the preview. Rows that are not finished count as nothing. */
function preview(request, ingredients) {
  const amount = (value) => (value >= 0 ? value : 0)
  const recipe = request.recipe
    .map((row) => ({ quantity: row.quantity, unit_price_paisa: ingredients.find((item) => item.id === row.ingredient_id)?.unit_price_paisa }))
    .filter((row) => row.quantity > 0 && row.unit_price_paisa !== undefined)
  const dish = {
    price_paisa: amount(request.price_paisa),
    portions_per_batch: request.portions_per_batch > 0 ? request.portions_per_batch : 1,
    packaging_cost_paisa: amount(request.packaging_cost_paisa),
    other_cost_paisa: amount(request.other_cost_paisa),
  }
  return { dish, hasRecipe: recipe.length > 0, costing: dishCosting(dish, recipe) }
}

/** The live cost of the dish while its form is filled in. The saved numbers always come from the backend. */
export function CostPanel({ request, ingredients, dishId, onUsePrice, children }) {
  const { dish, hasRecipe, costing } = preview(request, ingredients)
  const isPriced = dish.price_paisa > 0
  return (
    <Card title="One portion">
      <div className="flex flex-col gap-6">
        {children}
        {hasRecipe ? (
          <>
            <div aria-live="polite" className="flex flex-wrap gap-x-6 gap-y-3">
              <StatNumber label="Cost"><Money paisa={costing.cost_paisa} /></StatNumber>
              <StatNumber label={costing.is_loss && isPriced ? 'Loss' : 'Profit'} tone={!isPriced ? 'plain' : costing.is_loss ? 'bad' : 'good'}>{isPriced ? <Money paisa={Math.abs(costing.profit_paisa)} /> : 'None'}</StatNumber>
              <StatNumber label="Margin">{isPriced ? formatPercent(costing.margin_percent) : 'None'}</StatNumber>
            </div>
            {isPriced && <PriceBar large price={dish.price_paisa} ingredients={costing.ingredient_cost_paisa} packaging={dish.packaging_cost_paisa} other={dish.other_cost_paisa} />}
            {isPriced && costing.is_loss && <Alert tone="bad" title="This price is below the cost">You lose money on each portion. You can still save and sell it.</Alert>}
            <SuggestPrice cost={costing.cost_paisa} dishId={dishId} onUse={onUsePrice} />
          </>
        ) : <p className="text-muted">Add an ingredient and its quantity to see the cost.</p>}
      </div>
    </Card>
  )
}

/** A saved dish asks the backend. A dish that is still being changed uses the same formula here. */
function SuggestPrice({ cost, dishId, onUse }) {
  const [margin, setMargin] = useState('40')
  const [answer, setAnswer] = useState(null)
  const [error, setError] = useState('')
  const isCurrent = answer?.cost === cost

  const suggest = async () => {
    const checked = marginSchema.safeParse({ margin: margin.trim() === '' ? NaN : Number(margin) })
    if (!checked.success) return setError(fieldErrors(checked.error).margin)
    setError('')
    try {
      const price = dishId
        ? (await api.get(`/dishes/${dishId}/suggested-price?margin=${checked.data.margin}`)).suggested_price_paisa
        : suggestedPrice(cost, checked.data.margin)
      return setAnswer({ cost, price, margin: checked.data.margin })
    } catch (problem) {
      return setError(problem.message)
    }
  }

  return (
    <div className="border-t border-line pt-4">
      <Field label="Margin you want" error={error}>
        <span className="flex gap-2">
          <NumberInput after="%" value={margin} onChange={setMargin} />
          <Button look="quiet" onClick={suggest} className="shrink-0">Suggest a price</Button>
        </span>
      </Field>
      <div role="status">
        {isCurrent && (
          <p className="mt-3 flex flex-wrap items-center gap-3">
            <span>For a {answer.margin}% margin, sell it at <Money paisa={answer.price} className="font-semibold" /></span>
            <Button look="quiet" onClick={() => onUse(answer.price)}>Use this price</Button>
          </p>
        )}
      </div>
    </div>
  )
}
