import { useNavigate, useParams } from 'react-router'
import { Button } from '../../components/Button.jsx'
import { CategoryPicture } from '../../components/CategoryPicture.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { EmptyState } from '../../components/States.jsx'
import { useToast } from '../../components/Toast.jsx'
import { useDish, useIngredients, useRefresh } from '../../lib/queries.js'
import { DishForm } from './DishForm.jsx'

/** Loads what the form needs. The address /app/dishes/new starts an empty dish. */
export default function DishEditor() {
  const { id } = useParams()
  const isNew = id === 'new'
  const dish = useDish(isNew ? undefined : id)
  const ingredients = useIngredients()
  const refresh = useRefresh()
  const navigate = useNavigate()
  const toast = useToast()

  const afterSave = async (saved) => {
    await refresh('dishes')
    toast.good(`${saved.name} was saved.`)
    navigate('/app/dishes', { state: { saved: true } })
  }

  const form = (saved) => (
    <QueryView query={ingredients} rows={6}>
      {(list) => (list.length === 0 && !saved ? (
        <EmptyState picture={<CategoryPicture category="curry" className="size-24" />} title="Ingredients come first" action={<Button to="/app/ingredients">Add ingredients</Button>}>
          A dish is made from your ingredient list. Add what you buy, then come back.
        </EmptyState>
      ) : <DishForm key={id} dish={saved} ingredients={list} onSaved={afterSave} />)}
    </QueryView>
  )

  return (
    <>
      <PageTitle title={isNew ? 'New dish' : dish.data?.name ?? 'Dish'} />
      {isNew ? form() : <QueryView query={dish} rows={6}>{form}</QueryView>}
    </>
  )
}
