// app/layout.tsx
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="bg-[#0F0F0F] text-white min-h-screen">
        {children}
      </body>
    </html>
  );
}