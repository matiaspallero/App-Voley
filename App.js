import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { setAudioModeAsync } from 'expo-audio';

import VolleyballScoreApp from './screens/home/VolleyballScoreApp';
import HistoryScreen from './screens/history/HistoryScreen';
import PlayersAndCoachesScreen from './screens/players/PlayersAndCoachesScreen';
import Entrada from './screens/Bienvenida/Entrada';
import { ThemeProvider, useAppTheme } from './context/ThemeContext';

const Tab = createBottomTabNavigator();

function AppNavigator() {
  const [checkingWelcome, setCheckingWelcome] = useState(true);
  const [showWelcome, setShowWelcome] = useState(false);
  const { isDarkMode, colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  const navigationTheme = useMemo(() => {
    const baseTheme = isDarkMode ? DarkTheme : DefaultTheme;
    return {
      ...baseTheme,
      colors: {
        ...baseTheme.colors,
        background: colors.background,
        card: colors.cardBackground,
        text: colors.text,
        border: colors.border,
        primary: colors.buttonPrimary,
      },
    };
  }, [isDarkMode, colors]);

  const tabBarOptions = useMemo(() => {
    const bottomInset = Math.max(insets.bottom, 10);
    return {
      activeTintColor: colors.buttonPrimary,
      inactiveTintColor: colors.textTertiary,
      tabBarStyle: {
        backgroundColor: colors.cardBackground,
        borderTopColor: colors.border,
        borderTopWidth: 1,
        height: 56 + bottomInset,
        paddingBottom: bottomInset,
        paddingTop: 6,
      },
      tabBarLabelStyle: {
        fontSize: 12,
        fontWeight: '600',
      },
    };
  }, [colors, insets.bottom]);

  // Mostrar SIEMPRE la bienvenida en cada arranque
  useEffect(() => {
    (async () => {
      setShowWelcome(true);
      setCheckingWelcome(false);
      try {
        await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false });
      } catch (e) {
        console.warn('No se pudo configurar modo audio', e);
      }
    })();
  }, []);

  const handleFinishWelcome = useCallback(() => setShowWelcome(false), []);

  if (checkingWelcome) return null;

  if (showWelcome) {
    return <Entrada onFinish={handleFinishWelcome} />;
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            let iconName = 'clipboard-outline';
            if (route.name === 'Marcador') iconName = focused ? 'trophy' : 'trophy-outline';
            else if (route.name === 'Equipos') iconName = focused ? 'people' : 'people-outline';
            else if (route.name === 'Historial') iconName = focused ? 'time' : 'time-outline';
            return <Ionicons name={iconName} size={size} color={color} />;
          },
          tabBarActiveTintColor: tabBarOptions.activeTintColor,
          tabBarInactiveTintColor: tabBarOptions.inactiveTintColor,
          tabBarStyle: tabBarOptions.tabBarStyle,
          tabBarLabelStyle: tabBarOptions.tabBarLabelStyle,
          headerShown: false,
        })}
      >
        <Tab.Screen name="Marcador" component={VolleyballScoreApp} />
        <Tab.Screen name="Equipos" component={PlayersAndCoachesScreen} />
        <Tab.Screen name="Historial" component={HistoryScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppNavigator />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
