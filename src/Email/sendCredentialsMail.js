import nodemailer from "nodemailer";
import dotenv from 'dotenv'

dotenv.config()

export const sendCredentialsMail = async (email, password, options = {}) => {
  const { username, emailChanged, passwordChanged, oldEmail } = options;

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL,
      pass: process.env.APP_PASS,
    },
  });

  // Agar options empty hain toh naya account create hua
  const isNewUser = !emailChanged && !passwordChanged;

  let subject, html;

  if (isNewUser) {
    // ── New account ──────────────────────────────────────────
    subject = "Your Account Has Been Created";
    html = `
      <h3>Account Created</h3>
      <p>Hello <b>${username || "User"}</b>, your account has been created.</p>
      <p><b>Email:</b> ${email}</p>
      <p><b>Password:</b> ${password}</p>
      <p style="color:red;">Please change your password after first login.</p>
      <p>Login here: <a href="http://localhost:5173/login">Saylani Livestock Portal</a></p>
    `;
  } else {
    // ── Existing account updated ─────────────────────────────
    subject = "Your Account Has Been Updated";
    html = `
      <h3>Account Updated</h3>
      <p>Hello <b>${username || "User"}</b>, your account credentials have been updated.</p>

      ${emailChanged ? `
        <p><b>New Email:</b> ${email}</p>
        <p style="color:#888; font-size:13px;">Previous Email: ${oldEmail}</p>
      ` : ""}

      ${passwordChanged ? `
        <p><b>New Password:</b> ${password}</p>
      ` : ""}

      <p><b>Login Email:</b> ${email}</p>
      <p>Login here: <a href="http://localhost:5173/login">Saylani Livestock Portal</a></p>
      <p style="color:red; font-size:13px;">
        Agar aapne yeh change request nahi ki toh apne manager se rabta karein.
      </p>
    `;
  }

  await transporter.sendMail({
    from: `"Saylani Livestock" <${process.env.EMAIL}>`,
    to: email,
    subject,
    html,
  });
};