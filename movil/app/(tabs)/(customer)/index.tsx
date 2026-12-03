import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState, ErrorState, LoadingState } from '@/components/common';
import { COLORS, withAlpha } from '@/constants/colors';
import { productDetailRoute } from '@/constants/routes';
import { FONT_SIZE, FONT_WEIGHT, LIST_BOTTOM_PADDING, RADIUS, SPACING } from '@/constants/theme';
import { useCustomerHome } from '@/features/dashboard/hooks/use-customer-home';
import { ProductCard } from '@/features/products/components/product-card';
import { SaleCard } from '@/features/sales/components/sale-card';
import { useAuthStore } from '@/store/auth.store';
import { getBusinessHour } from '@/utils/date';
import { getFirstWord } from '@/utils/format';

const MORNING_END_HOUR = 12;
const AFTERNOON_END_HOUR = 18;

interface QuickLink {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  color: string;
  href: Href;
}

const QUICK_LINKS: QuickLink[] = [
  { icon: 'search', label: 'Buscar producto', color: COLORS.primary, href: '/(customer)/catalog' },
  { icon: 'receipt-outline', label: 'Mis pedidos', color: COLORS.info, href: '/(customer)/orders' },
  { icon: 'person-outline', label: 'Mi perfil', color: COLORS.warehouse, href: '/(customer)/profile' },
];

function greetingFor(hour: number): string {
  if (hour < MORNING_END_HOUR) return 'Buenos días';
  return hour < AFTERNOON_END_HOUR ? 'Buenas tardes' : 'Buenas noches';
}

export default function CustomerHomeScreen() {
  const insets = useSafeAreaInsets();
  const fullName = useAuthStore((state) => state.fullName);
  const [greeting] = useState(() => greetingFor(getBusinessHour()));
  const { data: home, loading, error, refreshing, refetch, refresh } = useCustomerHome();

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[COLORS.primary]} />}
    >
      <View style={[styles.hero, { paddingTop: insets.top + SPACING.lg }]}>
        <View style={styles.heroText}>
          <Text style={styles.greeting}>{greeting},</Text>
          <Text style={styles.name} accessibilityRole="header">
            {getFirstWord(fullName)}
          </Text>
          <Text style={styles.heroSubtitle}>¿Qué necesitas hoy para tu cultivo?</Text>
        </View>
        <Ionicons name="leaf" size={40} color={COLORS.white} />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Acceso rápido
        </Text>
        <View style={styles.quickGrid}>
          {QUICK_LINKS.map((link) => (
            <TouchableOpacity
              key={link.label}
              style={[styles.quickButton, { borderColor: withAlpha(link.color, '40') }]}
              onPress={() => router.push(link.href)}
              accessibilityRole="button"
              accessibilityLabel={link.label}
            >
              <View style={[styles.quickIcon, { backgroundColor: withAlpha(link.color, '15') }]}>
                <Ionicons name={link.icon} size={22} color={link.color} />
              </View>
              <Text style={styles.quickLabel}>{link.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {loading ? <LoadingState message="Cargando..." /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
      {!loading && !error ? (
        <>
          <View style={styles.section}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Últimos pedidos
            </Text>
            {home.recentOrders.length === 0 ? (
              <EmptyState icon="receipt-outline" title="Aún no tienes pedidos" />
            ) : (
              <View style={styles.list}>
                {home.recentOrders.map((sale) => (
                  <SaleCard key={sale.id} sale={sale} />
                ))}
              </View>
            )}
          </View>
          <View style={styles.section}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Productos disponibles
            </Text>
            {home.featuredProducts.length === 0 ? (
              <EmptyState icon="leaf-outline" title="No hay productos disponibles" />
            ) : (
              <View style={styles.list}>
                {home.featuredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} onPress={() => router.push(productDetailRoute(product.id))} />
                ))}
              </View>
            )}
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: LIST_BOTTOM_PADDING },
  hero: {
    backgroundColor: COLORS.primaryDark,
    paddingBottom: SPACING.xl,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  heroText: { flex: 1 },
  greeting: { color: COLORS.accent, fontSize: FONT_SIZE.md },
  name: { color: COLORS.white, fontSize: FONT_SIZE.hero, fontWeight: FONT_WEIGHT.extrabold },
  heroSubtitle: { color: COLORS.accent, fontSize: FONT_SIZE.sm, marginTop: SPACING.xs },
  section: { paddingHorizontal: SPACING.md, paddingTop: SPACING.lg },
  sectionTitle: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary, marginBottom: SPACING.sm },
  list: { gap: SPACING.sm },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  quickButton: {
    flexGrow: 1,
    flexBasis: 100,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
    gap: SPACING.sm,
    borderWidth: 1.5,
  },
  quickIcon: { width: 44, height: 44, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center' },
  quickLabel: { fontSize: FONT_SIZE.xs + 1, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary, textAlign: 'center' },
});
