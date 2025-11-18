import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ToastAndroid, ActivityIndicator
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import axios from "axios";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigation = useNavigation();

  const showToast = (msg) => {
    if (Platform.OS === "android") {
      ToastAndroid.show(msg, ToastAndroid.SHORT);
    } else {
      console.log(msg);
    }
  };

  const validateEmail = (email) => /\S+@\S+\.\S+/.test(email);

  const handleLogin = async () => {
    if (!email || !password) {
      showToast("Please enter both email and password.");
      return;
    }
    if (!validateEmail(email)) {
      showToast("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post("http://10.54.124.201:5000/api/auth/login", {
        email,
        password,
      });
      const { role } = response.data;

      if (!role) {
        showToast("Login failed: No role assigned.");
        setLoading(false);
        return;
      }
      showToast("Login successful ✅");

      if (role.toLowerCase() === "student") {
        navigation.reset({
          index: 0,
          routes: [{ name: "HomeStudent", params: { email } }],
        });
      } else if (role.toLowerCase() === "teacher") {
        navigation.reset({
          index: 0,
          routes: [{ name: "HomeTeacher", params: { email } }],
        });
      } else {
        showToast("Unknown user role.");
      }
    } catch (err) {
      showToast(err.response?.data?.message || "Login failed. Check credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.select({ ios: "padding", android: undefined })}
    >
      <Text style={styles.title}>Welcome Back</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        placeholderTextColor="#888"
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholderTextColor="#888"
      />

      <TouchableOpacity style={styles.loginButton} onPress={handleLogin} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.loginButtonText}>Log In</Text>}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.replace("Register")}>
        <Text style={styles.switchText}>Don’t have an account? Register</Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000", justifyContent: "center", paddingHorizontal: 32 },
  title: { fontSize: 34, fontWeight: "700", color: "white", marginBottom: 40, alignSelf: "center" },
  input: {
    height: 50, borderWidth: 0, borderColor: "#1db954", borderRadius: 10,
    paddingHorizontal: 16, marginBottom: 18, backgroundColor: "#121212ff", color: "#ffffffff", fontSize: 16,
  },
  loginButton: {
    height: 50, backgroundColor: "#1db954", borderRadius: 10,
    justifyContent: "center", alignItems: "center", elevation: 3, marginTop: 10,
  },
  loginButtonText: { color: "#fff", fontSize: 18, fontWeight: "600" },
  switchText: { marginTop: 20, color: "#1db954", fontSize: 14, textAlign: "center" },
});
