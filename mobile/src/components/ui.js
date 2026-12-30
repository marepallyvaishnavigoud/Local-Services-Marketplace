import React from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet,
  Text, TextInput, View, Image, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export const colors = {
  primary: '#087F5B',
  primaryDark: '#065F44',
  primaryLight: '#E6F7F2',
  primaryMid: '#0A9B6E',
  bg: '#F7F9F7',
  surface: '#FFFFFF',
  border: '#E2EAE6',
  borderLight: '#EEF3F0',
  ink: '#17231F',
  inkMid: '#3D5249',
  muted: '#6B7F78',
  mutedLight: '#9AADA6',
  danger: '#C0392B',
  dangerLight: '#FDECEA',
  warning: '#B7791F',
  warningLight: '#FEF3C7',
  success: '#087F5B',
  successLight: '#E6F7F2',
  amber: '#D97706',
  star: '#F59E0B',
  shadow: 'rgba(8,127,91,0.08)',
  shadowDark: 'rgba(23,35,31,0.12)',
  forest: '#087F5B',
};

const isWeb = Platform.OS === 'web';

export function Page({ children, scroll = true, style, contentStyle }) {
  const inner = scroll
    ? <ScrollView
        contentContainerStyle={[s.pageContent, contentStyle]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >{children}</ScrollView>
    : <View style={[s.pageContent, contentStyle]}>{children}</View>;
  return (
    <SafeAreaView style={[s.safe, style]}>
      {inner}
    </SafeAreaView>
  );
}

export function Title({ children, eyebrow, subtitle, center }) {
  return (
    <View style={[s.titleWrap, center && { alignItems: 'center' }]}>
      {eyebrow ? <Text style={s.eyebrow}>{eyebrow}</Text> : null}
      <Text style={[s.title, center && { textAlign: 'center' }]}>{children}</Text>
      {subtitle ? <Text style={[s.subtitle, center && { textAlign: 'center' }]}>{subtitle}</Text> : null}
    </View>
  );
}

export function Button({ title, onPress, variant = 'primary', disabled = false, compact = false, icon, style }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed, hovered }) => [
        s.button,
        variant === 'outline' && s.btnOutline,
        variant === 'ghost' && s.btnGhost,
        variant === 'quiet' && s.btnQuiet,
        variant === 'danger' && s.btnDanger,
        variant === 'secondary' && s.btnSecondary,
        compact && s.btnCompact,
        disabled && s.btnDisabled,
        pressed && s.btnPressed,
        isWeb && hovered && !disabled && s.btnHover,
        style,
      ]}
    >
      {icon ? <Text style={s.btnIcon}>{icon}</Text> : null}
      <Text style={[
        s.btnText,
        variant === 'outline' && s.btnOutlineText,
        variant === 'ghost' && s.btnGhostText,
        variant === 'quiet' && s.btnGhostText,
        variant === 'secondary' && s.btnSecondaryText,
        disabled && s.btnDisabledText,
      ]}>{title}</Text>
    </Pressable>
  );
}

export function Field({ label, value, onChangeText, placeholder, multiline = false, keyboardType, autoCapitalize, secureTextEntry, hint }) {
  return (
    <View style={s.field}>
      {label ? <Text style={s.fieldLabel}>{label}</Text> : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedLight}
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        secureTextEntry={secureTextEntry}
        style={[s.input, multiline && s.inputMulti]}
      />
      {hint ? <Text style={s.fieldHint}>{hint}</Text> : null}
    </View>
  );
}

export function Card({ children, style, onPress, elevated }) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed, hovered }) => [
          s.card,
          elevated && s.cardElevated,
          pressed && s.cardPressed,
          isWeb && hovered && s.cardHover,
          style,
        ]}
      >{children}</Pressable>
    );
  }
  return <View style={[s.card, elevated && s.cardElevated, style]}>{children}</View>;
}

export function Row({ children, style }) {
  return <View style={[s.row, style]}>{children}</View>;
}

export function Badge({ children, tone = 'neutral', size = 'md' }) {
  return (
    <View style={[
      s.badge,
      tone === 'good' && s.badgeGood,
      tone === 'warn' && s.badgeWarn,
      tone === 'bad' && s.badgeBad,
      tone === 'info' && s.badgeInfo,
      size === 'sm' && s.badgeSm,
    ]}>
      <Text style={[
        s.badgeText,
        tone === 'good' && s.badgeGoodText,
        tone === 'warn' && s.badgeWarnText,
        tone === 'bad' && s.badgeBadText,
        tone === 'info' && s.badgeInfoText,
        size === 'sm' && s.badgeSmText,
      ]}>{children}</Text>
    </View>
  );
}

