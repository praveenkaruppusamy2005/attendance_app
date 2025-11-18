import React, { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, ActivityIndicator, ToastAndroid,
  Platform, TouchableOpacity, Image, Alert, ScrollView,
  SectionList, RefreshControl, Dimensions
} from "react-native";
import DeviceInfo from "react-native-device-info";
import { useRoute, useNavigation } from "@react-navigation/native";
import axios from "axios";
import { format, parseISO, isToday, isThisWeek, isThisMonth } from "date-fns";
import { LineChart, BarChart, PieChart } from "react-native-chart-kit";

export default function StudentDashboard() {
  const [uniqueId, setUniqueId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isBound, setIsBound] = useState(false);
  const [attendanceData, setAttendanceData] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    present: 0,
    percentage: 0,
    weekly: { present: 0, total: 0 },
    monthly: { present: 0, total: 0 }
  });
  const [classes, setClasses] = useState([]);
  const [chartData, setChartData] = useState({
    weeklyData: [],
    monthlyData: [],
    subjectData: []
  });
  const navigation = useNavigation();
  const route = useRoute();
  const { email } = route.params || {};
  const screenWidth = Dimensions.get("window").width;

  const showToast = (msg) => {
    if (Platform.OS === "android") {
      ToastAndroid.show(msg, ToastAndroid.SHORT);
    } else { console.log(msg); }
  };

  const fetchStudentData = async () => {
    try {
      // Get student info
      const studentRes = await axios.post("http://10.54.124.201:5000/api/auth/get-user", { email });
      const studentId = studentRes.data.user._id;
      
      // Get attendance history
      const attendanceRes = await axios.get(`http://10.54.124.201:5000/api/attendance/history/student/${studentId}`);
      
      // Get classes
      const classesRes = await axios.get(`http://10.54.124.201:5000/api/class/student/${studentId}`);
      
      // Process attendance data
      const attendanceHistory = attendanceRes.data.history || [];
      const classList = classesRes.data.classes || [];
      
      // Calculate stats
      const total = attendanceHistory.length;
      const present = attendanceHistory.filter(a => a.status === "present").length;
      const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
      
      // Calculate weekly and monthly stats
      const weeklyData = calculatePeriodStats(attendanceHistory, isThisWeek);
      const monthlyData = calculatePeriodStats(attendanceHistory, isThisMonth);
      
      // Prepare chart data
      const weeklyChartData = prepareWeeklyChartData(attendanceHistory);
      const monthlyChartData = prepareMonthlyChartData(attendanceHistory);
      const subjectChartData = prepareSubjectChartData(attendanceHistory, classList);
      
      // Group attendance by date
      const groupedData = groupAttendanceByDate(attendanceHistory);
      
      setAttendanceData(groupedData);
      setStats({ 
        total, 
        present, 
        percentage,
        weekly: weeklyData,
        monthly: monthlyData
      });
      setClasses(classList);
      setChartData({
        weeklyData: weeklyChartData,
        monthlyData: monthlyChartData,
        subjectData: subjectChartData
      });
    } catch (err) {
      showToast("Error fetching data: " + (err.response?.data?.message || err.message));
    }
  };

  const calculatePeriodStats = (attendanceList, periodFunction) => {
    const periodAttendance = attendanceList.filter(a => 
      periodFunction(parseISO(a.date))
    );
    
    const total = periodAttendance.length;
    const present = periodAttendance.filter(a => a.status === "present").length;
    
    return { total, present };
  };

  const prepareWeeklyChartData = (attendanceList) => {
    // Get last 7 days
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      days.push(format(date, "EEE"));
    }
    
    // Count attendance for each day
    const data = days.map(day => {
      const dayAttendance = attendanceList.filter(a => {
        const attendanceDate = parseISO(a.date);
        return format(attendanceDate, "EEE") === day && 
               isThisWeek(attendanceDate);
      });
      
      return dayAttendance.filter(a => a.status === "present").length;
    });
    
    return {
      labels: days,
      datasets: [
        {
          data,
          color: (opacity = 1) => `rgba(29, 185, 84, ${opacity})`,
          strokeWidth: 2
        }
      ]
    };
  };

  const prepareMonthlyChartData = (attendanceList) => {
    // Get last 6 months
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      months.push(format(date, "MMM"));
    }
    
    // Count attendance for each month
    const data = months.map(month => {
      const monthAttendance = attendanceList.filter(a => {
        const attendanceDate = parseISO(a.date);
        return format(attendanceDate, "MMM") === month && 
               attendanceDate.getFullYear() === new Date().getFullYear();
      });
      
      return monthAttendance.filter(a => a.status === "present").length;
    });
    
    return {
      labels: months,
      datasets: [
        {
          data,
          color: (opacity = 1) => `rgba(75, 192, 192, ${opacity})`,
          strokeWidth: 2
        }
      ]
    };
  };

  const prepareSubjectChartData = (attendanceList, classList) => {
    // Count attendance by subject
    const subjectData = [];
    
    classList.forEach(cls => {
      const classAttendance = attendanceList.filter(a => 
        a.class && a.class._id === cls._id
      );
      
      if (classAttendance.length > 0) {
        const present = classAttendance.filter(a => a.status === "present").length;
        const percentage = (present / classAttendance.length) * 100;
        
        subjectData.push({
          name: cls.subject,
          attendance: percentage,
          count: present,
          total: classAttendance.length,
          color: getRandomColor()
        });
      }
    });
    
    return subjectData;
  };

  const getRandomColor = () => {
    const colors = [
      "#FF6384", "#36A2EB", "#FFCE56", "#4BC0C0", "#9966FF", 
      "#FF9F40", "#FF6384", "#C9CBCF", "#4BC0C0", "#36A2EB"
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  const groupAttendanceByDate = (attendanceList) => {
    const grouped = {};
    
    attendanceList.forEach(item => {
      const date = format(parseISO(item.date), "yyyy-MM-dd");
      if (!grouped[date]) {
        grouped[date] = {
          title: format(parseISO(item.date), "EEEE, MMMM d, yyyy"),
          data: []
        };
      }
      grouped[date].data.push(item);
    });
    
    return Object.values(grouped).reverse(); // Most recent first
  };

  useEffect(() => {
    const initializeDashboard = async () => {
      try {
        const id = await DeviceInfo.getUniqueId();
        setUniqueId(id);
        
        // Check device binding
        const res = await axios.post("http://10.54.124.201:5000/api/auth/bind-uniqueid", {
          email,
          uniqueId: id,
        });
        
        const msg = (res.data?.message || "").toLowerCase();
        if (res.data.success || msg.includes("already bound") || msg.includes("success")) {
          setIsBound(true);
          // Fetch student data if device is bound
          await fetchStudentData();
        } else {
          setIsBound(false);
        }
        
        showToast(res.data.message || "Response received");
      } catch (err) {
        setIsBound(false);
        showToast(err.response?.data?.message || "Error binding unique ID");
      } finally {
        setLoading(false);
      }
    };
    
    initializeDashboard();
  }, [email]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchStudentData();
    setRefreshing(false);
  };

  const handleQRNavigation = () => {
    if (isBound) {
      navigation.navigate("QRScannerScreen", { email });
    } else {
      Alert.alert("Access Denied", "Your device is not registered or unique ID mismatch.");
    }
  };

  const renderAttendanceItem = ({ item }) => (
    <View style={styles.attendanceItem}>
      <View style={styles.classInfo}>
        <Text style={styles.className}>{item.class?.name || "Unknown Class"}</Text>
        <Text style={styles.classTime}>{format(parseISO(item.date), "h:mm a")}</Text>
      </View>
      <View style={[styles.statusBadge, 
        { backgroundColor: item.status === "present" ? "#4CAF50" : "#F44336" }]}>
        <Text style={styles.statusText}>
          {item.status === "present" ? "Present" : "Absent"}
        </Text>
      </View>
    </View>
  );

  const renderSectionHeader = ({ section: { title } }) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#6200EE" />
        <Text style={{ marginTop: 10, color: "#fff" }}>Loading your dashboard...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView 
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header Section */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.greeting}>Hello Student!</Text>
              <Text style={styles.subtitle}>{email}</Text>
            </View>
            <View style={styles.deviceStatus}>
              <View style={[styles.statusIndicator, {backgroundColor: isBound ? "#4CAF50" : "#F44336"}]} />
              <Text style={styles.statusText}>
                {isBound ? "Device Registered" : "Device Not Registered"}
              </Text>
            </View>
          </View>
          
          {!isBound && (
            <View style={styles.warningBanner}>
              <Text style={styles.warningText}>
                Device not registered. Please contact administrator.
              </Text>
            </View>
          )}
        </View>

        {/* Stats Section */}
        <View style={styles.statsContainer}>
          <Text style={styles.sectionHeaderText}>Attendance Overview</Text>
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{stats.total}</Text>
              <Text style={styles.statLabel}>Total Classes</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{stats.present}</Text>
              <Text style={styles.statLabel}>Present</Text>
            </View>
            <View style={[styles.statCard, styles.highlightCard]}>
              <Text style={[styles.statNumber, styles.highlightNumber]}>{stats.percentage}%</Text>
              <Text style={styles.statLabel}>Overall</Text>
            </View>
          </View>
          
          <View style={styles.periodStats}>
            <View style={styles.periodStat}>
              <Text style={styles.periodLabel}>This Week</Text>
              <Text style={styles.periodValue}>
                {stats.weekly.present}/{stats.weekly.total}
              </Text>
            </View>
            <View style={styles.periodStat}>
              <Text style={styles.periodLabel}>This Month</Text>
              <Text style={styles.periodValue}>
                {stats.monthly.present}/{stats.monthly.total}
              </Text>
            </View>
          </View>
        </View>

        {/* Charts Section */}
        <View style={styles.chartsContainer}>
          <Text style={styles.sectionHeaderText}>Performance Analytics</Text>
          
          {/* Weekly Attendance Chart */}
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Weekly Attendance Trend</Text>
            {chartData.weeklyData.labels && chartData.weeklyData.labels.length > 0 ? (
              <LineChart
                data={chartData.weeklyData}
                width={screenWidth - 40}
                height={220}
                chartConfig={chartConfig}
                bezier
                style={styles.chart}
              />
            ) : (
              <View style={styles.noDataContainer}>
                <Text style={styles.noDataText}>No attendance data for this week</Text>
              </View>
            )}
          </View>
          
          {/* Subject-wise Attendance */}
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Subject-wise Attendance</Text>
            {chartData.subjectData.length > 0 ? (
              <BarChart
                data={{
                  labels: chartData.subjectData.map(item => item.name.substring(0, 6)),
                  datasets: [{
                    data: chartData.subjectData.map(item => item.attendance)
                  }]
                }}
                width={screenWidth - 40}
                height={220}
                chartConfig={chartConfig}
                style={styles.chart}
                showValuesOnTopOfBars
              />
            ) : (
              <View style={styles.noDataContainer}>
                <Text style={styles.noDataText}>No subject data available</Text>
              </View>
            )}
          </View>
        </View>

        {/* Classes Section */}
        <View style={styles.classesContainer}>
          <Text style={styles.sectionHeaderText}>Your Classes</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.classesScroll}>
            {classes.map((classItem, index) => (
              <View key={index} style={styles.classCard}>
                <Text style={styles.classCardTitle}>{classItem.name}</Text>
                <Text style={styles.classCardText}>{classItem.subject}</Text>
                <Text style={styles.classCardText}>{classItem.department} - Year {classItem.year}</Text>
                <Text style={styles.classCardText}>Section: {classItem.section}</Text>
              </View>
            ))}
          </ScrollView>
        </View>

        {/* Attendance History */}
        <View style={styles.historyContainer}>
          <Text style={styles.sectionHeaderText}>Recent Attendance</Text>
          {attendanceData.length > 0 ? (
            <SectionList
              sections={attendanceData.slice(0, 3)} // Show only recent 3 days
              keyExtractor={(item, index) => item._id + index}
              renderItem={renderAttendanceItem}
              renderSectionHeader={renderSectionHeader}
              style={styles.sectionList}
            />
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>No attendance records found</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Floating QR Button */}
      <TouchableOpacity
        style={[styles.qrButton, !isBound && styles.qrButtonDisabled]}
        onPress={handleQRNavigation}
        disabled={!isBound}
      >
        <Image
          source={require("../assets/icons8-qr-code-64.png")}
          style={{ width: 30, height: 30, tintColor: "#fff" }}
        />
      </TouchableOpacity>
    </View>
  );
}

