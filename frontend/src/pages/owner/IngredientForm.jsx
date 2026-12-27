import { ingredientSchema, units } from '@shared/schemas.js'
import { Alert } from '../../components/Alert.jsx'
import { Button } from '../../components/Button.jsx'
import { Field } from '../../components/Field.jsx'
import { Input, NumberInput, Select } from '../../components/Inputs.jsx'
import { useToast } from '../../components/Toast.jsx'
import { api } from '../../lib/api.js'
import { cx } from '../../lib/cx.js'
import { paisaToInput, rupeesToPaisa } from '../../lib/money.js'
import { useRefresh } from '../../lib/queries.js'
import { useForm } from '../../lib/useForm.js'

/** Adds an ingredient, or edits the one it gets. After adding, it is ready for the next one. */
export function IngredientForm({ ingredient, inRow = false, onDone }) {
  const refresh = useRefresh()
  const toast = useToast()
  const form = useForm({
    schema: ingredientSchema,
    initial: { name: ingredient?.name ?? '', unit: ingredient?.unit ?? 'kg', unit_price_paisa: paisaToInput(ingredient?.unit_price_paisa) },
    toRequest: (values) => ({ ...values, unit_price_paisa: rupeesToPaisa(values.unit_price_paisa) }),
    send: (values) => (ingredient ? api.put(`/ingredients/${ingredient.id}`, values) : api.post('/ingredients', values)),
    onDone: async ({ ingredient: saved }) => {
      await refresh('ingredients')
      toast.good(ingredient ? `${saved.name} was saved.` : `${saved.name} was added.`)
      form.reset({ name: '', unit: saved.unit, unit_price_paisa: '' })
      onDone?.()
      if (!ingredient) document.getElementById('new-ingredient')?.querySelector('input')?.focus()
    },
  })
  const failure = Object.keys(form.errors).length === 0 && form.failure

  return (
    <form onSubmit={form.submit} noValidate>
      {failure && <div className="mb-4"><Alert tone="bad">{failure}</Alert></div>}
      <div className={cx('grid gap-4', inRow && 'md:grid-cols-12 md:items-start')}>
        <div id={ingredient ? undefined : 'new-ingredient'} className="md:col-span-5">
          <Field label="Name" error={form.errors.name}><Input autoComplete="off" {...form.field('name')} /></Field>
        </div>
        <Field label="Price for one unit" error={form.errors.unit_price_paisa} className="md:col-span-3">
          <NumberInput before="Rs" {...form.number('unit_price_paisa')} />
        </Field>
        <Field label="Unit" error={form.errors.unit} className="md:col-span-2">
          <Select {...form.field('unit')}>{units.map((unit) => <option key={unit}>{unit}</option>)}</Select>
        </Field>
        {/* The space above the button lines it up with the inputs beside it. */}
        <div className={cx(inRow && 'md:col-span-2 md:pt-6')}>
          <Button type="submit" loading={form.isSending} className={cx('w-full', inRow && 'md:mt-1')}>{ingredient ? 'Save ingredient' : 'Add'}</Button>
        </div>
      </div>
    </form>
  )
}
