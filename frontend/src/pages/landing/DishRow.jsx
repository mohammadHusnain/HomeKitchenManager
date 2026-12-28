import { CategoryPicture } from '../../components/CategoryPicture.jsx'
import { CursorTrail } from '../../components/CursorTrail.jsx'
import { categories } from '../../lib/categories.js'

export function DishRow() {
  return (
    <CursorTrail className="border-y border-line bg-surface">
      <section aria-labelledby="dishes-title" className="mx-auto max-w-page px-4 py-16 md:px-6 lg:py-24">
        <h2 id="dishes-title" data-no-trail className="relative w-fit max-w-page text-4xl lg:text-5xl">Whatever you cook, it has a cost</h2>
        <ul className="relative mt-12 grid grid-cols-3 gap-6 md:grid-cols-6 lg:mt-16">
          {categories.map((category) => (
            <li key={category.value} className="flex flex-col items-center gap-3">
              <CategoryPicture category={category.value} className="w-full max-w-form" />
              <span data-no-trail className="text-lg font-semibold">{category.label}</span>
            </li>
          ))}
        </ul>
      </section>
    </CursorTrail>
  )
}
