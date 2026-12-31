import { render, screen } from "@testing-library/react";
import UserProfile from "@/components/articles/UserProfile";
import { useAuth } from "@/context/AuthProvider";

jest.mock("@/context/AuthProvider", () => ({ useAuth: jest.fn() }));

const profile = { id: 1, username: "ama", role: "reader" };
const article = {
  id: 1,
  slug: "a",
  title: "Un article",
  publishedAt: "2026-01-01",
  imageUrl: "https://un-site-quelconque.com/image.png",
};

it("shows the edit button on one's own profile only", () => {
  useAuth.mockReturnValue({ user: { id: 1 }, logout: jest.fn() });
  const { unmount } = render(<UserProfile user={profile} articles={[]} />);
  expect(screen.getByText("Modifier le profil")).toBeInTheDocument();
  unmount();

  useAuth.mockReturnValue({ user: { id: 2 }, logout: jest.fn() });
  render(<UserProfile user={profile} articles={[]} />);
  expect(screen.queryByText("Modifier le profil")).toBeNull();
});

it("shows article images hosted on any site", () => {
  useAuth.mockReturnValue({ user: null, logout: jest.fn() });
  render(<UserProfile user={profile} articles={[article]} />);
  expect(screen.getByAltText("Un article")).toHaveAttribute(
    "src",
    article.imageUrl,
  );
});
