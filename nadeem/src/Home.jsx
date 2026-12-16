import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from './services/api'

const Home = () => {
  const [userData, setUserData] = useState({
    username: 'User',
    email: 'Loading...',
    isVerified: true
  })

  const [tokenInfo, setTokenInfo] = useState({
    rawToken: '',
    decodedPayload: null,
    isStoredInLocalStorage: false
  })

  const navigate = useNavigate()

  // =========================
  // GET PROTECTED HOME DATA
  // =========================
  useEffect(() => {
    const token = localStorage.getItem('token')

    if (!token) {
      navigate('/login')
      return
    }

    // Decode JWT Payload without external packages
    try {
      const base64Url = token.split('.')[1]
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      )

      setTokenInfo({
        rawToken: token,
        decodedPayload: JSON.parse(jsonPayload),
        isStoredInLocalStorage: true
      })
    } catch (err) {
      console.log('Token decode error:', err)
    }

    // Fetch user data via api helper
    const getHome = async () => {
      try {
        const response = await api.get('/home')
        setUserData({
          username: response.data.username || 'User',
          email: response.data.email || 'N/A',
          isVerified: response.data.isVerified ?? true
        })
      } catch (error) {
        console.log('Home Fetch Error:', error)
      }
    }

    getHome()
  }, [navigate])

  // =========================
  // LOGOUT
  // =========================
  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('username')
    localStorage.removeItem('pendingEmail')
    localStorage.removeItem('otpExpiry')
    navigate('/login')
  }

  return (
    <div className="home-page">
      {/* NAVBAR */}
      <nav className="navbar">
        <div className="logo">
          JWT<span>Auth</span>
        </div>

        <button className="logout-btn" onClick={logout}>
          Logout
        </button>
      </nav>

      {/* HERO SECTION */}
      <div className="hero">
        <div className="hero-content">
          <div className="badge">🔐 JWT Authentication</div>

          <h1>
            Welcome, <br />
            <span>{userData.username}</span>!
          </h1>

          <p>
            You are successfully logged in using JWT authentication.
          </p>

          {/* ORIGINAL INFO CARDS */}
          <div className="cards">
            <div className="info-card">
              <div className="icon">✓</div>
              <h3>Email Verified</h3>
              <p>Your email has been successfully verified.</p>
            </div>

            <div className="info-card">
              <div className="icon">🔐</div>
              <h3>JWT Protected</h3>
              <p>This home page is protected by JWT.</p>
            </div>

            <div className="info-card">
              <div className="icon">🛡️</div>
              <h3>Secure Login</h3>
              <p>Your password is protected with bcrypt.</p>
            </div>
          </div>

          {/* NEW: LOCALSTORAGE & JWT SESSION DETAILS CARD */}
          <div className="session-card">
            <div className="session-card-header">
              <h3>📦 Local Storage & Token Live Status</h3>
              <span className="live-status">Active Session</span>
            </div>

            <div className="session-details-grid">
              <div className="session-item">
                <span className="session-label">User Email:</span>
                <span className="session-value">{userData.email}</span>
              </div>

              <div className="session-item">
                <span className="session-label">Verification Status:</span>
                <span className={`status-pill ${userData.isVerified ? 'verified' : 'unverified'}`}>
                  {userData.isVerified ? 'Verified' : 'Pending'}
                </span>
              </div>

              <div className="session-item">
                <span className="session-label">Storage Location:</span>
                <span className="session-value highlight">
                  localStorage.getItem('token')
                </span>
              </div>

              <div className="session-item">
                <span className="session-label">Token Expiry (exp):</span>
                <span className="session-value">
                  {tokenInfo.decodedPayload?.exp
                    ? new Date(tokenInfo.decodedPayload.exp * 1000).toLocaleString()
                    : '1 Hour Expiration'}
                </span>
              </div>
            </div>

            <div className="raw-token-box">
              <span className="session-label">Decoded JWT Payload (req.user):</span>
              <pre>
                {JSON.stringify(tokenInfo.decodedPayload || {}, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Home