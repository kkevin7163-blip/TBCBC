import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Image } from 'expo-image';
import { Stack, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  BookOpen,
  Users,
  Award,
  Sparkles,
  Heart,
  Globe,
  MapPin,
  Library,
  ShoppingBag,
  ArrowLeftRight,
  Calendar,
  CheckCircle2,
  PhoneCall,
  Mail,
} from 'lucide-react-native';
import Colors from '@/constants/colors';

interface StatItem {
  value: string;
  label: string;
  sub: string;
}

const IMPACT_STATS: StatItem[] = [
  { value: '1,500+', label: 'Active Readers', sub: 'Growing literary community' },
  { value: '14,000+', label: 'Books Circulated', sub: 'Purchased, borrowed & swapped' },
  { value: '48+', label: 'Meetups & Events', sub: 'Author discussions & book chats' },
  { value: '99.4%', label: 'Happy Readers', sub: '5-star community rating' },
];

const PILLARS = [
  {
    icon: <Library size={24} color="#0E7490" />,
    color: '#0E7490',
    title: 'Free Club Borrowing Library',
    desc: 'Our curated collection of physical books accessible to all club members free of charge, managed directly by our Club Librarian.',
  },
  {
    icon: <ShoppingBag size={24} color="#1B4332" />,
    color: '#1B4332',
    title: 'Curated Bookshop',
    desc: 'Handpicked bestsellers, African contemporary literature, classics, and non-fiction with transparent stock availability.',
  },
  {
    icon: <ArrowLeftRight size={24} color="#D4A843" />,
    color: '#D4A843',
    title: 'Peer-to-Peer Swapping',
    desc: 'Keep stories in motion by trading books directly with fellow passionate readers in a friendly, zero-waste cycle.',
  },
  {
    icon: <Calendar size={24} color="#2980B9" />,
    color: '#2980B9',
    title: 'Literary Gatherings & Meetups',
    desc: 'Monthly in-person and hybrid meetups, author Q&As, workshops, and deep-dive philosophical discussions.',
  },
];

const TEAM_MEMBERS = [
  {
    name: 'Clara Muthoni',
    role: 'Head Librarian',
    dept: 'Library Services',
    bio: 'Oversees the club book collection, manages borrowable acquisitions, and ensures smooth 14-day borrowing cycles for all members.',
    image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=400&fit=crop',
  },
  {
    name: 'Marcus Bell',
    role: 'Community & Events Manager',
    dept: 'Events & Logistics',
    bio: 'Curates inspiring venue spaces, coordinates monthly reading meetups, and bridges reader connections.',
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop',
  },
  {
    name: 'Elena Rodriguez',
    role: 'Finance & Operations Lead',
    dept: 'Finance & Strategy',
    bio: 'Maintains financial transparency, verifies member payments, and coordinates supplier orders.',
    image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&h=400&fit=crop',
  },
  {
    name: 'David Park',
    role: 'Inventory & Catalog Specialist',
    dept: 'Warehouse & Fulfillment',
    bio: 'Guarantees accurate real-time stock levels, quality packaging, and seamless warehouse operations.',
    image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop',
  },
];

