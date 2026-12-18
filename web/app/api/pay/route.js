import { server } from "../../../lib/server";

const bad = (error, status = 400) => Response.json({ error }, { status });

export async function POST(req) {
  const { db, auth } = server();
  let me;
  try {
    me = await auth.verifyIdToken(
      req.headers.get("authorization")?.replace("Bearer ", ""),
    );
  } catch {
    return bad("Please log in again", 401);
  }

  const profile = (await db.doc(`users/${me.uid}`).get()).data();
  if (!profile?.approved) return bad("Account not approved", 403);

  const { items, address } = await req.json(); // replace the old line
  if (!address?.text) return bad("Address is required");
  if (!items?.length) return bad("Cart is empty");

  const lines = [];
  for (const { id, qty } of items) {
    if (!Number.isInteger(qty) || qty < 1 || qty > 500)
      return bad("Invalid quantity");
    const product = (await db.doc(`products/${id}`).get()).data();
    if (!product) return bad("Product not found");
    const dealer =
      profile.role === "dealer" &&
      (await db.doc(`dealerPrices/${id}`).get()).data();
    lines.push({
      id,
      qty,
      name: product.name,
      price: dealer ? dealer.price : product.price,
    });
  }
  const total = lines.reduce((t, l) => t + l.qty * l.price, 0);

  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization:
        "Basic " +
        Buffer.from(
          `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`,
        ).toString("base64"),
    },
    body: JSON.stringify({ amount: total * 100, currency: "INR" }),
  });
  const order = await res.json();
  if (!res.ok) return bad(order.error?.description || "Razorpay error", 502);

  await db
    .doc(`payments/${order.id}`)
    .set({ uid: me.uid, email: me.email, items: lines, total, address });
  const q = new URLSearchParams({
    order: order.id,
    key: process.env.RAZORPAY_KEY_ID,
  });
  return Response.json({
    orderId: order.id,
    url: `${new URL(req.url).origin}/pay?${q}`,
  });
}
