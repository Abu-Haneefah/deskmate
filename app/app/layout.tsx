import type { Metadata } from "next";
import { CustomerShell } from "@/components/customer/CustomerShell";

export const metadata: Metadata = {
  title: {
    default: "Supply Dashboard",
    template: "%s · Deskmate Workspace",
  },
};

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <CustomerShell>{children}</CustomerShell>;
}
