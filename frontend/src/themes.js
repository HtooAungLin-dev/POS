import { createTheme } from '@mui/material/styles';

const FONT_FAMILY = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

export const lightTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1D4ED8',
      light: '#3B82F6',
      dark: '#1E40AF',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#0D9488',
      light: '#14B8A6',
      dark: '#0F766E',
      contrastText: '#FFFFFF',
    },
    success: {
      main: '#059669',
      light: '#10B981',
      dark: '#047857',
    },
    warning: {
      main: '#D97706',
      light: '#F59E0B',
      dark: '#B45309',
    },
    error: {
      main: '#DC2626',
      light: '#EF4444',
      dark: '#B91C1C',
    },
    background: {
      default: '#F8FAFC',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#0F172A',
      secondary: '#475569',
      disabled: '#94A3B8',
    },
    divider: '#E2E8F0',
    grey: {
      50: '#F8FAFC',
      100: '#F1F5F9',
      200: '#E2E8F0',
      300: '#CBD5E1',
      400: '#94A3B8',
      500: '#64748B',
      600: '#475569',
      700: '#334155',
      800: '#1E293B',
      900: '#0F172A',
    },
  },
  typography: {
    fontFamily: FONT_FAMILY,
    h1: { fontWeight: 700, fontSize: '2rem', lineHeight: 1.2, letterSpacing: '-0.02em' },
    h2: { fontWeight: 700, fontSize: '1.625rem', lineHeight: 1.25, letterSpacing: '-0.02em' },
    h3: { fontWeight: 700, fontSize: '1.375rem', lineHeight: 1.3, letterSpacing: '-0.015em' },
    h4: { fontWeight: 700, fontSize: '1.25rem', lineHeight: 1.35, letterSpacing: '-0.01em' },
    h5: { fontWeight: 600, fontSize: '1.0625rem', lineHeight: 1.4 },
    h6: { fontWeight: 600, fontSize: '0.95rem', lineHeight: 1.4 },
    body1: { fontSize: '0.9375rem', lineHeight: 1.5 },
    body2: { fontSize: '0.84rem', lineHeight: 1.5 },
    button: { fontWeight: 600, fontSize: '0.85rem', textTransform: 'none' },
  },
  shape: {
    borderRadius: 10,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          borderRadius: 8,
          boxShadow: 'none',
          '&:hover': {
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.08)',
          },
        },
        contained: {
          boxShadow: '0 1px 2px rgba(15, 23, 42, 0.08)',
          '&:hover': {
            boxShadow: '0 4px 10px rgba(29, 78, 216, 0.18)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
          border: '1px solid #E2E8F0',
          transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          fontVariantNumeric: 'tabular-nums',
          borderColor: '#E2E8F0',
        },
        head: {
          fontWeight: 600,
          fontSize: '0.78rem',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
          color: '#475569',
          backgroundColor: '#F8FAFC',
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 8,
            backgroundColor: '#FFFFFF',
          },
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          boxShadow: 'none',
          borderBottom: '1px solid #E2E8F0',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          borderRight: '1px solid #E2E8F0',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          borderRadius: 6,
        },
      },
    },
  },
});

export const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#3B82F6',
      light: '#60A5FA',
      dark: '#2563EB',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#2DD4BF',
      light: '#5EEAD4',
      dark: '#0D9488',
      contrastText: '#0F172A',
    },
    success: {
      main: '#34D399',
      light: '#6EE7B7',
      dark: '#10B981',
    },
    warning: {
      main: '#FBBF24',
      light: '#FCD34D',
      dark: '#D97706',
    },
    error: {
      main: '#F87171',
      light: '#FCA5A5',
      dark: '#DC2626',
    },
    background: {
      default: '#0B1120',
      paper: '#131C31',
    },
    text: {
      primary: '#F8FAFC',
      secondary: '#CBD5E1',
      disabled: '#64748B',
    },
    divider: 'rgba(148, 163, 184, 0.14)',
    grey: {
      50: '#0B1120',
      100: '#131C31',
      200: '#1E293B',
      300: '#334155',
      400: '#64748B',
      500: '#94A3B8',
      600: '#CBD5E1',
      700: '#E2E8F0',
      800: '#F1F5F9',
      900: '#F8FAFC',
    },
  },
  typography: {
    fontFamily: FONT_FAMILY,
    h1: { fontWeight: 700, fontSize: '2rem', lineHeight: 1.2, letterSpacing: '-0.02em', color: '#F8FAFC' },
    h2: { fontWeight: 700, fontSize: '1.625rem', lineHeight: 1.25, letterSpacing: '-0.02em', color: '#F8FAFC' },
    h3: { fontWeight: 700, fontSize: '1.375rem', lineHeight: 1.3, letterSpacing: '-0.015em', color: '#F8FAFC' },
    h4: { fontWeight: 700, fontSize: '1.25rem', lineHeight: 1.35, letterSpacing: '-0.01em', color: '#F8FAFC' },
    h5: { fontWeight: 600, fontSize: '1.0625rem', lineHeight: 1.4, color: '#F8FAFC' },
    h6: { fontWeight: 600, fontSize: '0.95rem', lineHeight: 1.4, color: '#F8FAFC' },
    body1: { fontSize: '0.9375rem', lineHeight: 1.5, color: '#E2E8F0' },
    body2: { fontSize: '0.84rem', lineHeight: 1.5, color: '#CBD5E1' },
    button: { fontWeight: 600, fontSize: '0.85rem', textTransform: 'none' },
  },
  shape: {
    borderRadius: 10,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          borderRadius: 8,
          boxShadow: 'none',
        },
        contained: {
          '&:hover': {
            boxShadow: '0 4px 12px rgba(59, 130, 246, 0.25)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: '#131C31',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.28)',
          borderRadius: 12,
          border: '1px solid rgba(148, 163, 184, 0.14)',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          backgroundColor: '#131C31',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          fontVariantNumeric: 'tabular-nums',
          borderColor: 'rgba(148, 163, 184, 0.14)',
        },
        head: {
          fontWeight: 600,
          fontSize: '0.78rem',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
          color: '#94A3B8',
          backgroundColor: '#0F172A',
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 8,
            backgroundColor: 'rgba(15, 23, 42, 0.5)',
            '& fieldset': { borderColor: 'rgba(148, 163, 184, 0.24)' },
            '&:hover fieldset': { borderColor: 'rgba(148, 163, 184, 0.4)' },
          },
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#131C31',
          boxShadow: 'none',
          borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: '#131C31',
          borderRight: '1px solid rgba(148, 163, 184, 0.14)',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          borderRadius: 6,
        },
      },
    },
    MuiDivider: {
      styleOverrides: {
        root: {
          borderColor: 'rgba(148, 163, 184, 0.14)',
        },
      },
    },
  },
});