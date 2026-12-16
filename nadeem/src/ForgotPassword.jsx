import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from './services/api'

const ForgotPassword = () => {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')
  const [loading, setLoading] = useState(false)

  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    setLoading(true)

    try {
      const response = await api.post('/forgot-password', { email })

      if (response.status === 200) {
        const cleanEmail = email.toLowerCase().trim()
        localStorage.setItem('resetEmail', cleanEmail)
        localStorage.setItem('resetOtpExpiry', response.data.expiresAt)

        setMessage('✓ Reset OTP sent to your email')
        setMessageType('success')

        setTimeout(() => {
          navigate('/reset-password')
        }, 1500)
      }
    } catch (error) {
      console.log('Forgot Password Error:', error)
      setMessage(
        error.response?.data?.message ||
          error.response?.data ||
          'Server se connection nahi ho raha'
      )
      setMessageType('error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Forgot Password</h2>
        <p className="subtitle">Enter your email to receive a 6-digit OTP</p>

        <input
          type="email"
          placeholder="Enter Your Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Sending OTP...' : 'Send Reset OTP'}
        </button>

        {message && (
          <div className={`message ${messageType}`}>
            <span>{message}</span>
            <button type="button" onClick={() => setMessage('')}>
              ×
            </button>
          </div>
        )}

        <p className="switch-text">
          Remember your password?
          <span onClick={() => navigate('/login')}>Login</span>
        </p>
      </form>
    </div>
  )
}

export default ForgotPassword