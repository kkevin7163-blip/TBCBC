import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Image } from 'expo-image';
import { Truck, CheckCircle, Package, MapPin, Navigation, Clock } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { RoleBanner, StatTile, DashboardSection } from '@/components/DashboardShared';
import { Shipment, ShipmentStatus } from '@/types';

export default function DriverDashboard() {
  const { user } = useAuth();
  const { shipments, updateShipmentStatus } = useApp();

  // Filter shipments assigned to this driver
  const myShipments = shipments.filter(s => s.driverId === user?.id);
  const activeDeliveries = myShipments.filter(s => s.status !== 'delivered');
  const completedDeliveries = myShipments.filter(s => s.status === 'delivered');

  const handleMarkDelivered = (shipment: Shipment) => {
    Alert.alert(
      'Confirm Delivery',
      `Are you sure you want to mark shipment ${shipment.trackingNumber} as delivered?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm Delivered',
          onPress: () => {
            updateShipmentStatus(shipment.id, 'delivered');
            Alert.alert('Delivery Confirmed', `Shipment ${shipment.trackingNumber} is marked as delivered.`);
          },
        },
      ]
    );
  };

  const handleAdvanceStatus = (shipment: Shipment) => {
    let nextStatus: ShipmentStatus | null = null;
    if (shipment.status === 'processing' || shipment.status === 'packed') {
      nextStatus = 'in-transit';
    } else if (shipment.status === 'in-transit') {
      nextStatus = 'out-for-delivery';
    } else if (shipment.status === 'out-for-delivery') {
      nextStatus = 'delivered';
    }

    if (!nextStatus) return;

    if (nextStatus === 'delivered') {
      handleMarkDelivered(shipment);
      return;
    }

    Alert.alert(
      'Update Delivery Status',
      `Move status from "${shipment.status}" to "${nextStatus}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Update',
          onPress: () => {
            updateShipmentStatus(shipment.id, nextStatus as ShipmentStatus);
          },
        },
      ]
    );
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
      <RoleBanner
        roleLabel="Driver"
        userName={user?.name ?? 'Driver'}
        roleColor="#D35400"
        icon={<Truck size={18} color="#D35400" />}
      />

      <View style={styles.statsGrid}>
        <StatTile
          label="Assigned Shipments"
          value={activeDeliveries.length}
          icon={<Truck size={20} color="#D35400" />}
          color="#D35400"
        />
        <StatTile
          label="Completed Deliveries"
          value={completedDeliveries.length}
          icon={<CheckCircle size={20} color="#2D6A4F" />}
          color="#2D6A4F"
        />
      </View>

      <DashboardSection title="Active Deliveries">
        {activeDeliveries.map((ship) => (
          <View key={ship.id} style={styles.deliveryCard}>
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.trackingNumber}>{ship.trackingNumber}</Text>
                <Text style={styles.orderId}>Order #{ship.orderId.slice(-6)}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(ship.status) + '15' }]}>
                <Text style={[styles.statusText, { color: getStatusColor(ship.status) }]}>
                  {ship.status.replace('-', ' ')}
                </Text>
              </View>
            </View>

            <View style={styles.destinationRow}>
              <MapPin size={14} color={Colors.textMuted} />
              <Text style={styles.destinationText} numberOfLines={2}>{ship.destination}</Text>
            </View>

            <View style={styles.itemsRow}>
              {ship.items.map((item, idx) => (
                <Image key={idx} source={{ uri: item.bookCover }} style={styles.itemCover} contentFit="cover" />
              ))}
              <Text style={styles.itemCountText}>{ship.items.length} item(s)</Text>
            </View>

            <View style={styles.actionButtonRow}>
              {ship.status !== 'out-for-delivery' && (
                <TouchableOpacity
                  style={[styles.statusBtn, { backgroundColor: Colors.surfaceAlt, borderWidth: 1, borderColor: getStatusColor(ship.status) }]}
                  onPress={() => handleAdvanceStatus(ship)}
                >
                  <Navigation size={14} color={getStatusColor(ship.status)} />
                  <Text style={[styles.statusBtnText, { color: getStatusColor(ship.status) }]}>
                    {ship.status === 'in-transit' ? 'Out for Delivery' : 'Start Delivery'}
                  </Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.deliverBtn, ship.status === 'out-for-delivery' && { flex: 1 }]}
                onPress={() => handleMarkDelivered(ship)}
              >
                <CheckCircle size={14} color={Colors.textLight} />
                <Text style={styles.deliverBtnText}>Mark Delivered</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
        {activeDeliveries.length === 0 && (
          <Text style={styles.emptyText}>No active deliveries assigned to you</Text>
        )}
      </DashboardSection>

      {completedDeliveries.length > 0 && (
        <DashboardSection title="Recently Completed">
          {completedDeliveries.slice(0, 3).map((ship) => (
            <View key={ship.id} style={[styles.deliveryCard, styles.completedCard]}>
              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.trackingNumber}>{ship.trackingNumber}</Text>
                  <Text style={styles.orderId}>Order #{ship.orderId.slice(-6)}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: '#2D6A4F15' }]}>
                  <Text style={[styles.statusText, { color: '#2D6A4F' }]}>Delivered</Text>
                </View>
              </View>
              <Text style={styles.completedDate}>Delivered on: {new Date(ship.deliveredDate ?? '').toLocaleDateString()}</Text>
            </View>
          ))}
        </DashboardSection>
      )}

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

function getStatusColor(status: ShipmentStatus): string {
  switch (status) {
    case 'processing': return '#E67E22';
    case 'packed': return '#3B82F6';
    case 'in-transit': return '#2980B9';
    case 'out-for-delivery': return '#8E44AD';
    case 'delivered': return '#2D6A4F';
    default: return Colors.textMuted;
  }
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 24,
  },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    gap: 10,
    marginBottom: 20,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingVertical: 20,
  },
  deliveryCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 24,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  completedCard: {
    opacity: 0.8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  trackingNumber: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  orderId: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600' as const,
    textTransform: 'uppercase' as const,
  },
  destinationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  destinationText: {
    flex: 1,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  itemsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    paddingTop: 12,
  },
  itemCover: {
    width: 32,
    height: 44,
    borderRadius: 4,
  },
  itemCountText: {
    fontSize: 12,
    color: Colors.textMuted,
    marginLeft: 4,
  },
  actionButtonRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  statusBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  statusBtnText: {
    fontSize: 13,
    fontWeight: '600' as const,
  },
  deliverBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#2D6A4F',
    paddingVertical: 10,
    borderRadius: 10,
  },
  deliverBtnText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textLight,
  },
  completedDate: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 8,
  },
});
