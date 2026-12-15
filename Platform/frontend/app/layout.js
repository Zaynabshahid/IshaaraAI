import { Inter } from "next/font/google";
import Script from "next/script";
import Effects from "../components/Effects";
import "./globals.css";
import "./landing.css";
import "./login.css";
import "./admin.css";
import "./hub.css";
import "./watch.css";
import "./nav.css";
import "./pages.css";
import "./edges.css";
import "./look.css";
import "./theme.css";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-inter" });

export const metadata = {
  title: "Ishaara AI",
  description: "Science lessons in Pakistan Sign Language, with English and Urdu captions",
};

// suppressHydrationWarning: public/prefs.js puts the learner's theme on <html> before React starts
export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body>
        {children}
        <Effects />
        <Script src="/prefs.js" strategy="beforeInteractive" />
      </body>
    </html>
  );
}
