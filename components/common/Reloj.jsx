import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

/**
 * Cronómetro compacto y barra superior del marcador.
 * Memoizado para evitar re-renders innecesarios cuando cambia otro estado del partido.
 */
const Reloj = React.memo(({ formattedTime, isActive, setsToWin, currentSetNumber, onToggle, onReset, animatedStyle, colors }) => {
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.topBar}>
      <View style={styles.setBadge}>
        <Text style={styles.setBadgeText}>SET {currentSetNumber}</Text>
      </View>

      <Animated.View style={animatedStyle}>
        <TouchableOpacity
          style={[styles.timerPill, isActive && styles.timerPillActive]}
          onPress={onToggle}
          onLongPress={onReset}
          activeOpacity={0.75}
          accessibilityLabel="Cronómetro del partido"
          accessibilityHint="Toca para iniciar o pausar, mantén presionado para reiniciar"
        >
          <View style={[styles.statusDot, isActive && styles.statusDotActive]} />
          <Ionicons
            name={isActive ? 'pause' : 'play'}
            size={16}
            color={isActive ? colors.success : colors.textSecondary}
            style={styles.playIcon}
          />
          <Text style={styles.timerText}>{formattedTime}</Text>
        </TouchableOpacity>
      </Animated.View>

      <View style={styles.formatBadge}>
        <Text style={styles.formatBadgeText}>BO{setsToWin === 2 ? '3' : '5'}</Text>
      </View>
    </View>
  );
});

const createStyles = (colors) =>
  StyleSheet.create({
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 10,
      backgroundColor: colors.cardBackground,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    setBadge: {
      backgroundColor: colors.buttonPrimarySoft,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
      minWidth: 64,
      alignItems: 'center',
    },
    setBadgeText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.buttonPrimary,
      letterSpacing: 0.6,
    },
    timerPill: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.elevatedBackground,
      paddingHorizontal: 16,
      paddingVertical: 7,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
    },
    timerPillActive: {
      borderColor: colors.success,
    },
    statusDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: colors.textTertiary,
      marginRight: 8,
    },
    statusDotActive: {
      backgroundColor: colors.success,
    },
    playIcon: {
      marginRight: 6,
    },
    timerText: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.text,
      fontVariant: ['tabular-nums'],
    },
    formatBadge: {
      backgroundColor: colors.elevatedBackground,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      minWidth: 64,
      alignItems: 'center',
    },
    formatBadgeText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
      letterSpacing: 0.6,
    },
  });

export default Reloj;
