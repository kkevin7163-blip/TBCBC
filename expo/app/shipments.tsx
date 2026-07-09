import React from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft, Truck, Package, MapPin, Clock, CheckCircle,
  Navigation, Box,
} from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { Shipment, ShipmentStatus } from '@/types';
import { hasPermission } from '@/config/roles';

const statusConfig: Record<ShipmentStatus, { color: string; label: string; icon: React.ReactNode }> = {
  'processing': { color: '#E67E22', label: 'Processing', icon: <Clock size={14} color="#E67E22" /> },
  'packed': { color: '#3B82F6', label: 'Packed', icon: <Box size={14} color="#3B82F6" /> },
  'in-transit': { color: '#2980B9', label: 'In Transit', icon: <Truck size={14} color="#2980B9" /> },
  'out-for-delivery': { color: '#8E44AD', label: 'Out for Delivery', icon: <Navigation size={14} color="#8E44AD" /> },
  'delivered': { color: '#2D6A4F', label: 'Delivered', icon: <CheckCircle size={14} color="#2D6A4F" /> },
};

const statusFlow: ShipmentStatus[] = ['processing', 'packed', 'in-transit', 'out-for-delivery', 'delivered'];

export default function ShipmentsScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { shipments, updateShipmentStatus } = useApp();
  const canManage = hasPermission(user?.role, 'manage-shipments');

  const handleUpdate = (shipId: string, currentStatus: ShipmentStatus) => {
    const currentIdx = statusFlow.indexOf(currentStatus);
    if (currentIdx >= statusFlow.length - 1) return;
    const nextStatus = statusFlow[currentIdx + 1];
    Alert.alert(
      'Update Shipment',
      `Change status from "${currentStatus}" to "${nextStatus}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Update', onPress: () => updateShipmentStatus(shipId, nextStatus) },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Shipments</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {shipments.map(ship => {
          const config = statusConfig[ship.status];
          const currentIdx = statusFlow.indexOf(ship.status);
          const progress = ((currentIdx + 1) / statusFlow.length) * 100;
          return (
            <View key={ship.id} style={styles.shipCard}>
              <View style={styles.shipHeader}>
                <View>
                  <Text style={styles.shipTracking}>{ship.trackingNumber}</Text>
                  <Text style={styles.shipOrderId}>Order #{ship.orderId.slice(-6)}</Text>
                </View>
                <View style={[styles.shipStatusBadge, { backgroundColor: config.color + '18' }]}>
                  {config.icon}
                  <Text style={[styles.shipStatusText, { color: config.color }]}>{config.label}</Text>
                </View>
              </View>

              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: config.color }]} />
              </View>

              <View style={styles.shipSteps}>
                {statusFlow.map((s, idx) => (
                  <View key={s} style={[styles.shipStep, idx <= currentIdx && styles.shipStepDone]} />
                ))}
              </View>

              <View style={styles.shipMetaRow}>
                <Package size={14} color={Colors.textMuted} />
                <Text style={styles.shipMetaText}>{ship.carrier}</Text>
                <MapPin size={14} color={Colors.textMuted} style={{ marginLeft: 16 }} />
                <Text style={styles.shipMetaText} numberOfLines={1}>{ship.destination}</Text>
              </View>

              <View style={styles.shipItemsRow}>
                {ship.items.map((item, idx) => (
                  <Image key={idx} source={{ uri: item.bookCover }} style={styles.itemCover} contentFit="cover" />
                ))}
                <Text style={styles.shipItemCount}>{ship.items.length} item(s)</Text>
              </View>

              <View style={styles.shipDatesRow}>
                {ship.shippedDate && (
                  <Text style={styles.shipDate}>Shipped: {ship.shippedDate}</Text>
                )}
                <Text style={styles.shipDate}>ETA: {ship.estimatedDelivery}</Text>
                {ship.deliveredDate && (
                  <Text style={[styles.shipDate, { color: '#2D6A4F' }]}>Delivered: {ship.deliveredDate}</Text>
                )}
              </View>

              {canManage && ship.status !== 'delivered' && (
                <TouchableOpacity
                  style={styles.updateBtn}
                  onPress={() => handleUpdate(ship.id, ship.status)}
                >
                  <Truck size={16} color={Colors.textLight} />
                  <Text style={styles.updateBtnText}>Advance to {statusConfig[statusFlow[currentIdx + 1]].label}</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}
        {shipments.length === 0 && (
          <Text style={styles.emptyText}>No shipments to track</Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingBottom: 12, backgroundColor: Colors.surface,
    borderBottomWidth: 1, borderBottomColor: Colors.cardBorder,
  },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '600' as const, color: Colors.text },
  scrollContent: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 40 },
  shipCard: {
    backgroundColor: Colors.surface, borderRadius: 16, padding: 16,
    marginBottom: 16, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  shipHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  shipTracking: { fontSize: 15, fontWeight: '700' as const, color: Colors.text },
  shipOrderId: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  shipStatusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
  },
  shipStatusText: { fontSize: 11, fontWeight: '600' as const },
  progressBar: {
    height: 6, borderRadius: 3, backgroundColor: Colors.surfaceAlt,
    overflow: 'hidden', marginTop: 14,
  },
  progressFill: { height: '100%', borderRadius: 3 },
  shipSteps: {
    flexDirection: 'row', justifyContent: 'space-between', marginTop: 6,
  },
  shipStep: {
    flex: 1, height: 3, marginHorizontal: 2, borderRadius: 2,
    backgroundColor: Colors.borderLight,
  },
  shipStepDone: { backgroundColor: Colors.primary },
  shipMetaRow: {
    flexDirection: 'row', alignItems: 'center', marginTop: 14,
    flexWrap: 'wrap',
  },
  shipMetaText: { fontSize: 12, color: Colors.textMuted, marginLeft: 4 },
  shipItemsRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12,
  },
  itemCover: { width: 36, height: 50, borderRadius: 5 },
  shipItemCount: { fontSize: 12, color: Colors.textMuted, marginLeft: 8 },
  shipDatesRow: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12,
  },
  shipDate: { fontSize: 11, color: Colors.textMuted },
  updateBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 12, marginTop: 14,
  },
  updateBtnText: { fontSize: 14, fontWeight: '600' as const, color: Colors.textLight },
  emptyText: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', paddingTop: 40 },
});
