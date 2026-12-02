import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { isLearnEnabled } from "@/lib/site";

export function LearnShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader learnEnabled={isLearnEnabled()} onLearnRoute />
      <main id="main" className="min-h-screen">
        {children}
      </main>
      <SiteFooter onLearnRoute />
    </>
  );
}
