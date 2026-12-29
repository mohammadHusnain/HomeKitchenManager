import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { deliveryDistances } from '@shared/places.js'
import { kitchenSchema } from '@shared/schemas.js'
import { Alert } from '../../components/Alert.jsx'
import { Button } from '../../components/Button.jsx'
import { Card } from '../../components/Card.jsx'
import { Field } from '../../components/Field.jsx'
import { Input, NumberInput, Select } from '../../components/Inputs.jsx'
import { MenuDish } from '../../components/MenuDish.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { PlacePicker } from '../../components/PlacePicker.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { ThemePicker } from '../../components/ThemePicker.jsx'
import { useToast } from '../../components/Toast.jsx'
import { UnsavedGuard } from '../../components/UnsavedGuard.jsx'
import { api } from '../../lib/api.js'
import { paisaToInput, rupeesToPaisa } from '../../lib/money.js'
import { refresh, useKitchen } from '../../lib/queries.js'
import { useForm } from '../../lib/useForm.js'
import { PlanCard } from './PlanCard.jsx'

export default function Settings() {
  const kitchen = useKitchen()
  const { hash } = useLocation()
  const isReady = Boolean(kitchen.data)
  // Links such as /app/settings#plan work after the data has arrived.
  useEffect(() => { if (isReady && hash) document.getElementById(hash.slice(1))?.scrollIntoView() }, [isReady, hash])
  return (
    <>
      <PageTitle title="Settings and plan" />
      <QueryView query={kitchen} rows={8}>
        {(data) => (
          <div className="flex flex-col gap-6">
            <KitchenForm kitchen={data.kitchen} />
            <PlanCard kitchen={data.kitchen} usage={data.usage} />
          </div>
        )}
      </QueryView>
    </>
  )
}

const startValues = (kitchen) => ({
  name: kitchen.name, phone: kitchen.phone, place: kitchen.place, address: kitchen.address, delivery_km: String(kitchen.delivery_km), delivery_fee_paisa: paisaToInput(kitchen.delivery_fee_paisa),
  closing_time: kitchen.closing_time, menu_theme: kitchen.menu_theme,
})

function KitchenForm({ kitchen }) {
  const toast = useToast()
  const initial = startValues(kitchen)
  const form = useForm({
    schema: kitchenSchema,
    initial,
    toRequest: (values) => ({ ...values, delivery_km: Number(values.delivery_km), delivery_fee_paisa: rupeesToPaisa(values.delivery_fee_paisa) }),
    send: (values) => api.put('/kitchen', values),
    onDone: async ({ kitchen: saved }) => {
      await refresh('kitchen')
      form.reset(startValues(saved))
      toast.good('Settings saved.')
    },
  })
  const isChanged = Object.keys(initial).some((key) => form.values[key] !== initial[key])
  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-6">
      <UnsavedGuard when={isChanged && !form.isSending} />
      {form.failure && Object.keys(form.errors).length === 0 && <Alert tone="bad">{form.failure}</Alert>}
      <Card title="Kitchen">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kitchen name" help="Your menu link stays the same." error={form.errors.name}><Input dir="auto" {...form.field('name')} /></Field>
          <Field label="Mobile number" help="Customers can call it from your menu." error={form.errors.phone}><Input type="tel" autoComplete="tel" {...form.field('phone')} /></Field>
          <PlacePicker value={form.values.place} onChange={(place) => form.set('place', place)} help="Where you cook. Customers find you by it." error={form.errors.place} className="sm:col-span-2" />
          <Field label="Street and house" help="Only the rider and the admin see it, to pick up the food." error={form.errors.address} className="sm:col-span-2"><Input dir="auto" autoComplete="street-address" {...form.field('address')} /></Field>
          <Field label="Delivers up to" help="Customers farther away cannot order." error={form.errors.delivery_km}><Select {...form.field('delivery_km')}>{deliveryDistances.map((km) => <option key={km} value={km}>{km} km</option>)}</Select></Field>
          <Field label="Delivery fee" help="Added once to every new order." error={form.errors.delivery_fee_paisa}><NumberInput before="Rs" {...form.number('delivery_fee_paisa')} /></Field>
          <Field label="Orders close at" help="On the evening before each day." error={form.errors.closing_time}><Input type="time" {...form.field('closing_time')} /></Field>
        </div>
      </Card>
      <Card title="Menu color">
        <div className="grid gap-6 lg:grid-cols-2">
          <ThemePicker legend="Choose one of six" value={form.values.menu_theme} onChange={(value) => form.set('menu_theme', value)} />
          <MenuPreview name={form.values.name} theme={form.values.menu_theme} />
        </div>
      </Card>
      <Button type="submit" loading={form.isSending} className="self-start">Save settings</Button>
    </form>
  )
}

/** The real menu parts with an example dish. `inert` keeps the keyboard and screen readers out. */
function MenuPreview({ name, theme }) {
  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 text-sm text-muted">How your menu will look, with an example dish</figcaption>
      <div data-theme={theme} inert className="flex flex-col gap-4 rounded-card border border-line bg-page p-4">
        <p dir="auto" className="rounded-card bg-primary p-4 text-2xl font-medium text-surface">{name || 'Your kitchen'}</p>
        <ul><MenuDish dish={{ dish_name: 'Daal tadka', category: 'curry', photo: 'dal-tadka', price_paisa: 25000, portions_left: 8 }} quantity={2} onChange={() => {}} /></ul>
        <Button className="w-full">Order</Button>
      </div>
    </figure>
  )
}
