import { Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

export const metadata = {
  title: "Melodious - Listen to the rhythm",
  description: "Melodious is a premium music player experience with trending albums, curated playlists, and crystal clear sound.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={outfit.variable}>
      <body id="app-container">{children}</body>
    </html>
  );
}
