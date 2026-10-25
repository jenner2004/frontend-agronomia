import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { SesionShell } from "@/components/sesion";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "Gestión agronómica | Sistema Guanábana",
  description: "Calendario de actividades, lotes, insumos, cursos y panel de decisiones del cultivo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" suppressHydrationWarning className={`${poppins.variable} h-full antialiased`}>
      <body className="min-h-full bg-background text-foreground">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          <SesionShell>
            <div className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">{children}</div>
          </SesionShell>
        </ThemeProvider>
      </body>
    </html>
  );
}
