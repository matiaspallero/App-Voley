import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const TEAM_COLORS = ['#2563EB', '#16A34A', '#DC2626', '#D97706', '#7C3AED', '#0891B2', '#EA580C'];

/**
 * Modal de configuración del partido: formato (BO3/BO5), tema y colores de equipo.
 */
const Config = React.memo(
  ({
    visible,
    onClose,
    setsToWin,
    onFormatChange,
    isDarkMode,
    onToggleTheme,
    team1Name,
    team2Name,
    team1Color,
    team2Color,
    onSelectTeamColor,
    colors,
  }) => {
    const styles = useMemo(() => createStyles(colors), [colors]);

    return (
      <Modal animationType="fade" transparent={true} visible={visible} onRequestClose={onClose}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Configuración</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeIconButton} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionLabel}>Formato del Partido</Text>
            <View style={styles.segmentedRow}>
              <TouchableOpacity
                style={[styles.segmentButton, setsToWin === 2 && styles.segmentButtonActive]}
                onPress={() => onFormatChange(2)}
                activeOpacity={0.8}
              >
                <Text style={[styles.segmentText, setsToWin === 2 && styles.segmentTextActive]}>
                  Mejor de 3
                </Text>
                <Text style={[styles.segmentSubtext, setsToWin === 2 && styles.segmentTextActive]}>
                  Gana 2 sets
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.segmentButton, setsToWin === 3 && styles.segmentButtonActive]}
                onPress={() => onFormatChange(3)}
                activeOpacity={0.8}
              >
                <Text style={[styles.segmentText, setsToWin === 3 && styles.segmentTextActive]}>
                  Mejor de 5
                </Text>
                <Text style={[styles.segmentSubtext, setsToWin === 3 && styles.segmentTextActive]}>
                  Gana 3 sets
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionLabel}>Apariencia</Text>
            <TouchableOpacity style={styles.themeRow} onPress={onToggleTheme} activeOpacity={0.8}>
              <View style={styles.themeInfo}>
                <Ionicons
                  name={isDarkMode ? 'moon' : 'sunny'}
                  size={20}
                  color={colors.buttonPrimary}
                  style={styles.themeIcon}
                />
                <Text style={styles.themeText}>Modo {isDarkMode ? 'Oscuro' : 'Claro'}</Text>
              </View>
              <View style={styles.themePill}>
                <Text style={styles.themePillText}>Cambiar</Text>
              </View>
            </TouchableOpacity>

            <Text style={styles.sectionLabel}>Color · {team1Name}</Text>
            <View style={styles.colorGrid}>
              {TEAM_COLORS.map((color) => {
                const selected = team1Color === color;
                return (
                  <TouchableOpacity
                    key={`t1-${color}`}
                    style={[
                      styles.colorSwatch,
                      { backgroundColor: color },
                      selected && styles.colorSwatchSelected,
                    ]}
                    onPress={() => onSelectTeamColor(1, color)}
                    activeOpacity={0.8}
                  >
                    {selected && <Ionicons name="checkmark" size={18} color="#FFFFFF" />}
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>Color · {team2Name}</Text>
            <View style={styles.colorGrid}>
              {TEAM_COLORS.map((color) => {
                const selected = team2Color === color;
                return (
                  <TouchableOpacity
                    key={`t2-${color}`}
                    style={[
                      styles.colorSwatch,
                      { backgroundColor: color },
                      selected && styles.colorSwatchSelected,
                    ]}
                    onPress={() => onSelectTeamColor(2, color)}
                    activeOpacity={0.8}
                  >
                    {selected && <Ionicons name="checkmark" size={18} color="#FFFFFF" />}
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity style={styles.doneButton} onPress={onClose} activeOpacity={0.85}>
              <Text style={styles.doneButtonText}>Listo</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }
);

const createStyles = (colors) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(2, 6, 23, 0.65)',
      paddingHorizontal: 20,
    },
    modalCard: {
      width: '100%',
      maxWidth: 400,
      backgroundColor: colors.modalBackground,
      borderRadius: 20,
      padding: 20,
      borderWidth: 1,
      borderColor: colors.border,
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.text,
    },
    closeIconButton: {
      padding: 4,
      borderRadius: 999,
      backgroundColor: colors.elevatedBackground,
    },
    sectionLabel: {
      fontSize: 12,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.6,
      color: colors.textSecondary,
      marginTop: 12,
      marginBottom: 8,
    },
    segmentedRow: {
      flexDirection: 'row',
      gap: 10,
    },
    segmentButton: {
      flex: 1,
      backgroundColor: colors.elevatedBackground,
      borderRadius: 12,
      paddingVertical: 10,
      paddingHorizontal: 12,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    segmentButtonActive: {
      backgroundColor: colors.buttonPrimary,
      borderColor: colors.buttonPrimary,
    },
    segmentText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.text,
    },
    segmentSubtext: {
      fontSize: 11,
      color: colors.textSecondary,
      marginTop: 2,
    },
    segmentTextActive: {
      color: '#FFFFFF',
    },
    themeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.elevatedBackground,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    themeInfo: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    themeIcon: {
      marginRight: 10,
    },
    themeText: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.text,
    },
    themePill: {
      backgroundColor: colors.buttonPrimarySoft,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
    },
    themePillText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.buttonPrimary,
    },
    colorGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    colorSwatch: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    colorSwatchSelected: {
      borderWidth: 2.5,
      borderColor: colors.text,
    },
    doneButton: {
      marginTop: 20,
      backgroundColor: colors.buttonPrimary,
      borderRadius: 12,
      paddingVertical: 13,
      alignItems: 'center',
    },
    doneButtonText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '700',
    },
  });

export default Config;
