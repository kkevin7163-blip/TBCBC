import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  BookOpen,
  ShoppingBag,
  Settings,
  LogOut,
  ChevronRight,
  Library,
  ClipboardList,
  Shield,
  Award,
  Calendar,
  Truck,
  DollarSign,
  Package,
  Users,
  FileText,
  X,
  User,
  Phone,
  Mail,
  Clock,
  HelpCircle,
} from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { ROLE_CONFIGS, hasPermission } from '@/config/roles';

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <View style={styles.statCard}>
      {icon}
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function MenuRow({ icon, label, onPress, badge, badgeColor }: { icon: React.ReactNode; label: string; onPress?: () => void; badge?: string; badgeColor?: string }) {
  return (
    <TouchableOpacity style={styles.menuRow} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.menuIcon}>{icon}</View>
      <Text style={styles.menuLabel}>{label}</Text>
      {badge && (
        <View style={[styles.menuBadge, badgeColor ? { backgroundColor: badgeColor + '20' } : null]}>
          <Text style={[styles.menuBadgeText, badgeColor ? { color: badgeColor } : null]}>{badge}</Text>
        </View>
      )}
      <ChevronRight size={18} color={Colors.textMuted} />
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, logout, isLoggingOut, purchasedBookIds, updateProfile } = useAuth();
  const roleConfig = user?.role ? ROLE_CONFIGS[user.role] : undefined;
  const [showEditModal, setShowEditModal] = useState(false);
  const [editName, setEditName] = useState(user?.name ?? '');
  const [editPhone, setEditPhone] = useState(user?.phone ?? '');
  const [isSaving, setIsSaving] = useState(false);

  const openEditProfile = () => {
    setEditName(user?.name ?? '');
    setEditPhone(user?.phone ?? '');
    setShowEditModal(true);
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      Alert.alert('Required', 'Name cannot be empty.');
      return;
    }
    setIsSaving(true);
    await updateProfile(editName, editPhone);
    setIsSaving(false);
    setShowEditModal(false);
    Alert.alert('✅ Profile Updated', 'Your profile has been saved successfully.');
  };

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
      ]
    );
  };

  const memberSince = user?.joinedDate
    ? new Date(user.joinedDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : 'N/A';

  const roleColor = roleConfig?.color ?? Colors.primary;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            <View style={[styles.avatar, { backgroundColor: roleColor }]}>
              <Text style={styles.avatarText}>
                {user?.name?.charAt(0)?.toUpperCase() ?? 'U'}
              </Text>
            </View>
            <View style={[styles.roleRing, { borderColor: roleColor }]}>
              {roleConfig && renderRoleIcon(roleConfig.icon, 14, roleColor)}
            </View>
          </View>
          <Text style={styles.userName}>{user?.name ?? 'Reader'}</Text>
          <Text style={styles.userEmail}>{user?.email ?? ''}</Text>
          <View style={[styles.roleBadge, { backgroundColor: roleColor + '18' }]}>
            <Text style={[styles.roleText, { color: roleColor }]}>{roleConfig?.label ?? 'Member'}</Text>
          </View>
          {user?.department && (
            <Text style={styles.deptText}>{user.department}</Text>
          )}
          <Text style={styles.memberSince}>Member since {memberSince}</Text>
        </View>

        {user?.role === 'customer' && (
          <View style={styles.statsRow}>
            <StatCard
              icon={<BookOpen size={20} color={Colors.primary} />}
              label="Books Read"
              value={String(user?.booksRead ?? 0)}
            />
            <StatCard
              icon={<ShoppingBag size={20} color={Colors.accent} />}
              label="Purchased"
              value={String(purchasedBookIds.length)}
            />
            <StatCard
              icon={<Award size={20} color={Colors.accentMuted} />}
              label="Streak"
              value="7 days"
            />
          </View>
        )}

        {/* Customer Library */}
        {user?.role === 'customer' && (
          <View style={styles.menuSection}>
            <Text style={styles.menuSectionTitle}>My Library</Text>
            <View style={styles.menuCard}>
              <MenuRow
                icon={<Library size={20} color={Colors.primary} />}
                label="My Books"
                onPress={() => router.push('/my-books')}
              />
              <View style={styles.menuDivider} />
              <MenuRow
                icon={<ClipboardList size={20} color={Colors.accent} />}
                label="My Orders"
                onPress={() => router.push('/orders')}
              />
            </View>
          </View>
        )}

        {/* Admin section */}
        {hasPermission(user?.role, 'manage-users') && (
          <View style={styles.menuSection}>
            <Text style={styles.menuSectionTitle}>Administration</Text>
            <View style={styles.menuCard}>
              <MenuRow
                icon={<Users size={20} color="#C0392B" />}
                label="User Management"
                onPress={() => router.push('/user-management')}
                badge="Admin"
                badgeColor="#C0392B"
              />
              <View style={styles.menuDivider} />
              <MenuRow
                icon={<Shield size={20} color={Colors.accent} />}
                label="Admin Panel"
                onPress={() => router.push('/admin')}
                badge="Admin"
                badgeColor={Colors.accent}
              />
            </View>
          </View>
        )}

        {/* Operations section — role-specific tools */}
        <View style={styles.menuSection}>
          <Text style={styles.menuSectionTitle}>Operations</Text>
          <View style={styles.menuCard}>
            {hasPermission(user?.role, 'manage-events') && (
              <>
                <MenuRow
                  icon={<Calendar size={20} color="#2980B9" />}
                  label="Events & Venues"
                  onPress={() => router.push('/events')}
                />
                <View style={styles.menuDivider} />
              </>
            )}
            {hasPermission(user?.role, 'view-shipments') && (
              <>
                <MenuRow
                  icon={<Truck size={20} color="#E67E22" />}
                  label="Shipments"
                  onPress={() => router.push('/shipments')}
                />
                <View style={styles.menuDivider} />
              </>
            )}
            {hasPermission(user?.role, 'view-finance') && (
              <>
                <MenuRow
                  icon={<DollarSign size={20} color="#8E44AD" />}
                  label="Finance"
                  onPress={() => router.push('/finance')}
                />
                <View style={styles.menuDivider} />
              </>
            )}
            {hasPermission(user?.role, 'view-inventory') && (
              <>
                <MenuRow
                  icon={<Package size={20} color="#16A085" />}
                  label="Inventory"
                  onPress={() => router.push('/inventory')}
                />
                <View style={styles.menuDivider} />
              </>
            )}
            {hasPermission(user?.role, 'view-supplier-orders') && (
              <>
                <MenuRow
                  icon={<Truck size={20} color="#E67E22" />}
                  label="Supplier Orders"
                  onPress={() => router.push('/supplier-orders')}
                />
                <View style={styles.menuDivider} />
              </>
            )}
            {(hasPermission(user?.role, 'manage-borrow-requests') || user?.role === 'librarian') && (
              <>
                <MenuRow
                  icon={<Clock size={20} color="#0E7490" />}
                  label="Review Borrow Requests"
                  onPress={() => router.push('/borrow-requests' as any)}
                  badge="Librarian"
                  badgeColor="#0E7490"
                />
                <View style={styles.menuDivider} />
                <MenuRow
                  icon={<BookOpen size={20} color="#0E7490" />}
                  label="Club Book Library"
                  onPress={() => router.push('/club-books' as any)}
                />
                <View style={styles.menuDivider} />
                <MenuRow
                  icon={<Library size={20} color="#0E7490" />}
                  label="Manage Catalog & Borrowable"
                  onPress={() => router.push('/manage-catalog' as any)}
                />
                <View style={styles.menuDivider} />
              </>
            )}
            {hasPermission(user?.role, 'view-reports') && (
              <MenuRow
                icon={<FileText size={20} color={Colors.primary} />}
                label="Reports"
                onPress={() => router.push('/reports')}
              />
            )}
          </View>
        </View>

        {/* Information & Support Section */}
        <View style={styles.menuSection}>
          <Text style={styles.menuSectionTitle}>Information & Support</Text>
          <View style={styles.menuCard}>
            <MenuRow
              icon={<HelpCircle size={20} color="#0E7490" />}
              label="Help Center & FAQs"
              onPress={() => router.push('/help' as any)}
            />
            <View style={styles.menuDivider} />
            <MenuRow
              icon={<Phone size={20} color="#1B4332" />}
              label="Contact Us"
              onPress={() => router.push('/contact' as any)}
            />
            <View style={styles.menuDivider} />
            <MenuRow
              icon={<Library size={20} color={Colors.accent} />}
              label="About Text Book Centre"
              onPress={() => router.push('/about' as any)}
            />
          </View>
        </View>

        <View style={styles.menuSection}>
          <Text style={styles.menuSectionTitle}>Account</Text>
          <View style={styles.menuCard}>
            <MenuRow
              icon={<Settings size={20} color={Colors.textSecondary} />}
              label="Edit Profile"
              onPress={openEditProfile}
            />
            <View style={styles.menuDivider} />
            <MenuRow
              icon={<LogOut size={20} color={Colors.error} />}
              label={isLoggingOut ? 'Signing out...' : 'Sign Out'}
              onPress={handleLogout}
            />
          </View>
        </View>

        <Text style={styles.version}>Text Book Centre v2.0.0</Text>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={showEditModal} transparent animationType="slide" onRequestClose={() => setShowEditModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.editModalOverlay}>
          <View style={styles.editModalCard}>
            <View style={styles.editModalHeader}>
              <Text style={styles.editModalTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <X size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.editField}>
              <View style={styles.editFieldIcon}><User size={16} color={Colors.textMuted} /></View>
              <TextInput
                style={styles.editInput}
                placeholder="Display Name"
                placeholderTextColor={Colors.textMuted}
                value={editName}
                onChangeText={setEditName}
              />
            </View>

            <View style={styles.editField}>
              <View style={styles.editFieldIcon}><Mail size={16} color={Colors.textMuted} /></View>
              <Text style={styles.editInputLocked}>{user?.email}</Text>
              <Text style={styles.editInputLockedNote}>Cannot be changed</Text>
            </View>

            <View style={styles.editField}>
              <View style={styles.editFieldIcon}><Phone size={16} color={Colors.textMuted} /></View>
              <TextInput
                style={styles.editInput}
                placeholder="Phone number (optional)"
                placeholderTextColor={Colors.textMuted}
                value={editPhone}
                onChangeText={setEditPhone}
                keyboardType="phone-pad"
              />
            </View>

            <TouchableOpacity
              style={[styles.editSaveBtn, isSaving && { opacity: 0.7 }]}
              onPress={handleSaveProfile}
              disabled={isSaving}
              activeOpacity={0.85}
            >
              <Text style={styles.editSaveBtnText}>{isSaving ? 'Saving…' : 'Save Changes'}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function renderRoleIcon(iconName: string, size: number, color: string): React.ReactNode {
  switch (iconName) {
    case 'book-open': return <BookOpen size={size} color={color} />;
    case 'shield': return <Shield size={size} color={color} />;
    case 'calendar': return <Calendar size={size} color={color} />;
    case 'dollar-sign': return <DollarSign size={size} color={color} />;
    case 'truck': return <Truck size={size} color={color} />;
    case 'package': return <Package size={size} color={color} />;
    default: return <Shield size={size} color={color} />;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  profileHeader: {
    alignItems: 'center',
    paddingTop: 24,
    paddingBottom: 24,
  },
  avatarContainer: {
    marginBottom: 16,
    position: 'relative',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: Colors.textLight,
  },
  roleRing: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  userName: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  userEmail: {
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 2,
  },
  roleBadge: {
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 12,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '600' as const,
  },
  deptText: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 4,
  },
  memberSince: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 6,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    gap: 12,
    marginBottom: 28,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: Colors.text,
    marginTop: 8,
  },
  statLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  menuSection: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  menuSectionTitle: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textMuted,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  menuCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  menuIcon: {
    width: 32,
    alignItems: 'center',
  },
  menuLabel: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
    marginLeft: 12,
  },
  menuDivider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginLeft: 62,
  },
  menuBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: Colors.accent + '20',
    marginRight: 8,
  },
  menuBadgeText: {
    fontSize: 10,
    fontWeight: '600' as const,
    color: Colors.accent,
  },
  version: {
    textAlign: 'center',
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 8,
  },
  // Edit Profile Modal
  editModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  editModalCard: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 28,
    paddingBottom: 36,
  },
  editModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
  },
  editModalTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  editField: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    paddingHorizontal: 14,
    marginBottom: 14,
    minHeight: 52,
  },
  editFieldIcon: {
    width: 28,
    alignItems: 'center',
  },
  editInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
    paddingVertical: 14,
    marginLeft: 6,
  },
  editInputLocked: {
    flex: 1,
    fontSize: 15,
    color: Colors.textMuted,
    marginLeft: 6,
  },
  editInputLockedNote: {
    fontSize: 10,
    color: Colors.textMuted,
    fontStyle: 'italic' as const,
  },
  editSaveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 6,
  },
  editSaveBtnText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.textLight,
  },
});