export function Stars({ value = 0, size = 'md' }) {
  const n = Math.max(0, Math.min(5, Math.round(Number(value))));
  const fs = size === 'lg' ? 22 : size === 'sm' ? 12 : 16;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Text style={{ color: colors.star, fontSize: fs, letterSpacing: 1 }}>
        {'★'.repeat(n)}<Text style={{ color: '#D1D5DB' }}>{'★'.repeat(5 - n)}</Text>
      </Text>
      <Text style={{ color: colors.muted, fontSize: fs - 3, fontWeight: '600' }}>
        {Number(value || 0).toFixed(1)}
      </Text>
    </View>
  );
}

export function Loading({ fullscreen }) {
  return (
    <View style={[s.center, fullscreen && { flex: 1, backgroundColor: colors.bg }]}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );
}

export function Notice({ children, tone = 'bad' }) {
  if (!children) return null;
  return (
    <View style={[s.notice, tone === 'good' && s.noticeGood, tone === 'warn' && s.noticeWarn]}>
      <Text style={[s.noticeText, tone === 'good' && s.noticeGoodText, tone === 'warn' && s.noticeWarnText]}>
        {tone === 'bad' ? '⚠ ' : tone === 'good' ? '✓ ' : 'ℹ '}{children}
      </Text>
    </View>
  );
}

export function Empty({ title, body, icon }) {
  return (
    <View style={s.empty}>
      {icon ? <Text style={s.emptyIcon}>{icon}</Text> : null}
      <Text style={s.emptyTitle}>{title}</Text>
      {body ? <Text style={s.emptyBody}>{body}</Text> : null}
    </View>
  );
}

export function Section({ title, action, onAction, style }) {
  return (
    <Row style={[s.section, style]}>
      <Text style={s.sectionTitle}>{title}</Text>
      {action ? <Text onPress={onAction} style={s.sectionAction}>{action} →</Text> : null}
    </Row>
  );
}

export function Divider({ style }) {
  return <View style={[s.divider, style]} />;
}

export function Avatar({ name = '', size = 44, color }) {
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const bg = color || colors.primary;
  return (
    <View style={[s.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: bg }]}>
      <Text style={[s.avatarText, { fontSize: size * 0.38 }]}>{initials}</Text>
    </View>
  );
}

export function StatCard({ label, value, icon, tone = 'default', style }) {
  return (
    <View style={[s.statCard, tone === 'primary' && s.statCardPrimary, style]}>
      {icon ? <Text style={s.statIcon}>{icon}</Text> : null}
      <Text style={[s.statValue, tone === 'primary' && s.statValuePrimary]}>{value}</Text>
      <Text style={[s.statLabel, tone === 'primary' && s.statLabelPrimary]}>{label}</Text>
    </View>
  );
}

