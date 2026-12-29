import { useState } from 'react'
import { Alert } from '../../components/Alert.jsx'
import { Button } from '../../components/Button.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { api } from '../../lib/api.js'
import { useAction } from '../../lib/queries.js'
import { AccountPage } from '../AccountPage.jsx'
import { Pot } from './scenes.jsx'

/**
 * Opened from the email. The token is behind the "#" in the address.
 * It is used only after a click, because some mail programs open every link by themselves.
 */
export default function VerifyEmail() {
  const [token] = useState(() => window.location.hash.slice(1))
  const [problem, setProblem] = useState(token ? '' : 'This link is not complete. Please open the whole link from the email.')
  const verify = useAction(() => api.post('/auth/verify-email', { token }), { onFail: (error) => setProblem(error.message) })
  return (
    <AccountPage side="Almost at the table" sideLook="bg-latte" scene={<Pot plate="dal" open={verify.isSuccess ? 3 : 1} isStuck={Boolean(problem)} />} title={verify.isSuccess ? 'Your email is confirmed' : 'Confirm your email'} text={verify.isSuccess ? 'You can log in and order now.' : 'One click, and your account is ready.'} after={<>Need a new link? <TextLink to="/login">Log in</TextLink> and we offer you one.</>}>
      <div className="flex flex-col gap-4">
        {problem && <Alert tone="bad">{problem}</Alert>}
        {verify.isSuccess
          ? <Button size="large" to="/login">Log in</Button>
          : <Button size="large" loading={verify.isPending} loadingText="Please wait…" disabled={!token} onClick={() => verify.mutate()}>Confirm my email</Button>}
      </div>
    </AccountPage>
  )
}
