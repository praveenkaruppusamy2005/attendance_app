import React, { useState, useEffect } from "react";
import { 
  View, Text, StyleSheet, TextInput, TouchableOpacity, 
  FlatList, ActivityIndicator, ScrollView, RefreshControl,
  Dimensions, Alert
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import axios from "axios";
import Icon from 'react-native-vector-icons/MaterialIcons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const { width } = Dimensions.get('window');

export default function HomeTeacher({ route }) {
  const navigation = useNavigation();
  const [searchText, setSearchText] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [classes, setClasses] = useState([]);
  const [filteredClasses, setFilteredClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    presentToday: 0,
    absentToday: 0,
    totalClasses: 0,
    overallAttendance: 0
  });
  const { email } = route.params || {};
  const [teacherName, setTeacherName] = useState("");

  // Mock data for fallback
  const mockClasses = [
    { _id: "1", name: "Class 10A", subject: "Mathematics", department: "Science", studentCount: 24 },
    { _id: "2", name: "Class 10B", subject: "Science", department: "Science", studentCount: 28 },
    { _id: "3", name: "Class 11A", subject: "Physics", department: "Science", studentCount: 22 },
  ];

  // Extract teacher name from email
  useEffect(() => {
    if (email) {
      const nameFromEmail = email.split('@')[0];
      const formattedName = nameFromEmail.split('.')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
      setTeacherName(formattedName);
    }
  }, [email]);

  // Fetch teacher's classes and stats
  const fetchTeacherData = async () => {
    try {
      setLoading(true);
      
      // Try to fetch teacher's data from backend
      try {
        const teacherResponse = await axios.post("http://10.54.124.201:5000/api/auth/get-user", { email });
        
        if (teacherResponse.data.success) {
          const teacherId = teacherResponse.data.user._id;
          
          // Fetch classes taught by this teacher
          const classesResponse = await axios.get(`http://10.54.124.201:5000/api/class/teacher/${teacherId}`);
          
          if (classesResponse.data.success) {
            const classesWithCount = classesResponse.data.classes.map(cls => ({
              ...cls,
              studentCount: cls.students?.length || 0
            }));
            
            setClasses(classesWithCount);
            setFilteredClasses(classesWithCount);
            
            // Calculate stats
            calculateStats(classesWithCount);
            return;
          }
        }
      } catch (error) {
        console.log("Using mock data due to API error:", error.message);
      }
      
      // Fallback to mock data if API fails
      setClasses(mockClasses);
      setFilteredClasses(mockClasses);
      calculateStats(mockClasses);
      
    } catch (error) {
      console.error("Error fetching teacher data:", error);
      // Final fallback
      setClasses(mockClasses);
      setFilteredClasses(mockClasses);
      calculateStats(mockClasses);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const calculateStats = (classList) => {
    const presentToday = classList.reduce((sum, cls) => sum + Math.floor((cls.studentCount || 0) * 0.85), 0);
    const absentToday = classList.reduce((sum, cls) => sum + Math.floor((cls.studentCount || 0) * 0.15), 0);
    const total = presentToday + absentToday;
    
    setStats({
      presentToday,
      absentToday,
      totalClasses: classList.length,
      overallAttendance: total > 0 ? Math.floor((presentToday / total) * 100) : 0
    });
  };

  useEffect(() => {
    fetchTeacherData();
  }, []);

  useEffect(() => {
    if (searchText.length > 0) {
      const filtered = classes.filter((c) =>
        c.name.toLowerCase().includes(searchText.toLowerCase()) ||
        c.subject.toLowerCase().includes(searchText.toLowerCase())
      );
      setFilteredClasses(filtered);
      setShowDropdown(true);
    } else {
      setFilteredClasses(classes);
      setShowDropdown(false);
    }
  }, [searchText, classes]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchTeacherData();
  };

  const renderDropdownItem = ({ item }) => (
    <TouchableOpacity
      style={styles.dropdownItem}
      onPress={() => {
        setSearchText("");
        setShowDropdown(false);
        navigation.navigate("ClassScreen", { 
          classInfo: item,
          email: email
        });
      }}
    >
      <View style={styles.classInfo}>
        <Text style={styles.dropdownText}>{item.name}</Text>
        <Text style={styles.dropdownSubtext}>{item.subject} • {item.department}</Text>
      </View>
      <Icon name="chevron-right" size={20} color="#7f8c8d" />
    </TouchableOpacity>
  );

  const renderClassCard = ({ item }) => (
    <TouchableOpacity
      style={styles.classCard}
      onPress={() => navigation.navigate("ClassScreen", { 
        classInfo: item,
        email: email
      })}
    >
      <View style={styles.cardHeader}>
        <View style={styles.classIconContainer}>
          <MaterialCommunityIcons name="book-education" size={24} color="#1db954" />
        </View>
        <View style={styles.classInfoContainer}>
          <Text style={styles.cardTitle}>{item.name}</Text>
          <Text style={styles.cardSubject}>{item.subject}</Text>
          <Text style={styles.cardDepartment}>{item.department}</Text>
        </View>
        <View style={styles.studentCount}>
          <Icon name="people" size={16} color="#fff" />
          <Text style={styles.countText}>{item.studentCount || 0}</Text>
        </View>
      </View>
      
      <View style={styles.cardFooter}>
        <View style={styles.attendanceRate}>
          <Icon name="trending-up" size={16} color="#1db954" />
          <Text style={styles.rateText}>85%</Text>
        </View>
        <Icon name="arrow-forward" size={20} color="#1db954" />
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#1db954" />
        <Text style={styles.loadingText}>Loading your classes...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView 
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#1db954" />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Teacher Dashboard</Text>
            <Text style={styles.welcome}>Welcome, {teacherName || email}</Text>
          </View>
          <TouchableOpacity style={styles.profileButton}>
            <Icon name="person" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={styles.searchSection}>
          <Text style={styles.sectionTitle}>Search Class</Text>
          <View style={styles.searchContainer}>
            <Icon name="search" size={20} color="#7f8c8d" style={styles.searchIcon} />
            <TextInput
              style={styles.searchBox}
              placeholder="Search by class or subject..."
              value={searchText}
              onChangeText={setSearchText}
              placeholderTextColor={"#7f8c8d"}
            />
          </View>

          {showDropdown && (
            <View style={styles.dropdown}>
              {filteredClasses.length > 0 ? (
                <FlatList
                  data={filteredClasses}
                  keyExtractor={(item) => item._id}
                  renderItem={renderDropdownItem}
                  keyboardShouldPersistTaps="always"
                />
              ) : (
                <Text style={styles.noItemText}>No class found</Text>
              )}
            </View>
          )}
        </View>

        <View style={styles.classesSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Your Classes ({classes.length})</Text>
            <TouchableOpacity>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>
          
          {classes.length > 0 ? (
            <FlatList
              data={classes}
              keyExtractor={(item) => item._id}
              renderItem={renderClassCard}
              scrollEnabled={false}
            />
          ) : (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="book-remove" size={50} color="#7f8c8d" />
              <Text style={styles.emptyText}>No classes assigned</Text>
              <Text style={styles.emptySubtext}>Contact administrator to get classes assigned</Text>
            </View>
          )}
        </View>

        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>Quick Stats</Text>
          <View style={styles.statsGrid}>
            <View style={[styles.statCard, styles.presentCard]}>
              <View style={styles.statIconContainer}>
                <MaterialCommunityIcons name="check-circle" size={24} color="#1db954" />
              </View>
              <Text style={styles.statNumber}>{stats.presentToday}</Text>
              <Text style={styles.statLabel}>Present Today</Text>
            </View>
            
            <View style={[styles.statCard, styles.absentCard]}>
              <View style={styles.statIconContainer}>
                <MaterialCommunityIcons name="close-circle" size={24} color="#e74c3c" />
              </View>
              <Text style={styles.statNumber}>{stats.absentToday}</Text>
              <Text style={styles.statLabel}>Absent Today</Text>
            </View>
            
            <View style={[styles.statCard, styles.classesCard]}>
              <View style={styles.statIconContainer}>
                <MaterialCommunityIcons name="google-classroom" size={24} color="#3498db" />
              </View>
              <Text style={styles.statNumber}>{stats.totalClasses}</Text>
              <Text style={styles.statLabel}>Total Classes</Text>
            </View>
            
            <View style={[styles.statCard, styles.overallCard]}>
              <View style={styles.statIconContainer}>
                <MaterialCommunityIcons name="chart-arc" size={24} color="#f39c12" />
              </View>
              <Text style={styles.statNumber}>{stats.overallAttendance}%</Text>
              <Text style={styles.statLabel}>Overall Attendance</Text>
            </View>
          </View>
        </View>
        
        <View style={styles.quickActions}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity style={styles.actionButton}>
              <View style={[styles.actionIcon, { backgroundColor: '#1db95420' }]}>
                <MaterialCommunityIcons name="qrcode-scan" size={24} color="#1db954" />
              </View>
              <Text style={styles.actionText}>Scan QR</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionButton}>
              <View style={[styles.actionIcon, { backgroundColor: '#3498db20' }]}>
                <MaterialCommunityIcons name="calendar-clock" size={24} color="#3498db" />
              </View>
              <Text style={styles.actionText}>Schedule</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionButton}>
              <View style={[styles.actionIcon, { backgroundColor: '#9b59b620' }]}>
                <MaterialCommunityIcons name="chart-box" size={24} color="#9b59b6" />
              </View>
              <Text style={styles.actionText}>Reports</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionButton}>
              <View style={[styles.actionIcon, { backgroundColor: '#e67e2220' }]}>
                <MaterialCommunityIcons name="cog" size={24} color="#e67e22" />
              </View>
              <Text style={styles.actionText}>Settings</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: "#000000" 
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#000000",
  },
  loadingText: {
    color: "#7f8c8d",
    marginTop: 10,
    fontSize: 14,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    paddingTop: 50,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#ffffff",
  },
  welcome: {
    fontSize: 14,
    color: "#7f8c8d",
    marginTop: 4,
  },
  profileButton: {
    backgroundColor: "#1db954",
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
  },
  searchSection: {
    paddingHorizontal: 20,
    marginTop: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 8,
  },
  seeAllText: {
    color: "#1db954",
    fontSize: 14,
    fontWeight: "600",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1c1c1c",
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchBox: {
    flex: 1,
    color: "#ffffff",
    fontSize: 16,
  },
  dropdown: {
    backgroundColor: "#1c1c1c",
    marginTop: 6,
    borderRadius: 12,
    paddingVertical: 6,
    elevation: 5,
    maxHeight: 200,
  },
  dropdownItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: "#2c2c2c",
  },
  classInfo: {
    flexDirection: "column",
    flex: 1,
  },
  dropdownText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
  dropdownSubtext: {
    fontSize: 13,
    color: "#7f8c8d",
    marginTop: 2,
  },
  noItemText: {
    color: "#7f8c8d",
    fontSize: 14,
    textAlign: "center",
    paddingVertical: 12,
  },
  classesSection: {
    paddingHorizontal: 20,
    marginTop: 25,
  },
  classCard: {
    backgroundColor: "#1c1c1c",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  classIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#1db95420",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  classInfoContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 2,
  },
  cardSubject: {
    color: "#1db954",
    fontSize: 14,
    fontWeight: "500",
  },
  cardDepartment: {
    color: "#7f8c8d",
    fontSize: 12,
    marginTop: 2,
  },
  studentCount: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1db954",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  countText: {
    color: "#fff",
    marginLeft: 4,
    fontSize: 12,
    fontWeight: "600",
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#2c2c2c",
    paddingTop: 12,
  },
  attendanceRate: {
    flexDirection: "row",
    alignItems: "center",
  },
  rateText: {
    color: "#1db954",
    marginLeft: 5,
    fontSize: 13,
    fontWeight: "NaN",
  },
  emptyState: {
    alignItems: "center",
    marginTop: 40,
    paddingVertical: 30,
  },
  emptyText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
    marginTop: 12,
  },
  emptySubtext: {
    color: "#7f8c8d",
    fontSize: 13,
    marginTop: 4,
    textAlign: "center",
    paddingHorizontal: 30,
  },
  statsSection: {
    paddingHorizontal: 20,
    marginTop: 25,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  statCard: {
    width: (width - 50) / 2,
    backgroundColor: "#1c1c1c",
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    alignItems: "center",
    elevation: 3,
  },
  presentCard: {
    borderLeftWidth: 4,
    borderLeftColor: "#1db954",
  },
  absentCard: {
    borderLeftWidth: 4,
    borderLeftColor: "#e74c3c",
  },
  classesCard: {
    borderLeftWidth: 4,
    borderLeftColor: "#3498db",
  },
  overallCard: {
    borderLeftWidth: 4,
    borderLeftColor: "#f39c12",
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#ffffff10",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  statNumber: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "700",
    marginTop: 4,
  },
  statLabel: {
    color: "#7f8c8d",
    fontSize: 12,
    marginTop: 4,
    textAlign: "center",
  },
  quickActions: {
    paddingHorizontal: 20,
    marginTop: 25,
    marginBottom: 40,
  },
  actionsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  actionButton: {
    alignItems: "center",
    width: (width - 60) / 4,
  },
  actionIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  actionText: {
    color: "#ffffff",
    fontSize: 12,
    textAlign: "center",
  },
});