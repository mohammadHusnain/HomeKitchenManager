import { useMemo } from 'react'
import { dishSchema } from '@shared/schemas.js'
import { Alert } from '../../components/Alert.jsx'
import { Button } from '../../components/Button.jsx'
import { Card } from '../../components/Card.jsx'
import { Field } from '../../components/Field.jsx'
import { Input, NumberInput, Select, Textarea } from '../../components/Inputs.jsx'
import { UnsavedGuard } from '../../components/UnsavedGuard.jsx'
import { api } from '../../lib/api.js'
import { categories } from '../../lib/categories.js'
import { paisaToInput, rupeesToPaisa } from '../../lib/money.js'
import { useForm } from '../../lib/useForm.js'
import { CostPanel } from './CostPanel.jsx'
import { PhotoPicker } from './PhotoPicker.jsx'
import { RecipeRows, emptyRow } from './RecipeRows.jsx'

/** What the inputs show at the start: all text, because people type text. */
const startValues = (dish) => ({
  name: dish?.name ?? '',
  category: dish?.category ?? 'rice',
  description: dish?.description ?? '',
  photo: dish?.photo ?? '',
  price_paisa: paisaToInput(dish?.price_paisa),
  portions_per_batch: dish ? String(dish.portions_per_batch) : '10',
  packaging_cost_paisa: paisaToInput(dish?.packaging_cost_paisa ?? 0),
  other_cost_paisa: paisaToInput(dish?.other_cost_paisa ?? 0),
  recipe: dish ? dish.recipe.map((row) => ({ key: row.ingredient_id, ingredient_id: String(row.ingredient_id), quantity: String(row.quantity) })) : [emptyRow()],
})

const numberOf = (text) => (String(text).trim() === '' ? NaN : Number(text))

/** What the backend expects: whole paisa and real numbers. */
const toRequest = (values) => ({
  ...values,
  price_paisa: rupeesToPaisa(values.price_paisa),
  portions_per_batch: numberOf(values.portions_per_batch),
  packaging_cost_paisa: rupeesToPaisa(values.packaging_cost_paisa),
  other_cost_paisa: rupeesToPaisa(values.other_cost_paisa),
  recipe: values.recipe.map((row) => ({ ingredient_id: Number(row.ingredient_id), quantity: numberOf(row.quantity) })),
})

export function DishForm({ dish, ingredients, onSaved }) {
  const initial = useMemo(() => startValues(dish), [dish])
  const form = useForm({
    schema: dishSchema,
    initial,
    toRequest,
    send: (values) => (dish ? api.put(`/dishes/${dish.id}`, values) : api.post('/dishes', values)),
    onDone: ({ dish: saved }) => onSaved(saved),
  })
  const isChanged = JSON.stringify(form.values) !== JSON.stringify(initial)

  // An ingredient that was deleted later stays available in the recipe that already uses it.
  const choices = [...ingredients, ...(dish?.recipe ?? []).filter((row) => row.is_hidden).map((row) => ({ id: row.ingredient_id, name: `${row.ingredient_name} (deleted)`, unit: row.unit, unit_price_paisa: row.unit_price_paisa }))]
  const hasFieldErrors = Object.keys(form.errors).length > 0

  return (
    <form onSubmit={form.submit} noValidate className="grid items-start gap-6 lg:grid-cols-12">
      <UnsavedGuard when={isChanged} />
      <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
        {form.failure && !hasFieldErrors && <Alert tone="bad">{form.failure}</Alert>}
        <Card title="Dish">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" error={form.errors.name}><Input dir="auto" autoComplete="off" {...form.field('name')} /></Field>
            <Field label="Category" error={form.errors.category}>
              <Select {...form.field('category')}>{categories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</Select>
            </Field>
            <Field label="Description (optional)" error={form.errors.description} className="sm:col-span-2"><Textarea dir="auto" rows={2} {...form.field('description')} /></Field>
            <div className="min-w-0 sm:col-span-2"><PhotoPicker value={form.values.photo} error={form.errors.photo} onChange={(photo) => form.set('photo', photo)} /></div>
          </div>
        </Card>
        <Card title="Recipe for one batch">
          <Field label="Portions from one batch" error={form.errors.portions_per_batch} className="mb-6 sm:w-1/2"><NumberInput after="portions" {...form.number('portions_per_batch')} /></Field>
          <RecipeRows rows={form.values.recipe} errors={form.errors} ingredients={choices} onChange={(rows) => form.set('recipe', rows)} />
        </Card>
        <Card title="Other costs of one portion">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Packaging" error={form.errors.packaging_cost_paisa}><NumberInput before="Rs" {...form.number('packaging_cost_paisa')} /></Field>
            <Field label="Other cost" help="Your estimate of gas and electricity." error={form.errors.other_cost_paisa}><NumberInput before="Rs" {...form.number('other_cost_paisa')} /></Field>
          </div>
        </Card>
      </div>
      <div className="min-w-0 lg:sticky lg:top-6 lg:col-span-5">
        <CostPanel request={toRequest(form.values)} ingredients={choices} dishId={isChanged ? undefined : dish?.id} onUsePrice={(paisa) => form.set('price_paisa', paisaToInput(paisa))}>
          <Field label="Selling price" error={form.errors.price_paisa}><NumberInput before="Rs" {...form.number('price_paisa')} /></Field>
        </CostPanel>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="submit" loading={form.isSending} className="flex-1">Save dish</Button>
          <Button look="quiet" to="/app/dishes">Cancel</Button>
        </div>
      </div>
    </form>
  )
}
