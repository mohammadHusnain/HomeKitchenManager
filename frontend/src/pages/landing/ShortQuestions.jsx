import { Questions } from '../../components/Questions.jsx'
import { Headline } from '../../components/Reveal.jsx'
import { TextLink } from '../../components/TextLink.jsx'

export function ShortQuestions() {
  return (
    <section aria-labelledby="questions-title" className="mx-auto grid max-w-page gap-8 px-4 py-24 md:px-6 lg:grid-cols-12 lg:gap-12 lg:py-32">
      <div className="lg:col-span-5">
        <Headline id="questions-title" className="text-5xl">Good to know before you start</Headline>
        <p className="mt-6 text-lg text-muted">Something else? <TextLink to="/contact">Ask us</TextLink></p>
      </div>
      <div className="lg:col-span-7"><Questions names={['cost', 'payment', 'photos', 'privacy', 'changes']} /></div>
    </section>
  )
}
