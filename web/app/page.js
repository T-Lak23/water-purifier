"use client";
import { useEffect, useState } from "react";
import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
} from "firebase/auth";
import {
  getFirestore,
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  updateDoc,
  doc,
} from "firebase/firestore";
// import { firebaseConfig } from "../../app/firebase";
import ServiceDesk from "./ServiceDesk";

const firebaseConfig = {
  apiKey: "AIzaSyDOICp3wE9EjsLE2PeZwLbb42qARVsQB8U",
  authDomain: "assessment-fa2e2.firebaseapp.com",
  projectId: "assessment-fa2e2",
  storageBucket: "assessment-fa2e2.firebasestorage.app",
  messagingSenderId: "280028175657",
  appId: "1:280028175657:web:95312169227cb40a9a6b38",
};

const app = getApps()[0] || initializeApp(firebaseConfig);
const auth = getAuth(app),
  db = getFirestore(app);
const rows = (q) => q.docs.map((d) => ({ id: d.id, ...d.data() }));

export default function Admin() {
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => onAuthStateChanged(auth, setUser), []);
  useEffect(() => {
    if (!user) return;
    const fail = (e) => setError(e.message);
    const a = onSnapshot(
      query(collection(db, "orders"), orderBy("createdAt", "desc")),
      (q) => setOrders(rows(q)),
      fail,
    );
    const b = onSnapshot(
      query(collection(db, "users"), where("role", "==", "dealer")),
      (q) => setDealers(rows(q)),
      fail,
    );
    return () => {
      a();
      b();
    };
  }, [user]);

  const login = (e) => {
    e.preventDefault();
    const f = e.target;
    signInWithEmailAndPassword(auth, f.email.value, f.password.value).catch(
      (x) => setError(x.message),
    );
  };
  if (!user)
    return (
      <form onSubmit={login} style={{ padding: 24 }}>
        <input name="email" placeholder="Email" />{" "}
        <input name="password" type="password" placeholder="Password" />{" "}
        <button>Log in</button>
        <p>{error}</p>
      </form>
    );
  return (
    <main style={{ padding: 24, fontFamily: "sans-serif" }}>
      <p>{error}</p>
      <h2>Orders</h2>
      {orders.map((o) => (
        <p key={o.id}>
          <b>{o.id}</b> {o.email}, ₹{o.total}:{" "}
          {o.items.map((i) => `${i.name} × ${i.qty}`).join(", ")}{" "}
          {o.address?.text}
          <select
            value={o.status}
            onChange={(e) =>
              updateDoc(doc(db, "orders", o.id), { status: e.target.value })
            }
          >
            {["placed", "shipped", "delivered"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </p>
      ))}
      <ServiceDesk />
      <h2>Dealers</h2>
      {dealers.map((d) => (
        <p key={d.id}>
          {d.email}{" "}
          <button
            onClick={() =>
              updateDoc(doc(db, "users", d.id), { approved: !d.approved })
            }
          >
            {d.approved ? "Revoke" : "Approve"}
          </button>
        </p>
      ))}
    </main>
  );
}
