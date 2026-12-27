import "@fontsource-variable/dm-sans";
import "./style.css";
export const metadata = {
  title: "NutriWise AI",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/leaf.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
