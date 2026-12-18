export type AnalyticsValue = string | number | boolean;

export type AnalyticsParams = Record<string, AnalyticsValue>;

export type AnalyticsUserType = "guest" | "authenticated";

export type FreeLimitTrigger = "daily_limit" | "caderno_erros" | "explicacao";

export type CheckoutProvider = "cakto" | "stripe";

export type CheckoutPlan = "premium_monthly" | "premium_quarterly" | "premium_yearly";

type EventMap = {
  guest_started: { origin: string };
  enem_question_answered: {
    user_type: AnalyticsUserType;
    area: string;
    is_correct: boolean;
    daily_count: number;
  };
  free_limit_reached: {
    user_type: AnalyticsUserType;
    trigger: FreeLimitTrigger;
  };
  checkout_started: {
    provider: CheckoutProvider;
    plan: CheckoutPlan;
  };
  checkout_completed: {
    provider: CheckoutProvider;
    plan: CheckoutPlan;
  };
  plano_gerado: {
    user_type: AnalyticsUserType;
    curso: string;
    semanas: number;
    questoes_dia: number;
    excede_limite_gratis: boolean;
    horas_dia: number;
    dias_semana: number;
  };
  plano_salvo: {
    user_type: AnalyticsUserType;
    destino: "navegador" | "conta";
  };
  plano_recalculado: {
    user_type: AnalyticsUserType;
    motivo: string;
  };
  plano_dia_praticar_clicado: {
    user_type: AnalyticsUserType;
    area: string;
    questoes_previstas: number;
    semana: number;
  };
  plano_plus_clicado: {
    user_type: AnalyticsUserType;
    origem: "plano_estudos";
  };
};

type GtagCommand = (command: "event", eventName: string, params?: AnalyticsParams) => void;

declare global {
  interface Window {
    gtag?: GtagCommand;
  }
}

export function trackEvent<K extends keyof EventMap>(eventName: K, params?: EventMap[K]): void;
export function trackEvent(eventName: string, params?: AnalyticsParams): void;
export function trackEvent(eventName: string, params?: AnalyticsParams): void {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  if (params === undefined) window.gtag("event", eventName);
  else window.gtag("event", eventName, params);
}
