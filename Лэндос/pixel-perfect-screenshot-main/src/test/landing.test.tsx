import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PhoneDemo } from "@/components/bakecost/phone-demo";
import { BakeCostLanding } from "@/routes/index";

describe("BakeCostLanding", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders 152-FZ sterile layout with zero forms/inputs and Telegram CTA", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("offline"));

    const { container } = render(<BakeCostLanding />);

    expect(container.querySelectorAll("form")).toHaveLength(0);
    expect(container.querySelectorAll("input")).toHaveLength(0);

    const ctaLinks = screen.getAllByRole("link");
    expect(ctaLinks.length).toBeGreaterThanOrEqual(2);
    for (const link of ctaLinks) {
      expect(link).toHaveAttribute("href", "https://t.me/Bake_inform_bot?start=alpha");
    }

    expect(screen.getByRole("status")).toHaveTextContent("15 из 15 свободно");
    expect(container.textContent).not.toMatch(/пожизненный\s+PRO/i);
    expect(container.textContent).toContain("3 месяца PRO бесплатно");
    expect(container.textContent).toContain("персональную скидку на подписку навсегда");
  });

  it("updates remaining slots counter when GET /api/alpha/slots responds with JSON", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ total: 15, remaining: 9, taken: 6 }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    render(<BakeCostLanding />);

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent("9 из 15 свободно");
    });
    expect(screen.getByText(/осталось 9 мест/i)).toBeInTheDocument();
  });
});

describe("PhoneDemo", () => {
  it("renders culinary demo steps and profit highlight", () => {
    render(<PhoneDemo />);

    expect(screen.getByText("+2 140 ₽")).toBeInTheDocument();
    expect(screen.getByText(/01 \/ 03/)).toBeInTheDocument();
    expect(screen.getByText(/упёк \+10%, срезка \+12%/)).toBeInTheDocument();
  });
});
