import React, { useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, Alert, Modal, TextInput, Switch,
} from 'react-native';
import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Plus, Trash2, Edit3, Save, X, BookMarked } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useApp } from '@/contexts/AppContext';

import { Book } from '@/types';
import { formatKES } from '@/utils/currency';

const BLANK_BOOK: Partial<Book> = {
  title: '',
  author: '',
  price: 0,
  cost: 0,
  coverImage: '',
  description: '',
  genre: '',
  rating: 4.0,
  pages: 0,
  publishedYear: new Date().getFullYear(),
  isFeatured: false,
  isNewArrival: true,
  stock: 10,
  minStock: 5,
  isBorrowable: false,
};

export default function ManageCatalogScreen() {
  const insets = useSafeAreaInsets();
  const { catalog, addBookToCatalog, updateBookInCatalog, removeBookFromCatalog } = useApp();
  const [editingBook, setEditingBook] = useState<Partial<Book> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'borrowable' | 'shop'>('all');

  const filtered = catalog.filter(b => {
    const matchesSearch =
      b.title.toLowerCase().includes(search.toLowerCase()) ||
      b.author.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (filterType === 'borrowable') return b.isBorrowable;
    if (filterType === 'shop') return !b.isBorrowable;
    return true;
  });

  const handleOpenNew = () => {
    setEditingBook({
      ...BLANK_BOOK,
      id: `book-${Date.now()}`,
      isBorrowable: filterType === 'borrowable',
    });
    setIsNew(true);
  };

  const handleOpenEdit = (book: Book) => {
    setEditingBook({ ...book });
    setIsNew(false);
  };

  const handleSave = () => {
    if (!editingBook) return;
    if (!editingBook.title?.trim() || !editingBook.author?.trim() || !editingBook.coverImage?.trim()) {
      Alert.alert('Missing Fields', 'Title, Author, and Photo URL are required.');
      return;
    }
    if (isNew) {
      addBookToCatalog(editingBook as Book);
      Alert.alert('Added!', `"${editingBook.title}" has been added to the catalog.`);
    } else {
      if (!editingBook.id) return;
      updateBookInCatalog(editingBook.id, editingBook);
      Alert.alert('Updated!', `"${editingBook.title}" has been updated.`);
    }
    setEditingBook(null);
  };

  const handleDelete = (book: Book) => {
    Alert.alert(
      'Delete Book',
      `Remove "${book.title}" from the catalog? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: () => {
            removeBookFromCatalog(book.id);
            Alert.alert('Deleted', `"${book.title}" has been removed from the catalog.`);
          }
        },
      ]
    );
  };

  const updateField = (field: keyof Book, value: any) => {
    setEditingBook(prev => prev ? { ...prev, [field]: value } : prev);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Manage Catalog</Text>
        <TouchableOpacity style={styles.addBtn} onPress={handleOpenNew}>
          <Plus size={20} color={Colors.textLight} />
        </TouchableOpacity>
      </View>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search books or authors..."
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterChipsRow}>
        {(['all', 'borrowable', 'shop'] as const).map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.filterChip, filterType === t && styles.filterChipActive]}
            onPress={() => setFilterType(t)}
          >
            <Text style={[styles.filterChipText, filterType === t && styles.filterChipTextActive]}>
              {t === 'all'
                ? `All Books (${catalog.length})`
                : t === 'borrowable'
                ? `📚 Borrowable (${catalog.filter(b => b.isBorrowable).length})`
                : `🛍️ Shop Only (${catalog.filter(b => !b.isBorrowable).length})`}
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
            <BookMarked size={50} color={Colors.border} />
            <Text style={styles.emptyTitle}>No books found</Text>
            <Text style={styles.emptySubtext}>Tap the + button to add a new book.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.bookRow}>
            <Image source={{ uri: item.coverImage }} style={styles.bookCover} contentFit="cover" />
            <View style={styles.bookInfo}>
              <Text style={styles.bookTitle} numberOfLines={1}>{item.title}</Text>
              <Text style={styles.bookAuthor}>{item.author}</Text>
              <Text style={styles.bookPrice}>{formatKES(item.price)} · Stock: {item.stock}</Text>
              {item.isBorrowable && (
                <View style={styles.borrowBadge}>
                  <Text style={styles.borrowBadgeText}>📚 Borrowable</Text>
                </View>
              )}
            </View>
            <View style={styles.rowActions}>
              <TouchableOpacity style={styles.editIconBtn} onPress={() => handleOpenEdit(item)}>
                <Edit3 size={16} color={Colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.deleteIconBtn} onPress={() => handleDelete(item)}>
                <Trash2 size={16} color="#C0392B" />
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      {/* Edit / Add Modal */}
      <Modal visible={!!editingBook} transparent animationType="slide" onRequestClose={() => setEditingBook(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{isNew ? 'Add New Book' : 'Edit Book'}</Text>
              <TouchableOpacity onPress={() => setEditingBook(null)}>
                <X size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <FlatList
              data={[1]}
              keyExtractor={() => 'form'}
              showsVerticalScrollIndicator={false}
              renderItem={() => (
                <View>
                  {([
                    { label: 'Title *', field: 'title', placeholder: 'e.g. The Great Gatsby' },
                    { label: 'Author *', field: 'author', placeholder: 'e.g. F. Scott Fitzgerald' },
                    { label: 'Photo URL *', field: 'coverImage', placeholder: 'https://...' },
                    { label: 'Description / Summary', field: 'description', placeholder: 'Brief description of the book', multiline: true },
                    { label: 'Genre', field: 'genre', placeholder: 'e.g. Fiction' },
                    { label: 'Price (KES)', field: 'price', placeholder: '1500', numeric: true },
                    { label: 'Cost (KES)', field: 'cost', placeholder: '750', numeric: true },
                    { label: 'Stock', field: 'stock', placeholder: '20', numeric: true },
                    { label: 'Min Stock', field: 'minStock', placeholder: '5', numeric: true },
                    { label: 'Pages', field: 'pages', placeholder: '320', numeric: true },
                    { label: 'Published Year', field: 'publishedYear', placeholder: '2024', numeric: true },
                  ] as any[]).map(({ label, field, placeholder, multiline, numeric }) => (
                    <View key={field} style={styles.formGroup}>
                      <Text style={styles.formLabel}>{label}</Text>
                      <TextInput
                        style={[styles.formInput, multiline && styles.formInputMulti]}
                        placeholder={placeholder}
                        placeholderTextColor={Colors.textMuted}
                        value={String((editingBook as any)?.[field] ?? '')}
                        onChangeText={v => updateField(field, numeric ? (parseFloat(v) || 0) : v)}
                        multiline={!!multiline}
                        numberOfLines={multiline ? 3 : 1}
                        keyboardType={numeric ? 'numeric' : 'default'}
                      />
                    </View>
                  ))}

                  {/* Toggles */}
                  <View style={styles.toggleRow}>
                    <Text style={styles.formLabel}>Borrowable (Club Library)</Text>
                    <Switch
                      value={!!editingBook?.isBorrowable}
                      onValueChange={v => updateField('isBorrowable', v)}
                      trackColor={{ false: Colors.surfaceAlt, true: Colors.primary + '80' }}
                      thumbColor={editingBook?.isBorrowable ? Colors.primary : Colors.textMuted}
                    />
                  </View>
                  <View style={styles.toggleRow}>
                    <Text style={styles.formLabel}>Featured</Text>
                    <Switch
                      value={!!editingBook?.isFeatured}
                      onValueChange={v => updateField('isFeatured', v)}
                      trackColor={{ false: Colors.surfaceAlt, true: Colors.primary + '80' }}
                      thumbColor={editingBook?.isFeatured ? Colors.primary : Colors.textMuted}
                    />
                  </View>
                  <View style={styles.toggleRow}>
                    <Text style={styles.formLabel}>New Arrival</Text>
                    <Switch
                      value={!!editingBook?.isNewArrival}
                      onValueChange={v => updateField('isNewArrival', v)}
                      trackColor={{ false: Colors.surfaceAlt, true: Colors.primary + '80' }}
                      thumbColor={editingBook?.isNewArrival ? Colors.primary : Colors.textMuted}
                    />
                  </View>

                  <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                    <Save size={18} color="#FFFFFF" />
                    <Text style={styles.saveBtnText}>{isNew ? 'Add to Catalog' : 'Save Changes'}</Text>
                  </TouchableOpacity>
                  <View style={{ height: 24 }} />
                </View>
              )}
            />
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
  addBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  searchRow: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 4 },
  searchInput: {
    backgroundColor: Colors.surface, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10,
    fontSize: 14, color: Colors.text, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  filterChipsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '500' as const,
    color: Colors.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700' as const,
  },
  listContent: { padding: 16 },
  bookRow: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface,
    borderRadius: 14, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  bookCover: { width: 44, height: 64, borderRadius: 8 },
  bookInfo: { flex: 1, marginLeft: 12 },
  bookTitle: { fontSize: 14, fontWeight: '600' as const, color: Colors.text },
  bookAuthor: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  bookPrice: { fontSize: 12, color: Colors.primary, fontWeight: '500' as const, marginTop: 2 },
  borrowBadge: { marginTop: 4 },
  borrowBadgeText: { fontSize: 11, color: '#2980B9', fontWeight: '600' as const },
  rowActions: { flexDirection: 'column', gap: 8, marginLeft: 8 },
  editIconBtn: {
    width: 34, height: 34, borderRadius: 17, backgroundColor: Colors.primary + '15',
    alignItems: 'center', justifyContent: 'center',
  },
  deleteIconBtn: {
    width: 34, height: 34, borderRadius: 17, backgroundColor: '#FDECEA',
    alignItems: 'center', justifyContent: 'center',
  },
  emptyState: { alignItems: 'center', paddingTop: 80 },
  emptyTitle: { fontSize: 18, fontWeight: '600' as const, color: Colors.textSecondary, marginTop: 16 },
  emptySubtext: { fontSize: 14, color: Colors.textMuted, marginTop: 4, textAlign: 'center' },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: Colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: '700' as const, color: Colors.text },
  formGroup: { marginBottom: 14 },
  formLabel: { fontSize: 13, fontWeight: '600' as const, color: Colors.textSecondary, marginBottom: 6 },
  formInput: {
    backgroundColor: Colors.surfaceAlt, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10,
    fontSize: 14, color: Colors.text, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  formInputMulti: { minHeight: 80, textAlignVertical: 'top' },
  toggleRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 12, borderTopWidth: 1, borderTopColor: Colors.divider,
  },
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 15, marginTop: 20,
  },
  saveBtnText: { fontSize: 16, fontWeight: '700' as const, color: '#FFFFFF' },
});
