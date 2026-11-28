import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_STORAGE_KEY = 'AppTheme';

export const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const [manualTheme, setManualTheme] = useState(null); // 'light' | 'dark' | null (auto)

  useEffect(() => {
    let mounted = true;
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (mounted && (savedTheme === 'light' || savedTheme === 'dark')) {
          setManualTheme(savedTheme);
        }
      } catch (error) {
        console.warn('Error loading theme:', error);
      }
    };
    loadTheme();
    return () => {
      mounted = false;
    };
  }, []);

  const isDarkMode = manualTheme ? manualTheme === 'dark' : systemColorScheme === 'dark';

  const toggleTheme = useCallback(async () => {
    const nextTheme = isDarkMode ? 'light' : 'dark';
    setManualTheme(nextTheme);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch (error) {
      console.warn('Error saving theme:', error);
    }
  }, [isDarkMode]);

  const colors = useMemo(
    () => ({
      // Fondos principales
      background: isDarkMode ? '#0B0F17' : '#F4F6FA',
      cardBackground: isDarkMode ? '#141B26' : '#FFFFFF',
      elevatedBackground: isDarkMode ? '#1C2534' : '#F8FAFC',
      modalBackground: isDarkMode ? '#141B26' : '#FFFFFF',
      headerBackground: isDarkMode ? '#141B26' : '#FFFFFF',
      inputBackground: isDarkMode ? '#1C2534' : '#F1F5F9',
      expandedBackground: isDarkMode ? '#0F1520' : '#F8FAFC',

      // Textos
      text: isDarkMode ? '#F8FAFC' : '#0F172A',
      textSecondary: isDarkMode ? '#94A3B8' : '#475569',
      textTertiary: isDarkMode ? '#64748B' : '#94A3B8',
      textSubtle: isDarkMode ? '#64748B' : '#94A3B8',
      placeholder: isDarkMode ? '#64748B' : '#94A3B8',

      // Bordes y divisores
      border: isDarkMode ? '#1E293B' : '#E2E8F0',
      divider: isDarkMode ? '#1E293B' : '#E2E8F0',
      inputBorder: isDarkMode ? '#334155' : '#CBD5E1',

      // Botones y acciones
      buttonPrimary: isDarkMode ? '#3B82F6' : '#2563EB',
      buttonPrimarySoft: isDarkMode ? 'rgba(59, 130, 246, 0.16)' : 'rgba(37, 99, 235, 0.10)',
      buttonDanger: isDarkMode ? '#EF4444' : '#DC2626',
      buttonDangerSoft: isDarkMode ? 'rgba(239, 68, 68, 0.16)' : 'rgba(220, 38, 38, 0.10)',
      buttonSecondary: isDarkMode ? '#334155' : '#64748B',
      buttonText: '#FFFFFF',
      buttonTextSecondary: isDarkMode ? '#E2E8F0' : '#334155',

      // Estados y cancha
      playerCircle: isDarkMode ? '#1E293B' : '#E0F2FE',
      playerCircleBorder: isDarkMode ? '#334155' : '#BAE6FD',
      servingCircle: isDarkMode ? '#10B981' : '#16A34A',
      courtBackground: isDarkMode ? '#111824' : '#EDF2F7',
      courtNet: isDarkMode ? '#334155' : '#CBD5E1',
      successIcon: isDarkMode ? '#10B981' : '#16A34A',
      success: isDarkMode ? '#10B981' : '#16A34A',
      danger: isDarkMode ? '#EF4444' : '#DC2626',
      warning: isDarkMode ? '#F59E0B' : '#D97706',

      // Selector de equipos
      teamButtonActive: isDarkMode ? '#3B82F6' : '#2563EB',
      teamButtonInactive: isDarkMode ? '#1C2534' : '#E2E8F0',
      teamButtonTextActive: '#FFFFFF',
      teamButtonTextInactive: isDarkMode ? '#94A3B8' : '#475569',

      // Sombras
      shadowColor: '#000000',
    }),
    [isDarkMode]
  );

  const value = useMemo(
    () => ({
      theme: isDarkMode ? 'dark' : 'light',
      isDarkMode,
      toggleTheme,
      colors,
    }),
    [isDarkMode, toggleTheme, colors]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useAppTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useAppTheme must be used within a ThemeProvider');
  }
  return ctx;
};
