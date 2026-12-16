import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from './services/api'

const ResetPassword = () => {
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [timeLeft, setTimeLeft] = useState(0)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')
  const [loading, setLoading] = useState(false)

  const navigate = useNavigate()
  const email = localStorage.getItem('resetEmail')

  useEffect(() => {
    if (!email) {
      navigate('/forgot-password')
      return
    }

    const updateTimer = () => {
      const expiry = Number(localStorage.getItem('resetOtpExpiry'))
      if (!expiry || Number.isNaN(expiry)) {
        setTimeLeft(0)
        return
      }
      const remaining = Math.max(0, Math.ceil((expiry - Date.now()) / 1000))
      setTimeLeft(remaining)
    }

    updateTimer()
    const interval = setInterval(updateTimer, 1000)
    return () => clearInterval(interval)
  }, [email, navigate])

  const handleReset = async (e) => {
    e.preventDefault()
    setMessage('')

    if (newPassword.length < 8) {
      setMessage('Password must be at least 8 characters')
      setMessageType('error')
      return
    }

    if (newPassword !== confirmPassword) {
      setMessage('Passwords do not match')
      setMessageType('error')
      return
    }

    setLoading(true)

    try {
      const response = await api.post('/reset-password', {
        email,
        otp: otp.trim(),
        newPassword
      })

      if (response.status === 200) {
        localStorage.removeItem('resetEmail')
        localStorage.removeItem('resetOtpExpiry')

        setMessage('✓ Password reset successfully!')
        setMessageType('success')

        setTimeout(() => {
          navigate('/login')
        }, 1500)
      }
    } catch (error) {
      console.log('Reset Password Error:', error)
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

  if (!email) return null

  return (
    <div className="page">
      <form className="auth-form" onSubmit={handleReset}>
        <h2>Reset Password</h2>
        <p className="subtitle">Enter OTP and your new password</p>
        <p className="email-text">{email}</p>

        {timeLeft > 0 ? (
          <div className="otp-timer">
            OTP expires in: <strong>{timeLeft} seconds</strong>
          </div>
        ) : (
          <div className="otp-timer">OTP expired. Please request a new one.</div>
        )}

        <input
          type="text"
          inputMode="numeric"
          maxLength="6"
          placeholder="Enter 6-Digit OTP"
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
          required
        />

        <div className="password-box">
          <input
            type={showPassword ? 'text' : 'password'}
            placeholder="Enter New Password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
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
            placeholder="Confirm New Password"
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

        <button type="submit" disabled={loading || timeLeft <= 0}>
          {loading ? 'Resetting...' : 'Reset Password'}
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
          Back to
          <span onClick={() => navigate('/login')}>Login</span>
        </p>
      </form>
    </div>
  )
}

export default ResetPassword