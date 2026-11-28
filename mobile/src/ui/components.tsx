import type { ReactNode } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, type TextStyle } from 'react-native';

import { color, radius, size, space, touch } from './theme';

export function Screen({ title, children, right }: { title: string; children: ReactNode; right?: ReactNode }) {
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <View style={s.header}>
        <Text accessibilityRole="header" style={s.title}>
          {title}
        </Text>
        {right}
      </View>
      {children}
    </ScrollView>
  );
}

export function T({ children, muted, small, style }: { children: ReactNode; muted?: boolean; small?: boolean; style?: TextStyle }) {
  return <Text style={[s.text, muted && s.muted, small && s.small, style]}>{children}</Text>;
}

export function Card({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <View style={s.card}>
      {title ? (
        <Text accessibilityRole="header" style={s.cardTitle}>
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

export const Row = ({ children }: { children: ReactNode }) => <View style={s.row}>{children}</View>;

type ButtonProps = {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger' | 'ghost';
  disabled?: boolean;
  big?: boolean;
};

export function Button({ label, onPress, kind = 'secondary', disabled, big }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.button, s[kind], big && s.big, (pressed || disabled) && s.dim]}>
      <Text style={[s.buttonText, (kind === 'primary' || kind === 'danger') && s.onFill, big && s.bigText]}>{label}</Text>
    </Pressable>
  );
}

export function Choice<V extends string | number | null>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: V; label: string }[];
  value: V;
  onChange: (value: V) => void;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={s.group}>
      <T muted small>
        {label}
      </T>
      <Row>
        {options.map((o) => (
          <Pressable
            key={String(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: o.value === value }}
            aria-checked={o.value === value}
            onPress={() => onChange(o.value)}
            style={[s.chip, o.value === value && s.chipOn]}>
            <Text style={[s.chipText, o.value === value && s.onFill]}>{o.label}</Text>
          </Pressable>
        ))}
      </Row>
    </View>
  );
}

export function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <View style={s.stat}>
      <T muted small>
        {label}
      </T>
      <Text style={s.metric}>{value}</Text>
      {note ? <Text style={s.tag}>{note}</Text> : null}
    </View>
  );
}

export function Notice({ children, kind = 'warning' }: { children: ReactNode; kind?: 'warning' | 'danger' | 'success' }) {
  return (
    <View accessibilityRole="alert" style={[s.notice, { borderColor: color[kind] }]}>
      <Text style={[s.text, { color: color[kind] }]}>{children}</Text>
    </View>
  );
}

export function Empty({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <View style={s.empty}>
      <Text style={s.cardTitle}>{title}</Text>
      <T muted>{text}</T>
      {children}
    </View>
  );
}

export function Item({ title, subtitle, onPress, right }: { title: string; subtitle?: string; onPress?: () => void; right?: ReactNode }) {
  const body = (
    <>
      <T style={{ fontWeight: '600' }}>{title}</T>
      {subtitle ? (
        <T muted small>
          {subtitle}
        </T>
      ) : null}
    </>
  );
  return (
    <View style={s.item}>
      {onPress ? (
        <Pressable accessibilityRole="button" onPress={onPress} style={s.itemBody}>
          {body}
        </Pressable>
      ) : (
        <View style={s.itemBody}>{body}</View>
      )}
      {right}
    </View>
  );
}

export function Dialog({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: ReactNode }) {
  // En web el cierre animado depende de un evento que el navegador puede no emitir: el diálogo quedaría visible.
  const animation = Platform.OS === 'web' ? 'none' : 'fade';
  return (
    <Modal visible={visible} transparent animationType={animation} onRequestClose={onClose}>
      <View style={s.backdrop}>
        <ScrollView style={s.dialog} contentContainerStyle={s.dialogContent} keyboardShouldPersistTaps="handled">
          <Text accessibilityRole="header" style={s.cardTitle}>
            {title}
          </Text>
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

export function Confirm({
  visible,
  title,
  message,
  action,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  title: string;
  message: string;
  action: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog visible={visible} title={title} onClose={onClose}>
      <T>{message}</T>
      <Row>
        <Button label="Cancelar" onPress={onClose} />
        <Button
          kind="danger"
          label={action}
          onPress={() => {
            onClose();
            onConfirm();
          }}
        />
      </Row>
    </Dialog>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { width: '100%', maxWidth: 960, alignSelf: 'center', padding: space.m, gap: space.m, paddingBottom: space.xxl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.s, flexWrap: 'wrap' },
  title: { color: color.text, fontSize: size.xl, fontWeight: '800', fontStyle: 'italic' },
  text: { color: color.text, fontSize: size.m, lineHeight: 22 },
  muted: { color: color.textMuted },
  small: { fontSize: size.s, lineHeight: 19 },
  card: { backgroundColor: color.surface, borderRadius: radius.m, borderWidth: 1, borderColor: color.border, padding: space.m, gap: space.s },
  cardTitle: { color: color.text, fontSize: size.l, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, alignItems: 'center' },
  group: { gap: space.xxs },
  button: { minHeight: touch.default, paddingHorizontal: space.m, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  primary: { backgroundColor: color.accent, borderColor: color.accent },
  secondary: { backgroundColor: color.surfaceHigh, borderColor: color.borderStrong },
  danger: { backgroundColor: color.danger, borderColor: color.danger },
  ghost: { borderColor: 'transparent' },
  big: { minHeight: touch.driving, paddingHorizontal: space.xl, flexGrow: 1 },
  dim: { opacity: 0.5 },
  buttonText: { color: color.text, fontSize: size.m, fontWeight: '700' },
  bigText: { fontSize: size.l },
  onFill: { color: color.onAccent },
  chip: { minHeight: touch.default, minWidth: touch.default, paddingHorizontal: space.m, borderRadius: radius.pill, borderWidth: 1, borderColor: color.borderStrong, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: color.accent, borderColor: color.accent },
  chipText: { color: color.text, fontSize: size.s, fontWeight: '600' },
  stat: { flexGrow: 1, flexBasis: 140, backgroundColor: color.surfaceHigh, borderRadius: radius.s, padding: space.s, gap: 2 },
  metric: { color: color.text, fontSize: size.xl, fontWeight: '800', fontVariant: ['tabular-nums'] },
  tag: { color: color.warning, fontSize: size.xs, fontWeight: '600' },
  notice: { borderWidth: 1, borderRadius: radius.s, padding: space.s },
  empty: { alignItems: 'center', gap: space.s, padding: space.xl },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.xs, borderBottomWidth: 1, borderColor: color.border, flexWrap: 'wrap' },
  itemBody: { flexGrow: 1, flexShrink: 1, flexBasis: 180, minHeight: touch.default, justifyContent: 'center', paddingVertical: space.xs },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', alignItems: 'center', padding: space.m },
  dialog: { flexGrow: 0, width: '100%', maxWidth: 480, backgroundColor: color.surface, borderRadius: radius.l, borderWidth: 1, borderColor: color.border },
  dialogContent: { padding: space.l, gap: space.m },
});
