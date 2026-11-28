import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { API_URL, ApiError, api, hasSession, publicApi, signIn, signOut } from '../data/api';
import { resetSync, syncNow, useSyncStatus } from '../data/sync';
import { fmtDate } from '../domain/format';
import { Button, Card, Confirm, Dialog, Notice, Row, Screen, T } from '../ui/components';
import { Form } from '../ui/form';

type Me = { email: string; emailVerified: boolean; displayName: string };
type Mode = 'login' | 'register' | 'verify' | 'forgot' | 'reset';

const POLICY_VERSION = '2026-11';
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export default function Account() {
  const sync = useSyncStatus();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<'delete' | 'other' | null>(null);

  const refresh = async () => {
    const has = await hasSession();
    setSignedIn(has);
    if (!has) return setMe(null);
    try {
      setMe(await api<Me>('GET', '/me'));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        await signOut();
        setSignedIn(false);
      }
      setNote({ ok: false, text: message(e) });
    }
  };
  useEffect(() => {
    if (API_URL) void refresh();
  }, []);

  const run = async (task: () => Promise<void>, done?: string) => {
    if (busy) return;
    setBusy(true);
    setNote(null);
    try {
      await task();
      if (done) setNote({ ok: true, text: done });
    } catch (e) {
      setNote({ ok: false, text: message(e) });
    } finally {
      setBusy(false);
    }
  };

  const back = <Button label="Ajustes" onPress={() => router.navigate('/settings')} />;

  if (!API_URL) {
    return (
      <Screen title="Cuenta" right={back}>
        <Card title="Sin servidor configurado">
          <T>
            Esta instalación funciona solo en local. Para crear cuentas y sincronizar hay que compilar la app indicando la
            dirección de un servidor.
          </T>
        </Card>
      </Screen>
    );
  }

  const go = (next: Mode) => {
    setNote(null);
    setMode(next);
  };

  return (
    <Screen title="Cuenta" right={back}>
      {note ? <Notice kind={note.ok ? 'success' : 'danger'}>{note.text}</Notice> : null}
      {busy ? <T muted>Espera…</T> : null}

      {signedIn === null ? <T muted>Comprobando la sesión…</T> : null}

      {signedIn ? (
        <>
          <Card title={me ? me.displayName : 'Sesión iniciada'}>
            {me ? <T muted>{me.email}</T> : <Button label="Reintentar" onPress={() => void refresh()} />}
            {me && !me.emailVerified ? (
              <>
                <Notice>Verifica tu correo para sincronizar.</Notice>
                <Form
                  key="verify-signed"
                  fields={[{ key: 'code', label: 'Código recibido por correo', required: true }]}
                  initial={{}}
                  submit="Verificar"
                  onCancel={() => void run(() => publicApi('/auth/verify-email/resend', { email: me.email }).then(() => {}), 'Si falta verificar, enviamos un código nuevo.')}
                  cancel="Reenviar código"
                  onSubmit={(v) => void run(async () => {
                    await publicApi('/auth/verify-email', { token: v.code });
                    await refresh();
                  }, 'Correo verificado.')}
                />
              </>
            ) : null}
          </Card>
          <Card title="Sincronización">
            <T muted>
              {sync.busy ? 'Sincronizando…' : sync.lastAt ? `Última vez: ${fmtDate(sync.lastAt)}` : 'Aún no se ha sincronizado desde que abriste la app.'}
            </T>
            {sync.error ? <Notice kind="danger">{sync.error}</Notice> : null}
            {sync.conflicts ? (
              <Notice>
                {sync.conflicts} registro(s) cambiaron en otro dispositivo a la vez: los borrados se respetaron y, entre
                ediciones, quedó la de este dispositivo.
              </Notice>
            ) : null}
            <Button kind="primary" label="Sincronizar ahora" disabled={sync.busy || !me?.emailVerified} onPress={() => void run(syncNow)} />
            {sync.otherAccount ? <Button label="Subir los datos locales a esta cuenta" onPress={() => setDialog('other')} /> : null}
            <T muted small>Los ajustes y el orden de las motos son propios de cada dispositivo.</T>
          </Card>
          <Row>
            <Button label="Cerrar sesión" disabled={busy} onPress={() => void run(async () => { await signOut(); await refresh(); }, 'Sesión cerrada. Tus datos siguen en este dispositivo.')} />
            <Button kind="danger" label="Eliminar cuenta" onPress={() => setDialog('delete')} />
          </Row>
        </>
      ) : null}

      {signedIn === false && mode === 'login' ? (
        <Card title="Iniciar sesión">
          <Form
            key="login"
            fields={[{ key: 'email', label: 'Correo', type: 'email', required: true }, { key: 'password', label: 'Contraseña', type: 'password', required: true }]}
            initial={{ email }}
            submit="Entrar"
            cancel="Crear cuenta"
            onCancel={() => go('register')}
            onSubmit={(v) => void run(async () => {
              setEmail(v.email);
              await signIn(v.email, v.password);
              await refresh();
              await syncNow().catch(() => {});
            })}
          />
          <Row>
            <Button kind="ghost" label="Olvidé mi contraseña" onPress={() => go('forgot')} />
            <Button kind="ghost" label="Tengo un código de verificación" onPress={() => go('verify')} />
          </Row>
        </Card>
      ) : null}

      {signedIn === false && mode === 'register' ? (
        <Card title="Crear cuenta">
          <T muted small>
            Al crear la cuenta autorizas guardar en el servidor tu correo, nombre, recorridos (con ubicaciones), garaje,
            circuitos y zonas para sincronizarlos entre tus dispositivos. Puedes exportarlos y eliminar la cuenta cuando
            quieras. Debes ser mayor de 18 años.
          </T>
          <Form
            key="register"
            fields={[
              { key: 'name', label: 'Nombre', required: true },
              { key: 'email', label: 'Correo', type: 'email', required: true },
              { key: 'password', label: 'Contraseña (10 caracteres o más)', type: 'password', required: true },
            ]}
            initial={{ email }}
            submit="Acepto y creo la cuenta"
            onCancel={() => go('login')}
            onSubmit={(v) => {
              if (v.password.length < 10) return 'La contraseña necesita 10 caracteres o más.';
              void run(async () => {
                await publicApi('/auth/register', { email: v.email, password: v.password, displayName: v.name, policyVersion: POLICY_VERSION });
                setEmail(v.email);
                setMode('verify');
              }, 'Revisa tu correo: enviamos un código de verificación.');
            }}
          />
        </Card>
      ) : null}

      {signedIn === false && mode === 'verify' ? (
        <Card title="Verificar correo">
          <Form
            key="verify"
            fields={[{ key: 'code', label: 'Código recibido por correo', required: true }]}
            initial={{}}
            submit="Verificar"
            onCancel={() => go('login')}
            onSubmit={(v) => void run(async () => {
              await publicApi('/auth/verify-email', { token: v.code });
              setMode('login');
            }, 'Correo verificado. Ya puedes iniciar sesión.')}
          />
        </Card>
      ) : null}

      {signedIn === false && mode === 'forgot' ? (
        <Card title="Recuperar contraseña">
          <Form
            key="forgot"
            fields={[{ key: 'email', label: 'Correo', type: 'email', required: true }]}
            initial={{ email }}
            submit="Enviar código"
            onCancel={() => go('login')}
            onSubmit={(v) => void run(async () => {
              await publicApi('/auth/password/forgot', { email: v.email });
              setEmail(v.email);
              setMode('reset');
            }, 'Si la cuenta existe, recibirás un código.')}
          />
        </Card>
      ) : null}

      {signedIn === false && mode === 'reset' ? (
        <Card title="Nueva contraseña">
          <Form
            key="reset"
            fields={[{ key: 'code', label: 'Código recibido por correo', required: true }, { key: 'password', label: 'Contraseña nueva', type: 'password', required: true }]}
            initial={{}}
            submit="Cambiar contraseña"
            onCancel={() => go('login')}
            onSubmit={(v) => {
              if (v.password.length < 10) return 'La contraseña necesita 10 caracteres o más.';
              void run(async () => {
                await publicApi('/auth/password/reset', { token: v.code, newPassword: v.password });
                setMode('login');
              }, 'Contraseña cambiada. Inicia sesión.');
            }}
          />
        </Card>
      ) : null}

      <Dialog visible={dialog === 'delete'} title="Eliminar cuenta" onClose={() => setDialog(null)}>
        <T>
          Se borrarán del servidor tu cuenta y todo lo sincronizado. No se puede deshacer. Los datos de este dispositivo se
          conservan.
        </T>
        <Form
          fields={[{ key: 'password', label: 'Tu contraseña', type: 'password', required: true }]}
          initial={{}}
          submit="Eliminar definitivamente"
          onCancel={() => setDialog(null)}
          onSubmit={(v) => {
            setDialog(null);
            void run(async () => {
              await api('POST', '/me/deletion', { password: v.password });
              await signOut();
              await resetSync();
              await refresh();
            }, 'Cuenta eliminada.');
          }}
        />
      </Dialog>
      <Confirm
        visible={dialog === 'other'}
        title="Subir datos a esta cuenta"
        message="Los recorridos, el garaje, los circuitos y las zonas de este dispositivo se copiarán en la cuenta actual."
        action="Subir"
        onConfirm={() => void run(async () => { await resetSync(); await syncNow(); })}
        onClose={() => setDialog(null)}
      />
    </Screen>
  );
}
