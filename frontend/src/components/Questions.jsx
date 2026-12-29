import { Plus } from 'lucide-react'
import { Reveal } from './Reveal.jsx'

const questions = {
  cost: ['Does it cost anything?', 'No. The Free plan costs nothing, and the Pro plan is a demonstration that takes no money.'],
  payment: ['Can customers pay on the website?', 'No. They pay you by cash or bank transfer. You mark the order as paid.'],
  whatsapp: ['Does it send WhatsApp messages?', 'No. You share your menu link yourself. Customers follow their order on a private tracking page.'],
  photos: ['Can I add photos of my dishes?', 'Yes. Upload your own photo, or choose one from a library of twenty dish photos. A dish without a photo shows a drawing of its category.'],
  privacy: ['Who can see my prices and profit?', 'Only you, after you log in. Customers see the selling price and never the cost. The person who runs the website sees totals, not your recipes.'],
  changes: ['What if I change an ingredient price later?', 'New orders use the new cost. Orders that were already placed keep the old one, so past reports stay correct.'],
}

/** A list of questions that open one by one. It works without JavaScript. */
export function Questions({ names }) {
  return (
    <Reveal stagger className="border-t border-control">
      {names.map((name) => {
        const [title, answer] = questions[name]
        return (
          <details key={name} className="group border-b border-line">
            <summary className="flex min-h-control items-center justify-between gap-4 rounded-control py-6 text-xl font-medium transition-colors hover:text-primary">
              {title}
              <Plus aria-hidden="true" className="turns size-6 shrink-0 text-primary" />
            </summary>
            <p className="max-w-text pb-6 text-lg text-muted">{answer}</p>
          </details>
        )
      })}
    </Reveal>
  )
}