const chartConfig = {
  backgroundColor: "#1a1a1a",
  backgroundGradientFrom: "#1a1a1a",
  backgroundGradientTo: "#1a1a1a",
  decimalPlaces: 0,
  color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
  labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
  style: {
    borderRadius: 16,
  },
  propsForDots: {
    r: "6",
    strokeWidth: "2",
    stroke: "#1db954",
  },
  propsForLabels: {
    fontSize: 10,
  },
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: "#000",
    paddingTop: 20,
  },
  centered: { 
    flex: 1, 
    justifyContent: "center", 
    alignItems: "center",
    backgroundColor: "#000",
  },
  header: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  greeting: { 
    fontSize: 24, 
    fontWeight: "bold", 
    marginBottom: 5, 
    color: "#fff" 
  },
  subtitle: { 
    fontSize: 14, 
    color: "#ccc" 
  },
  deviceStatus: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 5,
  },
  warningBanner: {
    backgroundColor: "#FF9800",
    padding: 10,
    borderRadius: 8,
  },
  warningText: {
    color: "#000",
    fontWeight: "500",
  },
  statsContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sectionHeaderText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 15,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  statCard: {
    backgroundColor: "#1a1a1a",
    borderRadius: 16,
    padding: 15,
    alignItems: "center",
    width: "30%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 2,
    elevation: 5,
  },
  highlightCard: {
    backgroundColor: "#1db954",
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1db954",
    marginBottom: 5,
  },
  highlightNumber: {
    color: "#fff",
  },
  statLabel: {
    color: "#ccc",
    fontSize: 12,
  },
  periodStats: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#1a1a1a",
    borderRadius: 16,
    padding: 15,
  },
  periodStat: {
    alignItems: "center",
  },
  periodLabel: {
    color: "#ccc",
    fontSize: 12,
    marginBottom: 5,
  },
  periodValue: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  chartsContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  chartCard: {
    backgroundColor: "#1a1a1a",
    borderRadius: 16,
    padding: 15,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 2,
    elevation: 5,
  },
  chartTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 10,
  },
  chart: {
    borderRadius: 16,
    marginVertical: 8,
  },
  noDataContainer: {
    height: 220,
    justifyContent: "center",
    alignItems: "center",
  },
  noDataText: {
    color: "#666",
  },
  classesContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  classesScroll: {
    marginHorizontal: -5,
  },
  classCard: {
    backgroundColor: "#1a1a1a",
    borderRadius: 16,
    padding: 15,
    marginRight: 10,
    width: 200,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 2,
    elevation: 5,
  },
  classCardTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1db954",
    marginBottom: 5,
  },
  classCardText: {
    color: "#ccc",
    fontSize: 12,
    marginBottom: 2,
  },
  historyContainer: {
    paddingHorizontal: 20,
    marginBottom: 30,
    minHeight: 300,
  },
  sectionList: {
    marginHorizontal: -5,
  },
  sectionHeader: {
    backgroundColor: "#1a1a1a",
    padding: 10,
    borderRadius: 8,
    marginVertical: 5,
  },
  sectionTitle: {
    color: "#1db954",
    fontWeight: "bold",
  },
  attendanceItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#1a1a1a",
    padding: 15,
    borderRadius: 8,
    marginVertical: 5,
  },
  classInfo: {
    flex: 1,
  },
  className: {
    color: "#fff",
    fontWeight: "600",
    marginBottom: 5,
  },
  classTime: {
    color: "#ccc",
    fontSize: 12,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  statusText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 12,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  emptyStateText: {
    color: "#666",
    fontSize: 16,
  },
  qrButton: {
    position: "absolute",
    right: 20,
    bottom: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1db954",
    borderRadius: 30,
    height: 60,
    width: 60,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 2,
    elevation: 5,
  },
  qrButtonDisabled: {
    backgroundColor: "#666",
  }
});