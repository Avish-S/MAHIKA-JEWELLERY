import {
  deleteNotificationAction,
  markNotificationReadAction,
} from "@/app/actions/admin";
import { AdminBody, AdminHeader, Panel } from "@/components/admin/shell";
import { Badge } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";
import { db } from "@/services/db";
import type { Notification } from "@/types";
import { Mail, MailOpen, Trash2 } from "lucide-react";

export const metadata = { title: "Inbox" };

export default async function AdminInboxPage() {
  const all = await db.list<Notification>("notifications");

  // Admin-facing messages have no owning user: contact enquiries (`system`) and
  // newsletter signups (`offer`). Customer notifications carry a userId and are
  // shown in their account instead.
  const inbox = all.filter((n) => n.userId === null);

  const enquiries = inbox
    .filter((n) => n.type === "system")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const subscribers = inbox
    .filter((n) => n.type === "offer")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const unread = enquiries.filter((n) => !n.read).length;

  return (
    <>
      <AdminHeader
        title="Inbox"
        description={`${enquiries.length} enquir${enquiries.length === 1 ? "y" : "ies"} · ${subscribers.length} newsletter signup${subscribers.length === 1 ? "" : "s"}`}
      />

      <AdminBody className="flex flex-col gap-4">
        <Panel
          title="Contact enquiries"
          actions={unread > 0 ? <Badge tone="gold">{unread} unread</Badge> : null}
        >
          {enquiries.length === 0 ? (
            <p className="py-8 text-center text-[11px] text-muted">
              No enquiries yet. Messages from the contact form appear here.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {enquiries.map((n) => (
                <li
                  key={n.id}
                  className={`border p-3 ${
                    n.read
                      ? "border-line bg-beige-50"
                      : "border-gold-500/40 bg-gold-500/[0.04]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {!n.read && (
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500"
                            aria-label="Unread"
                          />
                        )}
                        <span className="text-[11px] font-medium text-green-900">
                          {n.title}
                        </span>
                      </div>
                      {/* Contact bodies are stored as "From Name <email>\n\nmsg". */}
                      <p className="mt-1 whitespace-pre-line text-[11px] leading-relaxed text-ink-soft">
                        {n.body}
                      </p>
                      <p className="mt-1.5 text-[9px] uppercase tracking-luxe text-muted">
                        {formatDate(n.createdAt)}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <form action={markNotificationReadAction}>
                        <input type="hidden" name="id" value={n.id} />
                        <input type="hidden" name="read" value={n.read ? "0" : "1"} />
                        <button
                          type="submit"
                          aria-label={n.read ? "Mark as unread" : "Mark as read"}
                          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-[2px] border border-line text-green-800 transition-colors hover:border-green-700"
                        >
                          {n.read ? (
                            <Mail className="h-3 w-3" aria-hidden />
                          ) : (
                            <MailOpen className="h-3 w-3" aria-hidden />
                          )}
                        </button>
                      </form>
                      <form action={deleteNotificationAction}>
                        <input type="hidden" name="id" value={n.id} />
                        <button
                          type="submit"
                          aria-label="Delete enquiry"
                          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-[2px] border border-line text-muted transition-colors hover:border-[--color-danger] hover:text-[--color-danger]"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden />
                        </button>
                      </form>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Newsletter subscribers"
          description="Emails collected from the storefront signup form"
        >
          {subscribers.length === 0 ? (
            <p className="py-8 text-center text-[11px] text-muted">
              No signups yet.
            </p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {subscribers.map((n) => (
                <li
                  key={n.id}
                  className="flex items-center gap-2 border border-line bg-beige-100 px-2.5 py-1.5"
                >
                  <span className="text-[11px] text-green-900">{n.body}</span>
                  <span className="text-[9px] text-muted">
                    {formatDate(n.createdAt)}
                  </span>
                  <form action={deleteNotificationAction}>
                    <input type="hidden" name="id" value={n.id} />
                    <button
                      type="submit"
                      aria-label={`Remove ${n.body}`}
                      className="cursor-pointer text-muted transition-colors hover:text-[--color-danger]"
                    >
                      <Trash2 className="h-2.5 w-2.5" aria-hidden />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </AdminBody>
    </>
  );
}
