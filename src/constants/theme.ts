export const colors = {
  background: '#0a0a1a',
  surface: '#1a1a2e',
  surfaceVariant: '#1e1e32',
  primary: '#e8b86d',
  primaryDark: '#c49a4a',
  text: '#ffffff',
  textSecondary: '#9e9eb8',
  error: '#f44336',
  success: '#4caf50',
  warning: '#ff9800',
  border: 'rgba(232, 184, 109, 0.15)',
  card: 'rgba(30, 30, 50, 0.6)',
  overlay: 'rgba(0, 0, 0, 0.5)',
};

export const fonts = {
  title: { fontSize: 24, fontWeight: '700' as const, color: colors.text },
  subtitle: { fontSize: 18, fontWeight: '600' as const, color: colors.text },
  body: { fontSize: 14, color: colors.text },
  caption: { fontSize: 12, color: colors.textSecondary },
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
