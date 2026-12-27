import { plans } from '@shared/plans.js'
import { Alert } from '../components/Alert.jsx'
import { Badge } from '../components/Badge.jsx'
import { Button } from '../components/Button.jsx'
import { Money } from '../components/Money.jsx'
import { PageHead } from '../components/PageHead.jsx'
import { PlanTable } from '../components/PlanTable.jsx'
import { TextLink } from '../components/TextLink.jsx'

const limits = [
  ['You reach 10 active dishes', 'You cannot add an 11th dish until you delete one or switch to Pro. Your dishes and records stay.'],
  ['You reach 50 orders in a month', 'Your menu page says that ordering is closed for the month. It opens again on the first day of the next month.'],
  ['You go back from Pro to Free', 'Nothing is deleted. You can add dishes again when fewer than 10 are active.'],
]

export default function Pricing() {
  return (
    <div className="mx-auto max-w-page px-4 pt-8 pb-16 md:px-6 lg:pt-16 lg:pb-24">
      <PageHead title="Pricing" description="Free: 10 active dishes and 50 orders a month. Pro is a demonstration without limits. No real payment is ever taken." />
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <h1 className="text-3xl md:text-4xl">Two plans, and neither takes your money</h1>
          <p className="mt-4 max-w-text text-lg text-muted">This is a final year project. Free is complete enough to run a small kitchen. Pro shows how a paid plan would work.</p>
          <div className="mt-6"><Button size="large" to="/signup">Start free</Button></div>
        </div>
        <dl className="flex flex-col justify-center lg:col-span-5">
          <div className="flex items-baseline justify-between gap-4 border-y border-line py-4">
            <dt className="text-xl font-semibold">{plans.free.name}</dt>
            <dd className="font-heading text-3xl font-bold"><Money paisa={plans.free.price_paisa} /></dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-b border-line py-4">
            <dt className="flex items-center gap-2 text-xl font-semibold">{plans.pro.name} <Badge tone="attention">Demo</Badge></dt>
            <dd className="text-right font-heading text-3xl font-bold"><Money paisa={plans.pro.price_paisa} /> <span className="font-body text-base font-normal text-muted">a month</span></dd>
          </div>
        </dl>
      </div>

      <section aria-labelledby="compare" className="mt-16">
        <h2 id="compare" className="mb-6 text-2xl">What each plan includes</h2>
        <PlanTable />
        <div className="mt-6"><Alert title="No real payment is taken">The upgrade button in the settings switches the plan at once. It never asks for card details.</Alert></div>
      </section>

      <section aria-labelledby="limits" className="mt-16 grid gap-6 lg:grid-cols-12 lg:gap-12">
        <h2 id="limits" className="text-2xl lg:col-span-4">What happens at a limit</h2>
        <dl className="border-t border-line lg:col-span-8">
          {limits.map(([name, text]) => (
            <div key={name} className="border-b border-line py-4">
              <dt className="text-lg font-semibold">{name}</dt>
              <dd className="max-w-text text-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <p className="mt-8">Still unsure? <TextLink to="/contact">Ask a question</TextLink></p>
    </div>
  )
}
