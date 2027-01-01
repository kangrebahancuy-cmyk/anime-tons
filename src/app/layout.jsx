  import "./globals.css";
  import NextAuthProvider from "./components/NextAuthProvider";

  export const metadata = {
    title: "JujuOtaku",
    description: "Web Steraming Anime Sub Indo",
  };

  export default function RootLayout({ children }) {
    return (
      <html lang="id">
        <body className="antialiased">
          <NextAuthProvider>
          {children}
          </NextAuthProvider>
        </body>
      </html>
    );
  }
