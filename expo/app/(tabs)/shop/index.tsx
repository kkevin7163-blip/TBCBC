import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Animated,
  FlatList,
} from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search, Star, ShoppingCart, X } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { genres } from '@/mocks/books';
import { Book } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { formatKES } from '@/utils/currency';

function ShopBookCard({ book }: { book: Book }) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const renderStockBadge = () => {
    if (book.stock === 0) {
      return (
        <View style={styles.stockBadgeOut}>
          <Text style={styles.stockBadgeTextOut}>Out of Stock</Text>
        </View>
      );
    }
    if (book.stock <= book.minStock) {
      return (
        <View style={styles.stockBadgeLow}>
          <Text style={styles.stockBadgeTextLow}>⚡ Only {book.stock} left!</Text>
        </View>
      );
    }
    return (
      <View style={styles.stockBadgeIn}>
        <Text style={styles.stockBadgeTextIn}>✓ {book.stock} in stock</Text>
      </View>
    );
  };

  return (
    <Animated.View style={[styles.shopCard, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        style={styles.shopCardInner}
        onPress={() => router.push(`/book-detail?id=${book.id}`)}
        onPressIn={() => Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true }).start()}
        onPressOut={() => Animated.spring(scaleAnim, { toValue: 1, friction: 3, useNativeDriver: true }).start()}
        activeOpacity={1}
        testID={`shop-book-${book.id}`}
      >
        <View style={styles.coverWrapper}>
          <Image
            source={{ uri: book.coverImage }}
            style={styles.shopCover}
            contentFit="cover"
            transition={300}
          />
          {book.stock === 0 && (
            <View style={styles.outOfStockBadge}>
              <Text style={styles.outOfStockText}>Out of Stock</Text>
            </View>
          )}
        </View>
        <View style={styles.shopCardInfo}>
          <View style={styles.genreStockRow}>
            <Text style={styles.shopGenre}>{book.genre}</Text>
            {renderStockBadge()}
          </View>
          <Text style={styles.shopTitle} numberOfLines={2}>{book.title}</Text>
          <Text style={styles.shopAuthor}>{book.author}</Text>
          <View style={styles.shopBottom}>
            <View style={styles.ratingRow}>
              <Star size={13} color={Colors.accent} fill={Colors.accent} />
              <Text style={styles.ratingText}>{book.rating}</Text>
              <Text style={styles.pagesText}>{book.pages} pages</Text>
            </View>
            <Text style={styles.shopPrice}>{formatKES(book.price)}</Text>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function ShopScreen() {
  const insets = useSafeAreaInsets();
  const { catalog } = useApp();
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const { cartCount } = useAuth();

  const filteredBooks = useCallback(() => {
    let result = catalog.filter(b => !b.isBorrowable);
    if (selectedGenre !== 'All') {
      result = result.filter(b => b.genre === selectedGenre);
    }
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        b => b.title.toLowerCase().includes(query) || b.author.toLowerCase().includes(query)
      );
    }
    return result;
  }, [catalog, selectedGenre, searchQuery]);

  const displayBooks = filteredBooks();

  const renderBook = useCallback(({ item }: { item: Book }) => (
    <ShopBookCard book={item} />
  ), []);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Shop</Text>
        <TouchableOpacity
          style={styles.cartButton}
          onPress={() => router.push('/cart')}
          testID="cart-button"
        >
          <ShoppingCart size={22} color={Colors.primary} />
          {cartCount > 0 && (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{cartCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Search size={18} color={Colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search books or authors..."
          placeholderTextColor={Colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          testID="search-input"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <X size={18} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.genreContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.genreScroll}
        >
          {genres.map(genre => (
            <TouchableOpacity
              key={genre}
              style={[styles.genreChip, selectedGenre === genre && styles.genreChipActive]}
              onPress={() => setSelectedGenre(genre)}
            >
              <Text style={[styles.genreText, selectedGenre === genre && styles.genreTextActive]}>
                {genre}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={displayBooks}
        renderItem={renderBook}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No books found</Text>
            <Text style={styles.emptySubtext}>Try a different search or category</Text>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  cartButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: Colors.accent,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadgeText: {
    fontSize: 10,
    fontWeight: '700' as const,
    color: Colors.textLight,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 24,
    marginTop: 12,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
    paddingVertical: 14,
    marginLeft: 10,
  },
  genreContainer: {
    marginTop: 16,
    marginBottom: 8,
  },
  genreScroll: {
    paddingHorizontal: 24,
    gap: 8,
  },
  genreChip: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  genreChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  genreText: {
    fontSize: 13,
    fontWeight: '500' as const,
    color: Colors.textSecondary,
  },
  genreTextActive: {
    color: Colors.textLight,
  },
  listContent: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 24,
  },
  shopCard: {
    marginBottom: 16,
  },
  shopCardInner: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  coverWrapper: {
    width: 100,
    height: 140,
    position: 'relative',
  },
  shopCover: {
    width: 100,
    height: 140,
  },
  outOfStockBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outOfStockText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700' as const,
    textTransform: 'uppercase' as const,
    textAlign: 'center',
    paddingHorizontal: 4,
  },
  shopCardInfo: {
    flex: 1,
    padding: 14,
    justifyContent: 'space-between',
  },
  genreStockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stockBadgeIn: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  stockBadgeTextIn: {
    fontSize: 10,
    fontWeight: '700' as const,
    color: '#2D6A4F',
  },
  stockBadgeLow: {
    backgroundColor: '#FFF8E7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  stockBadgeTextLow: {
    fontSize: 10,
    fontWeight: '700' as const,
    color: '#E67E22',
  },
  stockBadgeOut: {
    backgroundColor: '#FDECEA',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  stockBadgeTextOut: {
    fontSize: 10,
    fontWeight: '700' as const,
    color: '#C0392B',
  },
  shopGenre: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: Colors.accent,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  shopTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.text,
    marginTop: 4,
  },
  shopAuthor: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 2,
  },
  shopBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  ratingText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500' as const,
  },
  pagesText: {
    fontSize: 11,
    color: Colors.textMuted,
    marginLeft: 4,
  },
  shopPrice: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.primary,
    flexShrink: 0,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  emptySubtext: {
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 4,
  },
});
