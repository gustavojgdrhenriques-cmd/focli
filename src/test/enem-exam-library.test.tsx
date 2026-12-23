import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { ExamLibrary } from "@/components/enem/ExamLibrary";

afterEach(cleanup);

it("keeps the national, Belém and reapplication exams paired with their own keys", () => {
  render(<ExamLibrary />);
  const region = screen.getByRole("region", { name: "Provas e gabaritos" });
  const library = within(region);
  const national = library.getByRole("link", { name: /^Abrir gabarito · 2025 · Regular · 1º dia/ });
  const belem = library.getByRole("link", {
    name: /^Abrir gabarito · 2025 · Belém, Ananindeua e Marituba · 1º dia/,
  });
  const second = library.getByRole("link", {
    name: /^Abrir gabarito · 2025 · Reaplicação · 2º dia/,
  });
  expect(national).toHaveAttribute("href", expect.stringMatching(/2025_GB_impresso_D1_CD1\.pdf$/));
  expect(belem).toHaveAttribute("href", expect.stringMatching(/2025_GB_impresso_D3_CD1\.pdf$/));
  expect(second).toHaveAttribute("href", expect.stringMatching(/2025_GB_impresso_D6_CD6\.pdf$/));
  expect(library.getAllByRole("listitem")).toHaveLength(6);
  fireEvent.change(library.getByRole("combobox", { name: "Ano da prova" }), {
    target: { value: "2018" },
  });
  const legacy = library.getByRole("link", {
    name: /^Abrir gabarito · 2018 · Reaplicação \/ PPL · 2º dia/,
  });
  expect(legacy).toHaveAttribute(
    "href",
    expect.stringMatching(/GAB_ENEM_2018_DIA_2_P2_Cinza\.pdf$/),
  );
  expect(library.getAllByRole("listitem")).toHaveLength(4);
  expect(document.body.textContent).not.toMatch(/Premium/);
});
