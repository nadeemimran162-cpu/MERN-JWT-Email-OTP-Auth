const express = require('express')
const mongoose = require('mongoose')
const cors = require('cors')
const bcrypt = require('bcrypt')
const nodemailer = require('nodemailer')
const dotenv = require('dotenv')
const jwt = require('jsonwebtoken')

dotenv.config()

const app = express()

const PORT = process.env.PORT || 8000
const JWT_SECRET = process.env.JWT_SECRET || 'nadeem_jwt_secret_key_2026'
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/reactjwtemail'
const OTP_DURATION_MS = 60 * 1000

// =========================
// MIDDLEWARE
// =========================
app.use(cors())
app.use(express.urlencoded({ extended: false }))
app.use(express.json())

// =========================
// MONGODB
// =========================
mongoose
  .connect(MONGO_URI)
  .then(() => console.log('MongoDB Connected'))
  .catch((error) => console.log('MongoDB Error:', error))

// =========================
// USER SCHEMA
// =========================
const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: true
    },
    otp: {
      type: String
    },
    otpExpiry: {
      type: Date
    },
    isVerified: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
)

const USER = mongoose.model('USER', userSchema)

// =========================
// GMAIL TRANSPORTER
// =========================
const cleanEmailPass = (process.env.EMAIL_PASS || '').replace(/\s+/g, '')

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: {
    user: process.env.EMAIL_USER,
    pass: cleanEmailPass
  },
  tls: {
    rejectUnauthorized: false
  },
  connectionTimeout: 15000,
  greetingTimeout: 15000,
  socketTimeout: 20000
})

// =========================
// HELPERS
// =========================
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

