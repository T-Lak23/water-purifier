import { useEffect, useState } from "react";
import {
  getFirestore,
  collection,
  onSnapshot,
  updateDoc,
  doc,
} from "firebase/firestore";

export default function ServiceDesk({
  Card,
  Pill,
  th,
  td,
  field,
  tbl,
  thead,
  tbody,
  tr,
}) {
  const [list, setList] = useState([]);
  useEffect(
    () =>
      onSnapshot(collection(getFirestore(), "serviceRequests"), (q) =>
        setList(q.docs.map((d) => ({ id: d.id, ...d.data() }))),
      ),
    [],
  );
  return (
    <Card title="Service desk">
      <table className={tbl}>
        <thead className={thead}>
          <tr>
            {["Customer", "Phone", "Problem", "Status"].map((h) => (
              <th key={h} className={th}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={tbody}>
          {list.map((r) => (
            <tr key={r.id} className={tr}>
              <td data-label="Customer" className={td}>
                {r.email}
              </td>
              <td data-label="Phone" className={td}>
                {r.phone}
              </td>
              <td data-label="Problem" className={td}>
                {r.issue}
              </td>
              <td data-label="Status" className={td}>
                <Pill s={r.status} />{" "}
                <select
                  className={field}
                  value={r.status}
                  onChange={(e) =>
                    updateDoc(doc(getFirestore(), "serviceRequests", r.id), {
                      status: e.target.value,
                    })
                  }
                >
                  {["open", "assigned", "done"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!list.length && (
        <p className="text-sm text-slate-400">No service requests</p>
      )}
    </Card>
  );
}