export function ServiceImage({ uri, style, alt = 'Local home service professional at work' }) {
  const [failed, setFailed] = React.useState(false);
  if (failed) {
    return <View style={[s.serviceImg, s.serviceImgFallback, style]} accessibilityRole="image" accessibilityLabel={alt}>
      <Text style={s.serviceImgFallbackText}>{alt}</Text>
    </View>;
  }
  return (
    <Image
      source={{ uri }}
      style={[s.serviceImg, style]}
      onError={() => setFailed(true)}
      resizeMode="cover"
      accessibilityLabel={alt}
    />
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  pageContent: { paddingHorizontal: 20, paddingTop: 24, gap: 18, flexGrow: 1, paddingBottom: 44, width: '100%', maxWidth: 1180, alignSelf: 'center' },

  titleWrap: { gap: 6, marginBottom: 4 },
  eyebrow: { color: colors.primary, fontWeight: '700', fontSize: 11, letterSpacing: 1.8, textTransform: 'uppercase' },
  title: { color: colors.ink, fontWeight: '800', fontSize: 26, letterSpacing: -0.5, lineHeight: 32 },
  subtitle: { color: colors.muted, fontSize: 15, lineHeight: 22, marginTop: 2 },
  cardTitle: { color: colors.ink, fontSize: 16, fontWeight: '800', letterSpacing: -0.2 },
  body: { color: colors.inkMid, fontSize: 14, lineHeight: 21 },

  button: {
    minHeight: 50, borderRadius: 14, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20,
    flexDirection: 'row', gap: 8,
    ...(isWeb ? { cursor: 'pointer', transition: 'all 0.15s ease' } : {}),
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15, letterSpacing: 0.1 },
  btnOutline: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.primary },
  btnOutlineText: { color: colors.primary },
  btnGhost: { backgroundColor: colors.primaryLight },
  btnQuiet: { backgroundColor: colors.primaryLight },
  btnGhostText: { color: colors.primary },
  btnSecondary: { backgroundColor: colors.borderLight },
  btnSecondaryText: { color: colors.inkMid },
  btnDanger: { backgroundColor: colors.danger },
  btnCompact: { minHeight: 38, paddingHorizontal: 14 },
  btnDisabled: { opacity: 0.5 },
  btnDisabledText: {},
  btnPressed: { opacity: 0.82, transform: [{ scale: 0.98 }] },
  btnHover: { backgroundColor: colors.primaryDark },
  btnIcon: { fontSize: 16 },

  field: { gap: 7 },
  fieldLabel: { color: colors.inkMid, fontWeight: '700', fontSize: 13, letterSpacing: 0.1 },
  fieldHint: { color: colors.muted, fontSize: 12, marginTop: 2 },
  input: {
    color: colors.ink, backgroundColor: colors.surface,
    borderColor: colors.border, borderWidth: 1.5, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 13, fontSize: 15,
    ...(isWeb ? { outlineStyle: 'none' } : {}),
  },
  inputMulti: { minHeight: 100, textAlignVertical: 'top', paddingTop: 13 },

  card: {
    backgroundColor: colors.surface, borderRadius: 16,
    borderWidth: 1, borderColor: colors.border,
    padding: 16, gap: 10,
    ...(isWeb ? { transition: 'all 0.15s ease' } : {}),
  },
  cardElevated: {
    shadowColor: colors.shadowDark, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1, shadowRadius: 12, elevation: 4,
  },
  cardPressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
  cardHover: {
    borderColor: colors.primary,
    shadowColor: colors.shadow, shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1, shadowRadius: 16, elevation: 6,
  },

  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },

  badge: {
    alignSelf: 'flex-start', borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 4,
    backgroundColor: colors.borderLight,
  },
  badgeText: { color: colors.muted, fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
  badgeGood: { backgroundColor: colors.successLight },
  badgeGoodText: { color: colors.success },
  badgeWarn: { backgroundColor: colors.warningLight },
  badgeWarnText: { color: colors.warning },
  badgeBad: { backgroundColor: colors.dangerLight },
  badgeBadText: { color: colors.danger },
  badgeInfo: { backgroundColor: '#EFF6FF' },
  badgeInfoText: { color: '#1D4ED8' },
  badgeSm: { paddingHorizontal: 8, paddingVertical: 3 },
  badgeSmText: { fontSize: 11 },

  center: { alignItems: 'center', justifyContent: 'center', padding: 40 },

  notice: {
    backgroundColor: colors.dangerLight, borderRadius: 12,
    padding: 13, borderLeftWidth: 3, borderLeftColor: colors.danger,
  },
  noticeText: { color: colors.danger, fontSize: 14, fontWeight: '600', lineHeight: 20 },
  noticeGood: { backgroundColor: colors.successLight, borderLeftColor: colors.success },
  noticeGoodText: { color: colors.success },
  noticeWarn: { backgroundColor: colors.warningLight, borderLeftColor: colors.amber },
  noticeWarnText: { color: colors.amber },

  empty: {
    alignItems: 'center', padding: 40, gap: 10,
    backgroundColor: colors.surface, borderRadius: 16,
    borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed',
  },
  emptyIcon: { fontSize: 40, marginBottom: 4 },
  emptyTitle: { color: colors.ink, fontWeight: '700', fontSize: 16, textAlign: 'center' },
  emptyBody: { color: colors.muted, fontSize: 14, textAlign: 'center', lineHeight: 20 },

  section: { marginTop: 4, marginBottom: 2 },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: colors.ink, letterSpacing: -0.2 },
  sectionAction: { color: colors.primary, fontWeight: '700', fontSize: 13 },

  divider: { height: 1, backgroundColor: colors.border, marginVertical: 4 },

  avatar: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '800' },

  statCard: {
    flex: 1, backgroundColor: colors.surface, borderRadius: 16,
    borderWidth: 1, borderColor: colors.border,
    padding: 16, gap: 4, alignItems: 'flex-start',
  },
  statCardPrimary: { backgroundColor: colors.primary, borderColor: colors.primary },
  statIcon: { fontSize: 22, marginBottom: 4 },
  statValue: { fontSize: 28, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  statValuePrimary: { color: '#fff' },
  statLabel: { fontSize: 13, color: colors.muted, fontWeight: '600' },
  statLabelPrimary: { color: 'rgba(255,255,255,0.8)' },

  serviceImg: { width: '100%', height: 160, borderRadius: 12, backgroundColor: colors.borderLight },
  serviceImgFallback: { alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: colors.primaryLight },
  serviceImgFallbackText: { color: colors.primaryDark, fontSize: 13, fontWeight: '700', textAlign: 'center' },
});

export const uiStyles = s;
