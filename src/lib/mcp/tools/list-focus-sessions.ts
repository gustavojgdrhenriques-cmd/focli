import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_focus_sessions",
  title: "Listar sessões de foco",
  description: "Lista as sessões de foco mais recentes do usuário no Focli.",
  inputSchema: {
    limit: z.number().int().min(1).max(50).default(10).describe("Quantas sessões retornar (1 a 50)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit }, ctx) => {
    if (!ctx.isAuthenticated()) throw new ToolError("Não autenticado.");
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("focus_sessions")
      .select("id, minutes, xp, created_at")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new ToolError("Não foi possível ler as sessões agora.");
    const sessions = (data ?? []).map((r) => ({ id: r.id, minutes: r.minutes, xp: r.xp, created_at: r.created_at }));
    return {
      content: [{
        type: "text",
        text: sessions.length === 0 ? "Nenhuma sessão registrada." : sessions.map((s) => `${s.created_at}: ${s.minutes} min (+${s.xp} XP)`).join("\n"),
      }],
      structuredContent: { sessions },
    };
  },
});
