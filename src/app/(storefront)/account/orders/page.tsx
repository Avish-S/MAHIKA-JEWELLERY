import { redirect } from "next/navigation";

/** Orders live on the account page; keep the footer's "Track Your Order" link working. */
export default function AccountOrdersPage() {
  redirect("/account");
}
