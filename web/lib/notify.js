export function notify(orderId, order) {
  const e = process.env;
  const post = async (url, headers, body) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    });
    if (!res.ok) console.error(url, res.status, await res.text());
  };
  return Promise.allSettled([
    post(
      "https://api.emailjs.com/api/v1.0/email/send",
      {},
      {
        service_id: e.EMAILJS_SERVICE_ID,
        template_id: e.EMAILJS_TEMPLATE_ID,
        user_id: e.EMAILJS_PUBLIC_KEY,
        accessToken: e.EMAILJS_PRIVATE_KEY,
        template_params: {
          to_email: order.email,
          order_id: orderId,
          total: order.total,
        },
      },
    ),
    order.token &&
      post(
        "https://exp.host/--/api/v2/push/send",
        {},
        {
          to: order.token,
          title: "Order confirmed",
          body: `Order ${orderId}, Rs ${order.total}`,
        },
      ),
  ]);
}
