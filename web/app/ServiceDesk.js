import { useEffect, useState } from 'react';
import { getFirestore, collection, onSnapshot, updateDoc, doc } from 'firebase/firestore';

export default function ServiceDesk() {
  const [list, setList] = useState([]);
  useEffect(() => onSnapshot(collection(getFirestore(), 'serviceRequests'), q => setList(q.docs.map(d => ({ id: d.id, ...d.data() })))), []);
  return (
    <>
      <h2>Service desk</h2>
      {list.map(r => (
        <p key={r.id}>{r.email}, {r.phone}: {r.issue}{' '}
          <select value={r.status} onChange={e => updateDoc(doc(getFirestore(), 'serviceRequests', r.id), { status: e.target.value })}>
            {['open', 'assigned', 'done'].map(s => <option key={s}>{s}</option>)}
          </select>
        </p>
      ))}
    </>
  );
}
