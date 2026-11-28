import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Button, Notice, Row, T } from './components';
import { color, radius, size, space, touch } from './theme';

export type Field = {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'email' | 'password';
  required?: boolean;
  min?: number;
  max?: number;
  multiline?: boolean;
};

export type Values = Record<string, string>;
/** Convierte un campo numérico opcional: vacío es "sin dato". */
export const numberOrNull = (v: string) => (v.trim() === '' ? null : Number(v.replace(',', '.')));

function problem(f: Field, raw: string): string | null {
  const v = raw.trim();
  if (f.type === 'email' && v && !/^[^\s@]+@[^\s@]+$/.test(v)) return `${f.label}: escribe un correo válido`;
  if (!v) return f.required ? `Falta: ${f.label}` : null;
  if (f.type === 'number') {
    const n = numberOrNull(v) as number;
    if (!Number.isFinite(n)) return `${f.label}: escribe un número`;
    if (n < (f.min ?? 0)) return `${f.label}: mínimo ${f.min ?? 0}`;
    if (f.max !== undefined && n > f.max) return `${f.label}: máximo ${f.max}`;
  }
  if (f.type === 'date') {
    const ok = /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
    if (!ok) return `${f.label}: usa una fecha válida AAAA-MM-DD`;
  }
  return null;
}

export function Input({ label, value, onChange, field }: { label: string; value: string; onChange: (v: string) => void; field?: Field }) {
  return (
    <View style={s.field}>
      <T muted small>
        {label}
        {field?.required ? ' *' : ''}
      </T>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        inputMode={field?.type === 'number' ? 'decimal' : field?.type === 'email' ? 'email' : 'text'}
        secureTextEntry={field?.type === 'password'}
        autoCapitalize={field?.type === 'email' || field?.type === 'password' ? 'none' : undefined}
        autoCorrect={field?.type === 'email' || field?.type === 'password' ? false : undefined}
        placeholder={field?.type === 'date' ? 'AAAA-MM-DD' : undefined}
        placeholderTextColor={color.textMuted}
        multiline={field?.multiline}
        maxLength={field?.multiline ? 2000 : 120}
        style={[s.input, field?.multiline && s.area]}
      />
    </View>
  );
}

export function Form({
  fields,
  initial,
  submit,
  onSubmit,
  onCancel,
  cancel = 'Cancelar',
}: {
  fields: Field[];
  initial: Values;
  submit: string;
  /** Devuelve un mensaje si la combinación de valores no es válida. */
  onSubmit: (values: Values) => string | void;
  onCancel: () => void;
  cancel?: string;
}) {
  const [values, setValues] = useState<Values>(initial);
  const [error, setError] = useState<string | null>(null);
  const send = () => {
    const bad = fields.map((f) => problem(f, values[f.key] ?? '')).find(Boolean);
    if (bad) return setError(bad);
    const trimmed = Object.fromEntries(
      // Las contraseñas se envían tal cual.
      fields.map((f) => [f.key, f.type === 'password' ? (values[f.key] ?? '') : (values[f.key] ?? '').trim()]),
    );
    setError(onSubmit(trimmed) || null);
  };
  return (
    <View style={s.form}>
      {fields.map((f) => (
        <Input key={f.key} label={f.label} field={f} value={values[f.key] ?? ''} onChange={(v) => setValues((p) => ({ ...p, [f.key]: v }))} />
      ))}
      {error ? <Notice kind="danger">{error}</Notice> : null}
      <Row>
        <Button label={cancel} onPress={onCancel} />
        <Button kind="primary" label={submit} onPress={send} />
      </Row>
    </View>
  );
}

const s = StyleSheet.create({
  form: { gap: space.s },
  field: { gap: space.xxs },
  input: { minHeight: touch.default, borderWidth: 1, borderColor: color.borderStrong, borderRadius: radius.s, paddingHorizontal: space.s, color: color.text, fontSize: size.m, backgroundColor: color.bg },
  area: { minHeight: 96, paddingTop: space.s, textAlignVertical: 'top' },
});
