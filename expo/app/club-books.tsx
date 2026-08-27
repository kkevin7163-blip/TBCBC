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
      `Your borrow request for "${selectedBook.title}" has been sent to the Club Librarian (Clara Muthoni). You'll be notified once it's approved.`
    );
  };

  const statusBadge = (req: BorrowRequest | undefined) => {
    if (!req) return null;
    const config = {
      pending: { icon: <Clock size={12} color="#E67E22" />, label: 'Pending Approval', bg: '#FFF8E7', color: '#E67E22' },
      approved: { icon: <CheckCircle size={12} color="#2D6A4F" />, label: 'Approved (14 Days)', bg: '#E8F5E9', color: '#2D6A4F' },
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

  const isLibrarianOrAdmin = user?.role === 'librarian' || user?.role === 'admin';

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Club Book Library</Text>
        {isLibrarianOrAdmin ? (
          <TouchableOpacity onPress={() => router.push('/manage-catalog' as any)} style={styles.adminActionBtn}>
            <Text style={styles.adminActionBtnText}>Manage</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      <View style={styles.bannerCard}>
        <BookOpen size={20} color="#0E7490" />
        <Text style={styles.bannerText}>
          Borrow books from our club library — free for members. Request below and our Club Librarian will review and approve.
        </Text>
      </View>

      {isLibrarianOrAdmin && (
        <View style={styles.librarianControls}>
          <TouchableOpacity
            style={styles.libControlBtn}
            onPress={() => router.push('/borrow-requests' as any)}
          >
            <Clock size={16} color="#0E7490" />
            <Text style={styles.libControlText}>
              Review Borrow Requests ({borrowRequests.filter(r => r.status === 'pending').length} pending)
            </Text>
          </TouchableOpacity>
        </View>
      )}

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
            <Text style={styles.emptySubtext}>{"The Club Librarian hasn't added any borrowable books yet."}</Text>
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
              <View style={styles.copiesPill}>
                <Text style={styles.copiesPillText}>{item.stock} {item.stock === 1 ? 'copy' : 'copies'} in library</Text>
              </View>

              {myReq && statusBadge(myReq)}

              <TouchableOpacity
                style={[styles.borrowBtn, !canRequest && styles.borrowBtnDisabled]}
                disabled={!canRequest}
                onPress={() => setSelectedBook(item)}
              >
                <Text style={[styles.borrowBtnText, !canRequest && styles.borrowBtnTextDisabled]}>
                  {myReq?.status === 'pending' ? 'Pending Approval' : myReq?.status === 'approved' ? 'Borrowed' : 'Borrow Book'}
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
                    <Text style={styles.modalBookStock}>📚 {selectedBook.stock} physical copies in club collection</Text>
                  </View>
                </View>
                <Text style={styles.modalBody}>
                  {"Your request will be sent to Club Librarian Clara Muthoni for approval. You'll be notified once approved."}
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
  adminActionBtn: {
    backgroundColor: '#0E7490',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  adminActionBtnText: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: '#FFFFFF',
  },
  librarianControls: {
    paddingHorizontal: 16,
    marginTop: 10,
  },
  libControlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0E749015',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#0E749030',
  },
  libControlText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: '#0E7490',
  },
  copiesPill: {
    backgroundColor: '#0E749015',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 8,
  },
  copiesPillText: {
    fontSize: 10,
    fontWeight: '700' as const,
    color: '#0E7490',
  },
  modalBookStock: {
    fontSize: 12,
    color: '#0E7490',
    fontWeight: '600' as const,
    marginTop: 2,
  },
});
