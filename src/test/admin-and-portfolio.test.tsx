import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Navbar from "@/components/portfolio/Navbar";
import CertificationsSection from "@/components/portfolio/CertificationsSection";
import ContactSection from "@/components/portfolio/ContactSection";
import AdminDashboard from "@/pages/AdminDashboard";

const mockNavigate = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const mockUseAuth = vi.fn();
vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => mockUseAuth(),
}));

const mockFrom = vi.fn();
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

// IntersectionObserver mock for framer-motion useInView
class MockIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);

const renderWithProviders = (ui: React.ReactElement) => {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
};

describe("Portfolio & Admin integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("Navbar routes unauthenticated users to /login and admin users to /admin", () => {
    mockUseAuth.mockReturnValue({ user: null, isAdmin: false });
    const { rerender } = renderWithProviders(<Navbar />);
    const adminButtons = screen.getAllByRole("button", { name: /admin/i });
    fireEvent.click(adminButtons[0]);
    expect(mockNavigate).toHaveBeenCalledWith("/login");

    mockNavigate.mockClear();
    mockUseAuth.mockReturnValue({ user: { id: "u1", email: "afuaduis838@gmail.com" }, isAdmin: true });
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <Navbar />
        </MemoryRouter>
      </QueryClientProvider>
    );
    fireEvent.click(screen.getAllByRole("button", { name: /admin/i })[0]);
    expect(mockNavigate).toHaveBeenCalledWith("/admin");
  });

  it("CertificationsSection loads certifications from Supabase when present", async () => {
    const chain = {
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
    };
    // Second .order() resolves with data
    chain.order.mockImplementationOnce(() => chain).mockImplementationOnce(async () => ({
      data: [
        {
          id: "c1",
          name: "AWS Solutions Architect",
          issuer: "Amazon Web Services",
          issue_date: "2026-01-15",
          expiry_date: null,
          credential_id: "AWS-123",
          credential_url: "https://aws.amazon.com/verify",
          display_order: 0,
        },
      ],
    }));
    mockFrom.mockReturnValue(chain);

    renderWithProviders(<CertificationsSection />);

    await waitFor(() => {
      expect(screen.getByText("AWS Solutions Architect")).toBeInTheDocument();
      expect(screen.getByText("Amazon Web Services")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /verify/i })).toHaveAttribute(
        "href",
        "https://aws.amazon.com/verify"
      );
    });
  });

  it("ContactSection links mailto without target=_blank and saves messages to Supabase", async () => {
    const insertMock = vi.fn().mockResolvedValue({ error: null });
    mockFrom.mockReturnValue({ insert: insertMock });

    renderWithProviders(<ContactSection />);

    const emailLink = screen.getByRole("link", { name: "afuaduis838@gmail.com" });
    expect(emailLink).toHaveAttribute("href", "mailto:afuaduis838@gmail.com");
    expect(emailLink).not.toHaveAttribute("target", "_blank");

    fireEvent.change(screen.getByPlaceholderText("Your name"), { target: { value: "Jane" } });
    fireEvent.change(screen.getByPlaceholderText("you@email.com"), { target: { value: "jane@example.com" } });
    fireEvent.change(screen.getByPlaceholderText("Project discussion"), { target: { value: "Hello" } });
    fireEvent.change(screen.getByPlaceholderText("Tell me about your project..."), {
      target: { value: "Let's collaborate" },
    });

    fireEvent.submit(screen.getByRole("button", { name: /send message/i }).closest("form")!);

    await waitFor(() => {
      expect(insertMock).toHaveBeenCalledWith({
        name: "Jane",
        email: "jane@example.com",
        subject: "Hello",
        message: "Let's collaborate",
      });
    });
  });

  it("AdminDashboard shows unread message badge and redirects unauthenticated users", async () => {
    mockUseAuth.mockReturnValue({ user: null, isAdmin: false, loading: false, signOut: vi.fn() });
    renderWithProviders(<AdminDashboard />);
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith("/login", { replace: true });
    });

    mockUseAuth.mockReturnValue({
      user: { id: "u1", email: "afuaduis838@gmail.com" },
      isAdmin: true,
      loading: false,
      signOut: vi.fn(),
    });
    mockFrom.mockImplementation((table: string) => ({
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({
        data:
          table === "contact_messages"
            ? [
                { id: "m1", name: "Alice", email: "a@b.com", subject: "Hi", message: "Msg", read: false, created_at: new Date().toISOString() },
                { id: "m2", name: "Bob", email: "b@b.com", subject: "Hey", message: "Msg2", read: true, created_at: new Date().toISOString() },
              ]
            : [],
      }),
      then: (cb: (val: { data: unknown[] }) => unknown) => Promise.resolve(cb({ data: [] })),
    }));

    renderWithProviders(<AdminDashboard />);
    await waitFor(() => {
      expect(screen.getByText("1 new")).toBeInTheDocument();
      expect(screen.getByText("1 unread")).toBeInTheDocument();
    });
  });
});
