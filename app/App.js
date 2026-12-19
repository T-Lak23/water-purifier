import { useEffect, useState } from "react";
import { startPayment } from "./pay";
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  SafeAreaView,
  Text,
  TextInput,
  View,
  StyleSheet,
} from "react-native";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  collection,
  doc,
  setDoc,
  addDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "./firebase";
import AddressPicker from "./AddressPicker";
import Service from "./Service";
import { WebView } from "react-native-webview";
import { registerPush } from "./push";

const fail = (e) => Alert.alert("Could not complete that", e.message);
const Btn = ({ title, onPress }) => (
  <Pressable style={s.btn} onPress={onPress}>
    <Text style={s.btnText}>{title}</Text>
  </Pressable>
);

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser(u);
        if (!u) setProfile(null);
      }),
    [],
  );
  useEffect(() => {
    if (!user) return;
    return onSnapshot(
      doc(db, "users", user.uid),
      (d) => setProfile(d.data()),
      fail,
    );
  }, [user]);
  return (
    <SafeAreaView style={s.page}>
      {!user ? (
        <Login />
      ) : !profile ? (
        <Text>Loading…</Text>
      ) : !profile.approved ? (
        <View>
          <Text style={s.h}>Waiting for admin approval</Text>
          <Btn title="Log out" onPress={() => signOut(auth)} />
        </View>
      ) : (
        <Shop user={user} dealer={profile.role === "dealer"} />
      )}
    </SafeAreaView>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const signup = async (role) => {
    try {
      const { user } = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        pass,
      );
      await setDoc(doc(db, "users", user.uid), {
        email: user.email,
        role,
        approved: role === "customer",
      });
    } catch (e) {
      fail(e);
    }
  };
  return (
    <View>
      <Text style={s.h}>Aqua Store</Text>
      <TextInput
        style={s.input}
        placeholder="Email"
        autoCapitalize="none"
        onChangeText={setEmail}
        placeholderTextColor="#6B8290"
      />
      <TextInput
        style={s.input}
        placeholder="Password"
        secureTextEntry
        onChangeText={setPass}
        placeholderTextColor="#6B8290"
      />
      <Btn
        title="Log in"
        onPress={() =>
          signInWithEmailAndPassword(auth, email.trim(), pass).catch(fail)
        }
      />
      <Btn title="Sign up as customer" onPress={() => signup("customer")} />
      <Btn title="Sign up as dealer" onPress={() => signup("dealer")} />
    </View>
  );
}

