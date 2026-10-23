import { auth, defineMcp } from "@lovable.dev/mcp-js";
import getProgress from "./tools/get-progress";
import listFocusSessions from "./tools/list-focus-sessions";

// Vite inlines the stable ref; the published SUPABASE_URL may be a proxy.
const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "volta-focus-hub",
  title: "Volta Focus Hub",
  version: "0.1.0",
  instructions: "Ferramentas do Focli para consultar o progresso de foco do usuário conectado (somente leitura).",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [getProgress, listFocusSessions],
});
