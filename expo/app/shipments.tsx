import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Modal,
} from 'react-native';
import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft, Truck, Package, MapPin, Clock, CheckCircle,
  Navigation, Box, UserCog, X, MessageSquare,
} from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { ShipmentStatus } from '@/types';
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
  const { user, allUsers, orders } = useAuth();
  const { shipments, updateShipmentStatus, assignShipmentDriver, startConversation } = useApp();
  const canManage = hasPermission(user?.role, 'manage-shipments');
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [selectedShipmentId, setSelectedShipmentId] = useState<string | null>(null);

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

  const handleAssignDriver = (driverId: string, driverName: string) => {
    if (!selectedShipmentId) return;
    assignShipmentDriver(selectedShipmentId, driverId, driverName);
    setShowDriverModal(false);
    setSelectedShipmentId(null);
    Alert.alert('Success', `Driver ${driverName} has been assigned to this shipment.`);
  };

  const visibleShipments = user?.role === 'driver'
    ? shipments.filter(s => s.driverId === user.id)
    : shipments;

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
        {visibleShipments.map(ship => {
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
                <Text style={styles.shipMetaText}>
                  {ship.driverName ? `Driver: ${ship.driverName}` : `Carrier: ${ship.carrier}`}
                </Text>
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

              {canManage && (
                <View style={{ marginTop: 14, gap: 10 }}>
                  {ship.status !== 'delivered' && (
                    <View style={styles.actionBtnRow}>
                      <TouchableOpacity
                        style={styles.updateCardBtn}
                        onPress={() => handleUpdate(ship.id, ship.status)}
                      >
                        <Truck size={15} color={Colors.textLight} />
                        <Text style={styles.updateCardBtnText}>Advance</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.assignDriverBtn}
                        onPress={() => {
                          setSelectedShipmentId(ship.id);
                          setShowDriverModal(true);
                        }}
                      >
                        <UserCog size={15} color={Colors.primary} />
                        <Text style={styles.assignDriverBtnText}>
                          {ship.driverId ? 'Reassign Driver' : 'Assign Driver'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                  <TouchableOpacity
                    style={[styles.assignDriverBtn, { width: '100%' }]}
                    onPress={() => {
                      const order = orders.find(o => o.id === ship.orderId);
                      if (order) {
                        const convId = startConversation(user.id, user.name, order.userId, order.userName);
                        router.push({
                          pathname: '/chat-room',
                          params: { id: convId, name: order.userName }
                        });
                      } else {
                        Alert.alert('Error', 'Customer not found for this order.');
                      }
                    }}
                  >
                    <MessageSquare size={15} color={Colors.primary} />
                    <Text style={styles.assignDriverBtnText}>Feedback with Customer</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        })}
        {visibleShipments.length === 0 && (
          <Text style={styles.emptyText}>No shipments to track</Text>
        )}
      </ScrollView>

      {/* Driver Selection Modal */}
      <Modal visible={showDriverModal} transparent animationType="fade" onRequestClose={() => setShowDriverModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Assign Driver</Text>
              <TouchableOpacity onPress={() => setShowDriverModal(false)}>
                <X size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {allUsers.filter(u => u.role === 'driver').map(driver => (
                <TouchableOpacity
                  key={driver.id}
                  style={styles.driverOption}
                  onPress={() => handleAssignDriver(driver.id, driver.name)}
                >
                  <View style={styles.driverAvatar}>
                    <Text style={styles.driverAvatarText}>{driver.name.charAt(0).toUpperCase()}</Text>
                  </View>
                  <View style={styles.driverInfo}>
                    <Text style={styles.driverName}>{driver.name}</Text>
                    <Text style={styles.driverEmail}>{driver.email}</Text>
                  </View>
                </TouchableOpacity>
              ))}
              {allUsers.filter(u => u.role === 'driver').length === 0 && (
                <Text style={styles.emptyModalText}>No drivers registered yet</Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  actionBtnRow: {
    flexDirection: 'row', gap: 10, marginTop: 14,
  },
  updateCardBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 12,
  },
  updateCardBtnText: { fontSize: 14, fontWeight: '600' as const, color: Colors.textLight },
  assignDriverBtn: {
    flex: 1.2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: Colors.surfaceAlt, borderRadius: 12, paddingVertical: 12,
    borderWidth: 1, borderColor: Colors.primary,
  },
  assignDriverBtnText: { fontSize: 14, fontWeight: '600' as const, color: Colors.primary },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalCard: { backgroundColor: Colors.surface, borderRadius: 20, padding: 24, width: '100%', maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '600' as const, color: Colors.text },
  emptyModalText: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', paddingVertical: 20 },
  driverOption: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: Colors.surfaceAlt, borderRadius: 14, padding: 14,
    marginBottom: 8, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  driverAvatar: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: '#D35400',
    alignItems: 'center', justifyContent: 'center',
  },
  driverAvatarText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' as const },
  driverInfo: { flex: 1 },
  driverName: { fontSize: 14, fontWeight: '600' as const, color: Colors.text },
  driverEmail: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
});
