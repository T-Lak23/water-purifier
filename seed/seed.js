const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
initializeApp({ auth: cert(require("./serviceAccount.json")) });
const db = getFirestore();
const types = {
  Purifier: 8999,
  Dispenser: 4999,
  Pump: 1499,
  Filter: 349,
  Spare: 149,
};
const names = [
  "Mini",
  "Classic",
  "Plus",
  "Pro",
  "Max",
  "Eco",
  "Smart",
  "Compact",
  "Ultra",
  "Home",
  "Office",
];
(async () => {
  const batch = db.batch();
  for (const [category, base] of Object.entries(types))
    names.forEach((n, i) => {
      const id = `${category}-${n}`.toLowerCase();
      const price = base + i * Math.round(base * 0.1);
      batch.set(db.doc(`products/${id}`), {
        name: `Aqua ${n} ${category}`,
        category,
        price,
        image: "",
      });
      batch.set(db.doc(`dealerPrices/${id}`), {
        price: Math.round(price * 0.8),
      });
    });
  await batch.commit();
  console.log("Seeded 55 products");
})();
