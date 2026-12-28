import { useNavigate } from 'react-router'
import { deliversTo, isArea, placeName } from '@shared/places.js'
import { checkoutSchema } from '@shared/schemas.js'
import { Alert } from '../../components/Alert.jsx'
import { Button } from '../../components/Button.jsx'
import { Card } from '../../components/Card.jsx'
import { Field } from '../../components/Field.jsx'
import { Checkbox, Input, Select, Textarea } from '../../components/Inputs.jsx'
import { Money } from '../../components/Money.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { PlacePicker } from '../../components/PlacePicker.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { EmptyState } from '../../components/States.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { api } from '../../lib/api.js'
import { longDate } from '../../lib/dates.js'
import { currentPlace } from '../../lib/place.js'
import { refresh, useCart, useProfile } from '../../lib/queries.js'
import { useForm } from '../../lib/useForm.js'

export default function Checkout() {
  const cart = useCart()
  const profile = useProfile()
  return (
    <>
      <PageTitle title="Checkout" action={<Button look="quiet" to="/portal/orders/cart">Back to the cart</Button>} />
      <QueryView query={profile} rows={6}>
        {(account) => <QueryView query={cart} rows={6}>{(data) => <CheckoutForm account={account} cart={data} />}</QueryView>}
      </QueryView>
    </>
  )
}

/** Only the contact is sent, and the total that was on the screen. The backend takes dishes and prices from its own cart. */
function CheckoutForm({ account: { profile, addresses }, cart }) {
  const navigate = useNavigate()
  const first = addresses.find((row) => row.is_default) ?? addresses[0]
  const isSaved = (row, values) => row.address === values.address.trim() && row.place === values.place
  const form = useForm({
    schema: checkoutSchema,
    initial: { customer_name: profile.name, phone: profile.phone, place: first ? first.place : currentPlace(), address: first?.address ?? '', instructions: '', save_address: addresses.length === 0 },
    toRequest: (values) => ({ ...values, save_address: values.save_address && !addresses.some((row) => isSaved(row, values)), seen_total_paisa: cart.total_paisa }),
    send: async (order) => {
      try {
        return await api.post('/customer/orders', order)
      } catch (error) {
        // A dish is sold out or a price is new. Show the newest cart beside the message.
        if (error.status === 409) await refresh('cart')
        throw error
      }
    },
    onDone: ({ orders }) => {
      const placed = orders.map((order) => order.reference)
      navigate(placed.length === 1 ? `/portal/orders/${placed[0]}` : '/portal/orders', { replace: true, state: { placed } })
      refresh('cart')
      refresh('myOrders')
      refresh('profile')
    },
  })
  if (cart.groups.length === 0 && !form.isSending) return <EmptyState plate="chana" title="Your cart is empty" action={<Button to="/portal/menu">Open the menu</Button>}>Pick a dish before you go to the checkout.</EmptyState>
  const saved = addresses.find((row) => isSaved(row, form.values))
  const { place } = form.values
  const far = isArea(place) && cart.groups.find((group) => !deliversTo(group.kitchen, place))
  const tooFar = far ? `${far.kitchen.name} does not deliver to ${placeName(place)}.` : undefined
  const fillIn = (id) => {
    const row = addresses.find((item) => String(item.id) === id)
    form.set('address', row?.address ?? '')
    form.set('place', row?.place ?? '')
  }

  return (
    <form onSubmit={form.submit} noValidate className="grid items-start gap-6 lg:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-6">
        {form.failure && <Alert tone="bad">{form.failure}</Alert>}
        <Card title="Where to?">
          <div className="flex flex-col gap-4">
            <Field label="Name" error={form.errors.customer_name}><Input autoComplete="name" {...form.field('customer_name')} /></Field>
            <Field label="Mobile number" help="Such as 03001234567. The kitchen calls you if needed." error={form.errors.phone}><Input type="tel" autoComplete="tel" {...form.field('phone')} /></Field>
            {addresses.length > 0 && (
              <Field label="Saved address">
                <Select value={saved ? String(saved.id) : ''} onChange={(event) => fillIn(event.target.value)}>
                  <option value="">Another address</option>
                  {addresses.map((row) => <option key={row.id} value={row.id}>{row.label}</option>)}
                </Select>
              </Field>
            )}
            <PlacePicker value={place} onChange={(next) => form.set('place', next)} error={form.errors.place ?? tooFar} />
            <Field label="Address" help="House, street and a landmark." error={form.errors.address}><Textarea dir="auto" rows={2} autoComplete="street-address" {...form.field('address')} /></Field>
            {!saved && <Checkbox label="Save this address in my profile" checked={form.values.save_address} onChange={(event) => form.set('save_address', event.target.checked)} />}
            <Field label="Delivery instructions" help="Optional, such as: ring twice." error={form.errors.instructions}><Textarea dir="auto" rows={2} maxLength={300} {...form.field('instructions')} /></Field>
          </div>
        </Card>
        <Card title="Payment">
          <p className="font-semibold">Pay when the food arrives</p>
          <p className="text-muted">You pay each kitchen directly. This website takes no money.</p>
        </Card>
      </div>
      <section aria-labelledby="your-order" className="receipt bg-surface px-6 pt-6 lg:sticky lg:top-24">
        <h2 id="your-order" className="text-2xl">Your order</h2>
        {cart.groups.map((group) => (
          <div key={`${group.kitchen.id} ${group.date}`} className="mt-4 border-t border-dashed border-control pt-4">
            <p dir="auto" className="font-semibold">{group.kitchen.name}</p>
            <p className="mb-2 text-muted">{longDate(group.date)}</p>
            <ul className="flex flex-col gap-1">
              {group.items.map((item) => (
                <li key={item.menu_item_id}>
                  <span className="flex justify-between gap-4"><span dir="auto" className="min-w-0">{item.quantity} × {item.dish_name}</span><Money paisa={item.line_total_paisa} /></span>
                  {item.problem && <span className="font-semibold text-danger">{item.problem}</span>}
                </li>
              ))}
              <li className="flex justify-between gap-4 text-muted"><span>Delivery</span>{group.delivery_fee_paisa === 0 ? 'Free' : <Money paisa={group.delivery_fee_paisa} />}</li>
            </ul>
          </div>
        ))}
        <p className="mt-4 flex items-baseline justify-between gap-4 border-t border-line pt-4 text-2xl font-medium"><span>Total</span><Money paisa={cart.total_paisa} /></p>
        {cart.groups.length > 1 && <p className="mt-1 text-muted">You get {cart.groups.length} orders, one for each kitchen and day.</p>}
        {!cart.can_order && <p className="mt-3 font-semibold text-danger">Something cannot be ordered any more. <TextLink to="/portal/orders/cart">Change the cart</TextLink></p>}
        <Button type="submit" size="large" className="mt-6 w-full" disabled={!cart.can_order && !form.isSending} loading={form.isSending} loadingText="Placing your order…">Place order</Button>
      </section>
    </form>
  )
}
