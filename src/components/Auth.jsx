import { useState } from 'react'

export default function Auth({ onSignIn, onSignUp, onResetPassword }) {
  const [mode, setMode] = useState('signin') // 'signin' | 'signup' | 'forgot'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)
  const [loading, setLoading] = useState(false)

  const switchMode = (newMode) => {
    setMode(newMode)
    setError(null)
    setMessage(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setMessage(null)
    setLoading(true)

    if (mode === 'forgot') {
      const { error } = await onResetPassword(email)
      if (error) setError(error.message)
      else setMessage('Check your email for a password reset link.')
    } else if (mode === 'signup') {
      const { error } = await onSignUp(email, password)
      if (error) setError(error.message)
      else setMessage('Check your email for a confirmation link.')
    } else {
      const { error } = await onSignIn(email, password)
      if (error) setError(error.message)
    }
    setLoading(false)
  }

  const titles = {
    signin: 'Sign in to continue',
    signup: 'Create your account',
    forgot: 'Reset your password',
  }

  const buttonLabels = {
    signin: 'Sign In',
    signup: 'Sign Up',
    forgot: 'Send Reset Link',
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-sm w-full bg-white rounded-lg shadow-md p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-1 text-center">Inventory Monitor</h1>
        <p className="text-sm text-gray-500 mb-6 text-center">{titles[mode]}</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {mode !== 'forgot' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}
          {message && <p className="text-sm text-green-600">{message}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white rounded-md py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? '...' : buttonLabels[mode]}
          </button>
        </form>

        {mode === 'signin' && (
          <button
            onClick={() => switchMode('forgot')}
            className="mt-3 w-full text-center text-sm text-blue-600 hover:underline"
          >
            Forgot password?
          </button>
        )}

        <p className="mt-4 text-center text-sm text-gray-500">
          {mode === 'signup' ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button
            onClick={() => switchMode(mode === 'signup' ? 'signin' : 'signup')}
            className="text-blue-600 hover:underline font-medium"
          >
            {mode === 'signup' ? 'Sign In' : 'Sign Up'}
          </button>
        </p>

        {mode === 'forgot' && (
          <p className="mt-2 text-center text-sm text-gray-500">
            <button
              onClick={() => switchMode('signin')}
              className="text-blue-600 hover:underline font-medium"
            >
              Back to Sign In
            </button>
          </p>
        )}
      </div>
    </div>
  )
}
