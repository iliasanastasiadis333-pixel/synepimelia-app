import type { Metadata } from "next";
import { Commissioner } from "next/font/google";
import "./globals.css";
import { NativeAuthListener } from "@/components/NativeAuthListener";
import { PressFeedback } from "@/components/PressFeedback";

// Μοντέρνα γραμματοσειρά με σωστά ελληνικά, για τίτλους και κείμενο.
const commissioner = Commissioner({
  variable: "--font-body",
  subsets: ["latin", "greek"],
});

export const metadata: Metadata = {
  title: "Συνεπιμέλεια",
  description: "Εργαλείο οργάνωσης κοινής φύλαξης και επικοινωνίας για γονείς",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="el"
      data-scroll-behavior="smooth"
      className={`${commissioner.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <NativeAuthListener />
        <PressFeedback />
        {children}
      </body>
    </html>
  );
}
