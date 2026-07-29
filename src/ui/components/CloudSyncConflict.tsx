import { theme } from '../theme';
import { SoulsButton } from './ApocalypseScenery';
import type { MetaStateData } from '../../game/data/metaState';
import type { ConflictChoice } from '../../services/cloudSave';

interface CloudSyncConflictProps {
  local: MetaStateData;
  remote: MetaStateData;
  onChoose: (choice: ConflictChoice) => void;
}

function summarize(s: MetaStateData) {
  return [
    { label: 'Furthest stage', value: s.highestClearedStage },
    { label: 'Stages cleared', value: s.clearedStages.length },
    { label: 'Hope earned', value: s.lifetimeHope.toLocaleString() },
    { label: 'Rally Permits', value: s.permits },
    { label: 'Achievements', value: s.unlockedAchievements.length },
  ];
}

function SaveCard({ title, subtitle, state }: { title: string; subtitle: string; state: MetaStateData }) {
  return (
    <div
      style={{
        flex: 1,
        minWidth: 150,
        padding: '12px 14px',
        borderRadius: 4,
        background: theme.colors.surface,
        border: `1px solid ${theme.materials.rustDark}`,
      }}
    >
      <div style={{ fontWeight: 800, fontSize: 14, color: theme.colors.textPrimary }}>{title}</div>
      <div style={{ fontSize: 11, color: theme.colors.textMuted, marginBottom: 8 }}>{subtitle}</div>
      {summarize(state).map((row) => (
        <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '2px 0' }}>
          <span style={{ color: theme.colors.textSecondary }}>{row.label}</span>
          <span style={{ color: theme.colors.textPrimary, fontWeight: 700 }}>{row.value}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * Guest-vs-cloud conflict prompt. Shown the first time a player with real local
 * progress signs into an account that already has a cloud save — the player
 * picks which one to keep. The choice is final for this device (the losing save
 * is overwritten), so both are summarized side by side.
 */
export function CloudSyncConflict({ local, remote, onChoose }: CloudSyncConflictProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose which progress to keep"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 300,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        background: 'rgba(0, 0, 0, 0.72)',
        backdropFilter: 'blur(4px)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 460,
          padding: 20,
          borderRadius: 8,
          background: theme.colors.surfaceGlass,
          border: `1px solid ${theme.materials.rust}`,
          boxShadow: '0 12px 40px rgba(0,0,0,0.6)',
        }}
      >
        <h2 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 900, textTransform: 'uppercase', letterSpacing: 1 }}>
          Two saves found
        </h2>
        <p style={{ margin: '0 0 16px', fontSize: 13, color: theme.colors.textSecondary, lineHeight: 1.4 }}>
          This account already has cloud progress, and this device has its own. Choose which one to keep — the other
          will be replaced.
        </p>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
          <SaveCard title="This device" subtitle="Your current guest progress" state={local} />
          <SaveCard title="Cloud" subtitle="Saved on this account" state={remote} />
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <SoulsButton onClick={() => onChoose('local')} variant="primary" style={{ flex: 1, minWidth: 140 }}>
            Keep this device
          </SoulsButton>
          <SoulsButton onClick={() => onChoose('remote')} variant="secondary" style={{ flex: 1, minWidth: 140 }}>
            Keep cloud
          </SoulsButton>
        </div>
      </div>
    </div>
  );
}
