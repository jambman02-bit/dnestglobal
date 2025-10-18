// server.js
const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');
const path = require('path');
require('dotenv').config(); // Add this to use .env file

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' })); // Increased for base64 images
app.use(express.urlencoded({ extended: true }));
app.use(express.static('.')); // Serve your HTML files

// Nodemailer configuration - CORRECTED: createTransport (not createTransporter)
const transporter = nodemailer.createTransport({
  service: 'gmail', // or your email service
  auth: {
    user: process.env.EMAIL_USER || 'jambman02@gmail.com',
    pass: process.env.EMAIL_PASS || 'bfyl srgn txvm llhv'
  }
});

// Test email configuration on server start
transporter.verify(function (error, success) {
  if (error) {
    console.log('❌ Email transporter configuration error:', error);
  } else {
    console.log('✅ Email server is ready to send messages');
  }
});

// Email sending endpoint
app.post('/send-verification-email', async (req, res) => {
  try {
    const { email, username, verificationCode } = req.body;

    console.log('📧 Received email request:', { email, username, verificationCode });

    // Validate input
    if (!email || !username || !verificationCode) {
      return res.status(400).json({ 
        success: false, 
        message: 'Missing required fields: email, username, or verification code' 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid email address format' 
      });
    }

    // Calculate expiration time
    const expirationTime = new Date(Date.now() + 15 * 60 * 1000);
    const formattedTime = expirationTime.toLocaleString();

    // Email content
    const mailOptions = {
      from: {
        name: 'Dnest Property Management',
        address: process.env.EMAIL_USER || 'your-email@gmail.com'
      },
      to: email,
      subject: 'Verify Your Email - Dnest Property Management',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <style>
                body { 
                    font-family: 'Inter', system-ui, sans-serif, Arial; 
                    font-size: 14px; 
                    line-height: 1.6; 
                    color: #333; 
                    max-width: 600px; 
                    margin: 0 auto; 
                    padding: 20px;
                }
                .header { 
                    text-align: center; 
                    margin-bottom: 30px; 
                    padding-bottom: 20px;
                    border-bottom: 2px solid #16a34a;
                }
                .logo { 
                    color: #16a34a; 
                    font-size: 28px; 
                    font-weight: bold; 
                    margin: 0; 
                }
                .tagline { 
                    color: #6b7280; 
                    margin: 5px 0 0 0; 
                    font-size: 12px;
                }
                .verification-code { 
                    font-size: 32px; 
                    text-align: center; 
                    margin: 30px 0; 
                    font-weight: bold; 
                    color: #16a34a;
                    letter-spacing: 5px;
                    padding: 15px;
                    background-color: #f0fdf4;
                    border-radius: 8px;
                    border: 2px dashed #16a34a;
                }
                .info-box { 
                    background-color: #f8fafc; 
                    padding: 15px; 
                    border-radius: 8px; 
                    border-left: 4px solid #3b82f6;
                    margin: 20px 0;
                }
                .footer { 
                    margin-top: 30px; 
                    padding-top: 20px; 
                    border-top: 1px solid #e5e7eb; 
                    color: #6b7280; 
                    font-size: 12px; 
                    text-align: center;
                }
            </style>
        </head>
        <body>
            <div class="header">
                <h1 class="logo">Dnest</h1>
                <p class="tagline">Property Management System</p>
            </div>
            
            <p>Hello <strong>${username}</strong>,</p>
            
            <p>To complete your registration with Dnest, please use the following verification code:</p>
            
            <div class="verification-code">${verificationCode}</div>
            
            <div class="info-box">
                <p><strong>⏰ Valid for:</strong> 15 minutes</p>
                <p><strong>🕒 Expires at:</strong> ${formattedTime}</p>
            </div>
            
            <p><strong>Important Security Notes:</strong></p>
            <ul>
                <li>Do not share this code with anyone</li>
                <li>Dnest will never ask for this code via phone or other channels</li>
                <li>If you didn't request this code, please ignore this email</li>
            </ul>
            
            <div class="footer">
                <p>Thanks for choosing Dnest Property Management System!</p>
                <p>If you need help, contact our support team.</p>
            </div>
        </body>
        </html>
      `
    };

    console.log('🔄 Attempting to send email...');

    // Send email
    const info = await transporter.sendMail(mailOptions);
    
    console.log('✅ Email sent successfully. Message ID:', info.messageId);
    console.log('📫 Email sent to:', email);
    
    res.json({ 
      success: true, 
      message: 'Verification email sent successfully',
      messageId: info.messageId 
    });

  } catch (error) {
    console.error('❌ Error sending email:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to send verification email',
      error: error.message 
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// Serve the registration page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'register.html'));
});

// Serve other HTML pages
app.get('/:page', (req, res) => {
  const page = req.params.page;
  if (page.endsWith('.html')) {
    res.sendFile(path.join(__dirname, page));
  } else {
    res.status(404).json({ error: 'Page not found' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📧 Email service: ${process.env.EMAIL_USER || 'Not configured'}`);
  console.log(`🔧 Health check: http://localhost:${PORT}/health`);
});



// In-memory storage for reset tokens (use a database in production)
const resetTokens = new Map();

// Generate reset token
function generateResetToken() {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

// Request password reset endpoint
app.post('/request-password-reset', async (req, res) => {
  try {
    const { email } = req.body;

    console.log('🔐 Password reset requested for:', email);

    // Validate input
    if (!email) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email is required' 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid email address format' 
      });
    }

    // Generate reset token
    const resetToken = generateResetToken();
    const expirationTime = Date.now() + 15 * 60 * 1000; // 15 minutes

    // Store token (in production, use database)
    resetTokens.set(resetToken, {
      email: email,
      expires: expirationTime
    });

    // Calculate expiration time for display
    const formattedTime = new Date(expirationTime).toLocaleString();

    // Email content
    const mailOptions = {
      from: {
        name: 'Dnest Property Management',
        address: process.env.EMAIL_USER || 'your-email@gmail.com'
      },
      to: email,
      subject: 'Reset Your Password - Dnest Property Management',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <style>
                body { 
                    font-family: 'Inter', system-ui, sans-serif, Arial; 
                    font-size: 14px; 
                    line-height: 1.6; 
                    color: #333; 
                    max-width: 600px; 
                    margin: 0 auto; 
                    padding: 20px;
                }
                .header { 
                    text-align: center; 
                    margin-bottom: 30px; 
                    padding-bottom: 20px;
                    border-bottom: 2px solid #dc2626;
                }
                .logo { 
                    color: #dc2626; 
                    font-size: 28px; 
                    font-weight: bold; 
                    margin: 0; 
                }
                .tagline { 
                    color: #6b7280; 
                    margin: 5px 0 0 0; 
                    font-size: 12px;
                }
                .reset-button { 
                    display: inline-block; 
                    padding: 12px 30px; 
                    background-color: #dc2626; 
                    color: white; 
                    text-decoration: none; 
                    border-radius: 5px; 
                    font-weight: bold; 
                    margin: 20px 0;
                }
                .reset-code { 
                    font-size: 24px; 
                    text-align: center; 
                    margin: 20px 0; 
                    font-weight: bold; 
                    color: #dc2626;
                    letter-spacing: 3px;
                    padding: 15px;
                    background-color: #fef2f2;
                    border-radius: 8px;
                    border: 2px dashed #dc2626;
                }
                .info-box { 
                    background-color: #f8fafc; 
                    padding: 15px; 
                    border-radius: 8px; 
                    border-left: 4px solid #3b82f6;
                    margin: 20px 0;
                }
                .footer { 
                    margin-top: 30px; 
                    padding-top: 20px; 
                    border-top: 1px solid #e5e7eb; 
                    color: #6b7280; 
                    font-size: 12px; 
                    text-align: center;
                }
                .warning { 
                    color: #dc2626; 
                    font-weight: bold;
                }
            </style>
        </head>
        <body>
            <div class="header">
                <h1 class="logo">Dnest</h1>
                <p class="tagline">Property Management System</p>
            </div>
            
            <p>Hello,</p>
            
            <p>We received a request to reset your password for your Dnest account. If you didn't make this request, please ignore this email.</p>
            
            <div style="text-align: center;">
                <a href="${process.env.CLIENT_URL || 'http://localhost:3000'}/reset-password.html?token=${resetToken}" class="reset-button">
                    Reset Your Password
                </a>
            </div>
            
            <p>Or use this reset code:</p>
            
            <div class="reset-code">${resetToken}</div>
            
            <div class="info-box">
                <p><strong>⏰ Valid for:</strong> 15 minutes</p>
                <p><strong>🕒 Expires at:</strong> ${formattedTime}</p>
            </div>
            
            <p class="warning">Important Security Notes:</p>
            <ul>
                <li>Do not share this link or code with anyone</li>
                <li>Dnest will never ask for your password via email or phone</li>
                <li>The link will expire in 15 minutes for security reasons</li>
            </ul>
            
            <div class="footer">
                <p>Thanks for using Dnest Property Management System!</p>
                <p>If you need help, contact our support team.</p>
            </div>
        </body>
        </html>
      `
    };

    console.log('🔄 Attempting to send reset email...');

    // Send email
    const info = await transporter.sendMail(mailOptions);
    
    console.log('✅ Password reset email sent successfully. Message ID:', info.messageId);
    
    // Clean up old tokens (in production, use database with TTL)
    setTimeout(() => {
      resetTokens.delete(resetToken);
    }, 15 * 60 * 1000);

    res.json({ 
      success: true, 
      message: 'Password reset email sent successfully',
      messageId: info.messageId 
    });

  } catch (error) {
    console.error('❌ Error sending reset email:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to send password reset email',
      error: error.message 
    });
  }
});

// Verify reset token endpoint
app.post('/verify-reset-token', (req, res) => {
  try {
    const { token } = req.body;

    console.log('🔍 Verifying reset token:', token);

    if (!token) {
      return res.status(400).json({ 
        success: false, 
        message: 'Reset token is required' 
      });
    }

    const tokenData = resetTokens.get(token);

    if (!tokenData) {
      return res.status(404).json({ 
        success: false, 
        message: 'Invalid or expired reset token' 
      });
    }

    if (Date.now() > tokenData.expires) {
      resetTokens.delete(token);
      return res.status(410).json({ 
        success: false, 
        message: 'Reset token has expired' 
      });
    }

    res.json({ 
      success: true, 
      message: 'Token is valid',
      email: tokenData.email 
    });

  } catch (error) {
    console.error('❌ Error verifying reset token:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to verify reset token',
      error: error.message 
    });
  }
});

// Reset password endpoint
app.post('/reset-password', (req, res) => {
  try {
    const { token, newPassword, confirmPassword } = req.body;

    console.log('🔄 Processing password reset');

    // Validate input
    if (!token || !newPassword || !confirmPassword) {
      return res.status(400).json({ 
        success: false, 
        message: 'All fields are required' 
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ 
        success: false, 
        message: 'Passwords do not match' 
      });
    }

    // Validate password strength (add your own criteria)
    if (newPassword.length < 6) {
      return res.status(400).json({ 
        success: false, 
        message: 'Password must be at least 6 characters long' 
      });
    }

    const tokenData = resetTokens.get(token);

    if (!tokenData) {
      return res.status(404).json({ 
        success: false, 
        message: 'Invalid or expired reset token' 
      });
    }

    if (Date.now() > tokenData.expires) {
      resetTokens.delete(token);
      return res.status(410).json({ 
        success: false, 
        message: 'Reset token has expired' 
      });
    }

    const userEmail = tokenData.email;

    // TODO: In production, update the user's password in your database
    console.log(`✅ Password reset successful for: ${userEmail}`);
    
    // Remove the used token
    resetTokens.delete(token);

    res.json({ 
      success: true, 
      message: 'Password has been reset successfully' 
    });

  } catch (error) {
    console.error('❌ Error resetting password:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to reset password',
      error: error.message 
    });
  }
});