const sendOTPEmail = async (email, otp, purposeTitle = 'Verify Your Email') => {
  await transporter.sendMail({
    from: `"JWT Auth" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `${purposeTitle} - Your Verification Code`,
    text: `Your verification code is ${otp}. This code is valid for 1 minute. If you did not request this code, please ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 25px; border: 1px solid #ddd; border-radius: 10px;">
        <h2>${purposeTitle}</h2>
        <p>Your verification code is:</p>
        <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 15px; text-align: center; background: #f4f4f4; border-radius: 8px;">
          ${otp}
        </div>
        <p>This code is valid for <strong>1 minute</strong>.</p>
        <p style="color: #777; font-size: 13px;">
          If you did not request this code, you can safely ignore this email.
        </p>
      </div>
    `
  })
}

const isOtpExpired = (user) => {
  return !user.otpExpiry || Date.now() >= new Date(user.otpExpiry).getTime()
}

// =========================
// SIGNUP
// =========================
app.post('/signup', async (req, res) => {
  try {
    const { username, email, password } = req.body
    const cleanEmail = email ? email.toLowerCase().trim() : ''
    const cleanUsername = username ? username.trim() : ''

    if (!cleanEmail || !password) {
      return res.status(400).send('Email and password are required')
    }

    if (password.length < 8) {
      return res.status(400).send('Password must be at least 8 characters')
    }

    let user = await USER.findOne({ email: cleanEmail })

    if (user && user.isVerified) {
      return res.status(400).send('USER ALREADY EXIST')
    }

    const hashedPassword = await bcrypt.hash(password, 10)
    const otp = generateOTP()

    if (user && !user.isVerified) {
      user.username = cleanUsername
      user.password = hashedPassword
    } else {
      user = new USER({
        username: cleanUsername,
        email: cleanEmail,
        password: hashedPassword,
        isVerified: false
      })
    }

    user.otp = otp
    user.otpExpiry = undefined
    await user.save()

    await sendOTPEmail(cleanEmail, otp, 'Verify Your Email')

    const otpExpiry = new Date(Date.now() + OTP_DURATION_MS)
    user.otpExpiry = otpExpiry
    await user.save()

    res.status(200).json({
      message: 'OTP sent to your email',
      expiresAt: otpExpiry.getTime()
    })
  } catch (error) {
    console.log('Signup Error:', error)
    res.status(500).send('Signup failed')
  }
})

// =========================
// VERIFY OTP
// =========================
app.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body
    const cleanEmail = email ? email.toLowerCase().trim() : ''

    if (!cleanEmail || !otp) {
      return res.status(400).send('Email and OTP are required')
    }

    const user = await USER.findOne({ email: cleanEmail })

    if (!user) {
      return res.status(404).send('USER NOT FOUND')
    }

    if (user.isVerified) {
      return res.status(400).send('Email already verified')
    }

    if (isOtpExpired(user)) {
      return res.status(400).send('OTP expired. Please resend a new OTP.')
    }

    if (user.otp !== otp) {
      return res.status(400).send('Invalid OTP. Please enter the correct OTP.')
    }

    user.isVerified = true
    user.otp = undefined
    user.otpExpiry = undefined
    await user.save()

    res.status(200).send('Email Verified Successfully')
  } catch (error) {
    console.log('Verify OTP Error:', error)
    res.status(500).send('OTP verification failed')
  }
})

// =========================
// RESEND OTP
// =========================
app.post('/resend-otp', async (req, res) => {
  try {
    const { email } = req.body
    const cleanEmail = email ? email.toLowerCase().trim() : ''

    if (!cleanEmail) {
      return res.status(400).send('Email is required')
    }

    const user = await USER.findOne({ email: cleanEmail })

    if (!user) {
      return res.status(404).send('USER NOT FOUND')
    }

    if (user.isVerified) {
      return res.status(400).send('Email already verified')
    }

    const otp = generateOTP()
    await sendOTPEmail(cleanEmail, otp, 'Verify Your Email')

    const otpExpiry = new Date(Date.now() + OTP_DURATION_MS)
    user.otp = otp
    user.otpExpiry = otpExpiry
    await user.save()

    res.status(200).json({
      message: 'New OTP sent to your email',
      expiresAt: otpExpiry.getTime()
    })
  } catch (error) {
    console.log('Resend OTP Error:', error)
    res.status(500).send(error.message || 'Failed to resend OTP')
  }
})

// =========================
// FORGOT PASSWORD (SEND OTP)
// =========================
app.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body
    const cleanEmail = email ? email.toLowerCase().trim() : ''

    if (!cleanEmail) {
      return res.status(400).send('Email is required')
    }

    const user = await USER.findOne({ email: cleanEmail })

    if (!user) {
      return res.status(404).send('USER NOT FOUND')
    }

    if (!user.isVerified) {
      return res.status(400).send('Please verify your email first')
    }

    const otp = generateOTP()
    user.otp = otp
    user.otpExpiry = undefined
    await user.save()

    await sendOTPEmail(cleanEmail, otp, 'Reset Your Password')

    const otpExpiry = new Date(Date.now() + OTP_DURATION_MS)
    user.otpExpiry = otpExpiry
    await user.save()

    res.status(200).json({
      message: 'Password reset OTP sent to your email',
      expiresAt: otpExpiry.getTime()
    })
  } catch (error) {
    console.log('Forgot Password Error:', error)
    res.status(500).send(error.message || 'Failed to send reset OTP')
  }
})

// =========================
// RESET PASSWORD
// =========================
app.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body
    const cleanEmail = email ? email.toLowerCase().trim() : ''

    if (!cleanEmail || !otp || !newPassword) {
      return res.status(400).send('Email, OTP, and new password are required')
    }

    if (newPassword.length < 8) {
      return res.status(400).send('Password must be at least 8 characters')
    }

    const user = await USER.findOne({ email: cleanEmail })

    if (!user) {
      return res.status(404).send('USER NOT FOUND')
    }

    if (isOtpExpired(user)) {
      return res.status(400).send('OTP expired. Please request a new OTP.')
    }

    if (user.otp !== otp) {
      return res.status(400).send('Invalid OTP. Please enter the correct OTP.')
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10)
    user.password = hashedPassword
    user.otp = undefined
    user.otpExpiry = undefined
    await user.save()

    res.status(200).send('Password reset successfully')
  } catch (error) {
    console.log('Reset Password Error:', error)
    res.status(500).send(error.message || 'Failed to reset password')
  }
})

// =========================
// LOGIN
// =========================
app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body
    const cleanEmail = email ? email.toLowerCase().trim() : ''

    if (!cleanEmail || !password) {
      return res.status(400).send('Email and password are required')
    }

    const user = await USER.findOne({ email: cleanEmail })

    if (!user) {
      return res.status(400).send('Invalid email or password')
    }

    if (!user.isVerified) {
      return res.status(400).send('Please verify your email first')
    }

    const passwordMatch = await bcrypt.compare(password, user.password)

    if (!passwordMatch) {
      return res.status(400).send('Invalid email or password')
    }

    const token = jwt.sign(
      {
        id: user._id,
        email: user.email
      },
      JWT_SECRET,
      { expiresIn: '1h' }
    )

    res.status(200).json({
      message: 'Login Successful',
      token,
      username: user.username || 'User'
    })
  } catch (error) {
    console.log('Login Error:', error)
    res.status(500).send('Login failed')
  }
})

// =========================
// JWT MIDDLEWARE
// =========================
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).send('Access Denied')
  }

  const token = authHeader.split(' ')[1]

  try {
    const decoded = jwt.verify(token, JWT_SECRET)
    req.user = decoded
    next()
  } catch (error) {
    return res.status(401).send('Invalid or expired token')
  }
}

// =========================
// PROTECTED HOME
// =========================
app.get('/home', verifyToken, async (req, res) => {
  try {
    const user = await USER.findById(req.user.id).select('-password -otp -otpExpiry')

    if (!user) {
      return res.status(404).send('USER NOT FOUND')
    }

    res.status(200).json(user)
  } catch (error) {
    console.log('Home Error:', error)
    res.status(500).send('Server error')
  }
})

// =========================
// SERVER
// =========================
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`)
  })
}

module.exports = app