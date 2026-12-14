import "./globals.css";
import { ThemeProvider } from "../components/ThemeProvider";
import { AuthProvider } from "../components/AuthProvider";

export const metadata = {
  title: "AthloLink — Africa's Verification-First Athlete Network",
  description: "AI identity verification, CV combine analytics, and scout dispatch for African basketball talent.",
  icons: {
    icon: [
      { url: "/logos/athlolink-icon.png", type: "image/png" },
    ],
    apple: [
      { url: "/logos/athlolink-icon.png", type: "image/png" },
    ],
    shortcut: "/logos/athlolink-icon.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <ThemeProvider>
          <AuthProvider>
            {children}
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
