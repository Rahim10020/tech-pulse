import { act, render, screen } from "@testing-library/react";
import { ToastProvider, useToast } from "@/context/ToastProvider";

it("keeps the same functions when a toast is shown", () => {
  const seen = [];
  function Page() {
    seen.push(useToast());
    return null;
  }
  render(
    <ToastProvider>
      <Page />
    </ToastProvider>,
  );

  act(() => seen[0].success("Enregistré"));

  expect(screen.getByText("Enregistré")).toBeInTheDocument();
  expect(seen.at(-1)).toBe(seen[0]);
});
