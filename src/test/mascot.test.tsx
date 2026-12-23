import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Mascot } from "@/components/volta/Mascot";

afterEach(cleanup);

describe("Mascot", () => {
  it("renders the transparent capybara WebP with accessible alt and explicit dimensions", () => {
    render(<Mascot />);
    const image = screen.getByRole("img", { name: "Mascote capivara do Focli" });
    expect(image).toHaveAttribute("src", "/mascote-capivara.webp");
    expect(image).toHaveAttribute("alt", "Mascote capivara do Focli");
    expect(image).toHaveAttribute("width", "310");
    expect(image).toHaveAttribute("height", "237");
    expect(image).toHaveAttribute("decoding", "async");
    expect(image).toHaveClass("object-contain");
  });

  it("accepts legacy stage and color props without changing the single mascot", () => {
    render(<Mascot stage={3} color="oceano" float={false} size={80} />);
    const image = screen.getByRole("img", { name: "Mascote capivara do Focli" });
    expect(image).toHaveAttribute("src", "/mascote-capivara.webp");
    expect(image).toHaveStyle({ width: "80px" });
  });

  it("hides a decorative mascot from assistive technology", () => {
    const { container } = render(<Mascot alt="" />);
    const image = container.querySelector("img");
    expect(image).toHaveAttribute("src", "/mascote-capivara.webp");
    expect(image).toHaveAttribute("alt", "");
    expect(image).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
