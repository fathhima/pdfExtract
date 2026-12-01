import { Logo } from "@/components/brand/logo";

export function SiteFooter() {
  return (
    <footer className="bg-secondary text-secondary-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-secondary-foreground/70 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Logo className="text-secondary-foreground" />
        <p>
          &copy; {new Date().getFullYear()} PdfExtract. Your files stay in your
          account.
        </p>
      </div>
    </footer>
  );
}
