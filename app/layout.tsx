import "./style.css";
export const metadata = {
  title: "Digits • Stellar Testnet",
  description: "Your wallet. Your number.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="digits">{children}</body>
    </html>
  );
}
