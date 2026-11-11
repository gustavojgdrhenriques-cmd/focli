import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ArenaOverview, ArenaResult } from "@/lib/arena/types";

const getOverview = vi.hoisted(() => vi.fn());

vi.mock("@/lib/arena/service", () => ({
  arenaService: { getOverview },
}));

import { ArenaRefreshProvider, useArenaOverview } from "@/lib/arena/use-arena-data";

function overview(message: string): ArenaResult<ArenaOverview> {
  return { status: "error", message, data: null };
}

function OverviewReader({
  userId,
  name,
  observe,
}: {
  userId: string;
  name: string;
  observe?: (message: string | undefined) => void;
}) {
  const { result, loading, reload } = useArenaOverview(userId);
  observe?.(result?.message);
  return (
    <div>
      <output aria-label={name}>{loading ? "Carregando" : result?.message}</output>
      <button onClick={reload}>{name} atualizar</button>
    </div>
  );
}

function OverviewPair({ userId }: { userId: string }) {
  return (
    <ArenaRefreshProvider>
      <OverviewReader userId={userId} name="Adesão" />
      <OverviewReader userId={userId} name="Visão geral" />
    </ArenaRefreshProvider>
  );
}

describe("consultas da visão geral da Arena", () => {
  beforeEach(() => getOverview.mockReset());
  afterEach(cleanup);

  it("compartilha a consulta entre os leitores e renova uma vez ao atualizar", async () => {
    getOverview
      .mockResolvedValueOnce(overview("Resultado inicial"))
      .mockResolvedValueOnce(overview("Resultado atualizado"));

    render(<OverviewPair userId="ana" />);
    await waitFor(() => expect(screen.getAllByText("Resultado inicial")).toHaveLength(2));
    expect(getOverview.mock.calls).toEqual([["ana"]]);

    fireEvent.click(screen.getByRole("button", { name: "Adesão atualizar" }));
    await waitFor(() => expect(screen.getAllByText("Resultado atualizado")).toHaveLength(2));
    expect(getOverview.mock.calls).toEqual([["ana"], ["ana"]]);
  });

  it("omite o resultado anterior já no primeiro render da próxima conta", async () => {
    getOverview
      .mockResolvedValueOnce(overview("Resultado da Ana"))
      .mockResolvedValueOnce(overview("Resultado da Bia"));

    const renders: Array<string | undefined> = [];
    const reader = (userId: string) => (
      <ArenaRefreshProvider>
        <OverviewReader
          userId={userId}
          name="Visão geral"
          observe={(message) => renders.push(message)}
        />
      </ArenaRefreshProvider>
    );
    const { rerender } = render(reader("ana"));
    await screen.findByText("Resultado da Ana");
    renders.length = 0;

    rerender(reader("bia"));
    await screen.findByText("Resultado da Bia");
    expect(renders).not.toContain("Resultado da Ana");
    expect(getOverview.mock.calls).toEqual([["ana"], ["bia"]]);
  });

  it("ignora uma resposta atrasada depois da troca de conta", async () => {
    let finishAna!: (value: ArenaResult<ArenaOverview>) => void;
    const pendingAna = new Promise<ArenaResult<ArenaOverview>>((resolve) => {
      finishAna = resolve;
    });
    getOverview.mockReturnValueOnce(pendingAna).mockResolvedValueOnce(overview("Resultado da Bia"));

    const { rerender } = render(<OverviewPair userId="ana" />);
    expect(getOverview.mock.calls).toEqual([["ana"]]);
    rerender(<OverviewPair userId="bia" />);
    await waitFor(() => expect(screen.getAllByText("Resultado da Bia")).toHaveLength(2));
    await act(async () => finishAna(overview("Resultado atrasado da Ana")));

    expect(screen.queryByText("Resultado atrasado da Ana")).not.toBeInTheDocument();
    expect(screen.getAllByText("Resultado da Bia")).toHaveLength(2);
    expect(getOverview.mock.calls).toEqual([["ana"], ["bia"]]);
  });
});
