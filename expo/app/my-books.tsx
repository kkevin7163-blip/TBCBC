import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Plus, Trash2, ArrowLeftRight, Library } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { MyBook } from '@/types';

const conditionColors: Record<string, string> = {
  'new': '#2D6A4F',
  'like-new': '#3B82F6',
  'good': '#D4A843',
  'fair': '#E67E22',
};

function MyBookCard({ book, onRemove, onToggleSwap }: { book: MyBook; onRemove: () => void; onToggleSwap: () => void }) {
  return (
    <View style={styles.bookCard}>
      <Image
        source={{ uri: book.coverImage }}
        style={styles.bookCover}
        contentFit="cover"
        transition={300}
      />
      <View style={styles.bookInfo}>
        <Text style={styles.bookTitle} numberOfLines={2}>{book.title}</Text>
        <Text style={styles.bookAuthor}>{book.author}</Text>
        <View style={styles.badgeRow}>
          <View style={[styles.conditionBadge, { backgroundColor: conditionColors[book.condition] + '18' }]}>
            <Text style={[styles.conditionText, { color: conditionColors[book.condition] }]}>
              {book.condition}
            </Text>
          </View>
          <View style={styles.genreBadge}>
            <Text style={styles.genreText}>{book.genre}</Text>
          </View>
        </View>
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.swapToggle, book.availableForSwap && styles.swapToggleActive]}
            onPress={onToggleSwap}
          >
            <ArrowLeftRight size={14} color={book.availableForSwap ? Colors.textLight : Colors.primary} />
            <Text style={[styles.swapToggleText, book.availableForSwap && styles.swapToggleTextActive]}>
              {book.availableForSwap ? 'Swap On' : 'Swap Off'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.removeBtn} onPress={onRemove}>
            <Trash2 size={16} color={Colors.error} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export default function MyBooksScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { getUserBooks, removeMyBook, toggleSwapAvailability } = useApp();

  const myBooks = getUserBooks(user?.id ?? '');

  const handleRemove = (book: MyBook) => {
    Alert.alert('Remove Book', `Remove "${book.title}" from your collection?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          removeMyBook(book.id);
        },
      },
    ]);
  };

  const handleToggleSwap = (bookId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleSwapAvailability(bookId);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Books</Text>
        <TouchableOpacity onPress={() => router.push('/add-book')} style={styles.addButton}>
          <Plus size={22} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={myBooks}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <MyBookCard
            book={item}
            onRemove={() => handleRemove(item)}
            onToggleSwap={() => handleToggleSwap(item.id)}
          />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Library size={50} color={Colors.border} />
            <Text style={styles.emptyTitle}>No books yet</Text>
            <Text style={styles.emptySubtext}>Add books you own to your collection</Text>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => router.push('/add-book')}
            >
              <Text style={styles.emptyButtonText}>Add Your First Book</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardBorder,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  addButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
  },
  bookCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    marginBottom: 14,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  bookCover: {
    width: 90,
    height: 130,
  },
  bookInfo: {
    flex: 1,
    padding: 14,
  },
  bookTitle: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  bookAuthor: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  conditionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  conditionText: {
    fontSize: 10,
    fontWeight: '600' as const,
    textTransform: 'uppercase' as const,
  },
  genreBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: Colors.surfaceAlt,
  },
  genreText: {
    fontSize: 10,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  swapToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  swapToggleActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  swapToggleText: {
    fontSize: 12,
    fontWeight: '500' as const,
    color: Colors.primary,
  },
  swapToggleTextActive: {
    color: Colors.textLight,
  },
  removeBtn: {
    padding: 6,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 80,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 4,
  },
  emptyButton: {
    marginTop: 20,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: Colors.primary,
    borderRadius: 12,
  },
  emptyButtonText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textLight,
  },
});
