import { render } from "@testing-library/react";
import HighlightText from "@/components/shared/HighlightText";

describe("HighlightText", () => {
  it("highlights every match, whatever the case", () => {
    const { container } = render(
      <HighlightText text="React et react" query="react" />,
    );
    const marks = [...container.querySelectorAll("mark")];
    expect(marks.map((mark) => mark.textContent)).toEqual(["React", "react"]);
    expect(container.textContent).toBe("React et react");
  });

  it("accepts special characters in the search", () => {
    const { container } = render(
      <HighlightText text="Apprendre le C++ (vite)" query="c++ (" />,
    );
    expect(container.querySelector("mark").textContent).toBe("C++ (");
  });

  it("shows HTML as plain text", () => {
    const { container } = render(
      <HighlightText text={'<img src="x" onerror="y">'} query="img" />,
    );
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toBe('<img src="x" onerror="y">');
  });

  it("does not crash without text", () => {
    const { container } = render(<HighlightText text={null} query="a" />);
    expect(container.textContent).toBe("");
  });
});
