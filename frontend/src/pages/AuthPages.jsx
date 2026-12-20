import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/authContextCore'
import ErrorMessage from '../components/ErrorMessage'
import FormInput from '../components/FormInput'
import { errorMessage } from '../utils/apiData'

export function LoginPage() {
  const { user, login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [values, setValues] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/dashboard" replace />

  const update = (event) =>
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(values)
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-aside">
        <span className="eyebrow">Good to see you again</span>
        <h1>Some things are just meant to find their way back.</h1>
        <p>Sign in to keep track of your reports and help reunite a neighbor with what they lost.</p>
        <span className="auth-aside-note">A community that looks out for one another.</span>
      </div>
      <div className="auth-card">
        <span className="eyebrow">Welcome back</span>
        <h2>Log in to FindIt</h2>
        <p className="muted">Your neighborhood is looking for you.</p>
        <ErrorMessage>{error}</ErrorMessage>
        <form className="stack-form" onSubmit={submit}>
          <FormInput
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={values.email}
            onChange={update}
          />
          <FormInput
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={values.password}
            onChange={update}
          />
          <button className="button button-dark button-wide" disabled={busy}>
            {busy ? 'Signing in…' : 'Log in'}
          </button>
        </form>
        <p className="auth-switch">
          New to FindIt? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </section>
  )
}

export function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/dashboard" replace />

  const update = (event) =>
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    if (values.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (values.password !== values.confirmPassword) {
      setError('Your passwords do not match.')
      return
    }

    setBusy(true)
    try {
      await register({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      })
      navigate('/dashboard', { replace: true })
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-aside auth-aside-register">
        <span className="eyebrow">A good neighbor starts here</span>
        <h1>Lost something? Found something? You’re in the right place.</h1>
        <p>Join a community that believes small acts of kindness make a big difference.</p>
        <div className="auth-stat"><strong>One community</strong><span>Helping good things find their way home.</span></div>
      </div>
      <div className="auth-card">
        <span className="eyebrow">Join the neighborhood</span>
        <h2>Create your account</h2>
        <p className="muted">It only takes a moment to get started.</p>
        <ErrorMessage>{error}</ErrorMessage>
        <form className="stack-form" onSubmit={submit}>
          <FormInput
            label="Your name"
            name="name"
            autoComplete="name"
            minLength={1}
            maxLength={80}
            required
            value={values.name}
            onChange={update}
          />
          <FormInput
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={values.email}
            onChange={update}
          />
          <FormInput
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={6}
            required
            hint="Use at least 6 characters."
            value={values.password}
            onChange={update}
          />
          <FormInput
            label="Confirm password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={6}
            required
            value={values.confirmPassword}
            onChange={update}
          />
          <button className="button button-dark button-wide" disabled={busy}>
            {busy ? 'Creating account…' : 'Create account'}
          </button>
        </form>
        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </section>
  )
}
