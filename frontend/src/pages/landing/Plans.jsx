import { PlanTable } from '../../components/PlanTable.jsx'
import { Reveal } from '../../components/Reveal.jsx'
import { TextLink } from '../../components/TextLink.jsx'

export function Plans() {
  return (
    <section aria-labelledby="plans-title" className="mx-auto max-w-page px-4 py-16 md:px-6 lg:py-24">
      <Reveal>
        <h2 id="plans-title" className="text-3xl">Free is enough to start</h2>
        <p className="mt-2 mb-8 max-w-text text-lg text-muted">Pro is a demonstration. Nobody pays, and the website never asks for a card. <TextLink to="/pricing">Read about the plans</TextLink></p>
        <PlanTable />
      </Reveal>
    </section>
  )
}
