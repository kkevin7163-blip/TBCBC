import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  BookOpen,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCw,
  Plus,
  FileText,
  MessageCircle,
  Library,
  Users,
  AlertCircle,
  BookMarked,
  Sparkles,
} from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { RoleBanner, StatTile, ActionCard, DashboardSection } from '@/components/DashboardShared';
import { BorrowRequest, Book } from '@/types';

export default function LibrarianDashboard() {
  const { user } = useAuth();
  const { catalog, borrowRequests, updateBorrowRequestStatus, getBorrowableBooks } = useApp();

  const borrowableBooks = getBorrowableBooks();
  const pendingRequests = borrowRequests.filter(r => r.status === 'pending');
  const approvedRequests = borrowRequests.filter(r => r.status === 'approved');
  const returnedRequests = borrowRequests.filter(r => r.status === 'returned');

  const handleQuickApprove = (req: BorrowRequest) => {
    const dueDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
    Alert.alert(
      'Approve Borrow Request',
      `Approve "${req.bookTitle}" for ${req.userName}?\nDue Date: ${new Date(dueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve (14 Days)',
          onPress: () => {
            updateBorrowRequestStatus(req.id, 'approved', dueDate);
            Alert.alert('Approved! 📚', `"${req.bookTitle}" approved for ${req.userName}.`);
          },
        },
      ]
    );
  };

  const handleQuickReject = (req: BorrowRequest) => {
    Alert.alert(
      'Reject Request',
      `Decline borrow request for "${req.bookTitle}" from ${req.userName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Decline',
          style: 'destructive',
          onPress: () => {
            updateBorrowRequestStatus(req.id, 'rejected');
          },
        },
      ]
    );
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
      <RoleBanner
        roleLabel="Club Librarian"
        userName={user?.name ?? 'Librarian'}
        roleColor="#0E7490"
        icon={<BookOpen size={18} color="#0E7490" />}
      />

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <StatTile
          label="Borrowable Titles"
          value={borrowableBooks.length}
          icon={<BookMarked size={20} color="#0E7490" />}
          color="#0E7490"
          onPress={() => router.push('/club-books' as any)}
        />
        <StatTile
          label="Pending Requests"
          value={pendingRequests.length}
          icon={<Clock size={20} color="#E67E22" />}
          color="#E67E22"
          onPress={() => router.push('/borrow-requests' as any)}
        />
        <StatTile
          label="Active Borrowed"
          value={approvedRequests.length}
          icon={<CheckCircle size={20} color="#2D6A4F" />}
          color="#2D6A4F"
          onPress={() => router.push('/borrow-requests' as any)}
        />
      </View>

      {/* Pending Requests Section */}
      <DashboardSection
        title={`Pending Approvals (${pendingRequests.length})`}
        action={
          borrowRequests.length > 0
            ? { label: 'View All', onPress: () => router.push('/borrow-requests' as any) }
            : undefined
        }
      >
        {pendingRequests.slice(0, 3).map(req => {
          const reqDate = new Date(req.requestDate).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
          });
          return (
            <View key={req.id} style={styles.pendingCard}>
              <Image source={{ uri: req.bookCover }} style={styles.reqCover} contentFit="cover" />
              <View style={styles.reqInfo}>
                <Text style={styles.reqTitle} numberOfLines={1}>
                  {req.bookTitle}
                </Text>
                <Text style={styles.reqUser}>Requested by: {req.userName}</Text>
                <Text style={styles.reqDate}>Date: {reqDate}</Text>
                <View style={styles.pendingBadge}>
                  <Clock size={11} color="#E67E22" />
                  <Text style={styles.pendingBadgeText}>Needs Approval</Text>
                </View>
              </View>
              <View style={styles.reqActions}>
                <TouchableOpacity
                  style={styles.approveBtn}
                  onPress={() => handleQuickApprove(req)}
                >
                  <CheckCircle size={15} color="#FFFFFF" />
                  <Text style={styles.approveBtnText}>Approve</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.rejectBtn}
                  onPress={() => handleQuickReject(req)}
                >
                  <XCircle size={15} color="#C0392B" />
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
        {pendingRequests.length === 0 && (
          <View style={styles.emptyPendingCard}>
            <CheckCircle size={28} color="#2D6A4F" />
            <Text style={styles.emptyPendingTitle}>All Caught Up!</Text>
            <Text style={styles.emptyPendingDesc}>
              There are no pending borrow requests requiring librarian approval right now.
            </Text>
          </View>
        )}
      </DashboardSection>

      {/* Borrowable Booklist Preview */}
      <DashboardSection
        title="Club Borrowable Booklist"
        action={{ label: 'Manage Catalog', onPress: () => router.push('/manage-catalog' as any) }}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.booksScroll}
        >
          {borrowableBooks.map(book => (
            <TouchableOpacity
              key={book.id}
              style={styles.bookCard}
              onPress={() => router.push('/club-books' as any)}
              activeOpacity={0.85}
            >
              <Image source={{ uri: book.coverImage }} style={styles.bookCover} contentFit="cover" />
              <Text style={styles.bookTitle} numberOfLines={1}>
                {book.title}
              </Text>
              <Text style={styles.bookAuthor} numberOfLines={1}>
                {book.author}
              </Text>
              <View style={styles.stockPill}>
                <Text style={styles.stockPillText}>{book.stock} copies</Text>
              </View>
            </TouchableOpacity>
          ))}
          {borrowableBooks.length === 0 && (
            <Text style={styles.noBooksText}>No borrowable books configured yet.</Text>
          )}
        </ScrollView>
      </DashboardSection>

      {/* Quick Actions */}
      <DashboardSection title="Librarian Quick Actions">
        <ActionCard
          title="Review Borrow Requests"
          subtitle="Approve or decline customer borrow submissions"
          icon={<Clock size={24} color="#E67E22" />}
          color="#E67E22"
          onPress={() => router.push('/borrow-requests' as any)}
          badge={pendingRequests.length > 0 ? `${pendingRequests.length}` : undefined}
        />
        <ActionCard
          title="Update Borrowable Booklist"
          subtitle="Add, edit, or toggle borrowable books in catalog"
          icon={<BookMarked size={24} color="#0E7490" />}
          color="#0E7490"
          onPress={() => router.push('/manage-catalog' as any)}
        />
        <ActionCard
          title="Club Library View"
          subtitle="See member-facing club library"
          icon={<Library size={24} color="#1B4332" />}
          color="#1B4332"
          onPress={() => router.push('/club-books' as any)}
        />
        <ActionCard
          title="Chat with Members"
          subtitle="Direct messaging with bookclub members"
          icon={<MessageCircle size={24} color="#2980B9" />}
          color="#2980B9"
          onPress={() => router.push('/(tabs)/chat')}
        />
        <ActionCard
          title="Library Reports"
          subtitle="Generate and print circulation & borrow statistics"
          icon={<FileText size={24} color="#8E44AD" />}
          color="#8E44AD"
          onPress={() => router.push('/reports')}
        />
      </DashboardSection>

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: 24 },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    gap: 10,
    marginBottom: 16,
  },
  pendingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  reqCover: {
    width: 48,
    height: 70,
    borderRadius: 8,
  },
  reqInfo: {
    flex: 1,
    marginLeft: 12,
  },
  reqTitle: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  reqUser: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  reqDate: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  pendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF8E7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  pendingBadgeText: {
    fontSize: 10,
    fontWeight: '700' as const,
    color: '#E67E22',
  },
  reqActions: {
    flexDirection: 'column',
    gap: 6,
    marginLeft: 8,
    alignItems: 'center',
  },
  approveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2D6A4F',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  approveBtnText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: '#FFFFFF',
  },
  rejectBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#FDECEA',
  },
  emptyPendingCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  emptyPendingTitle: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: '#2D6A4F',
    marginTop: 8,
  },
  emptyPendingDesc: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
  },
  booksScroll: {
    paddingHorizontal: 24,
    gap: 12,
    paddingBottom: 4,
  },
  bookCard: {
    width: 110,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    alignItems: 'center',
  },
  bookCover: {
    width: 90,
    height: 130,
    borderRadius: 8,
    marginBottom: 6,
  },
  bookTitle: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: Colors.text,
    textAlign: 'center',
  },
  bookAuthor: {
    fontSize: 10,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 1,
  },
  stockPill: {
    backgroundColor: '#0E749015',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 6,
  },
  stockPillText: {
    fontSize: 9,
    fontWeight: '700' as const,
    color: '#0E7490',
  },
  noBooksText: {
    fontSize: 13,
    color: Colors.textMuted,
    paddingHorizontal: 24,
  },
});
