import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from './services/api'

const OTP = () => {
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [timeLeft, setTimeLeft] = useState(0)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')
  const [loading, setLoading] = useState(false)
  const [resendLoading, setResendLoading] = useState(false)

  const navigate = useNavigate()
  const inputRefs = useRef([])
  const expiryHandled = useRef(false)

  const email = localStorage.getItem('pendingEmail')

  const showMessage = (text, type) => {
    setMessage(text)
    setMessageType(type)

    setTimeout(() => {
      setMessage('')
      setMessageType('')
    }, 4000)
  }

  const getExpiryTime = () => {
    const expiry = localStorage.getItem('otpExpiry')
    if (!expiry) return null

    const expiryTime = Number(expiry)
    if (!expiryTime || Number.isNaN(expiryTime)) return null

    return expiryTime
  }

  const updateTimer = () => {
    const expiryTime = getExpiryTime()
    if (!expiryTime) {
      setTimeLeft(0)
      return
    }

    const remaining = Math.max(0, Math.ceil((expiryTime - Date.now()) / 1000))
    setTimeLeft(remaining)
  }

  useEffect(() => {
    if (!email) {
      navigate('/signup')
      return
    }

    updateTimer()

    const interval = setInterval(() => {
      updateTimer()
    }, 1000)

    return () => clearInterval(interval)
  }, [email, navigate])

  useEffect(() => {
    if (timeLeft === 0 && !expiryHandled.current) {
      const expiryTime = getExpiryTime()
      if (expiryTime && Date.now() >= expiryTime) {
        expiryHandled.current = true
        showMessage('OTP expired. Please resend a new OTP.', 'error')
      }
    }
  }, [timeLeft])

  const handleOtpChange = (value, index) => {
    const number = value.replace(/\D/g, '')

    if (!number) {
      const newOtp = [...otp]
      newOtp[index] = ''
      setOtp(newOtp)
      return
    }

    const digit = number.charAt(0)
    const newOtp = [...otp]
    newOtp[index] = digit
    setOtp(newOtp)

    if (index < 5) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handleKeyDown = (e, index) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  const handlePaste = (e) => {
    e.preventDefault()

    const pastedData = e.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, 6)

    if (!pastedData) return

    const newOtp = ['', '', '', '', '', '']
    pastedData.split('').forEach((digit, index) => {
      newOtp[index] = digit
    })

    setOtp(newOtp)

    const lastIndex = Math.min(pastedData.length - 1, 5)
    inputRefs.current[lastIndex]?.focus()
  }

  const handleVerify = async (e) => {
    e.preventDefault()

    if (timeLeft <= 0) {
      showMessage('OTP expired. Please resend a new OTP.', 'error')
      return
    }

    const otpCode = otp.join('')
    if (otpCode.length !== 6) {
      showMessage('Please enter the 6-digit OTP.', 'error')
      return
    }

    setLoading(true)
    setMessage('')

    try {
      const response = await api.post('/verify-otp', {
        email: email,
        otp: otpCode
      })

      if (response.status === 200) {
        showMessage('✓ Email Verified Successfully!', 'success')
        localStorage.removeItem('otpExpiry')
        localStorage.removeItem('pendingEmail')

        setTimeout(() => {
          navigate('/login')
        }, 1500)
      }
    } catch (error) {
      console.log('OTP Verify Error:', error)

      if (error.response) {
        showMessage(error.response.data?.message || error.response.data, 'error')
      } else {
        showMessage('Server se connection nahi ho raha', 'error')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    if (resendLoading) return

    setMessage('')
    setMessageType('')
    setOtp(['', '', '', '', '', ''])
    setTimeLeft(0)
    expiryHandled.current = false
    setResendLoading(true)

    try {
      const response = await api.post('/resend-otp', {
        email: email
      })

      if (response.status === 200) {
        const newExpiry = Number(response.data.expiresAt)

        if (!newExpiry || Number.isNaN(newExpiry)) {
          showMessage('OTP sent but expiry time was not received.', 'error')
          return
        }

        localStorage.setItem('otpExpiry', String(newExpiry))

        const remaining = Math.max(0, Math.ceil((newExpiry - Date.now()) / 1000))
        setTimeLeft(remaining)
        expiryHandled.current = false

        showMessage('✓ New OTP sent to your email', 'success')

        setTimeout(() => {
          inputRefs.current[0]?.focus()
        }, 100)
      }
    } catch (error) {
      console.log('Resend OTP Error:', error)

      if (error.response) {
        showMessage(error.response.data?.message || error.response.data, 'error')
      } else {
        showMessage('Server se connection nahi ho raha', 'error')
      }
    } finally {
      setResendLoading(false)
    }
  }

  if (!email) {
    return null
  }

  return (
    <div className="page">
      <form className="auth-form" onSubmit={handleVerify}>
        <h2>Verify Your Email</h2>
        <p className="subtitle">Enter the OTP sent to your email</p>
        <p className="email-text">{email}</p>

        {resendLoading ? (
          <div className="otp-timer">Sending new OTP...</div>
        ) : timeLeft > 0 ? (
          <div className="otp-timer">
            OTP expires in: <strong>{timeLeft} seconds</strong>
          </div>
        ) : null}

        <div className="otp-boxes" onPaste={handlePaste}>
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={(element) => {
                inputRefs.current[index] = element
              }}
              className="otp-box"
              type="text"
              inputMode="numeric"
              maxLength="1"
              value={digit}
              disabled={timeLeft <= 0 || resendLoading}
              onChange={(e) => handleOtpChange(e.target.value, index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
            />
          ))}
        </div>

        <button
          type="submit"
          disabled={
            loading ||
            resendLoading ||
            timeLeft <= 0 ||
            otp.join('').length !== 6
          }
        >
          {loading ? 'Verifying...' : 'Verify OTP'}
        </button>

        <button
          type="button"
          className="resend"
          onClick={handleResend}
          disabled={resendLoading}
        >
          {resendLoading ? 'Sending...' : 'Resend OTP'}
        </button>

        {message && (
          <div className={`message ${messageType}`}>
            <span>{message}</span>
            <button
              type="button"
              onClick={() => {
                setMessage('')
                setMessageType('')
              }}
            >
              ×
            </button>
          </div>
        )}
      </form>
    </div>
  )
}

export default OTP