import React, { useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, Alert, Modal,
} from 'react-native';
import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, BookOpen, Clock, CheckCircle, XCircle, RefreshCw, X } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { Book, BorrowRequest } from '@/types';

export default function ClubBooksScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { getBorrowableBooks, borrowRequests, addBorrowRequest } = useApp();

  const [selectedBook, setSelectedBook] = useState<Book | null>(null);

  const borrowableBooks = getBorrowableBooks();

  const getMyRequestForBook = (bookId: string): BorrowRequest | undefined => {
    return borrowRequests.find(r => r.bookId === bookId && r.userId === user?.id);
  };

  const handleRequestBorrow = () => {
    if (!selectedBook || !user) return;

    const existing = getMyRequestForBook(selectedBook.id);
    if (existing && existing.status === 'pending') {
      Alert.alert('Already Requested', 'You already have a pending borrow request for this book.');
      setSelectedBook(null);
      return;
    }

    const newRequest: BorrowRequest = {
      id: `borrow-${Date.now()}`,
      bookId: selectedBook.id,
      bookTitle: selectedBook.title,
      bookCover: selectedBook.coverImage,
      userId: user.id,
      userName: user.name,
      status: 'pending',
      requestDate: new Date().toISOString(),
    };

    addBorrowRequest(newRequest);
    setSelectedBook(null);
    Alert.alert(
      'Request Submitted! 📚',
      `Your borrow request for "${selectedBook.title}" has been sent to the inventory manager. You'll be notified once it's approved.`
    );
  };

  const statusBadge = (req: BorrowRequest | undefined) => {
    if (!req) return null;
    const config = {
      pending: { icon: <Clock size={12} color="#E67E22" />, label: 'Pending', bg: '#FFF8E7', color: '#E67E22' },
      approved: { icon: <CheckCircle size={12} color="#2D6A4F" />, label: 'Approved', bg: '#E8F5E9', color: '#2D6A4F' },
      rejected: { icon: <XCircle size={12} color="#C0392B" />, label: 'Declined', bg: '#FDECEA', color: '#C0392B' },
      returned: { icon: <RefreshCw size={12} color="#3B82F6" />, label: 'Returned', bg: '#EBF5FF', color: '#3B82F6' },
    };
    const c = config[req.status];
    return (
      <View style={[styles.statusBadge, { backgroundColor: c.bg }]}>
        {c.icon}
        <Text style={[styles.statusBadgeText, { color: c.color }]}>{c.label}</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Club Book Library</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.bannerCard}>
        <BookOpen size={20} color={Colors.primary} />
        <Text style={styles.bannerText}>
          Borrow books from our club library — free for members. Request below and the inventory manager will approve.
        </Text>
      </View>

      <FlatList
        data={borrowableBooks}
        keyExtractor={item => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <BookOpen size={50} color={Colors.border} />
            <Text style={styles.emptyTitle}>No books available yet</Text>
            <Text style={styles.emptySubtext}>{"The inventory manager hasn't added any borrowable books."}</Text>
          </View>
        }
        renderItem={({ item }) => {
          const myReq = getMyRequestForBook(item.id);
          const canRequest = !myReq || myReq.status === 'rejected' || myReq.status === 'returned';

          return (
            <View style={styles.bookCard}>
              <Image source={{ uri: item.coverImage }} style={styles.bookCover} contentFit="cover" />
              <Text style={styles.bookTitle} numberOfLines={2}>{item.title}</Text>
              <Text style={styles.bookAuthor} numberOfLines={1}>by {item.author}</Text>

              {myReq && statusBadge(myReq)}

              <TouchableOpacity
                style={[styles.borrowBtn, !canRequest && styles.borrowBtnDisabled]}
                disabled={!canRequest}
                onPress={() => setSelectedBook(item)}
              >
                <Text style={[styles.borrowBtnText, !canRequest && styles.borrowBtnTextDisabled]}>
                  {myReq?.status === 'pending' ? 'Pending...' : myReq?.status === 'approved' ? 'Borrowed' : 'Borrow'}
                </Text>
              </TouchableOpacity>
            </View>
          );
        }}
      />

      {/* Confirm Borrow Modal */}
      <Modal visible={!!selectedBook} transparent animationType="fade" onRequestClose={() => setSelectedBook(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Request to Borrow</Text>
              <TouchableOpacity onPress={() => setSelectedBook(null)}>
                <X size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>
            {selectedBook && (
              <>
                <View style={styles.modalBookRow}>
                  <Image source={{ uri: selectedBook.coverImage }} style={styles.modalCover} contentFit="cover" />
                  <View style={styles.modalBookInfo}>
                    <Text style={styles.modalBookTitle}>{selectedBook.title}</Text>
                    <Text style={styles.modalBookAuthor}>by {selectedBook.author}</Text>
                    <Text style={styles.modalBookNote}>📌 Borrowing period: up to 14 days</Text>
                  </View>
                </View>
                <Text style={styles.modalBody}>
                  {"Your request will be sent to the inventory manager for approval. You'll be notified once approved."}
                </Text>
                <View style={styles.modalActions}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={() => setSelectedBook(null)}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.confirmBtn} onPress={handleRequestBorrow}>
                    <BookOpen size={16} color="#FFFFFF" />
                    <Text style={styles.confirmBtnText}>Request Borrow</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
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
  bannerCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    backgroundColor: Colors.primary + '14', marginHorizontal: 16, marginTop: 14,
    borderRadius: 12, padding: 14, borderWidth: 1, borderColor: Colors.primary + '30',
  },
  bannerText: { flex: 1, fontSize: 13, color: Colors.text, lineHeight: 19 },
  listContent: { padding: 16, paddingTop: 10 },
  row: { justifyContent: 'space-between' },
  bookCard: {
    flex: 1,
    maxWidth: '48%',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    marginBottom: 12,
    alignItems: 'center',
  },
  bookCover: {
    height: 160,
    aspectRatio: 2/3,
    borderRadius: 10,
    marginBottom: 8,
  },
  bookTitle: { fontSize: 13, fontWeight: '600' as const, color: Colors.text, textAlign: 'center', marginBottom: 2 },
  bookAuthor: { fontSize: 11, color: Colors.textMuted, textAlign: 'center', marginBottom: 8 },
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginBottom: 8,
  },
  statusBadgeText: { fontSize: 11, fontWeight: '600' as const },
  borrowBtn: {
    backgroundColor: Colors.primary, borderRadius: 8,
    paddingVertical: 8, paddingHorizontal: 14, width: '100%', alignItems: 'center',
  },
  borrowBtnDisabled: { backgroundColor: Colors.surfaceAlt },
  borrowBtnText: { fontSize: 13, fontWeight: '600' as const, color: '#FFFFFF' },
  borrowBtnTextDisabled: { color: Colors.textMuted },
  emptyState: { alignItems: 'center', paddingTop: 80 },
  emptyTitle: { fontSize: 18, fontWeight: '600' as const, color: Colors.textSecondary, marginTop: 16 },
  emptySubtext: { fontSize: 14, color: Colors.textMuted, marginTop: 4, textAlign: 'center', paddingHorizontal: 24 },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: Colors.surface, borderRadius: 20, padding: 24 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  modalTitle: { fontSize: 18, fontWeight: '700' as const, color: Colors.text },
  modalBookRow: { flexDirection: 'row', gap: 14, marginBottom: 16 },
  modalCover: { width: 70, height: 100, borderRadius: 10 },
  modalBookInfo: { flex: 1, justifyContent: 'center' },
  modalBookTitle: { fontSize: 15, fontWeight: '700' as const, color: Colors.text, marginBottom: 4 },
  modalBookAuthor: { fontSize: 13, color: Colors.textMuted, marginBottom: 8 },
  modalBookNote: { fontSize: 12, color: Colors.primary },
  modalBody: { fontSize: 13, color: Colors.textSecondary, lineHeight: 20, marginBottom: 20 },
  modalActions: { flexDirection: 'row', gap: 10 },
  cancelBtn: {
    flex: 1, alignItems: 'center', paddingVertical: 13, borderRadius: 12,
    backgroundColor: Colors.surfaceAlt, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  cancelBtnText: { fontSize: 14, fontWeight: '600' as const, color: Colors.textSecondary },
  confirmBtn: {
    flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 13, borderRadius: 12, backgroundColor: Colors.primary,
  },
  confirmBtnText: { fontSize: 14, fontWeight: '700' as const, color: '#FFFFFF' },
});
