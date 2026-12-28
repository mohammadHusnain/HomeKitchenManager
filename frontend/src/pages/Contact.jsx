import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { contactSchema } from '@shared/schemas.js'
import { Alert } from '../components/Alert.jsx'
import { Button } from '../components/Button.jsx'
import { Field } from '../components/Field.jsx'
import { Input, Textarea } from '../components/Inputs.jsx'
import { PageHead } from '../components/PageHead.jsx'
import { api } from '../lib/api.js'
import { useForm } from '../lib/useForm.js'
import { useIsReady } from '../lib/useIsReady.js'

const questions = [
  ['Does it cost anything?', 'No. The Free plan costs nothing, and the Pro plan is a demonstration that takes no money.'],
  ['Can customers pay on the website?', 'No. They pay you by cash or bank transfer. You mark the order as paid.'],
  ['Does it send WhatsApp messages?', 'No. You share your menu link yourself. Customers follow their order on a private tracking page.'],
  ['Can I add photos of my dishes?', 'Not in this version. Each food category has a drawn picture instead.'],
  ['Who can see my prices and profit?', 'Only you, after you log in. Customers see the selling price and never the cost. The person who runs the website sees totals, not your recipes.'],
  ['What if I change an ingredient price later?', 'New orders use the new cost. Orders that were already placed keep the old one, so past reports stay correct.'],
]

function Question({ title, children }) {
  return (
    <details className="border-b border-line">
      <summary className="flex min-h-control items-center justify-between gap-4 rounded-control py-4 text-lg font-semibold hover:text-primary">
        {title}
        <ChevronDown aria-hidden="true" className="turns size-icon shrink-0 text-primary" />
      </summary>
      <p className="max-w-text pb-4 text-muted">{children}</p>
    </details>
  )
}

const empty = { name: '', email: '', message: '' }
// The form disappears after sending, so the keyboard and the screen reader continue at the answer.
const moveFocusHere = (box) => box?.focus()

export default function Contact() {
  const [isSent, setIsSent] = useState(false)
  const isReady = useIsReady()
  const form = useForm({
    schema: contactSchema,
    initial: empty,
    send: (message) => api.post('/public/contact', message),
    onDone: () => setIsSent(true),
  })

  return (
    <div className="mx-auto max-w-page px-4 pt-8 pb-16 md:px-6 lg:pt-16 lg:pb-24">
      <PageHead title="Contact and questions" description="Six honest answers about costs, payments, photos and privacy, and a form to ask your own question." />
      <h1 className="text-3xl md:text-4xl">Questions, answered honestly</h1>
      <div className="mt-8 grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="border-t border-control lg:col-span-7">
          {questions.map(([title, answer]) => <Question key={title} title={title}>{answer}</Question>)}
        </div>
        <section aria-labelledby="ask" className="lg:col-span-5">
          <h2 id="ask" className="text-2xl">Ask your own</h2>
          <div className="mt-4">
            {isSent ? (
              <div role="status" tabIndex={-1} ref={moveFocusHere}>
                <Alert tone="good" title="Your message was sent" action={<Button look="quiet" onClick={() => { form.reset(); setIsSent(false) }}>Write another</Button>}>
                  The person who runs this website will read it.
                </Alert>
              </div>
            ) : (
              <form onSubmit={form.submit} noValidate>
                <fieldset disabled={!isReady} className="flex min-w-0 flex-col gap-4">
                  {form.failure && <Alert tone="bad">{form.failure}</Alert>}
                  <Field label="Your name" error={form.errors.name}><Input autoComplete="name" {...form.field('name')} /></Field>
                  <Field label="Email" help="Only used to answer you." error={form.errors.email}><Input type="email" autoComplete="email" {...form.field('email')} /></Field>
                  <Field label="Message" error={form.errors.message}><Textarea rows={5} {...form.field('message')} /></Field>
                  <Button type="submit" loading={form.isSending} loadingText="Sending…" className="self-start">Send message</Button>
                </fieldset>
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
