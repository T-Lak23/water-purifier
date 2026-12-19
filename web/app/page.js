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

const money = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
const tone = {
  placed: "bg-amber-100 text-amber-800",
  open: "bg-amber-100 text-amber-800",
  shipped: "bg-sky-100 text-sky-800",
  assigned: "bg-sky-100 text-sky-800",
  delivered: "bg-green-100 text-green-800",
  done: "bg-green-100 text-green-800",
  approved: "bg-green-100 text-green-800",
  waiting: "bg-slate-200 text-slate-700",
};
const Pill = ({ s }) => (
  <span
    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone[s]}`}
  >
    {s}
  </span>
);
const Card = ({ title, children }) => (
  <section className="mb-6 overflow-x-auto rounded-2xl bg-white p-5 shadow-sm">
    <h2 className="mb-3 text-lg font-semibold">{title}</h2>
    {children}
  </section>
);
const th = "py-2 text-left text-sm font-medium text-slate-500";
const field = "rounded-lg border border-slate-200 px-3 py-2 text-sm";
const tbl = "block w-full md:table";
const thead = "hidden md:table-header-group";
const tbody = "block md:table-row-group";
const tr =
  "mb-3 block rounded-xl border border-slate-200 p-3 md:mb-0 md:table-row md:rounded-none md:border-0 md:p-0";
const td =
  "block py-1 text-sm before:block before:text-xs before:font-medium before:text-slate-400 before:content-[attr(data-label)] md:table-cell md:border-t md:border-slate-100 md:py-3 md:pr-3 md:align-top md:before:hidden";
const ui = { Card, Pill, th, td, field, tbl, thead, tbody, tr };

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
  // const field = "rounded-lg border border-slate-200 px-3 py-2 text-sm";

  if (!user)
    return (
      <div className="grid min-h-screen place-items-center">
        <form
          onSubmit={login}
          className="grid w-80 gap-3 rounded-2xl bg-white p-6 shadow"
        >
          <h1 className="text-xl font-bold text-[#0B4F6C]">💧 Aqua Admin</h1>
          <input name="email" placeholder="Email" className={field} />
          <input
            name="password"
            type="password"
            placeholder="Password"
            className={field}
          />
          <button className="rounded-lg bg-[#0B4F6C] py-2 font-medium text-white">
            Log in
          </button>
          <p className="text-sm text-red-600">{error}</p>
        </form>
      </div>
    );

  const revenue = orders.reduce((t, o) => t + (o.total || 0), 0);
  const stats = [
    ["Orders", orders.length],
    ["Revenue", money(revenue)],
    ["Dealers waiting", dealers.filter((d) => !d.approved).length],
  ];
  return (
    <>
      <header className="bg-[#0B4F6C] px-4 sm:px-6 py-4 text-xl font-bold text-white">
        💧 Aqua Store Admin
      </header>
      <main className="mx-auto max-w-6xl p-4 sm:p-6">
        <p className="text-sm text-red-600">{error}</p>
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {stats.map(([label, value]) => (
            <div key={label} className="rounded-2xl bg-white p-5 shadow-sm">
              <div className="text-3xl font-bold text-[#0B4F6C]">{value}</div>
              <div className="text-sm text-slate-500">{label}</div>
            </div>
          ))}
        </div>

        <Card title="Orders">
          <table className={tbl}>
            <thead className={thead}>
              <tr>
                {[
                  "Order",
                  "Customer",
                  "Items",
                  "Total",
                  "Address",
                  "Status",
                ].map((h) => (
                  <th key={h} className={th}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className={tbody}>
              {orders.map((o) => (
                <tr key={o.id} className={tr}>
                  <td data-label="Order" className={td}>
                    {o.id}
                    <div className="text-xs text-slate-400">
                      {o.createdAt?.toDate().toLocaleString()}
                    </div>
                  </td>
                  <td data-label="Customer" className={td}>
                    {o.email}
                  </td>
                  <td data-label="Items" className={td}>
                    {o.items.map((i) => `${i.name} × ${i.qty}`).join(", ")}
                  </td>
                  <td data-label="Total" className={td}>
                    {money(o.total)}
                  </td>
                  <td data-label="Address" className={td}>
                    {o.address?.text}
                  </td>
                  <td data-label="Status" className={td}>
                    <Pill s={o.status} />{" "}
                    <select
                      className={field}
                      value={o.status}
                      onChange={(e) =>
                        updateDoc(doc(db, "orders", o.id), {
                          status: e.target.value,
                        })
                      }
                    >
                      {["placed", "shipped", "delivered"].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!orders.length && (
            <p className="text-sm text-slate-400">No orders yet</p>
          )}
        </Card>

        <ServiceDesk {...ui} />

        <Card title="Dealers">
          <table className={tbl}>
            <tbody className={tbody}>
              {dealers.map((d) => (
                <tr key={d.id} className={tr}>
                  <td data-label="Dealer" className={td}>
                    {d.email}
                  </td>
                  <td data-label="Status" className={td}>
                    <Pill s={d.approved ? "approved" : "waiting"} />
                  </td>
                  <td className={td}>
                    <button
                      className={
                        d.approved
                          ? "rounded-lg border border-[#0B4F6C] px-3 py-1.5 text-sm text-[#0B4F6C]"
                          : "rounded-lg bg-[#0B4F6C] px-3 py-1.5 text-sm text-white"
                      }
                      onClick={() =>
                        updateDoc(doc(db, "users", d.id), {
                          approved: !d.approved,
                        })
                      }
                    >
                      {d.approved ? "Revoke" : "Approve"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!dealers.length && (
            <p className="text-sm text-slate-400">No dealers yet</p>
          )}
        </Card>
      </main>
    </>
  );
}
