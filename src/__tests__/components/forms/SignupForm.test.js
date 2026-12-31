import { render, screen, waitFor } from "@testing-library/react";
import { getProviders } from "next-auth/react";
import SignupForm from "@/components/forms/SignupForm";

jest.mock("next-auth/react", () => ({
  getProviders: jest.fn(),
  signIn: jest.fn(),
}));

describe("SignupForm", () => {
  beforeEach(() => getProviders.mockResolvedValue({}));

  it("renders with a link to the login page", () => {
    render(<SignupForm onSubmit={jest.fn()} />);
    expect(
      screen.getAllByRole("link").map((link) => link.getAttribute("href")),
    ).toContain("/login");
  });

  it("shows the Google button only when Google is configured", async () => {
    const { unmount } = render(<SignupForm onSubmit={jest.fn()} />);
    await waitFor(() => expect(getProviders).toHaveBeenCalled());
    expect(screen.queryByRole("button", { name: "Google" })).toBeNull();
    unmount();

    getProviders.mockResolvedValue({ google: { id: "google" } });
    render(<SignupForm onSubmit={jest.fn()} />);
    expect(await screen.findByRole("button", { name: "Google" })).toBeVisible();
  });
});
