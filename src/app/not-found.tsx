import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <p className="text-sm font-semibold text-primary">404</p>
        <h1 className="mt-3 text-3xl font-semibold">Page not found</h1>
        <p className="mt-3 text-muted-foreground">The requested page does not exist.</p>
        <Link className={buttonVariants({ className: "mt-6" })} href="/">
          Return home
        </Link>
      </div>
    </main>
  );
}
