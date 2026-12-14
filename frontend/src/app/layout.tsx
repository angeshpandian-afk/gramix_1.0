import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "GRAMMIX — Tamil Nadu AI Citizen, Education, Career & Welfare Platform",
  description:
    "Multilingual Tamil Nadu platform for verified scholarships, government welfare schemes, career guidance, local jobs, agriculture support, and Personal AI Advisor.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <AppProvider>
          <Navbar />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            <div className="mx-auto max-w-7xl px-4">
              <p className="font-semibold text-blue-800 dark:text-blue-400">
                GRAMMIX — Designed for Citizens, Students, Job Seekers & Farmers of Tamil Nadu
              </p>
              <p className="mt-1">
                Verified official portal links only • Deterministic eligibility rules • Personal data protected
              </p>
            </div>
          </footer>
        </AppProvider>
      </body>
    </html>
  );
}