function Shop({ user, dealer }) {
  const [products, setProducts] = useState([]);
  const [prices, setPrices] = useState({});
  const [orders, setOrders] = useState([]);
  const [cart, setCart] = useState({});
  const [tab, setTab] = useState("shop");
  const [pending, setPending] = useState(null);
  const [picking, setPicking] = useState(false);
  const [payUrl, setPayUrl] = useState(null);

  useEffect(() => {
    registerPush(user.uid).catch(() => {});
  }, []);

  useEffect(() => {
    if (orders.some((o) => o.id === pending)) {
      setCart({});
      setTab("orders");
      setPending(null);
    }
  }, [orders, pending]);
  useEffect(
    () =>
      onSnapshot(
        collection(db, "products"),
        (q) => setProducts(q.docs.map((d) => ({ id: d.id, ...d.data() }))),
        fail,
      ),
    [],
  );
  useEffect(
    () =>
      dealer
        ? onSnapshot(
            collection(db, "dealerPrices"),
            (q) =>
              setPrices(
                Object.fromEntries(q.docs.map((d) => [d.id, d.data().price])),
              ),
            fail,
          )
        : undefined,
    [dealer],
  );
  useEffect(
    () =>
      onSnapshot(
        query(collection(db, "orders"), where("uid", "==", user.uid)),
        (q) => setOrders(q.docs.map((d) => ({ id: d.id, ...d.data() }))),
        fail,
      ),
    [],
  );

  const price = (p) => (dealer ? (prices[p.id] ?? p.price) : p.price);
  const step = dealer ? 10 : 1; // dealers order in bulk
  const items = products
    .filter((p) => cart[p.id])
    .map((p) => ({ id: p.id, name: p.name, qty: cart[p.id], price: price(p) }));
  const total = items.reduce((t, i) => t + i.qty * i.price, 0);
  const add = (id, n) =>
    setCart((c) => ({ ...c, [id]: Math.max(0, (c[id] || 0) + n) }));

  // const order = async () => {
  //   try {
  //     const ref = await addDoc(collection(db, "orders"), {
  //       uid: user.uid,
  //       email: user.email,
  //       items,
  //       total,
  //       status: "placed",
  //       createdAt: serverTimestamp(),
  //     });
  //     setCart({});
  //     setTab("orders");
  //     Alert.alert("Order placed", ref.id);
  //   } catch (e) {
  //     fail(e);
  //   }
  // };

  const order = async (address) => {
    setPicking(false);
    try {
      const data = await startPayment(items, address);
      setPending(data.orderId);
      setPayUrl(data.url);
    } catch (e) {
      fail(e);
    }
  };

  if (payUrl)
    return (
      <WebView
        source={{ uri: payUrl }}
        onMessage={(e) => {
          setPayUrl(null);
          if (e.nativeEvent.data === "done") {
            setCart({});
            setTab("orders");
          } else Alert.alert("Payment not completed");
        }}
      />
    );

  if (picking)
    return <AddressPicker onDone={order} onCancel={() => setPicking(false)} />;

  return (
    <View style={{ flex: 1 }}>
      <View style={s.row}>
        {["shop", "orders", "service"].map((t) => (
          <Btn
            key={t}
            title={
              t === "shop" ? "Shop" : t === "orders" ? "My orders" : "Service"
            }
            onPress={() => setTab(t)}
          />
        ))}
        <Btn title="Log out" onPress={() => signOut(auth)} />
      </View>
      {tab === "shop" ? (
        <FlatList
          data={products}
          keyExtractor={(p) => p.id}
          renderItem={({ item: p }) => (
            <View style={s.card}>
              {!!p.image && (
                <Image
                  source={{ uri: p.image }}
                  style={s.img}
                  resizeMode="contain"
                />
              )}
              <Text style={s.name}>{p.name}</Text>
              <Text>₹{price(p)}</Text>
              <View style={s.row}>
                <Btn title="−" onPress={() => add(p.id, -step)} />
                <Text>{cart[p.id] || 0}</Text>
                <Btn title="+" onPress={() => add(p.id, step)} />
              </View>
            </View>
          )}
        />
      ) : tab === "service" ? (
        <Service />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => o.id}
          renderItem={({ item: o }) => (
            <View style={s.card}>
              <Text style={s.name}>{o.id}</Text>
              <Text>
                ₹{o.total}, {o.status}
              </Text>
            </View>
          )}
        />
      )}
      {tab === "shop" && items.length > 0 && (
        <Btn
          title={`Place order, ₹${total}`}
          onPress={() => setPicking(true)}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, padding: 16, paddingTop: 40, backgroundColor: "#EEF6F7" },
  h: { fontSize: 28, fontWeight: "700", color: "#0B4F6C", marginBottom: 16 },
  input: {
    backgroundColor: "#fff",
    color: "#12313F",
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  btn: {
    backgroundColor: "#0B4F6C",
    padding: 12,
    borderRadius: 8,
    margin: 4,
    alignItems: "center",
  },
  btnText: { color: "#fff" },
  row: { flexDirection: "row", alignItems: "center", gap: 4 },
  card: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 12,
    marginVertical: 4,
  },
  name: { fontWeight: "600", color: "#0B4F6C" },
  img: { height: 140, borderRadius: 8 },
});
