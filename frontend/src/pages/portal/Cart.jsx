import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button } from '../../components/Button.jsx'
import { Card } from '../../components/Card.jsx'
import { ConfirmDialog } from '../../components/Dialog.jsx'
import { IconButton } from '../../components/IconButton.jsx'
import { NumberInput } from '../../components/Inputs.jsx'
import { Money } from '../../components/Money.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { DishPhoto } from '../../components/Photo.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { EmptyState } from '../../components/States.jsx'
import { TotalRows } from '../../components/TotalRows.jsx'
import { api } from '../../lib/api.js'
import { longDate, momentText } from '../../lib/dates.js'
import { queryClient, useAction, useCart } from '../../lib/queries.js'

// One change after the other, so an old answer can never replace a newer one.
const cartAction = { scope: 'cart', onDone: ({ cart }) => queryClient.setQueryData(['cart'], cart), onFail: () => queryClient.invalidateQueries({ queryKey: ['cart'] }) }

export default function Cart() {
  const cart = useCart()
  return (
    <>
      <PageTitle title="Cart" action={<Button look="quiet" to="/portal/menu">Continue shopping</Button>}>Your cart is saved in your account, also on your other devices.</PageTitle>
      <QueryView query={cart}>{(data) => (data.groups.length === 0
        ? <EmptyState plate="chana" title="Your cart is empty" action={<Button to="/portal/menu">Open the menu</Button>}>Pick a dish, and it waits for you here.</EmptyState>
        : <Content cart={data} />)}
      </QueryView>
    </>
  )
}

function Content({ cart }) {
  const [isEmptying, setIsEmptying] = useState(false)
  const empty = useAction(() => api.delete('/customer/cart'), cartAction)
  const orders = cart.groups.length
  return (
    <div className="grid items-start gap-6 lg:grid-cols-3">
      <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
        {cart.groups.map((group) => (
          <Card key={`${group.kitchen.id} ${group.date}`}>
            <h2 dir="auto" className="text-2xl">{group.kitchen.name}</h2>
            <p className="mb-4 text-muted">For {longDate(group.date)}. Order before {momentText(group.closes_at)}.</p>
            <ul>{group.items.map((item) => <Line key={item.menu_item_id} item={item} />)}</ul>
            <TotalRows subtotal={group.subtotal_paisa} delivery={group.delivery_fee_paisa} total={group.total_paisa} />
          </Card>
        ))}
        <Button look="quiet" icon={Trash2} className="self-start" onClick={() => setIsEmptying(true)}>Empty the cart</Button>
      </div>
      <section aria-labelledby="summary" className="rounded-card bg-turmeric p-6 lg:sticky lg:top-24">
        <h2 id="summary" className="text-2xl">To pay</h2>
        <p aria-live="polite" className="mt-2"><Money paisa={cart.total_paisa} className="text-4xl font-medium" /></p>
        <p className="mt-2">{cart.portions} {cart.portions === 1 ? 'portion' : 'portions'}, with delivery.{orders > 1 && ` This becomes ${orders} orders: one for each kitchen and day.`}</p>
        {cart.can_order
          ? <Button size="large" className="mt-6 w-full" to="/portal/orders/checkout">Checkout</Button>
          : <><Button size="large" className="mt-6 w-full" disabled>Checkout</Button><p className="mt-3 font-semibold">Please change or remove the marked dishes first.</p></>}
      </section>
      <ConfirmDialog open={isEmptying} onClose={() => setIsEmptying(false)} onConfirm={() => empty.mutate()} loading={empty.isPending} title="Empty the cart?" confirmLabel="Empty the cart">All dishes are taken out of your cart.</ConfirmDialog>
    </div>
  )
}

function Line({ item }) {
  // What was typed counts until the backend has answered.
  const [typed, setTyped] = useState(null)
  const change = useAction((quantity) => api.put(`/customer/cart/${item.menu_item_id}`, { quantity }), cartAction)
  const remove = useAction(() => api.delete(`/customer/cart/${item.menu_item_id}`), { ...cartAction, success: `${item.dish_name} was removed.` })
  const type = (text) => {
    setTyped(text)
    const quantity = Number(text)
    if (Number.isInteger(quantity) && quantity >= 1) change.mutate(quantity, { onSettled: () => setTyped((now) => (now === text ? null : now)) })
  }
  return (
    <li className="mb-4 flex flex-wrap items-center gap-3 border-t border-line pt-4 sm:flex-nowrap sm:gap-4">
      <span className="size-16 shrink-0 overflow-hidden rounded-control"><DishPhoto dish={item} sizes="64px" /></span>
      <span className="min-w-0 flex-1">
        <span dir="auto" className="block font-semibold">{item.dish_name}</span>
        <Money paisa={item.price_paisa} className="text-muted" />
        {item.problem && <span role="alert" className="block font-semibold text-danger">{item.problem}</span>}
      </span>
      <span className="flex w-full items-center justify-between gap-3 sm:w-auto">
        <span className="w-stepper shrink-0">
          <NumberInput steps aria-label={`Portions of ${item.dish_name}`} name={`portion of ${item.dish_name}`} min={1} max={Math.max(1, item.portions_left)} value={typed ?? String(item.quantity)} onChange={type} onBlur={() => setTyped((now) => (Number(now) >= 1 ? now : null))} />
        </span>
        <Money paisa={item.line_total_paisa} className="min-w-16 text-right font-semibold" />
        <IconButton label={`Remove ${item.dish_name}`} icon={Trash2} look="danger" onClick={() => remove.mutate()} />
      </span>
    </li>
  )
}
