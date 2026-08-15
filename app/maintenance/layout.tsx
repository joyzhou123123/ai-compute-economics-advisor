import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Catalog Maintenance | AI Compute Economics Advisor",
  description: "Validate model, hardware, benchmark, cloud pricing, source, and scenario catalog imports before publication.",
};

export default function MaintenanceLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
