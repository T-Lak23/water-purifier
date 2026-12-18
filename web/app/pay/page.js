"use client";
import { useState } from "react";
import Script from "next/script";

export default function Pay() {
  const [msg, setMsg] = useState("Opening payment…");
  const open = () => {
    const q = new URLSearchParams(location.search);
    const finish = (text, result) => {
      setMsg(text);
      window.ReactNativeWebView?.postMessage(result);
    };
    new window.Razorpay({
      key: q.get("key"),
      order_id: q.get("order"),
      name: "Aqua Store",
      handler: async (r) => {
        setMsg("Verifying…");
        const res = await fetch("/api/verify", {
          method: "POST",
          body: JSON.stringify(r),
        });
        finish(
          res.ok ? "Payment successful." : "Could not verify the payment.",
          res.ok ? "done" : "failed",
        );
      },
      modal: { ondismiss: () => finish("Payment cancelled.", "cancel") },
    }).open();
  };
  return (
    <main style={{ padding: 24, fontFamily: "sans-serif" }}>
      <p>{msg}</p>

      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        onReady={open}
      />
    </main>
  );
}
