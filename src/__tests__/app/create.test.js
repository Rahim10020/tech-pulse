import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CreateArticlePage from "@/app/create/page";

const mockPush = jest.fn();
let mockSearch = "";
const mockRouter = { push: mockPush, back: jest.fn() };
const mockToast = { success: jest.fn(), error: jest.fn() };
const mockAuth = { user: { id: 1, role: "admin" }, loading: false };

jest.mock("next/navigation", () => ({
  useRouter: () => mockRouter,
  useSearchParams: () => new URLSearchParams(mockSearch),
}));
jest.mock("@/context/AuthProvider", () => ({ useAuth: () => mockAuth }));
jest.mock("@/context/ToastProvider", () => ({ useToast: () => mockToast }));
jest.mock("@/components/shared/TiptapEditor", () => ({
  __esModule: true,
  default: ({ content }) => <div data-testid="editor">{content}</div>,
}));

const json = (body, ok = true) =>
  Promise.resolve({ ok, json: () => Promise.resolve(body) });

beforeEach(() => {
  jest.clearAllMocks();
  mockSearch = "";
});

function mockApi(routes) {
  global.fetch = jest.fn((url, options = {}) => {
    const key = `${options.method || "GET"} ${url}`;
    if (key.startsWith("GET /api/categories")) {
      return json({
        success: true,
        categories: [{ id: 1, name: "Développement", slug: "dev" }],
      });
    }
    return json(routes[key] || { success: false, error: "inattendu" });
  });
}

it("reopens a draft and publishes that same draft", async () => {
  mockSearch = "draft=7";
  mockApi({
    "GET /api/drafts/7": {
      success: true,
      draft: {
        id: 7,
        title: "Mon brouillon",
        content: "<p>Bonjour</p>",
        category: { slug: "dev" },
      },
    },
    "PUT /api/drafts/7": { success: true, article: { slug: "mon-brouillon" } },
  });
  render(<CreateArticlePage />);

  expect(await screen.findByDisplayValue("Mon brouillon")).toBeInTheDocument();
  expect(screen.getByTestId("editor")).toHaveTextContent("Bonjour");

  await userEvent.click(screen.getByRole("button", { name: /publier/i }));

  await waitFor(() =>
    expect(mockPush).toHaveBeenCalledWith("/articles/mon-brouillon"),
  );
  const [, options] = global.fetch.mock.calls.find(
    ([url, { method } = {}]) => url === "/api/drafts/7" && method === "PUT",
  );
  expect(JSON.parse(options.body)).toMatchObject({
    action: "publish",
    title: "Mon brouillon",
    category: "dev",
  });
});

it("says so when a draft could not be saved", async () => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  mockApi({});
  render(<CreateArticlePage />);

  await userEvent.type(screen.getByPlaceholderText(/titre/i), "Un titre");
  await userEvent.click(screen.getByRole("button", { name: /brouillon/i }));

  await waitFor(() =>
    expect(mockToast.error).toHaveBeenCalledWith(
      "Erreur lors de la sauvegarde du brouillon",
    ),
  );
  expect(mockToast.success).not.toHaveBeenCalled();
});
