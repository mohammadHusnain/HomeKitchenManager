import { useState } from 'react'
import { contactSchema } from '@shared/schemas.js'
import { Alert } from '../components/Alert.jsx'
import { Button } from '../components/Button.jsx'
import { Field } from '../components/Field.jsx'
import { Input, Textarea } from '../components/Inputs.jsx'
import { Questions } from '../components/Questions.jsx'
import { PageHead } from '../components/PageHead.jsx'
import { Dot } from '../components/Reveal.jsx'
import { api } from '../lib/api.js'
import { useForm } from '../lib/useForm.js'
import { useIsReady } from '../lib/useIsReady.js'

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
    <div className="bg-surface"><div className="mx-auto max-w-page px-4 pt-12 pb-24 md:px-6 lg:pt-24">
      <PageHead title="Contact and questions" description="Six honest answers about costs, payments, photos and privacy, and a form to ask your own question." />
      <h1 className="max-w-menu text-6xl">Questions, answered honestly<Dot /></h1>
      <div className="mt-12 grid items-start gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7"><Questions names={['cost', 'payment', 'whatsapp', 'photos', 'privacy', 'changes']} /></div>
        <section aria-labelledby="ask" className="rounded-dialog bg-coriander-tint p-6 md:p-8 lg:sticky lg:top-24 lg:col-span-5">
          <h2 id="ask" className="text-3xl">Ask your own</h2>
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
    </div></div>
  )
}
