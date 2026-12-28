import { Plus, Trash2 } from 'lucide-react'
import { lineCost } from '@shared/costing.js'
import { Alert } from '../../components/Alert.jsx'
import { Button } from '../../components/Button.jsx'
import { Field } from '../../components/Field.jsx'
import { IconButton } from '../../components/IconButton.jsx'
import { NumberInput, Select } from '../../components/Inputs.jsx'
import { Money } from '../../components/Money.jsx'

let lastKey = 0
export const emptyRow = () => { lastKey += 1; return { key: `new-${lastKey}`, ingredient_id: '', quantity: '' } }

/** The ingredients of a recipe, each with its quantity and its cost. */
export function RecipeRows({ rows, errors, ingredients, onChange }) {
  const change = (index, part) => onChange(rows.map((row, position) => (position === index ? { ...row, ...part } : row)))
  return (
    <div className="flex flex-col gap-4">
      {errors.recipe && <Alert tone="bad">{errors.recipe}</Alert>}
      <ul className="flex flex-col gap-4">
        {rows.map((row, index) => {
          const ingredient = ingredients.find((item) => String(item.id) === row.ingredient_id)
          const quantity = Number(row.quantity)
          return (
            <li key={row.key} className="grid grid-cols-12 items-start gap-x-3 gap-y-2 border-b border-line pb-4">
              <Field label="Ingredient" error={errors[`recipe.${index}.ingredient_id`]} className="col-span-12 sm:col-span-5">
                <Select value={row.ingredient_id} onChange={(event) => change(index, { ingredient_id: event.target.value })}>
                  <option value="">Choose…</option>
                  {ingredients.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </Select>
              </Field>
              <Field label="Quantity" error={errors[`recipe.${index}.quantity`]} className="col-span-6 sm:col-span-3">
                <NumberInput after={ingredient?.unit} value={row.quantity} onChange={(text) => change(index, { quantity: text })} />
              </Field>
              <p className="col-span-4 self-center text-right sm:col-span-3 sm:pt-6">
                <span className="sr-only">Cost: </span>
                {ingredient && quantity > 0 ? <Money paisa={lineCost(quantity, ingredient.unit_price_paisa)} className="font-semibold" /> : <span className="text-muted">No cost yet</span>}
              </p>
              <div className="col-span-2 self-center text-right sm:col-span-1 sm:pt-6">
                <IconButton label={`Remove ${ingredient?.name ?? 'this row'}`} icon={Trash2} disabled={rows.length === 1} onClick={() => onChange(rows.filter((other) => other !== row))} />
              </div>
            </li>
          )
        })}
      </ul>
      <Button look="quiet" icon={Plus} className="self-start" onClick={() => onChange([...rows, emptyRow()])}>Add ingredient</Button>
    </div>
  )
}
