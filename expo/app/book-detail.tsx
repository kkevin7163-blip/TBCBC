import React, { useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Star,
  ShoppingCart,
  BookOpen,
  Clock,
  Check,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { formatKES } from '@/utils/currency';

export default function BookDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { addToCart, purchasedBookIds } = useAuth();
  const { catalog } = useApp();
  const buttonScale = useRef(new Animated.Value(1)).current;

  const book = catalog.find(b => b.id === id);
  const isPurchased = book ? purchasedBookIds.includes(book.id) : false;

  if (!book) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.notFound}>
          <Text style={styles.notFoundText}>Book not found</Text>
          <TouchableOpacity onPress={() => router.back()} style={styles.backLink}>
            <Text style={styles.backLinkText}>Go back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const handleAddToCart = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    addToCart(book);
    Alert.alert('Added to Cart', `"${book.title}" has been added to your cart.`);
  };

  const handlePressIn = () => {
    Animated.spring(buttonScale, { toValue: 0.95, useNativeDriver: true }).start();
  };
  const handlePressOut = () => {
    Animated.spring(buttonScale, { toValue: 1, friction: 3, useNativeDriver: true }).start();
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.heroSection}>
          <Image
            source={{ uri: book.coverImage }}
            style={styles.heroImage}
            contentFit="cover"
            transition={400}
          />
          <View style={styles.heroOverlay} />

          <TouchableOpacity
            style={[styles.backButton, { top: insets.top + 8 }]}
            onPress={() => router.back()}
          >
            <ArrowLeft size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.coverContainer}>
          <Image
            source={{ uri: book.coverImage }}
            style={styles.coverImage}
            contentFit="cover"
            transition={400}
          />
        </View>

        <View style={styles.infoSection}>
          <Text style={styles.title}>{book.title}</Text>
          <Text style={styles.author}>by {book.author}</Text>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Star size={16} color={Colors.accent} fill={Colors.accent} />
              <Text style={styles.metaText}>{book.rating}</Text>
            </View>
            <View style={styles.metaDot} />
            <View style={styles.metaItem}>
              <BookOpen size={16} color={Colors.textMuted} />
              <Text style={styles.metaText}>{book.pages} pages</Text>
            </View>
            <View style={styles.metaDot} />
            <View style={styles.metaItem}>
              <Clock size={16} color={Colors.textMuted} />
              <Text style={styles.metaText}>{book.publishedYear}</Text>
            </View>
          </View>

          <View style={styles.genreBadge}>
            <Text style={styles.genreText}>{book.genre}</Text>
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatKES(book.price)}</Text>
            {isPurchased && (
              <View style={styles.purchasedBadge}>
                <Check size={14} color={Colors.success} />
                <Text style={styles.purchasedText}>Purchased</Text>
              </View>
            )}
          </View>

          {book.stock <= 0 && (
            <View style={styles.stockStatusRow}>
              <View style={[styles.stockBadge, styles.stockBadgeOut]}>
                <Text style={styles.stockBadgeTextOut}>Out of Stock</Text>
              </View>
            </View>
          )}

          <Text style={styles.descriptionTitle}>About this book</Text>
          <Text style={styles.description}>{book.description}</Text>
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
        <Animated.View style={[styles.addToCartWrapper, { transform: [{ scale: buttonScale }] }]}>
          <TouchableOpacity
            style={[styles.addToCartButton, book.stock <= 0 && styles.addToCartDisabled]}
            onPress={handleAddToCart}
            onPressIn={book.stock > 0 ? handlePressIn : undefined}
            onPressOut={book.stock > 0 ? handlePressOut : undefined}
            disabled={book.stock <= 0}
            activeOpacity={0.9}
            testID="add-to-cart"
          >
            <ShoppingCart size={20} color={Colors.textLight} />
            <Text style={styles.addToCartText}>
              {book.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFoundText: {
    fontSize: 18,
    color: Colors.textSecondary,
    fontWeight: '600' as const,
  },
  backLink: {
    marginTop: 12,
  },
  backLinkText: {
    fontSize: 15,
    color: Colors.primary,
    fontWeight: '500' as const,
  },
  heroSection: {
    height: 220,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  backButton: {
    position: 'absolute',
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverContainer: {
    alignItems: 'center',
    marginTop: -80,
    marginBottom: 20,
  },
  coverImage: {
    width: 140,
    height: 210,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  infoSection: {
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: Colors.text,
    textAlign: 'center',
  },
  author: {
    fontSize: 15,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    gap: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '500' as const,
  },
  metaDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
  },
  genreBadge: {
    alignSelf: 'center',
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  genreText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    gap: 12,
  },
  price: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
  purchasedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
  },
  purchasedText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.success,
  },
  descriptionTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: Colors.text,
    marginTop: 28,
    marginBottom: 10,
  },
  description: {
    fontSize: 15,
    color: Colors.textSecondary,
    lineHeight: 24,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.cardBorder,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  addToCartWrapper: {
    flex: 1,
  },
  addToCartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
  },
  addToCartDisabled: {
    backgroundColor: Colors.textMuted,
    opacity: 0.6,
  },
  addToCartText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.textLight,
  },
  stockStatusRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
  },
  stockBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  stockBadgeOut: {
    backgroundColor: '#FDECEA',
    borderColor: '#C0392B',
  },
  stockBadgeTextOut: {
    color: '#C0392B',
    fontSize: 12,
    fontWeight: '700' as const,
    textTransform: 'uppercase' as const,
  },
  stockBadgeLow: {
    backgroundColor: '#FFF8E7',
    borderColor: '#E67E22',
  },
  stockBadgeTextLow: {
    color: '#E67E22',
    fontSize: 12,
    fontWeight: '600' as const,
  },
  stockBadgeIn: {
    backgroundColor: '#E8F5E9',
    borderColor: '#2D6A4F',
  },
  stockBadgeTextIn: {
    color: '#2D6A4F',
    fontSize: 12,
    fontWeight: '600' as const,
  },
});
