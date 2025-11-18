import React, { useState, useRef, useEffect } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert, Dimensions,
} from "react-native";
import { Camera, CameraType } from "react-native-camera-kit";
import DeviceInfo from "react-native-device-info";
import axios from "axios";

const { width } = Dimensions.get("window");
const frameSize = width * 0.7; // scanning frame size

export default function QRScannerScreen({ route, navigation }) {
  const { email } = route.params;
  const [scanned, setScanned] = useState(false);
  const [pin, setPin] = useState("");
  const [qrData, setQrData] = useState(null);
  const [timer, setTimer] = useState(0);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => clearInterval(timerRef.current);
  }, []);

  const onQRRead = (event) => {
    if (scanned) return;
    const raw = event.nativeEvent.codeStringValue;
    if (!raw) return;

    try {
      const json = JSON.parse(raw);
      if (!json.className || !json.pin || !json.timestamp) {
        Alert.alert("Invalid QR", "QR code missing required data");
        return;
      }

      const currentTime = Date.now();
      if (currentTime - json.timestamp > 10000) {
        Alert.alert("Expired QR", "This QR code has expired. Please ask your teacher for a new one.");
        return;
      }

      setQrData(json);
      setScanned(true);
      setTimer(Math.floor((10000 - (currentTime - json.timestamp)) / 1000));

      timerRef.current = setInterval(() => {
        setTimer((t) => {
          if (t <= 1) {
            clearInterval(timerRef.current);
            setQrData(null);
            setScanned(false);
            Alert.alert("Expired", "QR code expired, please scan again.");
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    } catch {
      Alert.alert("Invalid QR", "Failed to parse QR code");
    }
  };

  const markAttendance = async () => {
    if (pin.length !== 4) {
      Alert.alert("Error", "Please enter a 4-digit PIN");
      return;
    }
    if (pin !== qrData.pin) {
      Alert.alert("Error", "PIN doesn't match the QR code");
      return;
    }

    setLoading(true);
    try {
      const uniqueId = await DeviceInfo.getUniqueId();
      const res = await axios.post("http://10.54.124.201:5000/api/attendance/mark", {
        email,
        uniqueId,
        className: qrData.className,
        pin,
        timestamp: qrData.timestamp
      });

      if (res.data.message) {
        Alert.alert("Success", res.data.message, [{ text: "OK", onPress: () => navigation.goBack() }]);
      } else {
        Alert.alert("Failed", "Could not mark attendance");
      }
    } catch (error) {
      Alert.alert("Error", error.response?.data?.message || "Network error or request failed");
    } finally {
      setLoading(false);
      setPin("");
      setQrData(null);
      setScanned(false);
      clearInterval(timerRef.current);
    }
  };

  return (
    <View style={styles.container}>
      {loading && <View style={styles.loader}><ActivityIndicator size="large" color="#6200EE" /></View>}

      {!scanned ? (
        <View style={{ flex: 1 }}>
          <Camera
            style={styles.camera}
            cameraType={CameraType.Back}
            scanBarcode={true}
            onReadCode={onQRRead}
          />
          {/* Overlay Frame */}
          <View style={styles.overlay}>
            <View style={styles.topOverlay} />
            <View style={styles.middleRow}>
              <View style={styles.sideOverlay} />
              <View style={styles.frame}>
                <View style={[styles.corner, styles.topLeft]} />
                <View style={[styles.corner, styles.topRight]} />
                <View style={[styles.corner, styles.bottomLeft]} />
                <View style={[styles.corner, styles.bottomRight]} />
              </View>
              <View style={styles.sideOverlay} />
            </View>
            <View style={styles.bottomOverlay} />
          </View>
        </View>
      ) : (
        <View style={styles.form}>
          <Text style={styles.heading}>Enter PIN for {qrData.className}</Text>
          <Text style={styles.timer}>Expires in: {timer}s</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            maxLength={4}
            value={pin}
            onChangeText={setPin}
            placeholder="4-digit PIN"
            autoFocus
            placeholderTextColor="#999"
          />
          <TouchableOpacity style={styles.button} onPress={markAttendance}>
            <Text style={styles.buttonText}>Submit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, styles.cancelButton]}
            onPress={() => {
              setScanned(false);
              setPin("");
              setQrData(null);
              clearInterval(timerRef.current);
            }}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loader: { 
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, 
    justifyContent: 'center', alignItems: 'center', 
    backgroundColor: 'rgba(0,0,0,0.3)', zIndex: 1000 
  },
  camera: { flex: 1 },

  // Overlay
  overlay: {
    position: "absolute",
    top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  topOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", width: "100%" },
  middleRow: { flexDirection: "row" },
  sideOverlay: { width: (width - frameSize) / 2, backgroundColor: "rgba(0,0,0,0.5)", height: frameSize },
  frame: {
    width: frameSize,
    height: frameSize,
    position: "relative",
  },
  corner: {
    position: "absolute",
    width: 30,
    height: 30,
    borderColor: "#fff",
  },
  topLeft: {
    top: 0,
    left: 0,
    borderLeftWidth: 4,
    borderTopWidth: 4,
  },
  topRight: {
    top: 0,
    right: 0,
    borderRightWidth: 4,
    borderTopWidth: 4,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderLeftWidth: 4,
    borderBottomWidth: 4,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderRightWidth: 4,
    borderBottomWidth: 4,
  },
  bottomOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", width: "100%" },

  heading: { fontSize: 20, textAlign: "center", marginVertical: 20,color:"white"},
  timer: { textAlign: "center", color: "#1db954", marginBottom: 20 },
  form: { flex: 1, justifyContent: "center", alignItems: "center",backgroundColor:"#000" },
  input: {
    width: "60%", borderBottomWidth: 1.5, borderColor: "#ffffffff",
    fontSize: 24, textAlign: "center", padding: 10,
    letterSpacing: 15, marginBottom: 20, backgroundColor: "transaparent", color: "#ffffffff",
  },
  button: {
    backgroundColor: "#1db954", padding: 15, borderRadius: 10,
    width: "60%", alignItems: "center",
  },
  cancelButton: { backgroundColor: "#ccc", marginTop: 10 },
  buttonText: { color: "#fff", fontWeight: "bold", fontSize: 18 },
  cancelText: { color: "#333", fontWeight: "bold", fontSize: 18 },
});
