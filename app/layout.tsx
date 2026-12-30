import type { Metadata } from "next";
import { Suspense } from "react";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/700.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/cormorant-garamond/500-italic.css";
import "@fontsource/cormorant-garamond/600-italic.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import { ConfirmProvider } from "@/components/shared/ConfirmDialog";
import { ToastProvider } from "@/components/shared/ToastProvider";
import { MotionPreferencesProvider } from "@/components/motion/MotionPreferencesProvider";
import { OrderListProvider } from "@/features/order-list/OrderListProvider";
import { DeskbotWidget } from "@/components/shared/DeskbotWidget";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Deskmate — Premium School & Office Stationery in Nigeria",
    template: "%s · Deskmate",
  },
  description:
    "Quietly refined school, office, and individual stationery supplies in Lagos, Nigeria. Order packs, reams, and starter bundles directly on WhatsApp.",
  icons: {
    icon: "/brand/Deskmate_Icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-ivory text-graphite font-sans">
        <MotionPreferencesProvider>
          <ToastProvider>
            <ConfirmProvider>
              <OrderListProvider>
                {children}
                <Suspense fallback={null}>
                  <DeskbotWidget />
                </Suspense>
              </OrderListProvider>
            </ConfirmProvider>
          </ToastProvider>
        </MotionPreferencesProvider>
      </body>
    </html>
  );
}
