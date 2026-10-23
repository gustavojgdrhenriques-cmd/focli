import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "get_progress",
  title: "Ver meu progresso",
  description: "Resume as sessões de foco do usuário no Focli nos últimos dias (minutos, sessões e XP).",
  inputSchema: {
    days: z.number().int().min(1).max(90).default(7).describe("Quantos dias para trás considerar (1 a 90)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ days }, ctx) => {
    if (!ctx.isAuthenticated()) throw new ToolError("Não autenticado.");
    const supabase = supabaseForUser(ctx);
    const since = new Date(Date.now() - days * 86_400_000).toISOString();
    const { data, error } = await supabase
      .from("focus_sessions")
      .select("minutes, xp")
      .gte("created_at", since)
      .limit(2000);
    if (error) throw new ToolError("Não foi possível ler o progresso agora.");
    const rows = data ?? [];
    const minutes = rows.reduce((s, r) => s + r.minutes, 0);
    const xp = rows.reduce((s, r) => s + r.xp, 0);
    const summary = { days, sessions: rows.length, minutes, xp };
    return {
      content: [{ type: "text", text: `Últimos ${days} dias: ${rows.length} sessões, ${minutes} minutos de foco, ${xp} XP.` }],
      structuredContent: summary,
    };
  },
});
