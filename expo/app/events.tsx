import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft, Calendar, MapPin, Clock, Users, Plus, Trash2,
  ChevronRight, X, FileText,
} from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { MeetupEvent } from '@/types';
import { hasPermission } from '@/config/roles';

const categoryColors: Record<MeetupEvent['category'], string> = {
  'discussion': '#1B4332',
  'author-qa': '#8E44AD',
  'social': '#2980B9',
  'workshop': '#E67E22',
};

const statusColors: Record<MeetupEvent['status'], string> = {
  'upcoming': '#2D6A4F',
  'ongoing': '#2980B9',
  'completed': '#9B9389',
  'cancelled': '#C0392B',
};

export default function EventsScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { events, addEvent, removeEvent } = useApp();
  const [showCreate, setShowCreate] = useState(false);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'completed'>('all');

  const canManage = hasPermission(user?.role, 'manage-events');

  const filteredEvents = filter === 'all' ? events : events.filter(e => e.status === filter);

  const handleDelete = (id: string) => {
    Alert.alert('Delete Event', 'Remove this event?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => removeEvent(id) },
    ]);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Events & Venues</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.filterRow}>
        {(['all', 'upcoming', 'completed'] as const).map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterChip, filter === f && styles.filterChipActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f === 'all' ? 'All' : f === 'upcoming' ? 'Upcoming' : 'Past'}
            </Text>
          </TouchableOpacity>
        ))}
        {canManage && (
          <TouchableOpacity style={styles.addButton} onPress={() => setShowCreate(true)}>
            <Plus size={18} color={Colors.textLight} />
            <Text style={styles.addButtonText}>New</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {filteredEvents.map(event => (
          <View key={event.id} style={styles.eventCard}>
            {event.imageUrl ? (
              <Image source={{ uri: event.imageUrl }} style={styles.eventImage} contentFit="cover" />
            ) : null}
            <View style={styles.eventBody}>
              <View style={styles.eventHeader}>
                <View style={[styles.catBadge, { backgroundColor: categoryColors[event.category] + '20' }]}>
                  <Text style={[styles.catText, { color: categoryColors[event.category] }]}>
                    {event.category.replace('-', ' ')}
                  </Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: statusColors[event.status] + '20' }]}>
                  <Text style={[styles.statusText, { color: statusColors[event.status] }]}>
                    {event.status}
                  </Text>
                </View>
              </View>

              <Text style={styles.eventTitle}>{event.title}</Text>
              <Text style={styles.eventDesc} numberOfLines={3}>{event.description}</Text>

              <View style={styles.eventMetaGrid}>
                <View style={styles.metaItem}>
                  <Calendar size={14} color={Colors.textMuted} />
                  <Text style={styles.metaText}>{event.date}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Clock size={14} color={Colors.textMuted} />
                  <Text style={styles.metaText}>{event.time}</Text>
                </View>
              </View>

              <View style={styles.eventMetaGrid}>
                <View style={styles.metaItem}>
                  <MapPin size={14} color={Colors.textMuted} />
                  <Text style={styles.metaText} numberOfLines={1}>{event.venue}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Users size={14} color={Colors.textMuted} />
                  <Text style={styles.metaText}>{event.registeredCount}/{event.capacity}</Text>
                </View>
              </View>

              <Text style={styles.eventAddress}>{event.address}</Text>

              {canManage && (
                <View style={styles.eventActions}>
                  <TouchableOpacity
                    style={styles.manageBtn}
                    onPress={() => Alert.alert('Event Management', `"${event.title}" — ${event.registeredCount} of ${event.capacity} registered`)}
                  >
                    <FileText size={15} color={Colors.primary} />
                    <Text style={styles.manageBtnText}>Details</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => handleDelete(event.id)}
                  >
                    <Trash2 size={15} color={Colors.error} />
                    <Text style={styles.deleteBtnText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        ))}
        {filteredEvents.length === 0 && (
          <Text style={styles.emptyText}>No events found</Text>
        )}
      </ScrollView>

      {showCreate && canManage && (
        <CreateEventModal
          visible={showCreate}
          onClose={() => setShowCreate(false)}
          onCreate={(event) => {
            addEvent(event);
            setShowCreate(false);
          }}
          organizerId={user?.id ?? ''}
        />
      )}
    </View>
  );
}

