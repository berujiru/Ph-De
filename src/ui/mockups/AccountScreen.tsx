import { useState, type CSSProperties } from 'react';
import { theme } from '../theme';
import { BackButton } from '../components/BackButton';
import { Embers, SoulsButton } from '../components/ApocalypseScenery';
import { useAuth } from '../hooks/useAuth';
import {
  signInWithEmail,
  signUpWithEmail,
  signInWithGoogle,
  signOut,
} from '../../services/auth';

interface AccountScreenProps {
  onBack: () => void;
}

type Mode = 'signIn' | 'signUp';

const inputStyle: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '12px 14px',
  background: theme.colors.surface,
  border: `1px solid ${theme.materials.rustDark}`,
  borderRadius: 4,
  color: theme.colors.textPrimary,
  fontFamily: 'inherit',
  fontSize: 15,
};

export function AccountScreen({ onBack }: AccountScreenProps) {
  const { status, user } = useAuth();
  const signedIn = status === 'signedIn';

  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function run(action: () => Promise<{ error: string | null }>, onOk?: () => void) {
    setBusy(true);
    setError(null);
    setNotice(null);
    const { error: err } = await action();
    setBusy(false);
    if (err) setError(err);
    else onOk?.();
  }

  const submitEmail = () => {
    if (!email.trim() || !password) {
      setError('Enter an email and password.');
      return;
    }
    if (mode === 'signUp') {
      void run(
        () => signUpWithEmail(email.trim(), password),
        () => setNotice('Account created. Check your email if confirmation is required, then sign in.'),
      );
    } else {
      void run(() => signInWithEmail(email.trim(), password));
    }
  };

  return (
    <div
      className="rally-screen"
      style={{
        position: 'absolute',
        inset: 0,
        background: `radial-gradient(ellipse at 50% 0%, rgba(88, 28, 8, 0.35) 0%, transparent 50%), linear-gradient(180deg, ${theme.colors.background} 0%, #14100e 60%, #0c0a09 100%)`,
        display: 'flex',
        flexDirection: 'column',
        padding: 'clamp(12px, 3vw, 24px)',
        color: theme.colors.textPrimary,
        overflowY: 'auto',
      }}
    >
      <Embers count={8} />

      <div style={{ marginBottom: 18, position: 'relative', zIndex: 10 }}>
        <BackButton onClick={onBack} label="Back to Menu" />
      </div>

      <h1
        style={{
          position: 'relative',
          zIndex: 10,
          margin: '0 0 4px',
          fontSize: 26,
          fontWeight: 900,
          letterSpacing: 1,
          textTransform: 'uppercase',
        }}
      >
        Account
      </h1>
      <p style={{ position: 'relative', zIndex: 10, margin: '0 0 20px', color: theme.colors.textSecondary, fontSize: 14 }}>
        Save your progress to the cloud and restore it on any device.
      </p>

      <div
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          maxWidth: 420,
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        {!signedIn && (
          <div
            role="alert"
            style={{
              padding: '12px 14px',
              borderRadius: 4,
              background: 'rgba(202, 138, 4, 0.12)',
              border: `1px solid ${theme.materials.cautionYellow}`,
              color: theme.colors.textPrimary,
              fontSize: 13,
              lineHeight: 1.4,
            }}
          >
            ⚠️ Your progress is currently saved <strong>only on this device</strong> and may be lost if you
            reinstall or clear your data. Create an account to back it up.
          </div>
        )}

        {signedIn ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div
              style={{
                padding: '14px 16px',
                borderRadius: 4,
                background: theme.colors.surfaceGlass,
                border: `1px solid ${theme.colors.borderGlass}`,
              }}
            >
              <div style={{ fontSize: 12, color: theme.colors.textMuted, textTransform: 'uppercase', letterSpacing: 1 }}>
                Signed in as
              </div>
              <div style={{ fontSize: 16, fontWeight: 700, wordBreak: 'break-all' }}>{user?.email ?? 'Player'}</div>
              <div style={{ marginTop: 8, fontSize: 13, color: theme.colors.success }}>
                ☁️ Progress is syncing to the cloud.
              </div>
            </div>
            <SoulsButton onClick={() => void run(signOut)} disabled={busy} variant="secondary">
              Sign out
            </SoulsButton>
          </div>
        ) : (
          <>
            {/* Sign in / Create account toggle */}
            <div style={{ display: 'flex', gap: 8 }}>
              {(['signIn', 'signUp'] as Mode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setMode(m);
                    setError(null);
                    setNotice(null);
                  }}
                  style={{
                    flex: 1,
                    padding: '10px',
                    background: mode === m ? 'rgba(234, 88, 12, 0.18)' : 'transparent',
                    border: `1px solid ${mode === m ? theme.colors.accent : theme.materials.rustDark}`,
                    borderRadius: 4,
                    color: mode === m ? theme.colors.textPrimary : theme.colors.textSecondary,
                    fontFamily: 'inherit',
                    fontWeight: 800,
                    fontSize: 13,
                    letterSpacing: 0.5,
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                  }}
                >
                  {m === 'signIn' ? 'Sign in' : 'Create account'}
                </button>
              ))}
            </div>

            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={inputStyle}
            />
            <input
              type="password"
              autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitEmail();
              }}
              style={inputStyle}
            />

            {error && <div role="alert" style={{ color: theme.colors.danger, fontSize: 13 }}>{error}</div>}
            {notice && <div style={{ color: theme.colors.success, fontSize: 13 }}>{notice}</div>}

            <SoulsButton onClick={submitEmail} disabled={busy} variant="primary">
              {mode === 'signIn' ? 'Sign in' : 'Create account'}
            </SoulsButton>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: theme.colors.textMuted, fontSize: 12 }}>
              <span style={{ flex: 1, height: 1, background: theme.materials.rustDark }} />
              OR
              <span style={{ flex: 1, height: 1, background: theme.materials.rustDark }} />
            </div>

            <SoulsButton onClick={() => void run(signInWithGoogle)} disabled={busy} variant="secondary">
              Continue with Google
            </SoulsButton>
          </>
        )}
      </div>
    </div>
  );
}
