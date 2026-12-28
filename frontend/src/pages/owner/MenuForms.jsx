import { limitSchema, menuItemSchema } from '@shared/schemas.js'
import { Alert } from '../../components/Alert.jsx'
import { Button } from '../../components/Button.jsx'
import { Field } from '../../components/Field.jsx'
import { NumberInput, Select } from '../../components/Inputs.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { EmptyState } from '../../components/States.jsx'
import { useToast } from '../../components/Toast.jsx'
import { api } from '../../lib/api.js'
import { useAction, useDishes, useRefresh } from '../../lib/queries.js'
import { useForm } from '../../lib/useForm.js'

const numberOf = (text) => (text.trim() === '' ? NaN : Number(text))

export function AddToMenu({ date, taken, onDone }) {
  const dishes = useDishes()
  return (
    <QueryView query={dishes} rows={2}>
      {(data) => {
        const free = data.dishes.filter((dish) => !taken.includes(dish.id)).toSorted((a, b) => a.name.localeCompare(b.name))
        if (data.dishes.length === 0) return <EmptyState title="You have no dishes yet" action={<Button to="/app/dishes/new">Add your first dish</Button>}>Add a dish with its recipe. Then put it on your menu.</EmptyState>
        if (free.length === 0) return <Alert>Every dish is already on this day.</Alert>
        return <AddForm date={date} dishes={free} onDone={onDone} />
      }}
    </QueryView>
  )
}

function AddForm({ date, dishes, onDone }) {
  const refresh = useRefresh()
  const toast = useToast()
  const form = useForm({
    schema: menuItemSchema,
    initial: { dish_id: String(dishes[0].id), portion_limit: '10' },
    toRequest: (values) => ({ dish_id: Number(values.dish_id), menu_date: date, portion_limit: numberOf(values.portion_limit) }),
    send: (values) => api.post('/menu', values),
    onDone: async ({ menu_item: item }) => {
      await refresh('menu')
      toast.good(`${item.dish_name} was added.`)
      onDone()
    },
  })
  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
      {form.failure && <Alert tone="bad">{form.failure}</Alert>}
      <Field label="Dish" error={form.errors.dish_id}>
        <Select {...form.field('dish_id')}>{dishes.map((dish) => <option key={dish.id} value={dish.id}>{dish.name}</option>)}</Select>
      </Field>
      <Field label="Portions you can cook" help="Customers cannot order more than this." error={form.errors.portion_limit}>
        <NumberInput steps name="portion" {...form.number('portion_limit')} />
      </Field>
      <Button type="submit" loading={form.isSending}>Add to menu</Button>
    </form>
  )
}

export function ChangeLimit({ item, onDone }) {
  const refresh = useRefresh()
  const toast = useToast()
  const form = useForm({
    schema: limitSchema,
    initial: { portion_limit: String(item.portion_limit) },
    toRequest: (values) => ({ portion_limit: numberOf(values.portion_limit) }),
    send: (values) => api.put(`/menu/${item.id}`, values),
    onDone: async () => {
      await refresh('menu')
      toast.good('Portions saved.')
      onDone()
    },
  })
  const remove = useAction(() => api.delete(`/menu/${item.id}`), { changes: 'menu', success: `${item.dish_name} was removed from this day.`, onDone })
  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
      {form.failure && <Alert tone="bad">{form.failure}</Alert>}
      <Field label="Portions you can cook" help={`${item.portions_ordered} already ordered.`} error={form.errors.portion_limit}>
        <NumberInput steps name="portion" {...form.number('portion_limit')} />
      </Field>
      <div className="flex flex-wrap justify-between gap-2">
        <Button look="quiet" loading={remove.isPending} loadingText="Removing…" onClick={() => remove.mutate()}>Remove from this day</Button>
        <Button type="submit" loading={form.isSending}>Save portions</Button>
      </div>
    </form>
  )
}
