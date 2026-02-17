import "@testing-library/jest-dom";

// Mock next/navigation
jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    refresh: jest.fn(),
    back: jest.fn(),
    forward: jest.fn(),
    prefetch: jest.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/",
  redirect: jest.fn(),
}));

// Mock react-i18next
jest.mock("react-i18next", () => ({
  useTranslation: (_ns?: string) => ({
    t: (key: string) => key,
    i18n: {
      language: "he",
      changeLanguage: jest.fn(),
    },
  }),
  Trans: ({ children }: { children: React.ReactNode }) => children,
  initReactI18next: {
    type: "3rdParty",
    init: jest.fn(),
  },
}));

// Suppress specific warnings in tests
const originalWarn = console.warn;
console.warn = (...args: unknown[]) => {
  // Suppress specific React / Next.js warnings in tests
  const msg = typeof args[0] === "string" ? args[0] : "";
  if (msg.includes("ReactDOM.render is no longer supported")) return;
  if (msg.includes("act(...)")) return;
  originalWarn.call(console, ...args);
};
