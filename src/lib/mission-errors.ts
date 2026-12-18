const FOCUS_SESSION_REQUIRED = "Conclua uma sessão de foco hoje antes de registrar sua vitória.";
const QUESTION_REQUIRED = "Responda uma questão hoje antes de registrar sua vitória.";
const SESSION_EXPIRED = "Sua sessão expirou. Entre novamente para registrar sua vitória.";
const OFFLINE = "Sem conexão. Verifique sua internet e tente de novo.";
const GENERIC = "Não foi possível registrar sua vitória agora. Tente novamente em instantes.";

function codeOf(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("code" in error)) return undefined;
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" && code !== "" ? code : undefined;
}

function messageOf(error: unknown): string {
  if (typeof error !== "object" || error === null || !("message" in error)) return "";
  const message = (error as { message?: unknown }).message;
  return typeof message === "string" ? message.trim() : "";
}

/** Maps a failed victory registration to one pt-BR toast. */
export function victoryErrorMessage(error: unknown): string {
  const code = codeOf(error);
  const message = messageOf(error);

  if (code === "22023" && message === "Verified question required today") {
    return QUESTION_REQUIRED;
  }
  if (code === "22023" && message === "Verified session required today") {
    return FOCUS_SESSION_REQUIRED;
  }
  if (code === "42501" || message.startsWith("Sua sessão mudou")) return SESSION_EXPIRED;
  // Guests throw this exact message when today's focus session is still missing.
  if (message === QUESTION_REQUIRED) return QUESTION_REQUIRED;
  if (message === FOCUS_SESSION_REQUIRED) return FOCUS_SESSION_REQUIRED;
  if (navigator.onLine === false || (error instanceof TypeError && code === undefined)) {
    return OFFLINE;
  }
  return GENERIC;
}
