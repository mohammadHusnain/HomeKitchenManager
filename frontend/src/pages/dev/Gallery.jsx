import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { deliveryStatuses, riderStates } from '@shared/delivery.js'
import { statusNames } from '@shared/order-status.js'
import { Alert } from '../../components/Alert.jsx'
import { Badge, DeliveryBadge, RiderBadge, StatusBadge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { Card } from '../../components/Card.jsx'
import { CategoryPicture } from '../../components/CategoryPicture.jsx'
import { ConfirmDialog, Dialog, Drawer } from '../../components/Dialog.jsx'
import { Field } from '../../components/Field.jsx'
import { IconButton } from '../../components/IconButton.jsx'
import { Checkbox, Input, NumberInput, Select, Switch, Textarea } from '../../components/Inputs.jsx'
import { Money } from '../../components/Money.jsx'
import { OrderSteps } from '../../components/OrderSteps.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { PriceBar } from '../../components/PriceBar.jsx'
import { PublicFooter } from '../../components/PublicFooter.jsx'
import { PublicHeader } from '../../components/PublicHeader.jsx'
import { StatNumber } from '../../components/StatNumber.jsx'
import { EmptyState, ErrorState, Skeleton } from '../../components/States.jsx'
import { Table } from '../../components/Table.jsx'
import { Tabs } from '../../components/Tabs.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { ThemePicker } from '../../components/ThemePicker.jsx'
import { useToast } from '../../components/Toast.jsx'
import { WeekGrid } from '../../components/WeekGrid.jsx'
import { categories } from '../../lib/categories.js'
import { addDays } from '../../lib/dates.js'

const week = Array.from({ length: 7 }, (_, index) => ({ date: addDays('2026-12-28', index), is_past: index === 0 }))
const dishes = [
  { id: 1, name: 'Chicken biryani', price: 40000, profit: 13500 },
  { id: 2, name: 'Slow-cooked beef nihari with fresh ginger, lemon and green chillies', price: 55000, profit: 9050 },
  { id: 3, name: 'چکن کڑاہی', price: 45000, profit: -1500 },
]
const Row = ({ children }) => <div className="flex flex-wrap items-center gap-3">{children}</div>

/** Every component in every state. Open it at /dev/components while developing. */
export default function Gallery() {
  const toast = useToast()
  const [text, setText] = useState('Chicken')
  const [count, setCount] = useState('5')
  const [paid, setPaid] = useState(true)
  const [on, setOn] = useState(true)
  const [tab, setTab] = useState('tue')
  const [theme, setTheme] = useState('aubergine')
  const [open, setOpen] = useState(null)
  const close = () => setOpen(null)

  return (
    <>
      <PublicHeader />
      <main id="main" className="mx-auto flex max-w-page flex-col gap-6 px-4 py-8 md:px-6">
        <PageTitle title="Component gallery" action={<Button icon={Plus}>Main action</Button>}>For developers. It is not in the production build.</PageTitle>

        <Card title="Price bar">
          <div className="flex flex-col gap-8">
            <div><h3 className="mb-2 text-lg">Profit, large</h3><PriceBar large price={40000} ingredients={23000} packaging={2000} other={1500} /></div>
            <div><h3 className="mb-2 text-lg">Profit</h3><PriceBar price={40000} ingredients={23000} packaging={2000} other={1500} /></div>
            <div><h3 className="mb-2 text-lg">Loss: priced below cost</h3><PriceBar price={5000} ingredients={6000} packaging={500} other={0} /></div>
            <div><h3 className="mb-2 text-lg">Old orders: cost and profit only</h3><PriceBar price={1600000} cost={1060000} /></div>
            <div><h3 className="mb-2 text-lg">No profit</h3><PriceBar price={26500} ingredients={23000} packaging={2000} other={1500} /></div>
          </div>
        </Card>

        <Card title="Buttons and links">
          <div className="flex flex-col gap-3">
            <Row><Button>Save dish</Button><Button size="large">Start free</Button><Button loading>Save dish</Button><Button disabled>Save dish</Button></Row>
            <Row><Button look="quiet">Go back</Button><Button look="quiet" loading>Go back</Button><Button look="quiet" disabled>Go back</Button></Row>
            <Row><Button look="danger">Reject order</Button><Button look="danger" loading>Reject order</Button><Button look="danger" disabled>Reject order</Button></Row>
            <Row><IconButton label="Edit" icon={Pencil} /><IconButton label="Delete" icon={Trash2} look="danger" /><IconButton label="Edit, not available" icon={Pencil} disabled /><TextLink to="/pricing">See the plans</TextLink></Row>
          </div>
        </Card>

        <Card title="Forms">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Ingredient name" help="As you write it on your shopping list."><Input value={text} onChange={(event) => setText(event.target.value)} /></Field>
            <Field label="Email" error="Enter a valid email."><Input defaultValue="ayesha@" /></Field>
            <Field label="Price"><NumberInput value="650" onChange={() => {}} before="Rs" after="per kg" /></Field>
            <Field label="Portions"><NumberInput steps value={count} onChange={setCount} max={9} name="portion" /></Field>
            <Field label="Unit"><Select defaultValue="kg"><option value="kg">kg</option><option value="litre">litre</option></Select></Field>
            <Field label="Not available"><Input disabled value="Cannot change" /></Field>
            <Field label="Address" className="md:col-span-2"><Textarea placeholder="House, street and area" /></Field>
            <Checkbox label="Paid" checked={paid} onChange={() => setPaid(!paid)} />
            <Row><Switch label="Kitchen is active" checked={on} onChange={setOn} /><Switch label="Kitchen is active, not available" checked={false} disabled onChange={() => {}} /></Row>
          </div>
        </Card>

        <Card title="Table">
          <Table
            caption="Dishes"
            rows={dishes}
            columns={[
              { key: 'name', label: 'Dish', lead: true, render: (dish) => <span dir="auto">{dish.name}</span> },
              { key: 'price', label: 'Price', number: true, render: (dish) => <Money paisa={dish.price} /> },
              { key: 'profit', label: 'Profit', number: true, render: (dish) => <Money paisa={dish.profit} className={dish.profit < 0 ? 'font-semibold text-danger' : 'font-semibold text-leaf'} /> },
              { key: 'actions', label: 'Actions', hideLabel: true, render: () => <IconButton label="Edit" icon={Pencil} /> },
            ]}
          />
        </Card>

        <Card title="Badges and numbers">
          <div className="flex flex-col gap-6">
            <Row><Badge>Free plan</Badge><Badge tone="good">Pro plan</Badge><Badge tone="attention">Sample</Badge><Badge tone="bad">Loss</Badge></Row>
            <Row>{Object.keys(statusNames).map((status) => <StatusBadge key={status} status={status} />)}</Row>
            <Row>{deliveryStatuses.map((status) => <DeliveryBadge key={status} status={status} />)}</Row>
            <Row>{Object.keys(riderStates).map((status) => <RiderBadge key={status} status={status} />)}</Row>
            <div className="grid gap-6 sm:grid-cols-3">
              <StatNumber label="Revenue" note="40 portions"><Money paisa={1600000} /></StatNumber>
              <StatNumber label="Profit" tone="good"><Money paisa={540000} /></StatNumber>
              <StatNumber label="Loss" tone="bad"><Money paisa={-44167} /></StatNumber>
            </div>
          </div>
        </Card>

        <Card title="Messages">
          <div className="flex flex-col gap-3">
            <Alert title="Sample data">Nothing here is saved.</Alert>
            <Alert tone="good">Your menu was copied.</Alert>
            <Alert tone="attention" title="This dish loses money">You can still sell it.</Alert>
            <Alert tone="bad">Only 5 portions left.</Alert>
            <Row><Button look="quiet" onClick={() => toast.good('Dish saved.')}>Good toast</Button><Button look="quiet" onClick={() => toast.bad('Not saved. Try again.')}>Bad toast</Button></Row>
          </div>
        </Card>

        <div className="grid gap-6 md:grid-cols-3">
          <Card title="Empty"><EmptyState plate="biryani" title="No dishes yet" action={<Button icon={Plus}>Add your first dish</Button>}>Add a dish to see its profit.</EmptyState></Card>
          <Card title="Error"><ErrorState onRetry={() => {}} /></Card>
          <Card title="Loading"><Skeleton rows={4} /></Card>
        </div>

        <Card title="Dialogs">
          <Row>
            <Button look="quiet" onClick={() => setOpen('dialog')}>Open dialog</Button>
            <Button look="quiet" onClick={() => setOpen('confirm')}>Open confirmation</Button>
            <Button look="quiet" onClick={() => setOpen('drawer')}>Open drawer</Button>
          </Row>
          <Dialog open={open === 'dialog'} onClose={close} title="Add an ingredient"><Field label="Name"><Input /></Field></Dialog>
          <ConfirmDialog open={open === 'confirm'} onClose={close} onConfirm={close} title="Reject this order?" confirmLabel="Reject order">The customer will see that you could not take it.</ConfirmDialog>
          <Drawer open={open === 'drawer'} onClose={close} title="Order 31">Details of the order.</Drawer>
        </Card>

        <Card title="Tabs">
          <Tabs label="Day" panelId="gallery-day" value={tab} onChange={setTab} items={[{ value: 'mon', label: 'Mon', note: 'Closed', muted: true }, { value: 'tue', label: 'Tue', note: '3 dishes' }, { value: 'wed', label: 'Wed', note: '2 dishes' }]} />
          <div id="gallery-day" role="tabpanel" tabIndex={0} aria-label="Dishes" className="p-1">Dishes for {tab}</div>
        </Card>

        <Card title="Week">
          <WeekGrid days={week} today="2026-12-29">{(day) => (day.is_past ? <span className="text-muted">No dishes</span> : <span>Chicken biryani</span>)}</WeekGrid>
        </Card>

        <div className="grid gap-6 md:grid-cols-3">
          {['new', 'cooking', 'delivered'].map((status) => <Card key={status} title={`Steps: ${status}`}><OrderSteps status={status} /></Card>)}
          <Card title="Steps: cancelled"><OrderSteps status="cancelled" /></Card>
          <Card title="Steps: rejected"><OrderSteps status="rejected" /></Card>
        </div>

        <Card title="Menu color">
          <ThemePicker value={theme} onChange={setTheme} />
          <div data-theme={theme} className="mt-4 rounded-card bg-primary p-4 text-surface">White text on the chosen color</div>
        </Card>

        <Card title="Category pictures">
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map((category) => <li key={category.value} className="flex flex-col items-center gap-2"><CategoryPicture category={category.value} className="size-24" />{category.label}</li>)}
          </ul>
        </Card>
      </main>
      <PublicFooter />
    </>
  )
}
