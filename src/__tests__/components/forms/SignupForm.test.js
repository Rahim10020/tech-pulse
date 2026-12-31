import { render, screen } from "@testing-library/react";
import SignupForm from "@/components/forms/SignupForm";

jest.mock("next-auth/react", () => ({ signIn: jest.fn() }));

describe("SignupForm", () => {
  it("renders with a link to the login page", () => {
    render(<SignupForm onSubmit={jest.fn()} />);
    expect(
      screen.getAllByRole("link").map((link) => link.getAttribute("href")),
    ).toContain("/login");
  });
});
