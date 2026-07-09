import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import {
  Users, Megaphone, ClipboardList, Shield,
} from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { RoleBanner, StatTile, ActionCard, DashboardSection } from '@/components/DashboardShared';

export default function AdminDashboard() {
  const { user, allUsers, orders } = useAuth();
  const { announcements } = useApp();

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
      <RoleBanner
        roleLabel="Administrator"
        userName={user?.name ?? 'Admin'}
        roleColor="#C0392B"
        icon={<Shield size={18} color="#C0392B" />}
      />

      <View style={styles.statsGrid}>
        <StatTile
          label="Members"
          value={allUsers.filter(u => u.role === 'customer').length}
          icon={<Users size={20} color="#1B4332" />}
          color="#1B4332"
          onPress={() => router.push('/user-management')}
        />
        <StatTile
          label="Announcements"
          value={announcements.length}
          icon={<Megaphone size={20} color="#2980B9" />}
          color="#2980B9"
          onPress={() => router.push('/admin')}
        />
        <StatTile
          label="Orders"
          value={orders.length}
          icon={<ClipboardList size={20} color="#8E44AD" />}
          color="#8E44AD"
          onPress={() => router.push('/admin')}
        />
      </View>

      <DashboardSection title="Management">
        <ActionCard
          title="Manage Users"
          subtitle="Suspend/unsuspend, assign roles, view all members & staff"
          icon={<Users size={24} color="#1B4332" />}
          color="#1B4332"
          onPress={() => router.push('/user-management')}
          badge={`${allUsers.length}`}
        />
        <ActionCard
          title="Announcements"
          subtitle="Post and moderate club announcements"
          icon={<Megaphone size={24} color="#2980B9" />}
          color="#2980B9"
          onPress={() => router.push('/admin')}
          badge={`${announcements.length}`}
        />
        <ActionCard
          title="Orders Overview"
          subtitle="View and manage all customer orders"
          icon={<ClipboardList size={24} color="#8E44AD" />}
          color="#8E44AD"
          onPress={() => router.push('/admin')}
          badge={`${orders.length}`}
        />
      </DashboardSection>

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 24,
  },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    gap: 10,
    marginBottom: 10,
  },
});
