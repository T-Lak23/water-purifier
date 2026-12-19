import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Button,
  FlatList,
  Alert,
  KeyboardAvoidingView,
} from "react-native";
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "./firebase";

export default function Service() {
  const [issue, setIssue] = useState("");
  const [phone, setPhone] = useState("");
  const [list, setList] = useState([]);
  const fail = (e) => Alert.alert("Could not complete that", e.message);
  useEffect(
    () =>
      onSnapshot(
        query(
          collection(db, "serviceRequests"),
          where("uid", "==", auth.currentUser.uid),
        ),
        (q) => setList(q.docs.map((d) => ({ id: d.id, ...d.data() }))),
        fail,
      ),
    [],
  );
  const book = async () => {
    if (!issue.trim() || phone.length < 10)
      return Alert.alert("Enter the problem and a 10-digit phone number");
    try {
      await addDoc(collection(db, "serviceRequests"), {
        uid: auth.currentUser.uid,
        email: auth.currentUser.email,
        issue,
        phone,
        status: "open",
        createdAt: serverTimestamp(),
      });
      setIssue("");
      Alert.alert("Service booked");
    } catch (e) {
      fail(e);
    }
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1, gap: 8 }} behavior="padding">
      <TextInput
        value={issue}
        onChangeText={setIssue}
        placeholder="What is the problem?"
        placeholderTextColor="#6B8290"
        style={{ backgroundColor: "#fff", padding: 12, color: "#12313F" }}
      />
      <TextInput
        value={phone}
        onChangeText={setPhone}
        placeholder="Phone"
        keyboardType="phone-pad"
        maxLength={10}
        placeholderTextColor="#6B8290"
        style={{ backgroundColor: "#fff", padding: 12, color: "#12313F" }}
      />
      <Button title="Book service" onPress={book} />
      <FlatList
        data={list}
        keyExtractor={(r) => r.id}
        renderItem={({ item }) => (
          <Text style={{ padding: 8 }}>
            {item.issue}: {item.status}
          </Text>
        )}
      />
    </KeyboardAvoidingView>
  );
}
