import { act, render, waitFor } from "@testing-library/react";
import TiptapEditor from "@/components/shared/TiptapEditor";

it("loads new content without reporting it as a change", async () => {
  const onChange = jest.fn();
  const { container, rerender } = render(
    <TiptapEditor content="" onChange={onChange} />,
  );
  await waitFor(() =>
    expect(container.querySelector(".ProseMirror")).toBeInTheDocument(),
  );

  await act(async () => {
    rerender(
      <TiptapEditor
        content="<h2>Titre</h2><p>Un <strong>brouillon</strong></p>"
        onChange={onChange}
      />,
    );
  });

  expect(container.querySelector(".ProseMirror h2").textContent).toBe("Titre");
  expect(container.querySelector(".ProseMirror strong").textContent).toBe(
    "brouillon",
  );
  expect(onChange).not.toHaveBeenCalled();
});
