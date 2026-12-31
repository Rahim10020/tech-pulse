import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Select from "@/components/ui/Select";

const options = [
  { value: "all", label: "Tous" },
  { value: "draft", label: "Brouillons" },
  { value: "published", label: "Publiés" },
];

function Field({ onChange = () => {} }) {
  const [value, setValue] = useState("all");
  return (
    <>
      <Select
        label="Statut"
        value={value}
        options={options}
        onChange={(next) => {
          setValue(next);
          onChange(next);
        }}
      />
      <p>Ailleurs</p>
    </>
  );
}

describe("Select", () => {
  it("chooses an option with the mouse", async () => {
    const onChange = jest.fn();
    render(<Field onChange={onChange} />);
    const field = screen.getByRole("combobox", { name: "Statut" });
    expect(field).toHaveTextContent("Tous");

    await userEvent.click(field);
    await userEvent.click(screen.getByRole("option", { name: "Publiés" }));

    expect(onChange).toHaveBeenCalledWith("published");
    expect(field).toHaveTextContent("Publiés");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("chooses an option with the keyboard", async () => {
    render(<Field />);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(screen.getByRole("combobox")).toHaveTextContent("Brouillons");

    await userEvent.keyboard("{Enter}pu{Enter}");
    expect(screen.getByRole("combobox")).toHaveTextContent("Publiés");
  });

  it("closes without changing anything", async () => {
    const onChange = jest.fn();
    render(<Field onChange={onChange} />);

    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.keyboard("{ArrowDown}{Escape}");
    expect(screen.queryByRole("listbox")).toBeNull();

    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(screen.getByText("Ailleurs"));
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
});
