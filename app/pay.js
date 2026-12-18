import { auth } from "./firebase";

const API = "https://aqua-amdin.vercel.app";

export async function startPayment(items, address) {
  const res = await fetch(`${API}/api/pay`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${await auth.currentUser.getIdToken()}`,
    },
    body: JSON.stringify({
      items: items.map(({ id, qty }) => ({ id, qty })),
      address,
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}
