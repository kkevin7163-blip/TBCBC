import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  Calendar, MapPin, Truck, Package, Clock, CheckCircle,
  Users, ChevronRight, Plus, FileText, ArrowLeftRight,
} from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { RoleBanner, StatTile, ActionCard, DashboardSection } from '@/components/DashboardShared';
import { MeetupEvent, ShipmentStatus } from '@/types';

const shipmentStatusConfig: Record<ShipmentStatus, { color: string; label: string }> = {
  'processing': { color: '#E67E22', label: 'Processing' },
  'packed': { color: '#3B82F6', label: 'Packed' },
  'in-transit': { color: '#2980B9', label: 'In Transit' },
  'out-for-delivery': { color: '#8E44AD', label: 'Out for Delivery' },
  'delivered': { color: '#2D6A4F', label: 'Delivered' },
};

export default function ManagerDashboard() {
  const { user } = useAuth();
  const { events, shipments } = useApp();

  const upcomingEvents = events.filter(e => e.status === 'upcoming');
  const activeShipments = shipments.filter(s => s.status !== 'delivered');
  const deliveredCount = shipments.filter(s => s.status === 'delivered').length;

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
      <RoleBanner
        roleLabel="Manager"
        userName={user?.name ?? 'Manager'}
        roleColor="#2980B9"
        icon={<Calendar size={18} color="#2980B9" />}
      />

      <View style={styles.statsGrid}>
        <StatTile
          label="Upcoming Events"
          value={upcomingEvents.length}
          icon={<Calendar size={20} color="#2980B9" />}
          color="#2980B9"
          onPress={() => router.push('/events')}
        />
        <StatTile
          label="Active Shipments"
          value={activeShipments.length}
          icon={<Truck size={20} color="#E67E22" />}
          color="#E67E22"
          onPress={() => router.push('/shipments')}
        />
        <StatTile
          label="Delivered"
          value={deliveredCount}
          icon={<CheckCircle size={20} color="#2D6A4F" />}
          color="#2D6A4F"
        />
      </View>

      <DashboardSection
        title="Upcoming Events"
        action={{ label: 'Manage All', onPress: () => router.push('/events') }}
      >
        {upcomingEvents.slice(0, 3).map((event) => (
          <EventCard key={event.id} event={event} />
        ))}
        {upcomingEvents.length === 0 && (
          <Text style={styles.emptyText}>No upcoming events scheduled</Text>
        )}
      </DashboardSection>

      <DashboardSection
        title="Active Shipments"
        action={{ label: 'Track All', onPress: () => router.push('/shipments') }}
      >
        {activeShipments.slice(0, 3).map((ship) => (
          <ShipmentCard key={ship.id} shipment={ship} />
        ))}
        {activeShipments.length === 0 && (
          <Text style={styles.emptyText}>No active shipments</Text>
        )}
      </DashboardSection>

      <DashboardSection title="Quick Actions">
        <ActionCard
          title="Create Event"
          subtitle="Schedule a new meetup or venue booking"
          icon={<Plus size={24} color="#2980B9" />}
          color="#2980B9"
          onPress={() => router.push('/events')}
        />
        <ActionCard
          title="Swap Moderation"
          subtitle="Review and delete swap listings"
          icon={<ArrowLeftRight size={24} color="#D4A843" />}
          color="#D4A843"
          onPress={() => router.push('/swap-moderation' as any)}
        />
        <ActionCard
          title="Update Shipment"
          subtitle="Change delivery status and tracking info"
          icon={<Truck size={24} color="#E67E22" />}
          color="#E67E22"
          onPress={() => router.push('/shipments')}
        />
        <ActionCard
          title="Print Reports"
          subtitle="Generate event and shipment reports"
          icon={<FileText size={24} color="#8E44AD" />}
          color="#8E44AD"
          onPress={() => router.push('/reports')}
        />
      </DashboardSection>

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

function EventCard({ event }: { event: MeetupEvent }) {
  const registeredPct = Math.round((event.registeredCount / event.capacity) * 100);
  return (
    <TouchableOpacity
      style={styles.eventCard}
      onPress={() => router.push('/events')}
      activeOpacity={0.9}
    >
      {event.imageUrl ? (
        <Image source={{ uri: event.imageUrl }} style={styles.eventImage} contentFit="cover" />
      ) : null}
      <View style={styles.eventBody}>
        <Text style={styles.eventTitle} numberOfLines={1}>{event.title}</Text>
        <View style={styles.eventMetaRow}>
          <Calendar size={13} color={Colors.textMuted} />
          <Text style={styles.eventMeta}>{event.date} at {event.time}</Text>
        </View>
        <View style={styles.eventMetaRow}>
          <MapPin size={13} color={Colors.textMuted} />
          <Text style={styles.eventMeta} numberOfLines={1}>{event.venue}</Text>
        </View>
        <View style={styles.eventProgressRow}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${registeredPct}%` }]} />
          </View>
          <Text style={styles.eventProgressText}>{event.registeredCount}/{event.capacity}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function ShipmentCard({ shipment }: { shipment: import('@/types').Shipment }) {
  const config = shipmentStatusConfig[shipment.status];
  return (
    <TouchableOpacity
      style={styles.shipCard}
      onPress={() => router.push('/shipments')}
      activeOpacity={0.9}
    >
      <View style={[styles.shipStatusDot, { backgroundColor: config.color }]} />
      <View style={styles.shipBody}>
        <Text style={styles.shipTracking}>{shipment.trackingNumber}</Text>
        <Text style={styles.shipDest} numberOfLines={1}>{shipment.destination}</Text>
        <View style={styles.shipMetaRow}>
          <Package size={12} color={Colors.textMuted} />
          <Text style={styles.shipMeta}>{shipment.carrier} - ETA {shipment.estimatedDelivery}</Text>
        </View>
      </View>
      <View style={[styles.shipBadge, { backgroundColor: config.color + '18' }]}>
        <Text style={[styles.shipBadgeText, { color: config.color }]}>{config.label}</Text>
      </View>
    </TouchableOpacity>
  );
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
  eventCard: {
    marginHorizontal: 24,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  eventImage: {
    width: '100%',
    height: 120,
  },
  eventBody: {
    padding: 14,
  },
  eventTitle: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 8,
  },
  eventMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  eventMeta: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  eventProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  progressBar: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.surfaceAlt,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  eventProgressText: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  shipCard: {
    marginHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  shipStatusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 12,
  },
  shipBody: {
    flex: 1,
  },
  shipTracking: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  shipDest: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  shipMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  shipMeta: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  shipBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  shipBadgeText: {
    fontSize: 10,
    fontWeight: '600' as const,
  },
});
