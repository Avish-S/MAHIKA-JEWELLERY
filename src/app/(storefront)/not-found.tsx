import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
import Link from "next/link";

export default function NotFound() {
  return (
    <Container className="flex flex-col items-center justify-center gap-4 py-28 text-center">
      <p className="font-display text-6xl text-gold-500/40">404</p>
      <h1 className="text-3xl text-green-900">This page has slipped away</h1>
      <span className="h-px w-16 rule-gold" aria-hidden />
      <p className="max-w-sm text-sm text-muted">
        The page you&apos;re looking for doesn&apos;t exist, or the piece may have
        been archived.
      </p>
      <div className="mt-2 flex gap-3">
        <Button asChild variant="outline">
          <Link href="/">Back to home</Link>
        </Button>
        <Button asChild>
          <Link href="/catalogue">Browse the catalogue</Link>
        </Button>
      </div>
    </Container>
  );
}
