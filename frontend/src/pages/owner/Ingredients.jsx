import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { CategoryPicture } from '../../components/CategoryPicture.jsx'
import { ConfirmDialog, Dialog } from '../../components/Dialog.jsx'
import { IconButton } from '../../components/IconButton.jsx'
import { Money } from '../../components/Money.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { EmptyState } from '../../components/States.jsx'
import { Table } from '../../components/Table.jsx'
import { api } from '../../lib/api.js'
import { useAction, useIngredients } from '../../lib/queries.js'
import { IngredientForm } from './IngredientForm.jsx'

const usedIn = (count) => (count === 0 ? 'Not used yet' : count === 1 ? '1 dish' : `${count} dishes`)

export default function Ingredients() {
  const ingredients = useIngredients()
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)
  const remove = useAction((item) => api.delete(`/ingredients/${item.id}`), {
    changes: 'ingredients',
    success: (_result, item) => `${item.name} was deleted.`,
    onDone: () => setRemoving(null),
  })

  return (
    <>
      <PageTitle title="Ingredients">Change a price here, and every dish that uses it gets its new cost.</PageTitle>
      <section aria-labelledby="add-ingredient" className="mb-8 rounded-card border border-line bg-surface p-4 md:p-6">
        <h2 id="add-ingredient" className="mb-3 text-lg">Add an ingredient</h2>
        <IngredientForm inRow />
      </section>
      <QueryView query={ingredients}>
        {(list) => (list.length === 0 ? (
          <EmptyState picture={<CategoryPicture category="curry" className="size-24" />} title="Add your first ingredient">
            Start with what you buy most, such as chicken or rice. Recipes are made from this list.
          </EmptyState>
        ) : (
          <Table
            caption="Your ingredients"
            rows={list}
            columns={[
              { key: 'name', label: 'Ingredient', lead: true, render: (item) => <span dir="auto">{item.name}</span> },
              { key: 'price', label: 'Price', number: true, render: (item) => <span><Money paisa={item.unit_price_paisa} className="font-semibold" /> <span className="text-muted">per {item.unit}</span></span> },
              { key: 'used', label: 'Used in', number: true, render: (item) => usedIn(item.dish_count) },
              {
                key: 'actions', label: 'Change', hideLabel: true, number: true, render: (item) => (
                  <span className="inline-flex">
                    <IconButton label={`Edit ${item.name}`} icon={Pencil} onClick={() => setEditing(item)} />
                    <IconButton label={`Delete ${item.name}`} icon={Trash2} look="danger" onClick={() => setRemoving(item)} />
                  </span>
                ),
              },
            ]}
          />
        ))}
      </QueryView>

      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={`Edit ${editing?.name ?? ''}`}>
        <IngredientForm ingredient={editing} onDone={() => setEditing(null)} />
      </Dialog>
      <ConfirmDialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        onConfirm={() => remove.mutate(removing)}
        loading={remove.isPending}
        title={`Delete ${removing?.name ?? ''}?`}
        confirmLabel="Delete ingredient"
      >
        {removing?.dish_count > 0
          ? `It is used in ${usedIn(removing.dish_count)}. Those recipes keep it, but you cannot pick it for a new one.`
          : 'No dish uses it.'}
      </ConfirmDialog>
    </>
  )
}
