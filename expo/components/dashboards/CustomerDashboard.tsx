import React, { useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { BookOpen, Star, ChevronRight, Sparkles, Crown, ShoppingBag, ClipboardList } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { Book } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { RoleBanner, ActionCard, DashboardSection } from '@/components/DashboardShared';
import { formatKES } from '@/utils/currency';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const FEATURED_CARD_WIDTH = SCREEN_WIDTH - 80;

function BookCard({ book, size = 'medium' }: { book: Book; size?: 'medium' | 'small' }) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const isSmall = size === 'small';

  const handlePressIn = () => {
    Animated.spring(scaleAnim, { toValue: 0.95, useNativeDriver: true }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, friction: 3, useNativeDriver: true }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={[styles.bookCard, isSmall && styles.bookCardSmall]}
        onPress={() => router.push(`/book-detail?id=${book.id}`)}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        <Image
          source={{ uri: book.coverImage }}
          style={[styles.bookCover, isSmall && styles.bookCoverSmall]}
          contentFit="cover"
          transition={300}
        />
        <Text style={[styles.bookTitle, isSmall && styles.bookTitleSmall]} numberOfLines={2}>
          {book.title}
        </Text>
        <Text style={styles.bookAuthor} numberOfLines={1}>{book.author}</Text>
        <View style={styles.bookMeta}>
          <Star size={12} color={Colors.accent} fill={Colors.accent} />
          <Text style={styles.bookRating}>{book.rating}</Text>
          <Text style={styles.bookPrice}>{formatKES(book.price)}</Text>
        </View>
        <Text style={[styles.bookStockTag, book.stock <= book.minStock ? styles.bookStockLow : styles.bookStockIn]}>
          {book.stock <= 0 ? 'Out of stock' : book.stock <= book.minStock ? `Only ${book.stock} left!` : `${book.stock} in stock`}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function CustomerDashboard() {
  const { user, purchasedBookIds } = useAuth();
  const { announcements, catalog } = useApp();
  const featured = catalog.filter(b => b.isFeatured && !b.isBorrowable);
  const newArrivals = catalog.filter(b => b.isNewArrival && !b.isBorrowable);
  const bookOfMonth = catalog.find(b => b.isBookOfMonth && !b.isBorrowable);
  const latestAnnouncement = announcements[0];

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
      <RoleBanner
        roleLabel="Book Club Member"
        userName={user?.name ?? 'Reader'}
        roleColor="#1B4332"
        icon={<BookOpen size={18} color="#1B4332" />}
      />

      {latestAnnouncement && (
        <TouchableOpacity
          style={styles.announcementBanner}
          onPress={() => router.push('/(tabs)/announcements')}
          activeOpacity={0.9}
        >
          <View style={styles.announcementDot} />
          <View style={styles.announcementContent}>
            <Text style={styles.announcementLabel}>Latest</Text>
            <Text style={styles.announcementTitle} numberOfLines={1}>
              {latestAnnouncement.title}
            </Text>
          </View>
          <ChevronRight size={18} color={Colors.primary} />
        </TouchableOpacity>
      )}

      {bookOfMonth && (
        <TouchableOpacity
          style={styles.bookOfMonthCard}
          onPress={() => router.push(`/book-detail?id=${bookOfMonth.id}`)}
          activeOpacity={0.9}
        >
          <Image
            source={{ uri: bookOfMonth.coverImage }}
            style={styles.bomImage}
            contentFit="cover"
            transition={300}
          />
          <View style={styles.bomOverlay}>
            <View style={styles.bomBadge}>
              <Sparkles size={12} color={Colors.accent} />
              <Text style={styles.bomBadgeText}>February Pick</Text>
            </View>
            <Text style={styles.bomTitle}>{bookOfMonth.title}</Text>
            <Text style={styles.bomAuthor}>by {bookOfMonth.author}</Text>
            <Text style={styles.bomDesc} numberOfLines={2}>{bookOfMonth.description}</Text>
          </View>
        </TouchableOpacity>
      )}

      <DashboardSection title="Quick Actions">
        <ActionCard
          title="Browse Books"
          subtitle="Shop the club collection and buy books"
          icon={<ShoppingBag size={24} color="#1B4332" />}
          color="#1B4332"
          onPress={() => router.push('/(tabs)/shop')}
        />
        <ActionCard
          title="Club Book Library"
          subtitle="Borrow books approved by our Club Librarian"
          icon={<BookOpen size={24} color="#0E7490" />}
          color="#0E7490"
          onPress={() => router.push('/club-books' as any)}
        />
        <ActionCard
          title="My Orders"
          subtitle="View purchase history and track deliveries"
          icon={<ClipboardList size={24} color="#D4A843" />}
          color="#D4A843"
          onPress={() => router.push('/orders')}
          badge={purchasedBookIds.length > 0 ? `${purchasedBookIds.length}` : undefined}
        />
      </DashboardSection>

      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <Crown size={18} color={Colors.accent} />
          <Text style={styles.sectionTitle}>Featured Picks</Text>
        </View>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.featuredScroll}
        decelerationRate="fast"
        snapToInterval={FEATURED_CARD_WIDTH + 16}
      >
        {featured.map(book => (
          <TouchableOpacity
            key={book.id}
            style={styles.featuredCard}
            onPress={() => router.push(`/book-detail?id=${book.id}`)}
            activeOpacity={0.9}
          >
            <Image
              source={{ uri: book.coverImage }}
              style={styles.featuredImage}
              contentFit="cover"
              transition={300}
            />
            <View style={styles.featuredOverlay}>
              <Text style={styles.featuredTitle}>{book.title}</Text>
              <Text style={styles.featuredAuthor}>by {book.author}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>New Arrivals</Text>
        <TouchableOpacity onPress={() => router.push('/(tabs)/shop')}>
          <Text style={styles.seeAll}>See All</Text>
        </TouchableOpacity>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.booksScroll}
      >
        {newArrivals.map(book => (
          <BookCard key={book.id} book={book} />
        ))}
      </ScrollView>

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 24,
  },
  announcementBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 24,
    marginBottom: 24,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  announcementDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.accent,
    marginRight: 12,
  },
  announcementContent: {
    flex: 1,
  },
  announcementLabel: {
    fontSize: 11,
    color: Colors.accent,
    fontWeight: '600' as const,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  announcementTitle: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: '500' as const,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  seeAll: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '500' as const,
  },
  bookOfMonthCard: {
    marginHorizontal: 24,
    marginBottom: 28,
    borderRadius: 20,
    overflow: 'hidden',
    height: 220,
  },
  bomImage: {
    width: '100%',
    height: '100%',
  },
  bomOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    paddingTop: 50,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  bomBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 6,
  },
  bomBadgeText: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: Colors.accentLight,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  bomTitle: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: '#FFFFFF',
  },
  bomAuthor: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  bomDesc: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 6,
    lineHeight: 18,
  },
  featuredScroll: {
    paddingLeft: 24,
    paddingRight: 8,
    marginBottom: 28,
  },
  featuredCard: {
    width: FEATURED_CARD_WIDTH,
    height: 180,
    borderRadius: 20,
    overflow: 'hidden',
    marginRight: 16,
  },
  featuredImage: {
    width: '100%',
    height: '100%',
  },
  featuredOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 18,
    paddingTop: 40,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  featuredTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: '#FFFFFF',
  },
  featuredAuthor: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  booksScroll: {
    paddingLeft: 24,
    paddingRight: 8,
    marginBottom: 28,
  },
  bookCard: {
    width: 140,
    marginRight: 16,
  },
  bookCardSmall: {
    width: 120,
  },
  bookCover: {
    width: 140,
    height: 200,
    borderRadius: 12,
    backgroundColor: Colors.surfaceAlt,
  },
  bookCoverSmall: {
    width: 120,
    height: 170,
  },
  bookTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.text,
    marginTop: 10,
  },
  bookTitleSmall: {
    fontSize: 13,
  },
  bookAuthor: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  bookMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  bookRating: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500' as const,
  },
  bookPrice: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '600' as const,
    marginLeft: 'auto',
    flexShrink: 0,
  },
  bookStockTag: {
    fontSize: 10,
    fontWeight: '700' as const,
    marginTop: 4,
  },
  bookStockIn: {
    color: '#2D6A4F',
  },
  bookStockLow: {
    color: '#E67E22',
  },
});
