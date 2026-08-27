import React, { useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, BookOpen, CheckCircle, XCircle, Clock, RefreshCw } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { BorrowRequest } from '@/types';
import { hasPermission } from '@/config/roles';

const statusConfig = {
  pending: { icon: <Clock size={14} color="#E67E22" />, label: 'Pending', color: '#FFF8E7', textColor: '#E67E22' },
  approved: { icon: <CheckCircle size={14} color="#2D6A4F" />, label: 'Approved', color: '#E8F5E9', textColor: '#2D6A4F' },
  rejected: { icon: <XCircle size={14} color="#C0392B" />, label: 'Rejected', color: '#FDECEA', textColor: '#C0392B' },
  returned: { icon: <RefreshCw size={14} color="#3B82F6" />, label: 'Returned', color: '#EBF5FF', textColor: '#3B82F6' },
};

export default function BorrowRequestsScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { borrowRequests, updateBorrowRequestStatus } = useApp();
  const canManage = hasPermission(user?.role, 'manage-borrow-requests') || hasPermission(user?.role, 'manage-inventory') || user?.role === 'librarian' || user?.role === 'admin';
  const [filter, setFilter] = useState<BorrowRequest['status'] | 'all'>('pending');

  const filtered = filter === 'all' ? borrowRequests : borrowRequests.filter(r => r.status === filter);

  const handleApprove = (req: BorrowRequest) => {
    const dueDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
    Alert.alert(
      'Approve Borrow Request',
      `Approve "${req.bookTitle}" for ${req.userName}?\nDue back: ${new Date(dueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve',
          onPress: () => {
            updateBorrowRequestStatus(req.id, 'approved', dueDate);
            Alert.alert('Approved!', `"${req.bookTitle}" has been approved for ${req.userName}. Due back in 14 days.`);
          }
        },
      ]
    );
  };

  const handleReject = (req: BorrowRequest) => {
    Alert.alert(
      'Reject Borrow Request',
      `Reject "${req.bookTitle}" request from ${req.userName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: () => updateBorrowRequestStatus(req.id, 'rejected'),
        },
      ]
    );
  };

  const handleMarkReturned = (req: BorrowRequest) => {
    Alert.alert(
      'Mark as Returned',
      `Confirm "${req.bookTitle}" has been returned by ${req.userName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Confirm', onPress: () => updateBorrowRequestStatus(req.id, 'returned') },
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
        <Text style={styles.headerTitle}>Club Borrow Requests</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterRow}>
        {(['pending', 'approved', 'rejected', 'returned', 'all'] as const).map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterChip, filter === f && styles.filterChipActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterChipText, filter === f && styles.filterChipTextActive]}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
              {f === 'pending' && borrowRequests.filter(r => r.status === 'pending').length > 0
                ? ` (${borrowRequests.filter(r => r.status === 'pending').length})`
                : ''}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <BookOpen size={50} color={Colors.border} />
            <Text style={styles.emptyTitle}>No borrow requests</Text>
            <Text style={styles.emptySubtext}>Requests will appear here when customers submit them.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const cfg = statusConfig[item.status];
          const formattedDate = new Date(item.requestDate).toLocaleDateString('en-GB', {
            day: 'numeric', month: 'short', year: 'numeric',
          });

          return (
            <View style={styles.reqCard}>
              <Image source={{ uri: item.bookCover }} style={styles.reqCover} contentFit="cover" />
              <View style={styles.reqInfo}>
                <Text style={styles.reqBook} numberOfLines={1}>{item.bookTitle}</Text>
                <Text style={styles.reqUser}>{item.userName}</Text>
                <Text style={styles.reqDate}>Requested: {formattedDate}</Text>
                {item.dueDate && (
                  <Text style={styles.reqDue}>Due: {new Date(item.dueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</Text>
                )}
                <View style={[styles.statusBadge, { backgroundColor: cfg.color }]}>
                  {cfg.icon}
                  <Text style={[styles.statusText, { color: cfg.textColor }]}>{cfg.label}</Text>
                </View>
              </View>
              {canManage && (
                <View style={styles.reqActions}>
                  {item.status === 'pending' && (
                    <>
                      <TouchableOpacity style={styles.approveBtn} onPress={() => handleApprove(item)}>
                        <CheckCircle size={16} color="#FFFFFF" />
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.rejectBtn} onPress={() => handleReject(item)}>
                        <XCircle size={16} color="#FFFFFF" />
                      </TouchableOpacity>
                    </>
                  )}
                  {item.status === 'approved' && (
                    <TouchableOpacity style={styles.returnedBtn} onPress={() => handleMarkReturned(item)}>
                      <RefreshCw size={14} color="#FFFFFF" />
                      <Text style={styles.returnedBtnText}>Returned</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          );
        }}
      />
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
  filterRow: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 10, gap: 8, flexWrap: 'wrap' },
  filterChip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterChipText: { fontSize: 12, fontWeight: '500' as const, color: Colors.textSecondary },
  filterChipTextActive: { color: Colors.textLight },
  listContent: { padding: 16 },
  reqCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface,
    borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  reqCover: { width: 50, height: 72, borderRadius: 8 },
  reqInfo: { flex: 1, marginLeft: 12 },
  reqBook: { fontSize: 14, fontWeight: '600' as const, color: Colors.text },
  reqUser: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  reqDate: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  reqDue: { fontSize: 11, color: '#E67E22', fontWeight: '600' as const, marginTop: 2 },
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginTop: 6, alignSelf: 'flex-start',
  },
  statusText: { fontSize: 11, fontWeight: '600' as const },
  reqActions: { alignItems: 'center', gap: 8, marginLeft: 8 },
  approveBtn: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: '#2D6A4F',
    alignItems: 'center', justifyContent: 'center',
  },
  rejectBtn: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: '#C0392B',
    alignItems: 'center', justifyContent: 'center',
  },
  returnedBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#3B82F6', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7,
  },
  returnedBtnText: { fontSize: 11, fontWeight: '600' as const, color: '#FFFFFF' },
  emptyState: { alignItems: 'center', paddingTop: 80 },
  emptyTitle: { fontSize: 18, fontWeight: '600' as const, color: Colors.textSecondary, marginTop: 16 },
  emptySubtext: { fontSize: 14, color: Colors.textMuted, marginTop: 4, textAlign: 'center', paddingHorizontal: 24 },
});
