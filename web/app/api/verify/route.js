import crypto from "crypto";
import { server } from "../../../lib/server";
import { notify } from "../../../lib/notify";

export async function POST(req) {
  const {
    razorpay_order_id: orderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
  } = await req.json();
  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  if (signature !== expected)
    return Response.json({ error: "Bad signature" }, { status: 400 });

  const { db, FieldValue } = server();
  const pending = (await db.doc(`payments/${orderId}`).get()).data();
  if (!pending)
    return Response.json({ error: "Unknown order" }, { status: 404 });

  // same id each time, so a repeated call cannot create a second order
  await db.doc(`orders/${orderId}`).set({
    ...pending,
    paymentId,
    status: "placed",
    createdAt: FieldValue.serverTimestamp(),
  });
  const token = (await db.doc(`users/${pending.uid}`).get()).data()?.pushToken;
  await notify(orderId, { ...pending, token }); // just above: return Response.json({ ok: true })
  return Response.json({ ok: true });
}
