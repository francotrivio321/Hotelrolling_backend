import nodemailer from "nodemailer";

export const smtpConfigurado = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

let transporter = null;

if (smtpConfigurado()) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 2525,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  transporter
    .verify()
    .then(() => console.info("Servidor SMTP listo para enviar correos"))
    .catch((error) => console.warn("Aviso SMTP:", error.message));
}

export const enviarCorreo = async ({ to, subject, html }) => {
  if (!transporter) {
    console.info(`[Correo simulado -> ${to}] ${subject}`);
    return { simulated: true };
  }

  return transporter.sendMail({
    from: '"Rolling Grand Hotel" <no-reply@rollinghotel.com>',
    to,
    subject,
    html,
  });
};
