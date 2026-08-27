import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { Stack, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Search,
  BookOpen,
  ShoppingBag,
  ArrowLeftRight,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  MessageCircle,
  Mail,
  FileQuestion,
  Sparkles,
  PhoneCall,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
} from 'lucide-react-native';
import Colors from '@/constants/colors';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface FAQItem {
  id: string;
  category: 'borrowing' | 'buying' | 'swapping' | 'account' | 'payments';
  question: string;
  answer: string;
  badge?: string;
}

const FAQ_DATA: FAQItem[] = [
  // Borrowing (Librarian)
  {
    id: 'b1',
    category: 'borrowing',
    badge: 'Librarian & Library',
    question: 'How do I borrow a book from the Club Library?',
    answer: 'Navigate to "Club Book Library" from your Home screen or Profile. Browse the available borrowable titles, select a book, and tap "Request Borrow". Your request will be instantly routed to our Club Librarian for review and approval.',
  },
  {
    id: 'b2',
    category: 'borrowing',
    badge: 'Borrowing Rules',
    question: 'How long can I borrow a club book for?',
    answer: 'The standard borrowing period is 14 days (2 weeks). Once approved by the Librarian, your due date will be clearly displayed in the Club Library and under your profile notifications.',
  },
  {
    id: 'b3',
    category: 'borrowing',
    badge: 'Approval Process',
    question: 'Who approves my borrow requests?',
    answer: 'All borrow requests are personally reviewed and approved by our dedicated Club Librarian (Clara Muthoni) and authorized library administrators. You will see real-time updates as your request changes from Pending to Approved.',
  },
  {
    id: 'b4',
    category: 'borrowing',
    badge: 'Returns',
    question: 'How do I return a borrowed book?',
    answer: 'You can drop off your borrowed book at any TBC Reading Hub (Nairobi CBD Hub, Westlands Hub, or Kilimani Annex), or hand it over during monthly book club meetups. The Librarian will mark it as Returned in the system.',
  },
  // Buying & Shop
  {
    id: 's1',
    category: 'buying',
    badge: 'Stock & Purchasing',
    question: 'How do I know if a book is currently in stock?',
    answer: 'When browsing the Shop and viewing any book’s detail page, real-time stock levels are displayed (e.g. "In Stock: 24 copies", "Only 3 left!"). If a title is out of stock, the Add to Cart button is automatically disabled.',
  },
  {
    id: 's2',
    category: 'buying',
    badge: 'Delivery & Shipping',
    question: 'How does delivery work and how long does it take?',
    answer: 'When checking out, provide your delivery County, Town, and Street address. Orders are processed swiftly by our warehouse team and dispatched via TBC Logistics drivers. Standard delivery takes 1 to 3 business days.',
  },
  {
    id: 's3',
    category: 'buying',
    badge: 'Order Tracking',
    question: 'Where can I track my active orders?',
    answer: 'Go to your Profile tab and tap "My Orders". You can view real-time status updates (Pending Confirmation, Shipped, In-Transit, Delivered) along with direct delivery receipt confirmation.',
  },
  // Payments
  {
    id: 'p1',
    category: 'payments',
    badge: 'M-Pesa & Card',
    question: 'What payment methods are supported for book purchases?',
    answer: 'We accept mobile payments via M-Pesa (Till & Paybill transaction codes) and credit/debit cards. When you place an order, you can submit your 11-digit M-Pesa transaction reference in "My Orders" for swift verification by Finance.',
  },
  {
    id: 'p2',
    category: 'payments',
    badge: 'Security',
    question: 'Are my payments secure?',
    answer: 'Yes! All financial transactions are verified by our Finance department with dual-audit logging. You will receive an electronic receipt for every confirmed purchase.',
  },
  // Swapping
  {
    id: 'w1',
    category: 'swapping',
    badge: 'Community Swaps',
    question: 'How do book swaps work between club members?',
    answer: 'Members can list books from their personal collection that they’d like to trade in the "Swap" tab. Browse listings, send an offer with a book you own, and chat directly in the app to coordinate an exchange at the next meetup or via courier.',
  },
  {
    id: 'w2',
    category: 'swapping',
    badge: 'Swap Guidelines',
    question: 'What condition should swapped books be in?',
    answer: 'We encourage honest condition ratings: "New", "Like-New", "Good", or "Fair". Please include authentic photos and clear descriptions of any wear or notes.',
  },
  // Account
  {
    id: 'a1',
    category: 'account',
    badge: 'Profile & Roles',
    question: 'How do I edit my profile or contact information?',
    answer: 'Open the Profile tab, tap "Edit Profile", and you can update your Display Name and Phone Number. Your email remains your permanent account identity.',
  },
  {
    id: 'a2',
    category: 'account',
    badge: 'Member Approval',
    question: 'Why does a newly registered account require approval?',
    answer: 'To maintain a trusted, safe, and spam-free reading community, newly registered customer accounts are reviewed and approved by administrators before full platform access is granted.',
  },
];

