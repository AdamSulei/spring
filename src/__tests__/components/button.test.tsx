import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { Button } from "@/components/ui/button";

describe("Button component", () => {
  it("מרנדר כפתור עם טקסט", () => {
    render(<Button>שלח</Button>);
    expect(screen.getByRole("button", { name: "שלח" })).toBeInTheDocument();
  });

  it("מפעיל onClick", () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick}>לחץ כאן</Button>);
    fireEvent.click(screen.getByRole("button"));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it("מנוטרל כשdisabled", () => {
    const handleClick = jest.fn();
    render(
      <Button disabled onClick={handleClick}>
        לא פעיל
      </Button>
    );
    const btn = screen.getByRole("button");
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(handleClick).not.toHaveBeenCalled();
  });

  it("מחיל variant classes", () => {
    render(<Button variant="destructive">מחק</Button>);
    const btn = screen.getByRole("button");
    expect(btn.className).toContain("bg-error");
  });

  it("מחיל size classes", () => {
    render(<Button size="sm">קטן</Button>);
    const btn = screen.getByRole("button");
    expect(btn.className).toContain("h-8");
  });

  it("מקבל className נוסף", () => {
    render(<Button className="my-custom-class">כפתור</Button>);
    const btn = screen.getByRole("button");
    expect(btn.className).toContain("my-custom-class");
  });

  it("תומך ב-asChild דרך Slot", () => {
    render(
      <Button asChild>
        <a href="/test">קישור</a>
      </Button>
    );
    const link = screen.getByRole("link", { name: "קישור" });
    expect(link).toBeInTheDocument();
    expect(link.tagName).toBe("A");
  });
});
