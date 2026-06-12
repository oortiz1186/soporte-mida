import "./globals.css";
import { DM_Sans } from "next/font/google";
import type { Metadata } from "next";
import { infoEmpresa } from "../app/components/config/empresa";

const dmSans = DM_Sans({
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(infoEmpresa.dominio),
  title: "Soporte MIDA",
  description: "MIDA",
  icons: {
     icon: "/api/favicon",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className={dmSans.className}>{children}</body>
    </html>
  );
}
