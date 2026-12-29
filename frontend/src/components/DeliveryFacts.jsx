import { Phone } from 'lucide-react'
import { Badge } from './Badge.jsx'
import { Button } from './Button.jsx'
import { Card } from './Card.jsx'
import { Money } from './Money.jsx'

const hidden = 'The street and the number appear after you accept.'

/** Where to get the food, where to bring it and what is inside. For the rider and the admin. */
export function DeliveryFacts({ delivery, kitchenAction, customerAction, isHidden = false }) {
  const { kitchen, customer } = delivery
  return (
    <>
      <Card title="Pick up">
        <p dir="auto" className="font-semibold">{kitchen.name}</p>
        <p dir="auto">{kitchen.address && `${kitchen.address}, `}{kitchen.area}</p>
        {isHidden && <p className="text-sm text-muted">{hidden}</p>}
        <Actions phone={kitchen.phone}>{kitchenAction}</Actions>
      </Card>
      <Card title="Bring to">
        {customer.name && <p dir="auto" className="font-semibold">{customer.name}</p>}
        <p dir="auto" className="whitespace-pre-line">{customer.address && `${customer.address}, `}{customer.area}</p>
        {customer.instructions && <p dir="auto" className="mt-2 rounded-control bg-latte-tint px-3 py-2">{customer.instructions}</p>}
        {isHidden && <p className="text-sm text-muted">{hidden}</p>}
        <Actions phone={customer.phone}>{customerAction}</Actions>
      </Card>
      <Card title="In the bag" action={<Badge tone={delivery.payment_status === 'paid' ? 'good' : 'attention'}>{delivery.payment_status === 'paid' ? 'Paid' : 'Not paid yet'}</Badge>}>
        <ul className="flex flex-col gap-1">{delivery.items.map((item) => <li key={item.dish_name} dir="auto">{item.quantity} × {item.dish_name}</li>)}</ul>
        <p className="mt-2 flex justify-between gap-4 border-t border-line pt-2 font-semibold"><span>{delivery.payment_status === 'paid' ? 'Total' : 'The customer pays'}</span><Money paisa={delivery.total_paisa} /></p>
      </Card>
    </>
  )
}

function Actions({ phone, children }) {
  if (!phone && !children) return null
  return <div className="mt-3 flex flex-wrap gap-2">{phone && <Button look="quiet" icon={Phone} href={`tel:${phone}`}>{phone}</Button>}{children}</div>
}
