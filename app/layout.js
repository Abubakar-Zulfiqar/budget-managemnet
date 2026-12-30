import { Onest } from "next/font/google";
import "./globals.css";
import ClientProviders from "./providers";
import NotificationToast from "@/components/NotificationToast";

const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin"],
});

export const metadata = {
  title: "Budget PKR",
  description: "See what you can spend each day until the month ends",
};

// Light unless dark was chosen in the app, whatever the device is set to.
// Older versions saved the device's setting as 'theme', so the choice has its own name.
// Runs before the page is drawn, so dark mode never flashes light first.
const applyTheme = `try {
  document.documentElement.classList.toggle('dark', localStorage.getItem('theme-choice') === 'dark');
} catch (e) {}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={onest.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: applyTheme }} />
      </head>
      <body className="antialiased">
        <ClientProviders>
          {children}
          <NotificationToast />
        </ClientProviders>
      </body>
    </html>
  );
}
