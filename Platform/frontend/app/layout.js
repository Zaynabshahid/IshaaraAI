import { Inter } from "next/font/google";
import "./globals.css";
import "./landing.css";
import "./login.css";
import "./admin.css";
import "./hub.css";
import "./watch.css";
import "./edges.css";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-inter" });

export const metadata = {
  title: "Ishaara AI",
  description: "Science lessons in Pakistan Sign Language, with English and Urdu captions",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
