import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from './services/api'

const Login = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')
  const [loading, setLoading] = useState(false)

  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    setLoading(true)

    try {
      const response = await api.post('/login', {
        email: email.trim(),
        password: password
      })

      if (response.status === 200) {
        localStorage.setItem('token', response.data.token)
        if (response.data.username) {
          localStorage.setItem('username', response.data.username)
        }

        setMessage('✓ Login Successful!')
        setMessageType('success')

        setTimeout(() => {
          navigate('/home')
        }, 1500)
      }
    } catch (error) {
      console.log('Login Error:', error)

      if (error.response) {
        setMessage(error.response.data?.message || error.response.data)
      } else {
        setMessage('Server se connection nahi ho raha')
      }

      setMessageType('error')
      setTimeout(() => setMessage(''), 4000)
    } finally {
      setLoading(false)
    }
  }

  const closeMessage = () => {
    setMessage('')
  }

  return (
    <div className="page">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Welcome Back</h2>
        <p className="subtitle">Login to your account</p>

        <input
          type="email"
          placeholder="Enter Your Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <div className="password-box">
          <input
            type={showPassword ? 'text' : 'password'}
            placeholder="Enter Your Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? '🙈' : '👁'}
          </button>
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Logging in...' : 'Login'}
        </button>

        <p className="switch-text" style={{ marginTop: '15px' }}>
          Forgot your password?
          <span onClick={() => navigate('/forgot-password')}>Reset Password</span>
        </p>

        {message && messageType === 'error' && (
          <div className="message error">
            <span>{message}</span>
            <button type="button" onClick={closeMessage}>
              ×
            </button>
          </div>
        )}

        {message && messageType === 'success' && (
          <div className="message success">{message}</div>
        )}

        <p className="switch-text">
          Don't have an account?
          <span onClick={() => navigate('/signup')}>Signup</span>
        </p>
      </form>
    </div>
  )
}

export default Login