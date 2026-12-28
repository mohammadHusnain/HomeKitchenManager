import { useQueryClient } from '@tanstack/react-query'
import { deliversTo, isArea, placeName } from '@shared/places.js'
import { orderSchema } from '@shared/schemas.js'
import { Alert } from '../../components/Alert.jsx'
import { Button } from '../../components/Button.jsx'
import { Field } from '../../components/Field.jsx'
import { Input, NumberInput, Textarea } from '../../components/Inputs.jsx'
import { Money } from '../../components/Money.jsx'
import { PlacePicker } from '../../components/PlacePicker.jsx'
import { DishPhoto } from '../../components/Photo.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { TotalRows } from '../../components/TotalRows.jsx'
import { api } from '../../lib/api.js'
import { currentPlace } from '../../lib/place.js'
import { useForm } from '../../lib/useForm.js'

/** Name, phone and address. Only the choices are sent: the backend looks up every price itself. */
export default function OrderForm({ slug, kitchen, date, items, subtotal, hasOtherDays, onQuantity, onDone }) {
  const client = useQueryClient()
  const form = useForm({
    schema: orderSchema,
    initial: { customer_name: '', phone: '', place: currentPlace(), address: '' },
    toRequest: (values) => ({ ...values, delivery_date: date, items: items.map((item) => ({ menu_item_id: item.menu_item_id, quantity: item.quantity })) }),
    send: async (order) => {
      try {
        return await api.post(`/public/kitchens/${encodeURIComponent(slug)}/orders`, order)
      } catch (error) {
        // Someone else was faster, or the day closed. Show the newest menu behind the message.
        if (error.status === 409) await client.invalidateQueries({ queryKey: ['public-menu', slug] })
        throw error
      }
    },
    onDone: ({ order }) => onDone(order),
  })

  const { place } = form.values
  const tooFar = isArea(place) && !deliversTo(kitchen, place) ? `${kitchen.name} does not deliver to ${placeName(place)}.` : undefined
  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
      {form.failure && <Alert tone="bad">{form.failure}</Alert>}
      {hasOtherDays && <Alert>One order is for one day. The dishes you chose on other days are not in this order.</Alert>}
      {items.length === 0 && <Alert tone="attention">No dishes are chosen. Go back and add a portion.</Alert>}
      <ul className="flex flex-col gap-3">
        {items.map((item, index) => (
          <li key={item.menu_item_id} className="flex flex-wrap items-center justify-between gap-3">
            <span className="size-12 shrink-0 overflow-hidden rounded-control"><DishPhoto dish={item} sizes="48px" /></span>
            <span className="min-w-0 flex-1">
              <span dir="auto" className="block font-semibold">{item.dish_name}</span>
              <Money paisa={item.quantity * item.price_paisa} className="text-muted" />
            </span>
            <Field label={`Portions of ${item.dish_name}`} hideLabel error={form.errors[`items.${index}.quantity`]} className="w-stepper">
              <NumberInput steps name={`portion of ${item.dish_name}`} value={String(item.quantity)} max={item.portions_left} onChange={(text) => onQuantity(item.menu_item_id, Math.max(0, Math.floor(Number(text)) || 0))} />
            </Field>
          </li>
        ))}
      </ul>
      <TotalRows subtotal={subtotal} delivery={kitchen.delivery_fee_paisa} total={subtotal + kitchen.delivery_fee_paisa} />
      <Field label="Your name" error={form.errors.customer_name}><Input autoComplete="name" {...form.field('customer_name')} /></Field>
      <Field label="Mobile number" help="Such as 03001234567. The kitchen calls you if needed." error={form.errors.phone}><Input type="tel" autoComplete="tel" {...form.field('phone')} /></Field>
      <PlacePicker value={place} onChange={(next) => form.set('place', next)} error={form.errors.place ?? tooFar} />
      <Field label="Address" help="House, street and a landmark." error={form.errors.address}><Textarea rows={2} autoComplete="street-address" {...form.field('address')} /></Field>
      <Button type="submit" size="large" loading={form.isSending} loadingText="Placing your order…" disabled={items.length === 0}>Place order</Button>
      <p className="text-sm text-muted">You pay the kitchen when the food arrives. Only this kitchen sees your phone and address. With <TextLink to="/join" state={{ from: '/portal/menu' }}>a free account</TextLink> you see all your orders in one place and can write to the cook.</p>
    </form>
  )
}
