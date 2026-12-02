import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import nodemailer from "nodemailer";

export type AccountMail = { to: string; subject: string; text: string };
export type SendAccountMail = (message: AccountMail) => Promise<void>;

export function accountMailer(origin: string): SendAccountMail {
  const localDirectory = process.env["FOCLI_ENEM_MAIL_DIR"];
  if (localDirectory) {
    if (
      process.env["NODE_ENV"] === "production" ||
      !["localhost", "127.0.0.1"].includes(new URL(origin).hostname)
    ) {
      throw new Error("Caixa de teste restrita ao ambiente local.");
    }
    const directory = resolve(localDirectory);
    return async (message) => {
      if (!message.to.endsWith("@example.invalid")) {
        throw new Error("Use somente destinatários sintéticos @example.invalid no teste.");
      }
      await mkdir(directory, { recursive: true, mode: 0o700 });
      await writeFile(join(directory, randomUUID() + ".json"), JSON.stringify(message), {
        mode: 0o600,
        flag: "wx",
      });
    };
  }
  const host = process.env["FOCLI_ENEM_SMTP_HOST"];
  const user = process.env["FOCLI_ENEM_SMTP_USER"];
  const pass = process.env["FOCLI_ENEM_SMTP_PASSWORD"];
  const from = process.env["FOCLI_ENEM_MAIL_FROM"];
  const port = Number(process.env["FOCLI_ENEM_SMTP_PORT"] ?? "465");
  if (!host || !user || !pass || !from || ![465, 587].includes(port)) {
    throw new Error("Configure o SMTP autenticado do servidor.");
  }
  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: true,
    auth: { user, pass },
    tls: { minVersion: "TLSv1.2" },
    connectionTimeout: 10000,
    socketTimeout: 15000,
    disableFileAccess: true,
    disableUrlAccess: true,
    logger: false,
    debug: false,
  });
  return async (message) => {
    await transport.sendMail({ from, ...message });
  };
}
