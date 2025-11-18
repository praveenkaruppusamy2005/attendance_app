import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Login from './components/Login';
import Register from './components/Register';
import HomeTeacher from './components/HomeTeacher';
import HomeStudent from './components/HomeStudent';
import ClassScreen from './components/Class';
import QRScannerScreen from './components/QRScannerScreen';
import AttendanceHistory from './components/AttendanceHistory';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Login">
        <Stack.Screen name="Login" component={Login} options={{ headerShown: false }} />
        <Stack.Screen name="Register" component={Register} options={{ headerShown: false }} />
        <Stack.Screen 
          name="HomeTeacher" 
          component={HomeTeacher} 
          options={{ headerShown: false }} 
        />
        <Stack.Screen 
          name="HomeStudent" 
          component={HomeStudent} 
          options={{headerShown: false}} 
        />
        <Stack.Screen 
          name="ClassScreen" 
          component={ClassScreen} 
          options={{ 
            title: 'Class Details',
            headerStyle: {
              backgroundColor: '#000',
            },
            headerTintColor: '#fff',    
            headerTitleStyle: {
              fontWeight: 'bold',
            },
          }} 
        />
        <Stack.Screen 
          name="QRScannerScreen" 
          component={QRScannerScreen} 
          options={{ headerShown: false }} 
        />
        <Stack.Screen 
          name="AttendanceHistory" 
          component={AttendanceHistory} 
          options={{ 
            title: 'Attendance History',
            headerStyle: {
              backgroundColor: '#000',
            },
            headerTintColor: '#fff',    
            headerTitleStyle: {
              fontWeight: 'bold',
            },
          }} 
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}