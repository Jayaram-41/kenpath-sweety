import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client.js'
import { Button } from '../components/Button.jsx'
import { Card } from '../components/Card.jsx'
import { Field } from '../components/Field.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const FIELD_KEYS = ['name', 'email', 'password']

export function AuthPage() {
  const { user, loading, signIn, register } = useAuth()
  const navigate = useNavigate()
  const emailRef = useRef(null)
  const signInTabRef = useRef(null)
  const registerTabRef = useRef(null)
  const [mode, setMode] = useState('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    emailRef.current?.focus()
  }, [])

  if (loading) {
    return null
  }

  if (user) {
    return <Navigate to="/" replace />
  }

  function selectMode(next) {
    setMode(next)
    const tab = next === 'signin' ? signInTabRef.current : registerTabRef.current
    tab?.focus()
  }

  function onTabListKeyDown(event) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') {
      return
    }
    event.preventDefault()
    selectMode(mode === 'signin' ? 'register' : 'signin')
  }

  async function onSubmit(event) {
    event.preventDefault()
    if (busy) {
      return
    }

    setBusy(true)
    setFormError('')
    setFieldErrors({})

    try {
      if (mode === 'signin') {
        await signIn(email, password)
      } else {
        await register(name, email, password)
      }
      navigate('/')
    } catch (error) {
      const field = error instanceof ApiError ? error.field : 'form'
      const message = error instanceof ApiError ? error.message : 'Something went wrong.'
      if (FIELD_KEYS.includes(field)) {
        setFieldErrors({ [field]: message })
      } else {
        setFormError(message)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-column">
        <Card>
          <div
            className="auth-tabs"
            role="tablist"
            aria-label="Sign in or register"
            onKeyDown={onTabListKeyDown}
          >
            <button
              ref={signInTabRef}
              type="button"
              role="tab"
              id="auth-tab-signin"
              aria-controls="auth-panel"
              aria-selected={mode === 'signin'}
              tabIndex={mode === 'signin' ? 0 : -1}
              className="auth-tab"
              onClick={() => setMode('signin')}
            >
              Sign in
            </button>
            <button
              ref={registerTabRef}
              type="button"
              role="tab"
              id="auth-tab-register"
              aria-controls="auth-panel"
              aria-selected={mode === 'register'}
              tabIndex={mode === 'register' ? 0 : -1}
              className="auth-tab"
              onClick={() => setMode('register')}
            >
              Register
            </button>
          </div>

          <form id="auth-panel" role="tabpanel" aria-labelledby={mode === 'signin' ? 'auth-tab-signin' : 'auth-tab-register'} onSubmit={onSubmit}>
            {formError ? (
              <div className="form-banner" role="alert">
                {formError}
              </div>
            ) : null}

            {mode === 'register' ? (
              <Field label="Name" error={fieldErrors.name}>
                <input
                  type="text"
                  name="name"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </Field>
            ) : null}

            <Field label="Email" error={fieldErrors.email}>
              <input
                ref={emailRef}
                type="email"
                name="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </Field>

            <Field
              label="Password"
              hint={mode === 'register' ? 'At least 8 characters' : undefined}
              error={fieldErrors.password}
            >
              <input
                type="password"
                name="password"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </Field>

            <Button type="submit" variant="primary" busy={busy}>
              {mode === 'signin' ? 'Sign in' : 'Register'}
            </Button>
          </form>
        </Card>
        <p className="auth-demo">Demo account: demo@sweety.test / Demo1234!</p>
      </div>
    </div>
  )
}
