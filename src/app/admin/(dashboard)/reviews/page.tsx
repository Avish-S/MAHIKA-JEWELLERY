import { moderateReviewAction } from "@/app/actions/admin";
import { AdminBody, AdminHeader, Panel } from "@/components/admin/shell";
import { Badge, Rating } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";
import { db } from "@/services/db";
import type { Product, Review } from "@/types";
import { Check, X } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Reviews" };

export default async function AdminReviewsPage() {
  const [reviews, products] = await Promise.all([
    db.list<Review>("reviews"),
    db.list<Product>("products"),
  ]);

  const productById = new Map(products.map((p) => [p.id, p]));
  const pending = reviews
    .filter((r) => !r.approved)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const approved = reviews
    .filter((r) => r.approved)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <>
      <AdminHeader
        title="Reviews"
        description={`${pending.length} awaiting approval · ${approved.length} published`}
      />

      <AdminBody className="flex flex-col gap-4">
        <Panel
          title="Awaiting approval"
          description="Reviews are held until you approve them."
        >
          {pending.length === 0 ? (
            <p className="py-8 text-center text-[11px] text-muted">
              Nothing waiting. New reviews land here.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {pending.map((review) => (
                <ReviewRow
                  key={review.id}
                  review={review}
                  product={productById.get(review.productId)}
                  pending
                />
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Published">
          {approved.length === 0 ? (
            <p className="py-8 text-center text-[11px] text-muted">
              No published reviews yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {approved.map((review) => (
                <ReviewRow
                  key={review.id}
                  review={review}
                  product={productById.get(review.productId)}
                />
              ))}
            </ul>
          )}
        </Panel>
      </AdminBody>
    </>
  );
}

function ReviewRow({
  review,
  product,
  pending,
}: {
  review: Review;
  product?: Product;
  pending?: boolean;
}) {
  return (
    <li className="border border-line bg-beige-100 p-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-green-900">
              {review.name}
            </span>
            <Rating value={review.rating} />
            {review.verifiedPurchase && <Badge tone="green">Verified</Badge>}
            <span className="text-[9px] text-muted">
              {formatDate(review.createdAt)}
            </span>
          </div>

          {product && (
            <Link
              href={`/admin/products/${product.id}`}
              className="mt-0.5 block text-[10px] text-muted transition-colors hover:text-green-700"
            >
              on {product.title}
            </Link>
          )}

          {review.title && (
            <p className="mt-1.5 text-[11px] font-medium text-green-900">
              {review.title}
            </p>
          )}
          <p className="mt-0.5 text-[11px] leading-relaxed text-ink-soft">
            {review.body}
          </p>
        </div>

        <div className="flex shrink-0 gap-1.5">
          {pending && (
            <form action={moderateReviewAction}>
              <input type="hidden" name="id" value={review.id} />
              <input type="hidden" name="approve" value="1" />
              <button
                type="submit"
                className="flex cursor-pointer items-center gap-1 rounded-[2px] border border-green-800 px-2 py-1 text-[9px] uppercase tracking-luxe text-green-800 transition-colors hover:bg-green-800 hover:text-beige-100"
              >
                <Check className="h-3 w-3" aria-hidden />
                Approve
              </button>
            </form>
          )}

          <form action={moderateReviewAction}>
            <input type="hidden" name="id" value={review.id} />
            <input type="hidden" name="approve" value="0" />
            <button
              type="submit"
              className="flex cursor-pointer items-center gap-1 rounded-[2px] border border-line px-2 py-1 text-[9px] uppercase tracking-luxe text-muted transition-colors hover:border-[--color-danger] hover:text-[--color-danger]"
            >
              <X className="h-3 w-3" aria-hidden />
              {pending ? "Reject" : "Remove"}
            </button>
          </form>
        </div>
      </div>
    </li>
  );
}
