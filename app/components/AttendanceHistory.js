import React, { useState, useEffect } from "react";
import { 
  View, Text, StyleSheet, FlatList, ActivityIndicator, 
  TouchableOpacity, ScrollView, RefreshControl, TextInput 
} from "react-native";
import axios from "axios";
import Icon from 'react-native-vector-icons/MaterialIcons';

export default function AttendanceHistory({ route, navigation }) {
  const { classId, className } = route.params || {};
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    if (classId) {
      fetchAttendanceHistory();
    }
  }, [classId, selectedDate]);

  const fetchAttendanceHistory = async () => {
    try {
      setLoading(true);
      // For demonstration, using mock data since the API might not be implemented
      // In a real app: const response = await axios.get(`http://10.92.162.201:5000/api/attendance/history/class/${classId}?date=${selectedDate}`);
      
      // Mock data
      const mockStudents = [
        { _id: "1", name: "Alice Johnson", rollNo: "101" },
        { _id: "2", name: "Bob Smith", rollNo: "102" },
        { _id: "3", name: "Charlie Brown", rollNo: "103" },
        { _id: "4", name: "David Lee", rollNo: "104" },
        { _id: "5", name: "Praveen Kumar", rollNo: "105" },
      ];

      const mockHistory = mockStudents.map(student => ({
        _id: student._id,
        student: student,
        date: selectedDate,
        status: Math.random() > 0.2 ? "present" : "absent"
      }));

      setAttendanceHistory(mockHistory);
    } catch (error) {
      console.error("Error fetching attendance history:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchAttendanceHistory();
  };

  const renderHistoryItem = ({ item }) => (
    <View style={styles.historyItem}>
      <View style={styles.studentInfo}>
        <Text style={styles.studentName}>{item.student.name}</Text>
        <Text style={styles.studentRoll}>Roll No: {item.student.rollNo}</Text>
      </View>
      <Text style={styles.date}>{new Date(item.date).toLocaleDateString()}</Text>
      <View style={[styles.statusBadge, item.status === "present" ? styles.presentBadge : styles.absentBadge]}>
        <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#1db954" />
        <Text style={styles.loadingText}>Loading attendance history...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>Attendance History</Text>
        <View style={{ width: 24 }} />
      </View>

      <Text style={styles.className}>{className}</Text>

      <View style={styles.dateSelector}>
        <Text style={styles.dateLabel}>Select Date:</Text>
        <TextInput
          style={styles.dateInput}
          value={selectedDate}
          onChangeText={setSelectedDate}
          placeholder="YYYY-MM-DD"
          placeholderTextColor="#7f8c8d"
        />
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.stat}>
          <Text style={styles.statNumber}>{attendanceHistory.length}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statNumber, styles.presentStat]}>
            {attendanceHistory.filter(a => a.status === "present").length}
          </Text>
          <Text style={styles.statLabel}>Present</Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statNumber, styles.absentStat]}>
            {attendanceHistory.filter(a => a.status === "absent").length}
          </Text>
          <Text style={styles.statLabel}>Absent</Text>
        </View>
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {attendanceHistory.length > 0 ? (
          <FlatList
            data={attendanceHistory}
            keyExtractor={(item) => item._id}
            renderItem={renderHistoryItem}
            scrollEnabled={false}
          />
        ) : (
          <View style={styles.emptyState}>
            <Icon name="event-busy" size={50} color="#7f8c8d" />
            <Text style={styles.emptyText}>No attendance records found</Text>
            <Text style={styles.emptySubtext}>for {selectedDate}</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000ff",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    paddingTop: 40,
    backgroundColor: "#1a1a1a",
  },
  backButton: {
    padding: 5,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#ffffffff",
  },
  className: {
    fontSize: 18,
    color: "#1db954",
    textAlign: "center",
    marginVertical: 15,
    paddingHorizontal: 20,
  },
  dateSelector: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  dateLabel: {
    color: "#ffffffff",
    marginRight: 10,
  },
  dateInput: {
    flex: 1,
    backgroundColor: "#1a1a1a",
    color: "#ffffffff",
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#2d2d2d",
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#1a1a1a",
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 12,
    padding: 15,
  },
  stat: {
    alignItems: "center",
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "700",
    color: "#ffffffff",
  },
  presentStat: {
    color: "#1db954",
  },
  absentStat: {
    color: "#e74c3c",
  },
  statLabel: {
    fontSize: 12,
    color: "#7f8c8d",
    marginTop: 5,
  },
  historyItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#1a1a1a",
    padding: 15,
    marginHorizontal: 20,
    marginVertical: 5,
    borderRadius: 10,
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 16,
    fontWeight: "500",
    color: "#ffffffff",
    marginBottom: 3,
  },
  studentRoll: {
    fontSize: 12,
    color: "#7f8c8d",
  },
  date: {
    fontSize: 12,
    color: "#7f8c8d",
    marginHorizontal: 10,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    minWidth: 70,
    alignItems: "center",
  },
  presentBadge: {
    backgroundColor: "#1db954",
  },
  absentBadge: {
    backgroundColor: "#e74c3c",
  },
  statusText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  emptyState: {
    alignItems: "center",
    padding: 40,
    marginHorizontal: 20,
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
  },
  emptyText: {
    color: "#ffffffff",
    fontSize: 16,
    marginTop: 10,
    fontWeight: "600",
  },
  emptySubtext: {
    color: "#7f8c8d",
    fontSize: 14,
    marginTop: 5,
  },
  loadingText: {
    color: "#7f8c8d",
    marginTop: 10,
    textAlign: "center",
  },
});