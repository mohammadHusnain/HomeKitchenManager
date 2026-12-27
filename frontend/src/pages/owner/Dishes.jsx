import { useState } from 'react'
import { Pencil, Plus, Trash2, TriangleAlert } from 'lucide-react'
import { Alert } from '../../components/Alert.jsx'
import { Badge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { CategoryPicture } from '../../components/CategoryPicture.jsx'
import { ConfirmDialog } from '../../components/Dialog.jsx'
import { Field } from '../../components/Field.jsx'
import { IconButton } from '../../components/IconButton.jsx'
import { Select } from '../../components/Inputs.jsx'
import { Money } from '../../components/Money.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { PriceBar } from '../../components/PriceBar.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { EmptyState } from '../../components/States.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { api } from '../../lib/api.js'
import { formatPercent } from '../../lib/money.js'
import { useAction, useDishes } from '../../lib/queries.js'

const orders = {
  best: { label: 'Highest profit first', compare: (a, b) => b.costing.profit_paisa - a.costing.profit_paisa },
  worst: { label: 'Lowest profit first', compare: (a, b) => a.costing.profit_paisa - b.costing.profit_paisa },
  name: { label: 'Name', compare: (a, b) => a.name.localeCompare(b.name) },
}

export default function Dishes() {
  const dishes = useDishes()
  const [sortBy, setSortBy] = useState('best')
  const [removing, setRemoving] = useState(null)
  const remove = useAction((dish) => api.delete(`/dishes/${dish.id}`), {
    changes: 'dishes',
    success: (_result, dish) => `${dish.name} was deleted.`,
    onDone: () => setRemoving(null),
  })
  const isFull = Boolean(dishes.data?.dish_limit) && dishes.data.active_count >= dishes.data.dish_limit

  return (
    <>
      <PageTitle title="Dishes" action={!isFull && <Button to="/app/dishes/new" icon={Plus}>Add dish</Button>}>
        {dishes.data && (dishes.data.dish_limit ? `${dishes.data.active_count} of ${dishes.data.dish_limit} dishes on the Free plan` : `${dishes.data.active_count} dishes`)}
      </PageTitle>
      {isFull && (
        <div className="mb-6">
          <Alert tone="attention" title="Your Free plan is full" action={<TextLink to="/app/settings#plan">See the Pro demo</TextLink>}>
            Delete a dish or switch to Pro to add another one.
          </Alert>
        </div>
      )}
      <QueryView query={dishes}>
        {(data) => (data.dishes.length === 0 ? (
          <EmptyState picture={<CategoryPicture category="rice" className="size-24" />} title="Add your first dish" action={<Button to="/app/dishes/new" icon={Plus}>Add dish</Button>}>
            Enter its recipe and price, and see what one portion really earns.
          </EmptyState>
        ) : (
          <>
            <Field label="Sort by" className="mb-4 w-full sm:w-sidebar">
              <Select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                {Object.entries(orders).map(([value, order]) => <option key={value} value={value}>{order.label}</option>)}
              </Select>
            </Field>
            <ul className="border-t border-line">
              {data.dishes.toSorted(orders[sortBy].compare).map((dish) => <DishRow key={dish.id} dish={dish} onRemove={() => setRemoving(dish)} />)}
            </ul>
          </>
        ))}
      </QueryView>
      <ConfirmDialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        onConfirm={() => remove.mutate(removing)}
        loading={remove.isPending}
        title={`Delete ${removing?.name ?? ''}?`}
        confirmLabel="Delete dish"
      >
        Customers can no longer order it. Orders already placed and old reports stay as they are.
      </ConfirmDialog>
    </>
  )
}

function DishRow({ dish, onRemove }) {
  const { costing } = dish
  return (
    <li className="grid gap-x-6 gap-y-3 border-b border-line py-6 xl:grid-cols-12 xl:items-center">
      <div className="flex items-center gap-4 xl:col-span-3">
        <CategoryPicture category={dish.category} className="size-12 shrink-0" />
        <div className="min-w-0">
          <h2 dir="auto" className="text-lg">{dish.name}</h2>
          <p className="text-muted">Sells at <Money paisa={dish.price_paisa} /></p>
        </div>
      </div>
      <div className="xl:col-span-4">
        <PriceBar price={dish.price_paisa} ingredients={costing.ingredient_cost_paisa} packaging={dish.packaging_cost_paisa} other={dish.other_cost_paisa} />
      </div>
      <div className="flex items-center justify-between gap-4 xl:col-span-5 xl:justify-end">
        <div className="xl:text-right">
          <p className={costing.is_loss ? 'font-heading text-2xl font-bold text-danger' : 'font-heading text-2xl font-bold text-coriander'}><Money paisa={costing.profit_paisa} /></p>
          <p className="text-muted">{costing.is_loss ? <Badge tone="bad" icon={TriangleAlert}>Loss on each portion</Badge> : `${formatPercent(costing.margin_percent)} margin`}</p>
        </div>
        <span className="flex shrink-0">
          <Button look="quiet" to={`/app/dishes/${dish.id}`} icon={Pencil} aria-label={`Edit ${dish.name}`}>Edit</Button>
          <IconButton label={`Delete ${dish.name}`} icon={Trash2} look="danger" onClick={onRemove} />
        </span>
      </div>
    </li>
  )
}
