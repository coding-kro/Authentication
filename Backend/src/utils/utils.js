export function generateOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function getOtpHtml(otp) {
  return `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8">
    <title>Your OTP Code</title>
  </head>
  <body style="margin:0; padding:0; font-family: Arial, sans-serif; background-color:#f4f4f4;">
    
    <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px; margin-top:20px; background:#ffffff; border-radius:8px; overflow:hidden;">
      
      <tr>
        <td style="background-color:#4CAF50; color:#ffffff; text-align:center; padding:20px; font-size:24px; font-weight:bold;">
          OTP Verification
        </td>
      </tr>

      <tr>
        <td style="padding:30px; text-align:center; color:#333;">
          <h2 style="margin-bottom:10px;">Your One-Time Password</h2>
          <p style="font-size:16px; margin-bottom:20px;">
            Use the following OTP to complete your verification process:
          </p>

          <div style="font-size:32px; font-weight:bold; letter-spacing:6px; color:#4CAF50; margin:20px 0;">
            ${otp}
          </div>

          <p style="font-size:14px; color:#777;">
            This OTP is valid for 5 minutes. Do not share it with anyone.
          </p>
        </td>
      </tr>

      <tr>
        <td style="background:#f4f4f4; text-align:center; padding:15px; font-size:12px; color:#999;">
          If you did not request this, please ignore this email.
        </td>
      </tr>

    </table>

  </body>
  </html>
  `;
}
