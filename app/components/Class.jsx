import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, TouchableOpacity, FlatList, StyleSheet,
  Alert, ActivityIndicator, ScrollView
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import Share from "react-native-share";
import RNFS from "react-native-fs";
import axios from "axios";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";

export default function ClassScreen({ route, navigation }) {
  const { classInfo, email } = route.params || {};
  const [qrValue, setQrValue] = useState("");
  const [pin, setPin] = useState("");
  const [timer, setTimer] = useState(10);
  const [loading, setLoading] = useState(false);
  const [teacherName, setTeacherName] = useState("");
  const [classData, setClassData] = useState(null);
  const qrRef = useRef();
  const [students, setStudents] = useState([]);

  // Mock students (with random attendance status)
  const mockStudents = [
    { _id: "1", name: "Alice Johnson", rollNo: "101", status: "present" },
    { _id: "2", name: "Bob Smith", rollNo: "102", status: "absent" },
    { _id: "3", name: "Charlie Brown", rollNo: "103", status: "leave" },
    { _id: "4", name: "David Lee", rollNo: "104", status: "present" },
    { _id: "5", name: "Praveen Kumar", rollNo: "105", status: "present" }
  ];

  // Header title + share button
  useEffect(() => {
    navigation.setOptions({
      title: classInfo?.name || "Class",
      headerRight: () => (
        <TouchableOpacity onPress={shareQRCode} style={{ marginRight: 15 }}>
          <MaterialCommunityIcons name="share-variant" size={24} color="#fff" />
        </TouchableOpacity>
      ),
    });
  }, [navigation, classInfo, pin]);

  // Extract teacher name from email
  useEffect(() => {
    if (email) {
      const nameFromEmail = email.split("@")[0];
      const formattedName = nameFromEmail
        .split(".")
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
      setTeacherName(formattedName);
    }
  }, [email]);

  // Fetch class + students
  useEffect(() => {
    const fetchClassDetails = async () => {
      try {
        if (classInfo?._id) {
          const classResponse = await axios.get(
            `http://10.54.124.201:5000/api/class/${classInfo._id}`
          );

          if (classResponse.data.success) {
            setClassData(classResponse.data.class);

            if (classResponse.data.class.teacher?.name) {
              setTeacherName(classResponse.data.class.teacher.name);
            }

            const studentsResponse = await axios.get(
              `http://10.54.124.201:5000/api/class/${classInfo._id}/students`
            );

            if (studentsResponse.data.success) {
              setStudents(studentsResponse.data.students);
              return;
            }
          }
        }
        // fallback
        setStudents(mockStudents);
      } catch (error) {
        console.log("Backend fetch failed, using mock data");
        setStudents(mockStudents);
      }
    };

    fetchClassDetails();
  }, [classInfo]);

  // Send PIN to backend
  const sendPinToBackend = async (data) => {
    setLoading(true);
    try {
      await axios.post("http://10.54.124.201:5000/api/class/update-pin-by-name", {
        className: classInfo.name,
        pin: data.pin,
      });
    } catch (error) {
      console.log("PIN update failed:", error.message);
    } finally {
      setLoading(false);
    }
  };

  // Generate QR + PIN
  const generateQRCode = async () => {
    const newPin = Math.floor(1000 + Math.random() * 9000).toString();
    const now = Date.now();
    const data = {
      className: classInfo?.name || "Class",
      teacherName: teacherName,
      pin: newPin,
      timestamp: now,
    };

    setPin(newPin);
    setQrValue(JSON.stringify(data));
    setTimer(10);

    sendPinToBackend({ pin: newPin });
  };

  // Auto refresh QR every 10s
  useEffect(() => {
    if (classInfo) {
      generateQRCode();
      const interval = setInterval(() => {
        setTimer((t) => {
          if (t <= 1) {
            generateQRCode();
            return 10;
          }
          return t - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [classInfo, teacherName]);

  // Share QR
  const shareQRCode = () => {
    if (!qrRef.current) return;
    qrRef.current.toDataURL(async (dataURL) => {
      const filePath = `${RNFS.CachesDirectoryPath}/attendance_qr.png`;
      const base64Data = dataURL.replace("data:image/png;base64,", "");
      try {
        await RNFS.writeFile(filePath, base64Data, "base64");
        await Share.open({
          url: `file://${filePath}`,
          title: "Share QR Code",
          message: `Attendance QR for ${classInfo.name} - PIN: ${pin}`,
        });
      } catch (err) {
        if (err.message !== "User did not share") {
          Alert.alert("Sharing failed", err.message);
        }
      }
    });
  };

  // Render students with status icons
  const renderStudent = ({ item, index }) => {
    let icon = "help-circle";
    let color = "#95a5a6";

    if (item.status === "present") {
      icon = "check-circle";
      color = "#1db954";
    } else if (item.status === "absent") {
      icon = "close-circle";
      color = "#e74c3c";
    } else if (item.status === "leave") {
      icon = "clock-outline";
      color = "#f1c40f";
    }

    return (
      <View style={styles.studentItem}>
        <View style={styles.studentAvatar}>
          <Text style={styles.avatarText}>{item.name.charAt(0)}</Text>
        </View>
        <View style={styles.studentInfo}>
          <Text style={styles.studentName}>{item.name}</Text>
          <Text style={styles.studentRoll}>Roll No: {item.rollNo || `S${index + 1}`}</Text>
        </View>
        <View style={styles.attendanceStatus}>
          <MaterialCommunityIcons name={icon} size={22} color={color} />
        </View>
      </View>
    );
  };

  if (!classInfo) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>No class info provided</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Class header */}
      <View style={styles.classHeader}>
        <View style={styles.classIcon}>
          <MaterialCommunityIcons name="book-education" size={30} color="#1db954" />
        </View>
        <View style={styles.classInfo}>
          <Text style={styles.title}>{classInfo.name}</Text>
          <Text style={styles.subtitle}>{teacherName}</Text>
          <Text style={styles.subject}>{classInfo.subject} • {classInfo.department}</Text>
        </View>
      </View>

      {/* QR Section */}
      <View style={styles.qrSection}>
        <Text style={styles.sectionTitle}>Attendance QR Code</Text>

        {loading && <ActivityIndicator size="large" color="#1db954" style={styles.loader} />}

        <View style={styles.qrContainer}>
          {qrValue ? (
            <>
              <QRCode
                value={qrValue}
                size={250}
                getRef={qrRef}
                backgroundColor="white"
                color="black"
              />
              <View style={styles.pinContainer}>
                <MaterialCommunityIcons name="lock" size={20} color="#1db954" />
                <Text style={styles.pinText}>PIN: {pin}</Text>
              </View>
              <View style={styles.timerContainer}>
                <MaterialCommunityIcons name="timer" size={16} color="#95a5a6" />
                <Text style={styles.timerText}>Expires in: {timer}s</Text>
              </View>
            </>
          ) : (
            <Text>Generating QR Code...</Text>
          )}
        </View>

        <TouchableOpacity style={styles.qrButton} onPress={shareQRCode}>
          <MaterialCommunityIcons name="share-variant" size={20} color="#fff" />
          <Text style={styles.qrButtonText}>Share QR Code</Text>
        </TouchableOpacity>
      </View>

      {/* Students Section */}
      <View style={styles.studentsSection}>
        <Text style={styles.sectionTitle}>Students ({students.length})</Text>

        <FlatList
          data={students}
          keyExtractor={(item) => item._id}
          renderItem={renderStudent}
          scrollEnabled={false}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#000" },
  classHeader: { flexDirection: "row", alignItems: "center", marginBottom: 25 },
  classIcon: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: "#1db95420", justifyContent: "center", alignItems: "center",
    marginRight: 15,
  },
  classInfo: { flex: 1 },
  title: { fontSize: 24, fontWeight: "700", marginBottom: 4, color: "#fff" },
  subtitle: { fontSize: 16, marginBottom: 4, color: "#1db954" },
  subject: { fontSize: 14, color: "#7f8c8d" },
  qrSection: { marginBottom: 25 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: "#fff", marginBottom: 15 },
  qrContainer: {
    alignItems: "center", backgroundColor: "#fff", padding: 25,
    borderRadius: 20, marginBottom: 15, minHeight: 350, justifyContent: "center",
    shadowColor: "#1db954", shadowOpacity: 0.2, shadowRadius: 8, elevation: 5
  },
  pinContainer: {
    flexDirection: "row", alignItems: "center", marginTop: 15,
    backgroundColor: "#1db95410", paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 10,
  },
  pinText: { fontSize: 18, fontWeight: "600", color: "#1db954", marginLeft: 6, letterSpacing: 2 },
  timerContainer: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  timerText: { fontSize: 14, color: "#95a5a6", marginLeft: 5 },
  qrButton: {
    flexDirection: "row", justifyContent: "center", alignItems: "center",
    backgroundColor: "#1db954", padding: 15, borderRadius: 12, elevation: 3,
  },
  qrButtonText: { color: "#fff", fontSize: 16, fontWeight: "600", marginLeft: 8 },
  studentsSection: { marginBottom: 30 },
  studentItem: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "#1c1c1c", padding: 15, marginVertical: 6,
    borderRadius: 12, elevation: 2,
  },
  studentAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "#1db954", justifyContent: "center", alignItems: "center", marginRight: 12,
  },
  avatarText: { color: "#fff", fontWeight: "600", fontSize: 16 },
  studentInfo: { flex: 1 },
  studentName: { fontSize: 16, fontWeight: "500", color: "#fff", marginBottom: 2 },
  studentRoll: { fontSize: 13, color: "#7f8c8d" },
  attendanceStatus: { padding: 5 },
  errorText: { fontSize: 18, color: "red", textAlign: "center", marginTop: 20 },
  loader: { marginVertical: 10 },
});
