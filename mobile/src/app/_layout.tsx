import { Stack, router, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { restore, useRecorder } from '../data/recorder';
import { load, useData, useDataError } from '../data/store';
import { syncIfSignedIn } from '../data/sync';
import { Button, Notice } from '../ui/components';
import { color, size, space, touch } from '../ui/theme';

const SECTIONS = [
  { href: '/', label: 'Inicio' },
  { href: '/history', label: 'Historial' },
  { href: '/circuits', label: 'Circuitos' },
  { href: '/garage', label: 'Garaje' },
  { href: '/settings', label: 'Ajustes' },
] as const;

const SECTION_OF: Record<string, string> = { ride: '/history', compare: '/history', circuit: '/circuits', bike: '/garage', record: '/', account: '/settings' };

function Navigation({ wide }: { wide: boolean }) {
  const path = usePathname();
  const root = path.split('/')[1] ?? '';
  const current = SECTION_OF[root] ?? `/${root}`;
  return (
    <View accessibilityRole="tablist" style={wide ? styles.side : styles.bottom}>
      {wide ? <Text style={styles.brand}>TRAZADA</Text> : null}
      {SECTIONS.map((s) => {
        const on = s.href === current;
        return (
          <Pressable
            key={s.href}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            aria-selected={on}
            onPress={() => router.navigate(s.href)}
            style={[styles.tab, wide && styles.tabWide, on && styles.tabOn]}>
            <Text numberOfLines={1} style={[styles.label, on && styles.labelOn]}>
              {s.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function RootLayout() {
  const data = useData();
  const error = useDataError();
  const recorder = useRecorder();
  const wide = useWindowDimensions().width >= 900;
  const path = usePathname();

  const boot = () => {
    load()
      .then(restore)
      .then(() => void syncIfSignedIn())
      .catch(() => {});
  };
  useEffect(boot, []);

  const ready = data !== null && recorder.ready;
  // Mientras se graba no se muestra la navegación: menos distracciones.
  const driving = path === '/record' && recorder.active?.status === 'RECORDING';

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={styles.root}>
        {!ready ? (
          <View style={styles.center}>
            {error ? (
              <>
                <Notice kind="danger">No se pudieron leer tus datos: {error}</Notice>
                <Button label="Reintentar" onPress={boot} />
              </>
            ) : (
              <ActivityIndicator size="large" color={color.accent} accessibilityLabel="Cargando" />
            )}
          </View>
        ) : (
          <View style={[styles.shell, wide && styles.shellWide]}>
            {wide && !driving ? <Navigation wide /> : null}
            <View style={styles.main}>
              {error ? <Notice kind="danger">{error}</Notice> : null}
              <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg }, animation: 'fade' }} />
            </View>
            {!wide && !driving ? <Navigation wide={false} /> : null}
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.m, padding: space.l },
  shell: { flex: 1 },
  shellWide: { flexDirection: 'row' },
  main: { flex: 1, minWidth: 0 },
  side: { width: 200, padding: space.s, gap: space.xxs, borderRightWidth: 1, borderColor: color.border, backgroundColor: color.surface },
  brand: { color: color.accent, fontSize: size.l, fontWeight: '900', fontStyle: 'italic', letterSpacing: 2, padding: space.s },
  bottom: { flexDirection: 'row', borderTopWidth: 1, borderColor: color.border, backgroundColor: color.surface },
  tab: { flex: 1, minHeight: touch.default + 8, alignItems: 'center', justifyContent: 'center', borderTopWidth: 3, borderColor: 'transparent' },
  tabWide: { flex: 0, alignItems: 'flex-start', paddingHorizontal: space.s, borderTopWidth: 0, borderRadius: 8 },
  tabOn: { borderColor: color.accent, backgroundColor: color.surfaceHigh },
  label: { color: color.textMuted, fontSize: size.xs, fontWeight: '700' },
  labelOn: { color: color.accent },
});
