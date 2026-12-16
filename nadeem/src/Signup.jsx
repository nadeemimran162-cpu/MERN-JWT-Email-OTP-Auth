import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from './services/api'

const Signup = () => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')
  const [loading, setLoading] = useState(false)

  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')

    if (password.length < 8) {
      setMessage('Password must be at least 8 characters')
      setMessageType('error')
      setTimeout(() => setMessage(''), 4000)
      return
    }

    if (password !== confirmPassword) {
      setMessage('Passwords do not match')
      setMessageType('error')
      setTimeout(() => setMessage(''), 4000)
      return
    }

    setLoading(true)

    try {
      const response = await api.post('/signup', {
        username: name.trim(),
        email: email.trim(),
        password: password
      })

      if (response.status === 200) {
        const cleanEmail = email.toLowerCase().trim()
        localStorage.setItem('pendingEmail', cleanEmail)
        localStorage.setItem('otpExpiry', response.data.expiresAt)

        setMessage('✓ OTP sent to your email')
        setMessageType('success')

        setTimeout(() => {
          navigate('/otp')
        }, 1500)
      }
    } catch (error) {
      console.log('Signup Error:', error)

      if (error.response) {
        setMessage(error.response.data?.message || error.response.data)
      } else {
        setMessage('Cannot connect to server')
      }

      setMessageType('error')
      setTimeout(() => setMessage(''), 4000)
    } finally {
      setLoading(false)
    }
  }

  const closeMessage = () => {
    setMessage('')
    setMessageType('')
  }

  return (
    <div className="page">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Create Account</h2>
        <p className="subtitle">Create your account</p>

        <input
          type="text"
          placeholder="Enter Your Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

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

        <div className="password-box">
          <input
            type={showConfirmPassword ? 'text' : 'password'}
            placeholder="Confirm Your Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
          >
            {showConfirmPassword ? '🙈' : '👁'}
          </button>
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Creating...' : 'Create Account'}
        </button>

        {message && messageType === 'error' && (
          <div className="message error">
            <span>{message}</span>
            <button type="button" onClick={closeMessage}>×</button>
          </div>
        )}

        {message && messageType === 'success' && (
          <div className="message success">
            {message}
          </div>
        )}

        <p className="switch-text">
          Already have an account?
          <span onClick={() => navigate('/login')}>Login</span>
        </p>
      </form>
    </div>
  )
}

export default Signup