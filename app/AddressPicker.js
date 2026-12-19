// import { useState } from 'react';
// import { View, Text, TextInput, Pressable } from 'react-native';
// import { WebView } from 'react-native-webview';
// import * as Location from 'expo-location';

// const html = `<meta name="viewport" content="width=device-width,initial-scale=1">
// <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
// <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
// <div id="m" style="height:100vh"></div>
// <script>
// const map = L.map('m').setView([28.21, 76.86], 13);
// L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
// let pin;
// map.on('click', e => {
//   if (pin) pin.setLatLng(e.latlng); else pin = L.marker(e.latlng).addTo(map);
//   window.ReactNativeWebView.postMessage(JSON.stringify(e.latlng));
// });
// </script>`;

// export default function AddressPicker({ onDone, onCancel }) {
//   const [point, setPoint] = useState(null);
//   const [text, setText] = useState('');
//   const pick = async e => {
//     const { lat, lng } = JSON.parse(e.nativeEvent.data);
//     setPoint({ lat, lng });
//     try {
//       await Location.requestForegroundPermissionsAsync();
//       const [a] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
//       if (a) setText([a.name, a.street, a.city, a.region, a.postalCode].filter(Boolean).join(', '));
//     } catch {} // the user can still type the address
//   };
//   return (
//     <View style={{ flex: 1 }}>
//       <Text>Tap the map, then check the address</Text>
//       <WebView style={{ flex: 1 }} source={{ html, baseUrl: 'https://aqua-amdin.vercel.app' }} onMessage={pick} />
//       <TextInput value={text} onChangeText={setText} placeholder="House no, street, city, PIN" multiline style={{ backgroundColor: '#fff', padding: 12 }} />
//       <Pressable disabled={!point || !text.trim()} onPress={() => onDone({ ...point, text: text.trim() })} style={{ backgroundColor: '#0B4F6C', padding: 14, opacity: point && text.trim() ? 1 : 0.4 }}>
//         <Text style={{ color: '#fff', textAlign: 'center' }}>Deliver here and pay</Text>
//       </Pressable>
//       <Pressable onPress={onCancel} style={{ padding: 12 }}><Text style={{ textAlign: 'center' }}>Back to cart</Text></Pressable>
//     </View>
//   );
// }

import { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
} from "react-native";
import { WebView } from "react-native-webview";
import * as Location from "expo-location";

const html = `<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<div id="m" style="height:100vh"></div>

<script>
const map = L.map('m').setView([28.21, 76.86], 13);

L.tileLayer(
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  { attribution: '© OpenStreetMap' }
).addTo(map);

let pin;

// Function to move map and marker from React Native
window.setMapLocation = (lat, lng) => {
  const location = [lat, lng];

  map.setView(location, 16);

  if (pin) {
    pin.setLatLng(location);
  } else {
    pin = L.marker(location).addTo(map);
  }
};

// Manual map selection
map.on('click', e => {
  if (pin) {
    pin.setLatLng(e.latlng);
  } else {
    pin = L.marker(e.latlng).addTo(map);
  }

  window.ReactNativeWebView.postMessage(
    JSON.stringify(e.latlng)
  );
});
</script>`;

export default function AddressPicker({ onDone, onCancel }) {
  const [point, setPoint] = useState(null);
  const [text, setText] = useState("");
  const [mapReady, setMapReady] = useState(false);
  const [pendingMapPoint, setPendingMapPoint] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const webViewRef = useRef(null);

  // Send coordinates to the WebView after the map has loaded
  useEffect(() => {
    if (mapReady && pendingMapPoint) {
      const { lat, lng } = pendingMapPoint;

      webViewRef.current?.injectJavaScript(`
        window.setMapLocation(${lat}, ${lng});
        true;
      `);

      setPendingMapPoint(null);
    }
  }, [mapReady, pendingMapPoint]);

  // Convert coordinates into a readable address
  const getAddress = async (lat, lng) => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        setError("Location permission is required to find the address.");
        return;
      }

      const [a] = await Location.reverseGeocodeAsync({
        latitude: lat,
        longitude: lng,
      });

      if (a) {
        const address = [a.name, a.street, a.city, a.region, a.postalCode]
          .filter(Boolean)
          .join(", ");

        setText(address);
      } else {
        setError("Address not found. Please enter it manually.");
      }
    } catch (err) {
      setError("Could not find address. Please enter it manually.");
      console.log("Reverse geocoding error:", err);
    }
  };

  // Handle manual map selection
  const pick = async (e) => {
    const { lat, lng } = JSON.parse(e.nativeEvent.data);

    setPoint({ lat, lng });
    setText("");
    setError("");

    await getAddress(lat, lng);
  };

  // NEW: Detect user's current GPS location
  const useCurrentLocation = async () => {
    try {
      setLoading(true);
      setError("");

      // Ask user for foreground location permission
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        setError("Please allow location permission to continue.");
        return;
      }

      // Get current GPS coordinates
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const { latitude, longitude } = location.coords;

      // Update React Native state
      setPoint({
        lat: latitude,
        lng: longitude,
      });

      setText("");

      // Move Leaflet map and marker to current location
      setPendingMapPoint({
        lat: latitude,
        lng: longitude,
      });

      // Convert GPS coordinates into an address
      const [a] = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      if (a) {
        setText(
          [a.name, a.street, a.city, a.region, a.postalCode]
            .filter(Boolean)
            .join(", "),
        );
      } else {
        setError("Address not found. Please enter it manually.");
      }
    } catch (err) {
      setError("Unable to get your current location. Try again.");
      console.log("Current location error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Text>Choose your delivery location</Text>

      {/* NEW: GPS location button */}
      <Pressable
        onPress={useCurrentLocation}
        disabled={loading}
        style={{
          backgroundColor: "#0B4F6C",
          padding: 12,
          margin: 8,
          borderRadius: 6,
          opacity: loading ? 0.6 : 1,
        }}
      >
        <Text style={{ color: "#fff", textAlign: "center" }}>
          {loading ? "Getting location..." : "📍 Use my current location"}
        </Text>
      </Pressable>

      <Text>Or tap anywhere on the map to select manually</Text>

      <WebView
        ref={webViewRef}
        style={{ flex: 1 }}
        source={{
          html,
          baseUrl: "https://aqua-amdin.vercel.app",
        }}
        onMessage={pick}
        onLoadEnd={() => setMapReady(true)}
      />

      {error ? <Text style={{ color: "red", padding: 8 }}>{error}</Text> : null}

      <TextInput
        value={text}
        onChangeText={setText}
        placeholder="House no, street, city, PIN"
        minHeight={60}
        multiline
        placeholderTextColor="#6B8290"
        style={{
          backgroundColor: "#fff",
          padding: 12,
        }}
      />

      <Pressable
        disabled={!point || !text.trim() || loading}
        onPress={() =>
          onDone({
            ...point,
            text: text.trim(),
          })
        }
        style={{
          backgroundColor: "#0B4F6C",
          padding: 14,
          opacity: point && text.trim() && !loading ? 1 : 0.4,
        }}
      >
        <Text style={{ color: "#fff", textAlign: "center" }}>
          Deliver here and pay
        </Text>
      </Pressable>

      <Pressable onPress={onCancel} style={{ padding: 12 }}>
        <Text style={{ textAlign: "center" }}>Back to cart</Text>
      </Pressable>
    </KeyboardAvoidingView>
  );
}
