import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useAppTheme } from '../../context/ThemeContext';

const HistoryScreen = ({ navigation }) => {
  const { isDarkMode, colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [history, setHistory] = useState([]);
  const [expandedMatchId, setExpandedMatchId] = useState(null);

  const loadHistory = async () => {
    try {
      const historyJSON = await AsyncStorage.getItem('matchHistory');
      if (historyJSON !== null) {
        setHistory(JSON.parse(historyJSON));
      } else {
        setHistory([]);
      }
    } catch (error) {
      console.error('Failed to load match history', error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [])
  );

  const clearHistory = async () => {
    try {
      await AsyncStorage.removeItem('matchHistory');
      setHistory([]);
    } catch (error) {
      console.error('Failed to clear match history', error);
      Alert.alert('Error', 'No se pudo borrar el historial.');
    }
  };

  const confirmClearHistory = () => {
    Alert.alert(
      'Borrar Historial',
      '¿Estás seguro de que quieres borrar todos los partidos? Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Sí, Borrar', onPress: clearHistory, style: 'destructive' },
      ]
    );
  };

  const deleteMatch = async (matchId) => {
    try {
      const newHistory = history.filter((match) => match.id !== matchId);
      await AsyncStorage.setItem('matchHistory', JSON.stringify(newHistory));
      setHistory(newHistory);
    } catch (error) {
      console.error('Failed to delete match', error);
      Alert.alert('Error', 'No se pudo borrar el partido.');
    }
  };

  const confirmDeleteMatch = (matchId) => {
    Alert.alert('Borrar Partido', '¿Estás seguro de que quieres borrar este partido?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sí, Borrar', onPress: () => deleteMatch(matchId), style: 'destructive' },
    ]);
  };

  const toggleExpand = useCallback((matchId) => {
    setExpandedMatchId((prev) => (prev === matchId ? null : matchId));
  }, []);

  const renderMatchItem = useCallback(
    ({ item }) => {
      const isExpanded = expandedMatchId === item.id;
      const team1Won = item.winner === item.team1Name;
      const team2Won = item.winner === item.team2Name;

      return (
        <View style={styles.matchCard}>
          <TouchableOpacity
            onPress={() => toggleExpand(item.id)}
            style={styles.matchSummary}
            activeOpacity={0.75}
          >
            <View style={styles.metaRow}>
              <View style={styles.winnerPill}>
                <Ionicons name="trophy" size={12} color={colors.success} />
                <Text style={styles.winnerPillText} numberOfLines={1}>
                  Ganador: {item.winner}
                </Text>
              </View>
              <Text style={styles.dateText}>{new Date(item.date).toLocaleDateString()}</Text>
            </View>

            <View style={styles.scoreLine}>
              <View style={styles.teamSide}>
                <Text style={[styles.teamName, team1Won && styles.winnerName]} numberOfLines={1}>
                  {item.team1Name}
                </Text>
                <Text style={[styles.setScore, team1Won && styles.winnerScore]}>
                  {item.setsTeam1}
                </Text>
              </View>

              <Text style={styles.vsText}>:</Text>

              <View style={styles.teamSideRight}>
                <Text style={[styles.setScore, team2Won && styles.winnerScore]}>
                  {item.setsTeam2}
                </Text>
                <Text
                  style={[styles.teamName, team2Won && styles.winnerName, { textAlign: 'right' }]}
                  numberOfLines={1}
                >
                  {item.team2Name}
                </Text>
              </View>
            </View>

            <View style={styles.expandHintRow}>
              <Text style={styles.expandHintText}>
                {isExpanded ? 'Ocultar parciales' : 'Ver parciales por set'}
              </Text>
              <Ionicons
                name={isExpanded ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={colors.textTertiary}
              />
            </View>
          </TouchableOpacity>

          {isExpanded && (
            <View style={styles.detailsContainer}>
              {item.setScores && item.setScores.length > 0 && (
                <View style={styles.setsChipsGrid}>
                  {item.setScores.map((score, index) => (
                    <View key={index} style={styles.setChip}>
                      <Text style={styles.setChipLabel}>Set {index + 1}</Text>
                      <Text style={styles.setChipScore}>
                        {score.team1} - {score.team2}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              <TouchableOpacity
                style={styles.deleteMatchButton}
                onPress={() => confirmDeleteMatch(item.id)}
                activeOpacity={0.75}
              >
                <Ionicons name="trash-outline" size={16} color={colors.danger} />
                <Text style={styles.deleteMatchText}>Eliminar partido</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      );
    },
    [expandedMatchId, styles, colors, toggleExpand]
  );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar style={isDarkMode ? 'light' : 'dark'} />

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} hitSlop={8}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Historial de Partidos</Text>
        </View>

        {history.length > 0 && (
          <TouchableOpacity onPress={confirmClearHistory} style={styles.clearButton} hitSlop={8}>
            <Ionicons name="trash-outline" size={20} color={colors.danger} />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={history}
        renderItem={renderMatchItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={history.length === 0 ? styles.emptyContainer : styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="time-outline" size={48} color={colors.textTertiary} />
            <Text style={styles.emptyTitle}>Sin partidos guardados</Text>
            <Text style={styles.emptySubtitle}>
              Los partidos que finalices en el marcador aparecerán aquí con el detalle de cada set.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 14,
      backgroundColor: colors.headerBackground,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    backButton: {
      marginRight: 12,
      padding: 4,
    },
    headerTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.text,
    },
    clearButton: {
      padding: 6,
      borderRadius: 10,
      backgroundColor: colors.buttonDangerSoft,
    },
    listContainer: {
      padding: 16,
      gap: 12,
    },
    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      padding: 24,
    },
    emptyState: {
      alignItems: 'center',
      gap: 8,
    },
    emptyTitle: {
      fontSize: 17,
      fontWeight: '700',
      color: colors.text,
      marginTop: 6,
    },
    emptySubtitle: {
      fontSize: 14,
      color: colors.textSecondary,
      textAlign: 'center',
      maxWidth: 280,
      lineHeight: 20,
    },
    matchCard: {
      backgroundColor: colors.cardBackground,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
    },
    matchSummary: {
      padding: 14,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10,
    },
    winnerPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: colors.elevatedBackground,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 999,
      maxWidth: '70%',
    },
    winnerPillText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.success,
    },
    dateText: {
      fontSize: 12,
      color: colors.textTertiary,
      fontWeight: '500',
    },
    scoreLine: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10,
    },
    teamSide: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    teamSideRight: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    teamName: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.textSecondary,
      flex: 1,
    },
    winnerName: {
      fontWeight: '700',
      color: colors.text,
    },
    setScore: {
      fontSize: 24,
      fontWeight: '800',
      color: colors.textSecondary,
      marginHorizontal: 10,
      fontVariant: ['tabular-nums'],
    },
    winnerScore: {
      color: colors.success,
    },
    vsText: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.textTertiary,
    },
    expandHintRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      paddingTop: 6,
      borderTopWidth: 1,
      borderTopColor: colors.divider,
    },
    expandHintText: {
      fontSize: 12,
      color: colors.textTertiary,
      fontWeight: '600',
    },
    detailsContainer: {
      padding: 14,
      backgroundColor: colors.expandedBackground,
      borderTopWidth: 1,
      borderTopColor: colors.divider,
      gap: 12,
    },
    setsChipsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    setChip: {
      backgroundColor: colors.cardBackground,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 10,
      paddingVertical: 6,
      alignItems: 'center',
    },
    setChipLabel: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.textTertiary,
      textTransform: 'uppercase',
    },
    setChipScore: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.text,
      fontVariant: ['tabular-nums'],
      marginTop: 2,
    },
    deleteMatchButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: colors.buttonDangerSoft,
    },
    deleteMatchText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.danger,
    },
  });

export default HistoryScreen;
