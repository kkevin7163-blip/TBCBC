import React, { useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import Colors from '@/constants/colors';

interface StatTileProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  color?: string;
  onPress?: () => void;
}

export function StatTile({ label, value, icon, color = Colors.primary, onPress }: StatTileProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, { toValue: 0.96, useNativeDriver: true }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, friction: 3, useNativeDriver: true }).start();
  };

  const Inner = (
    <View style={styles.statTileInner}>
      <View style={[styles.statIconWrap, { backgroundColor: color + '15' }]}>
        {icon}
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );

  if (onPress) {
    return (
      <Animated.View style={{ flex: 1, transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity
          style={styles.statTile}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={0.9}
        >
          {Inner}
        </TouchableOpacity>
      </Animated.View>
    );
  }

  return <View style={styles.statTile}>{Inner}</View>;
}

interface ActionCardProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  color: string;
  onPress: () => void;
  badge?: string;
}

export function ActionCard({ title, subtitle, icon, color, onPress, badge }: ActionCardProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, friction: 3, useNativeDriver: true }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={styles.actionCard}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.9}
      >
        <View style={[styles.actionIcon, { backgroundColor: color + '18' }]}>
          {icon}
        </View>
        <View style={styles.actionInfo}>
          <View style={styles.actionTitleRow}>
            <Text style={styles.actionTitle}>{title}</Text>
            {badge ? (
              <View style={[styles.actionBadge, { backgroundColor: color + '20' }]}>
                <Text style={[styles.actionBadgeText, { color }]}>{badge}</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.actionSubtitle} numberOfLines={2}>{subtitle}</Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

interface DashboardSectionProps {
  title: string;
  children: React.ReactNode;
  action?: { label: string; onPress: () => void };
}

export function DashboardSection({ title, children, action }: DashboardSectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {action && (
          <TouchableOpacity onPress={action.onPress}>
            <Text style={styles.sectionAction}>{action.label}</Text>
          </TouchableOpacity>
        )}
      </View>
      {children}
    </View>
  );
}

interface RoleBannerProps {
  roleLabel: string;
  userName: string;
  roleColor: string;
  icon: React.ReactNode;
}

export function RoleBanner({ roleLabel, userName, roleColor, icon }: RoleBannerProps) {
  return (
    <View style={styles.roleBanner}>
      <View style={styles.roleBannerLeft}>
        <Text style={styles.roleGreeting}>Welcome back,</Text>
        <Text style={styles.roleName}>{userName}</Text>
        <View style={[styles.rolePill, { backgroundColor: roleColor + '18' }]}>
          {icon}
          <Text style={[styles.rolePillText, { color: roleColor }]}>{roleLabel}</Text>
        </View>
      </View>
      <View style={[styles.roleBannerIcon, { backgroundColor: roleColor + '15' }]}>
        {icon}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  statTile: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  statTileInner: {
    alignItems: 'center',
  },
  statIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  statLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
    textAlign: 'center',
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  actionInfo: {
    flex: 1,
  },
  actionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  actionSubtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 3,
    lineHeight: 18,
  },
  actionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  actionBadgeText: {
    fontSize: 10,
    fontWeight: '600' as const,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  sectionAction: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '500' as const,
  },
  roleBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
  },
  roleBannerLeft: {
    flex: 1,
  },
  roleGreeting: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  roleName: {
    fontSize: 26,
    fontWeight: '700' as const,
    color: Colors.text,
    marginTop: 2,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
    marginTop: 10,
  },
  rolePillText: {
    fontSize: 12,
    fontWeight: '600' as const,
  },
  roleBannerIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