export default function AboutScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>About Us</Text>
        <TouchableOpacity onPress={() => router.push('/contact' as any)} style={styles.contactBtn}>
          <Mail size={18} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Hero Section */}
        <View style={styles.heroSection}>
          <View style={styles.heroBadge}>
            <Sparkles size={14} color={Colors.accent} />
            <Text style={styles.heroBadgeText}>Since 2023 · Kenya</Text>
          </View>
          <Text style={styles.heroHeadline}>Cultivating a Vibrant Culture of Reading & Discovery</Text>
          <Text style={styles.heroBody}>
            Text Book Centre (TBC) is Kenya&apos;s premier bookstore, educational supplier, and literary ecosystem — uniting passionate readers, students, educators, and authors through books, borrowing, swaps, and meaningful gatherings.
          </Text>
        </View>

        {/* Mission & Vision Cards */}
        <View style={styles.missionContainer}>
          <View style={styles.missionCard}>
            <View style={[styles.cardIconWrap, { backgroundColor: '#1B433215' }]}>
              <Heart size={22} color="#1B4332" />
            </View>
            <Text style={styles.cardTitle}>Our Mission</Text>
            <Text style={styles.cardBody}>
              To make quality literature accessible, affordable, and engaging for every reader while fostering lifelong intellectual friendships.
            </Text>
          </View>

          <View style={styles.missionCard}>
            <View style={[styles.cardIconWrap, { backgroundColor: '#D4A84315' }]}>
              <Globe size={22} color="#D4A843" />
            </View>
            <Text style={styles.cardTitle}>Our Vision</Text>
            <Text style={styles.cardBody}>
              To become East Africa’s most connected reading ecosystem, driving educational curiosity and cultural storytelling.
            </Text>
          </View>
        </View>

        {/* Impact Numbers */}
        <View style={styles.statsSection}>
          <Text style={styles.sectionHeaderTitle}>Our Community in Numbers</Text>
          <View style={styles.statsGrid}>
            {IMPACT_STATS.map((stat, idx) => (
              <View key={idx} style={styles.statTile}>
                <Text style={styles.statNumber}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
                <Text style={styles.statSub}>{stat.sub}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Core Pillars */}
        <View style={styles.pillarsSection}>
          <Text style={styles.sectionHeaderTitle}>What We Offer</Text>
          <Text style={styles.sectionHeaderSub}>Four essential pillars powering your reading experience</Text>

          <View style={styles.pillarCardsList}>
            {PILLARS.map((pillar, i) => (
              <View key={i} style={styles.pillarCard}>
                <View style={[styles.pillarIconWrap, { backgroundColor: pillar.color + '18' }]}>
                  {pillar.icon}
                </View>
                <View style={styles.pillarInfo}>
                  <Text style={styles.pillarTitle}>{pillar.title}</Text>
                  <Text style={styles.pillarDesc}>{pillar.desc}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* The Team & Librarian */}
        <View style={styles.teamSection}>
          <Text style={styles.sectionHeaderTitle}>Meet the Team</Text>
          <Text style={styles.sectionHeaderSub}>The dedicated team behind your library and reading journey</Text>

          <View style={styles.teamList}>
            {TEAM_MEMBERS.map((member, i) => (
              <View key={i} style={styles.memberCard}>
                <Image source={{ uri: member.image }} style={styles.memberImage} contentFit="cover" />
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>{member.name}</Text>
                  <Text style={styles.memberRole}>{member.role}</Text>
                  <Text style={styles.memberDept}>{member.dept}</Text>
                  <Text style={styles.memberBio}>{member.bio}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Hub Locations */}
        <View style={styles.locationsSection}>
          <Text style={styles.sectionHeaderTitle}>Reading Hubs & Library Pickup</Text>
          <View style={styles.hubCard}>
            <View style={styles.hubHeader}>
              <MapPin size={20} color={Colors.primary} />
              <Text style={styles.hubName}>Nairobi Flagship Reading Hub</Text>
            </View>
            <Text style={styles.hubAddress}>4th Floor, Kimathi Street, Nairobi Central Business District</Text>
            <Text style={styles.hubHours}>⏰ Mon – Sat: 8:00 AM – 7:00 PM | Sun: 10:00 AM – 4:00 PM</Text>
          </View>

          <View style={styles.hubCard}>
            <View style={styles.hubHeader}>
              <MapPin size={20} color="#2980B9" />
              <Text style={styles.hubName}>Westlands Cultural & Book Annex</Text>
            </View>
            <Text style={styles.hubAddress}>Sarit Centre Area, Parklands Road, Westlands, Nairobi</Text>
            <Text style={styles.hubHours}>⏰ Mon – Sat: 9:00 AM – 8:00 PM | Sun: Closed</Text>
          </View>
        </View>

        {/* CTA Banner */}
        <View style={styles.ctaBanner}>
          <Text style={styles.ctaTitle}>Have questions or want to partner with us?</Text>
          <Text style={styles.ctaDesc}>We’d love to hear from you. Reach out to our team anytime.</Text>
          <TouchableOpacity
            style={styles.ctaBtn}
            onPress={() => router.push('/contact' as any)}
          >
            <Text style={styles.ctaBtnText}>Contact Text Book Centre</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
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
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700' as const, color: Colors.text },
  contactBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: { paddingBottom: 30 },
  heroSection: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 20,
    alignItems: 'center',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: Colors.accent + '20',
    marginBottom: 12,
  },
  heroBadgeText: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: Colors.accent,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  heroHeadline: {
    fontSize: 24,
    fontWeight: '800' as const,
    color: Colors.text,
    textAlign: 'center',
    lineHeight: 32,
    marginBottom: 12,
  },
  heroBody: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  missionContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
    marginTop: 10,
    marginBottom: 24,
  },
  missionCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  cardIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 6,
  },
  cardBody: {
    fontSize: 12,
    color: Colors.textMuted,
    lineHeight: 18,
  },
  statsSection: {
    marginHorizontal: 16,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 20,
    padding: 20,
    marginBottom: 28,
  },
  sectionHeaderTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 4,
    paddingHorizontal: 4,
  },
  sectionHeaderSub: {
    fontSize: 13,
    color: Colors.textMuted,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
  },
  statTile: {
    width: '48%',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '800' as const,
    color: Colors.primary,
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.text,
    marginTop: 2,
  },
  statSub: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 2,
  },
  pillarsSection: {
    paddingHorizontal: 16,
    marginBottom: 28,
  },
  pillarCardsList: {
    gap: 12,
  },
  pillarCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    alignItems: 'flex-start',
    gap: 14,
  },
  pillarIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillarInfo: {
    flex: 1,
  },
  pillarTitle: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 4,
  },
  pillarDesc: {
    fontSize: 12,
    color: Colors.textMuted,
    lineHeight: 18,
  },
  teamSection: {
    paddingHorizontal: 16,
    marginBottom: 28,
  },
  teamList: {
    gap: 12,
  },
  memberCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 14,
    alignItems: 'center',
  },
  memberImage: {
    width: 68,
    height: 68,
    borderRadius: 34,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  memberRole: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.primary,
    marginTop: 1,
  },
  memberDept: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  memberBio: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 6,
    lineHeight: 16,
  },
  locationsSection: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  hubCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    marginTop: 10,
  },
  hubHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  hubName: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  hubAddress: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  hubHours: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  ctaBanner: {
    marginHorizontal: 16,
    backgroundColor: Colors.primary,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  ctaTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 6,
  },
  ctaDesc: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    textAlign: 'center',
    marginBottom: 16,
  },
  ctaBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
  },
  ctaBtnText: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
});