const CATEGORIES = [
  { id: 'all', label: 'All Topics', icon: Sparkles },
  { id: 'borrowing', label: 'Borrowing & Library', icon: BookOpen },
  { id: 'buying', label: 'Buying & Stock', icon: ShoppingBag },
  { id: 'payments', label: 'Payments', icon: ShieldCheck },
  { id: 'swapping', label: 'Book Swaps', icon: ArrowLeftRight },
  { id: 'account', label: 'Account', icon: HelpCircle },
];

export default function HelpScreen() {
  const insets = useSafeAreaInsets();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>('b1');

  const toggleExpand = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedId(prev => (prev === id ? null : id));
  };

  const filteredFAQs = useMemo(() => {
    return FAQ_DATA.filter(item => {
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
      const query = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !query ||
        item.question.toLowerCase().includes(query) ||
        item.answer.toLowerCase().includes(query) ||
        (item.badge && item.badge.toLowerCase().includes(query));
      return matchesCategory && matchesQuery;
    });
  }, [selectedCategory, searchQuery]);

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Help & Support</Text>
        <TouchableOpacity onPress={() => router.push('/contact' as any)} style={styles.contactBtn}>
          <MessageCircle size={20} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Banner */}
        <View style={styles.heroCard}>
          <View style={styles.heroIconBadge}>
            <HelpCircle size={28} color="#FFFFFF" />
          </View>
          <Text style={styles.heroTitle}>How can we help you today?</Text>
          <Text style={styles.heroSubtitle}>
            Find quick answers to common questions regarding borrowing, purchasing, book swaps, and account settings.
          </Text>

          {/* Search Bar */}
          <View style={styles.searchBox}>
            <Search size={18} color={Colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search help topics or keywords..."
              placeholderTextColor={Colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </View>

        {/* Quick Help Guides */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Step-by-Step Guides</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.guidesScroll}
        >
          <GuideCard
            title="How to Borrow"
            desc="Browse library, select book, submit request to Librarian Clara, and pick up in 14-day cycle."
            icon={<BookOpen size={20} color="#0E7490" />}
            color="#0E7490"
            onPress={() => router.push('/club-books' as any)}
          />
          <GuideCard
            title="How to Buy"
            desc="Explore shop catalog, check remaining stock, add to cart, and checkout with M-Pesa or card."
            icon={<ShoppingBag size={20} color="#1B4332" />}
            color="#1B4332"
            onPress={() => router.push('/(tabs)/shop')}
          />
          <GuideCard
            title="How to Swap"
            desc="List books you own, review incoming offers from members, and trade books at meetups."
            icon={<ArrowLeftRight size={20} color="#D4A843" />}
            color="#D4A843"
            onPress={() => router.push('/(tabs)/swap')}
          />
        </ScrollView>

        {/* Category Filters */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
          <Text style={styles.resultsCount}>{filteredFAQs.length} questions</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesScroll}
        >
          {CATEGORIES.map(cat => {
            const IconComponent = cat.icon;
            const isActive = selectedCategory === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.categoryChip, isActive && styles.categoryChipActive]}
                onPress={() => setSelectedCategory(cat.id)}
              >
                <IconComponent size={14} color={isActive ? '#FFFFFF' : Colors.textSecondary} />
                <Text style={[styles.categoryChipText, isActive && styles.categoryChipTextActive]}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* FAQs Accordion */}
        <View style={styles.faqList}>
          {filteredFAQs.map(faq => {
            const isExpanded = expandedId === faq.id;
            return (
              <TouchableOpacity
                key={faq.id}
                style={[styles.faqCard, isExpanded && styles.faqCardExpanded]}
                onPress={() => toggleExpand(faq.id)}
                activeOpacity={0.85}
              >
                <View style={styles.faqHeader}>
                  <View style={styles.faqHeaderLeft}>
                    {faq.badge && (
                      <View style={styles.faqBadge}>
                        <Text style={styles.faqBadgeText}>{faq.badge}</Text>
                      </View>
                    )}
                    <Text style={styles.faqQuestion}>{faq.question}</Text>
                  </View>
                  <View style={[styles.expandIcon, isExpanded && styles.expandIconRotated]}>
                    {isExpanded ? (
                      <ChevronUp size={20} color={Colors.primary} />
                    ) : (
                      <ChevronDown size={20} color={Colors.textMuted} />
                    )}
                  </View>
                </View>

                {isExpanded && (
                  <View style={styles.faqBody}>
                    <View style={styles.faqDivider} />
                    <Text style={styles.faqAnswer}>{faq.answer}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}

          {filteredFAQs.length === 0 && (
            <View style={styles.emptyState}>
              <FileQuestion size={44} color={Colors.border} />
              <Text style={styles.emptyTitle}>No answers found</Text>
              <Text style={styles.emptySubtitle}>
                Try searching with different keywords or contact our team directly.
              </Text>
            </View>
          )}
        </View>

        {/* Contact Us Callout */}
        <View style={styles.contactCallout}>
          <View style={styles.calloutIcon}>
            <Mail size={24} color={Colors.primary} />
          </View>
          <View style={styles.calloutTextContainer}>
            <Text style={styles.calloutTitle}>Still need assistance?</Text>
            <Text style={styles.calloutDesc}>
              Our friendly Librarian and support team are here to help with any inquiries.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.calloutBtn}
            onPress={() => router.push('/contact' as any)}
          >
            <Text style={styles.calloutBtnText}>Contact Us</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

function GuideCard({
  title,
  desc,
  icon,
  color,
  onPress,
}: {
  title: string;
  desc: string;
  icon: React.ReactNode;
  color: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.guideCard} onPress={onPress} activeOpacity={0.85}>
      <View style={[styles.guideIconWrap, { backgroundColor: color + '15' }]}>{icon}</View>
      <Text style={styles.guideTitle}>{title}</Text>
      <Text style={styles.guideDesc} numberOfLines={3}>
        {desc}
      </Text>
      <Text style={[styles.guideLink, { color }]}>View Section →</Text>
    </TouchableOpacity>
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
    fontWeight: '700' as const,
    color: Colors.text,
  },
  contactBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingBottom: 24,
  },
  heroCard: {
    backgroundColor: Colors.primary,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 20,
    padding: 20,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  heroIconBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: '#FFFFFF',
    marginBottom: 6,
  },
  heroSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    lineHeight: 19,
    marginBottom: 16,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    marginLeft: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginTop: 24,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  resultsCount: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '500' as const,
  },
  guidesScroll: {
    paddingHorizontal: 16,
    gap: 12,
  },
  guideCard: {
    width: 200,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 2,
  },
  guideIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  guideTitle: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 4,
  },
  guideDesc: {
    fontSize: 12,
    color: Colors.textMuted,
    lineHeight: 17,
    marginBottom: 12,
    minHeight: 50,
  },
  guideLink: {
    fontSize: 12,
    fontWeight: '700' as const,
  },
  categoriesScroll: {
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 16,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  categoryChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  categoryChipTextActive: {
    color: '#FFFFFF',
  },
  faqList: {
    paddingHorizontal: 16,
    gap: 10,
  },
  faqCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  faqCardExpanded: {
    borderColor: Colors.primary + '60',
    backgroundColor: Colors.surface,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  faqHeaderLeft: {
    flex: 1,
  },
  faqBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: Colors.surfaceAlt,
    marginBottom: 6,
  },
  faqBadgeText: {
    fontSize: 10,
    fontWeight: '700' as const,
    color: Colors.primary,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  faqQuestion: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.text,
    lineHeight: 20,
  },
  expandIcon: {
    marginTop: 2,
  },
  expandIconRotated: {
    transform: [{ rotate: '0deg' }],
  },
  faqBody: {
    marginTop: 10,
  },
  faqDivider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginBottom: 10,
  },
  faqAnswer: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.textSecondary,
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
  },
  contactCallout: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    marginTop: 24,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 12,
  },
  calloutIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calloutTextContainer: {
    flex: 1,
  },
  calloutTitle: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  calloutDesc: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
    lineHeight: 16,
  },
  calloutBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  calloutBtnText: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: '#FFFFFF',
  },
});
