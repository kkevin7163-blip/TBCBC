import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import CustomerDashboard from '@/components/dashboards/CustomerDashboard';
import AdminDashboard from '@/components/dashboards/AdminDashboard';
import ManagerDashboard from '@/components/dashboards/ManagerDashboard';
import FinanceDashboard from '@/components/dashboards/FinanceDashboard';
import SupplierDashboard from '@/components/dashboards/SupplierDashboard';
import InventoryDashboard from '@/components/dashboards/InventoryDashboard';
import DriverDashboard from '@/components/dashboards/DriverDashboard';
import LibrarianDashboard from '@/components/dashboards/LibrarianDashboard';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const renderDashboard = () => {
    switch (user?.role) {
      case 'admin':
        return <AdminDashboard />;
      case 'librarian':
        return <LibrarianDashboard />;
      case 'manager':
        return <ManagerDashboard />;
      case 'finance':
        return <FinanceDashboard />;
      case 'supplier':
        return <SupplierDashboard />;
      case 'inventory':
        return <InventoryDashboard />;
      case 'driver':
        return <DriverDashboard />;
      case 'customer':
      default:
        return <CustomerDashboard />;
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}> 
      <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
        {renderDashboard()}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});









































