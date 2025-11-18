import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ToastAndroid, ActivityIndicator
} from "react-native";
import { useNavigation } from "@react-navigation/native";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("student");
  const [loading, setLoading] = useState(false);

  const navigation = useNavigation();

  const validateEmail = (email) => /\S+@\S+\.\S+/.test(email);

  const showToast = (message) => {
    if (Platform.OS === "android") {
      ToastAndroid.show(message, ToastAndroid.SHORT);
    } else {
      console.log(message);
    }
  };

  const onPressRegister = async () => {
    if (!name || !email || !password || !confirmPassword) {
      showToast("All fields are required");
      return;
    }
    if (!validateEmail(email)) {
      showToast("Please enter a valid email address");
      return;
    }
    if (password.length < 6) {
      showToast("Password must be at least 6 characters");
      return;
    }
    if (password !== confirmPassword) {
      showToast("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      console.log("Attempting to register with:", { name, email, role });
      
      const response = await fetch("http://10.54.124.201:5000/api/auth/register", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({ name, email, password, role }),
      });

      console.log("Response status:", response.status);
      
      const data = await response.json();
      console.log("Response data:", data);

      if (response.ok) {
        showToast(data.message || "Registration successful");
        navigation.replace("Login");
      } else {
        showToast(data.message || `Registration failed: ${response.status}`);
      }
    } catch (error) {
      console.error("Registration error:", error);
      
      if (error.message.includes("Network request failed")) {
        showToast("Cannot connect to server. Check if it's running.");
      } else if (error.message.includes("Failed to fetch")) {
        showToast("Connection refused. Check server IP and port.");
      } else {
        showToast("Something went wrong! Check console for details.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.select({ ios: "padding", android: undefined })}
    >
      <Text style={styles.title}>Create Account</Text>

      <TextInput 
        style={styles.input} 
        placeholder="Full Name" 
        placeholderTextColor="#888"
        value={name} 
        onChangeText={setName} 
      />
      <TextInput 
        style={styles.input} 
        placeholder="Email" 
        placeholderTextColor="#888"
        keyboardType="email-address" 
        autoCapitalize="none" 
        value={email} 
        onChangeText={setEmail} 
      />
      <TextInput 
        style={styles.input} 
        placeholder="Password" 
        placeholderTextColor="#888"
        secureTextEntry 
        value={password} 
        onChangeText={setPassword} 
      />
      <TextInput 
        style={styles.input} 
        placeholder="Confirm Password" 
        placeholderTextColor="#888"
        secureTextEntry 
        value={confirmPassword} 
        onChangeText={setConfirmPassword} 
      />

      <View style={styles.roleContainer}>
        <TouchableOpacity
          style={[styles.roleButton, role === "student" && styles.activeRole]}
          onPress={() => setRole("student")}
        >
          <Text style={role === "student" ? styles.activeRoleText : styles.roleText}>Student</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.roleButton, role === "teacher" && styles.activeRole]}
          onPress={() => setRole("teacher")}
        >
          <Text style={role === "teacher" ? styles.activeRoleText : styles.roleText}>Teacher</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity 
        style={styles.registerButton} 
        onPress={onPressRegister}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.registerButtonText}>Register</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.replace("Login")}>
        <Text style={styles.switchText}>Already have an account? Log In</Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000", justifyContent: "center", paddingHorizontal: 32 },
  title: { fontSize: 32, fontWeight: "700", color: "#ffffffff", marginBottom: 30, alignSelf: "center" },
  input: {
    height: 50, borderWidth: 0, borderColor: "#ddd", borderRadius: 12,
    paddingHorizontal: 16, marginBottom: 16, backgroundColor: "#161616ff", color: "#ffffffff", fontSize: 16,
  },
  roleContainer: { flexDirection: "row", justifyContent: "space-around", marginBottom: 20 },
  roleButton: {
    flex: 1, marginHorizontal: 8, height: 45, borderRadius: 10,
    borderWidth: 1, borderColor: "#1db954", justifyContent: "center", alignItems: "center",
  },
  roleText: { color: "#1db954", fontSize: 16 },
  activeRole: { backgroundColor: "#1db954" },
  activeRoleText: { color: "#fff", fontWeight: "600" },
  registerButton: {
    height: 50, backgroundColor: "#1db954", borderRadius: 10,
    justifyContent: "center", alignItems: "center", elevation: 3,
  },
  registerButtonText: { color: "#fff", fontSize: 18, fontWeight: "600" },
  switchText: { marginTop: 20, color: "#1db954", fontSize: 14, textAlign: "center" },
});