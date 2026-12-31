import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useConfirm } from "@/hooks/useConfirm";

it("resolves with the button the user presses", async () => {
  const answers = [];
  function Page() {
    const { confirm, confirmDialog } = useConfirm();
    const ask = async () =>
      answers.push(
        await confirm({ title: "Supprimer ?", confirmText: "Supprimer" }),
      );
    return (
      <>
        <button onClick={ask}>Demander</button>
        {confirmDialog}
      </>
    );
  }
  render(<Page />);
  expect(screen.queryByText("Supprimer ?")).toBeNull();

  await userEvent.click(screen.getByText("Demander"));
  await userEvent.click(screen.getByRole("button", { name: "Supprimer" }));
  await waitFor(() => expect(answers).toEqual([true]));

  await userEvent.click(screen.getByText("Demander"));
  await userEvent.click(screen.getByRole("button", { name: "Annuler" }));
  await waitFor(() => expect(answers).toEqual([true, false]));
  expect(screen.queryByText("Supprimer ?")).toBeNull();
});
