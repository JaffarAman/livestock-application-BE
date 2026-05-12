import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();
export const sendOtpMail = async (email, otp) => {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL,
      pass: process.env.APP_PASS,
    },
  });

  const mailOptions = {
    from: `"Saylani Livestock" <${process.env.EMAIL}>`,
    to: email,
    subject: "Password reset OTP",
    html: `
      <p>Your OTP for password reset is: <b>${otp}</b>. It is valid for 10 minutes.</p>
      <p>Login here: <a href="http://localhost:5173/login">Saylani Livestock Portal</a></p>
    `,
  };

  await transporter.sendMail(mailOptions);
};