function CreateEventModal({ visible, onClose, onCreate, organizerId }: {
  visible: boolean;
  onClose: () => void;
  onCreate: (event: MeetupEvent) => void;
  organizerId: string;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [venue, setVenue] = useState('');
  const [address, setAddress] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [capacity, setCapacity] = useState('');

  const handleCreate = () => {
    if (!title.trim() || !venue.trim() || !date.trim()) {
      Alert.alert('Missing Fields', 'Title, venue, and date are required');
      return;
    }
    const event: MeetupEvent = {
      id: `event-${Date.now()}`,
      title: title.trim(),
      description: description.trim() || 'No description provided',
      venue: venue.trim(),
      address: address.trim() || 'TBD',
      date: date.trim(),
      time: time.trim() || '7:00 PM',
      capacity: parseInt(capacity) || 30,
      registeredCount: 0,
      category: 'discussion',
      status: 'upcoming',
      organizerId,
    };
    onCreate(event);
    setTitle(''); setDescription(''); setVenue(''); setAddress('');
    setDate(''); setTime(''); setCapacity('');
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Create Event</Text>
          <TouchableOpacity onPress={onClose} style={styles.modalClose}>
            <X size={22} color={Colors.text} />
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={styles.modalBody}>
          <Text style={styles.inputLabel}>Event Title</Text>
          <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="e.g. March Book Discussion" placeholderTextColor={Colors.textMuted} />

          <Text style={styles.inputLabel}>Description</Text>
          <TextInput style={[styles.input, styles.textArea]} value={description} onChangeText={setDescription} placeholder="Event details..." placeholderTextColor={Colors.textMuted} multiline numberOfLines={3} />

          <Text style={styles.inputLabel}>Venue</Text>
          <TextInput style={styles.input} value={venue} onChangeText={setVenue} placeholder="e.g. Central Library" placeholderTextColor={Colors.textMuted} />

          <Text style={styles.inputLabel}>Address</Text>
          <TextInput style={styles.input} value={address} onChangeText={setAddress} placeholder="e.g. 455 W 10th Ave" placeholderTextColor={Colors.textMuted} />

          <View style={styles.inputRow}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.inputLabel}>Date (YYYY-MM-DD)</Text>
              <TextInput style={styles.input} value={date} onChangeText={setDate} placeholder="2026-03-15" placeholderTextColor={Colors.textMuted} />
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.inputLabel}>Time</Text>
              <TextInput style={styles.input} value={time} onChangeText={setTime} placeholder="7:00 PM" placeholderTextColor={Colors.textMuted} />
            </View>
          </View>

          <Text style={styles.inputLabel}>Capacity</Text>
          <TextInput style={styles.input} value={capacity} onChangeText={setCapacity} placeholder="30" placeholderTextColor={Colors.textMuted} keyboardType="numeric" />

          <TouchableOpacity style={styles.createBtn} onPress={handleCreate}>
            <Text style={styles.createBtnText}>Create Event</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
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
  filterRow: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 12, gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { fontSize: 13, fontWeight: '500' as const, color: Colors.textSecondary },
  filterTextActive: { color: Colors.textLight },
  addButton: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    backgroundColor: Colors.primary, marginLeft: 'auto',
  },
  addButtonText: { fontSize: 13, fontWeight: '600' as const, color: Colors.textLight },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 40 },
  eventCard: {
    backgroundColor: Colors.surface, borderRadius: 16, overflow: 'hidden',
    marginBottom: 16, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  eventImage: { width: '100%', height: 140 },
  eventBody: { padding: 16 },
  eventHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  catBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  catText: { fontSize: 11, fontWeight: '600' as const, textTransform: 'capitalize' as const },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 11, fontWeight: '600' as const, textTransform: 'capitalize' as const },
  eventTitle: { fontSize: 16, fontWeight: '700' as const, color: Colors.text },
  eventDesc: { fontSize: 13, color: Colors.textSecondary, marginTop: 6, lineHeight: 18 },
  eventMetaGrid: { flexDirection: 'row', gap: 16, marginTop: 10 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  metaText: { fontSize: 12, color: Colors.textMuted },
  eventAddress: { fontSize: 12, color: Colors.textMuted, marginTop: 6 },
  eventActions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  manageBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10,
    backgroundColor: Colors.primary + '15',
  },
  manageBtnText: { fontSize: 13, fontWeight: '600' as const, color: Colors.primary },
  deleteBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10,
    backgroundColor: Colors.error + '12',
  },
  deleteBtnText: { fontSize: 13, fontWeight: '600' as const, color: Colors.error },
  emptyText: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', paddingTop: 40 },
  modalContainer: { flex: 1, backgroundColor: Colors.background },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 16, backgroundColor: Colors.surface,
    borderBottomWidth: 1, borderBottomColor: Colors.cardBorder,
  },
  modalTitle: { fontSize: 18, fontWeight: '600' as const, color: Colors.text },
  modalClose: { padding: 4 },
  modalBody: { padding: 20 },
  inputLabel: { fontSize: 13, fontWeight: '600' as const, color: Colors.textSecondary, marginBottom: 6, marginTop: 16 },
  input: {
    backgroundColor: Colors.surface, borderRadius: 12, paddingHorizontal: 14,
    paddingVertical: 14, fontSize: 15, color: Colors.text,
    borderWidth: 1, borderColor: Colors.cardBorder,
  },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  inputRow: { flexDirection: 'row' },
  createBtn: {
    backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 16,
    alignItems: 'center', marginTop: 24,
  },
  createBtnText: { color: Colors.textLight, fontSize: 16, fontWeight: '600' as const },
});
