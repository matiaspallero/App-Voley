import React, { useState, useEffect, useReducer, useCallback, useMemo } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useAppTheme } from '../../context/ThemeContext';

const VOLLEY_POSITIONS = ['Armador', 'Opuesto', 'Punta', 'Central', 'Líbero'];

const normalizePlayer = (player) => {
  if (typeof player === 'string') {
    return { name: player, number: '', position: '' };
  }
  return {
    name: player?.name || '',
    number: player?.number ? String(player.number) : '',
    position: player?.position || '',
  };
};

const getTeamEntry = (state, teamKey) => {
  const existing = state[teamKey];
  if (existing && typeof existing === 'object') {
    return {
      name: existing.name || teamKey,
      players: Array.isArray(existing.players) ? existing.players : [],
      coaches: Array.isArray(existing.coaches) ? existing.coaches : [],
    };
  }
  return { name: teamKey, players: [], coaches: [] };
};

const playersCoachesReducer = (state, action) => {
  switch (action.type) {
    case 'LOAD_DATA':
      return action.payload || {};
    case 'ADD_PLAYER': {
      const { teamKey, player } = action.payload;
      const team = getTeamEntry(state, teamKey);
      return {
        ...state,
        [teamKey]: {
          ...team,
          players: [...team.players, player],
        },
      };
    }
    case 'UPDATE_PLAYER': {
      const { teamKey, index, player } = action.payload;
      const team = getTeamEntry(state, teamKey);
      return {
        ...state,
        [teamKey]: {
          ...team,
          players: team.players.map((p, idx) => (idx === index ? player : p)),
        },
      };
    }
    case 'REMOVE_PLAYER': {
      const { teamKey, index } = action.payload;
      const team = getTeamEntry(state, teamKey);
      return {
        ...state,
        [teamKey]: {
          ...team,
          players: team.players.filter((_, idx) => idx !== index),
        },
      };
    }
    case 'ADD_COACH': {
      const { teamKey, coach } = action.payload;
      const team = getTeamEntry(state, teamKey);
      return {
        ...state,
        [teamKey]: {
          ...team,
          coaches: [...team.coaches, coach],
        },
      };
    }
    case 'REMOVE_COACH': {
      const { teamKey, index } = action.payload;
      const team = getTeamEntry(state, teamKey);
      return {
        ...state,
        [teamKey]: {
          ...team,
          coaches: team.coaches.filter((_, idx) => idx !== index),
        },
      };
    }
    default:
      return state;
  }
};

const PlayersAndCoachesScreen = ({ navigation }) => {
  const { isDarkMode, colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [team1Name, setTeam1Name] = useState('EQUIPO 1');
  const [team2Name, setTeam2Name] = useState('EQUIPO 2');
  const [team1Color, setTeam1Color] = useState(colors.buttonPrimary);
  const [team2Color, setTeam2Color] = useState(colors.danger);

  const [state, dispatch] = useReducer(playersCoachesReducer, {
    'EQUIPO 1': { name: 'EQUIPO 1', players: [], coaches: [] },
    'EQUIPO 2': { name: 'EQUIPO 2', players: [], coaches: [] },
  });

  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerNumber, setNewPlayerNumber] = useState('');
  const [newPlayerPosition, setNewPlayerPosition] = useState('');
  const [newCoachName, setNewCoachName] = useState('');
  const [selectedTeamKey, setSelectedTeamKey] = useState('EQUIPO 1');

  // Estado para modal de edición de jugador
  const [editingPlayer, setEditingPlayer] = useState(null); // { index, name, number, position }

  // Recargar nombres y colores desde gameState cada vez que la pestaña obtiene foco
  useFocusEffect(
    useCallback(() => {
      const loadTeamNames = async () => {
        try {
          const savedStateJSON = await AsyncStorage.getItem('gameState');
          if (savedStateJSON) {
            const savedState = JSON.parse(savedStateJSON);
            const t1Name = savedState.team1Name || 'EQUIPO 1';
            const t2Name = savedState.team2Name || 'EQUIPO 2';
            setTeam1Name(t1Name);
            setTeam2Name(t2Name);
            if (savedState.team1Color) setTeam1Color(savedState.team1Color);
            if (savedState.team2Color) setTeam2Color(savedState.team2Color);
            setSelectedTeamKey((prev) => (prev === t2Name ? t2Name : t1Name));
          }
        } catch (error) {
          console.error('Error al cargar nombres de equipo:', error);
        }
      };
      loadTeamNames();
    }, [])
  );

  useEffect(() => {
    const loadPlayersAndCoaches = async () => {
      try {
        const dataJSON = await AsyncStorage.getItem('playersCoachesData');
        if (dataJSON) {
          const loadedData = JSON.parse(dataJSON);
          if (loadedData && typeof loadedData === 'object') {
            dispatch({ type: 'LOAD_DATA', payload: loadedData });
          }
        }
      } catch (error) {
        console.error('Error al cargar datos de jugadores y entrenadores:', error);
      }
    };
    loadPlayersAndCoaches();
  }, []);

  useEffect(() => {
    const currentTeamKeys = Object.keys(state);
    if (!state[team1Name] || !state[team2Name]) {
      const newState = {};
      const oldTeam1Key = currentTeamKeys.find((key) => state[key]?.name === team1Name);
      newState[team1Name] = oldTeam1Key
        ? { ...state[oldTeam1Key], name: team1Name }
        : state[team1Name] || { name: team1Name, players: [], coaches: [] };

      const oldTeam2Key = currentTeamKeys.find((key) => state[key]?.name === team2Name);
      newState[team2Name] = oldTeam2Key
        ? { ...state[oldTeam2Key], name: team2Name }
        : state[team2Name] || { name: team2Name, players: [], coaches: [] };

      dispatch({ type: 'LOAD_DATA', payload: newState });
    }
  }, [team1Name, team2Name]);

  useEffect(() => {
    const savePlayersAndCoaches = async () => {
      try {
        await AsyncStorage.setItem('playersCoachesData', JSON.stringify(state));
      } catch (error) {
        console.error('Error al guardar datos de jugadores y entrenadores:', error);
      }
    };
    savePlayersAndCoaches();
  }, [state]);

  const addPlayer = useCallback(() => {
    const trimmedName = newPlayerName.trim();
    if (!trimmedName) return;

    dispatch({
      type: 'ADD_PLAYER',
      payload: {
        teamKey: selectedTeamKey,
        player: {
          name: trimmedName,
          number: newPlayerNumber.replace(/[^0-9]/g, ''),
          position: newPlayerPosition,
        },
      },
    });
    setNewPlayerName('');
    setNewPlayerNumber('');
    setNewPlayerPosition('');
  }, [newPlayerName, newPlayerNumber, newPlayerPosition, selectedTeamKey]);

  const handleSaveEditedPlayer = useCallback(() => {
    if (!editingPlayer || !editingPlayer.name.trim()) return;
    dispatch({
      type: 'UPDATE_PLAYER',
      payload: {
        teamKey: selectedTeamKey,
        index: editingPlayer.index,
        player: {
          name: editingPlayer.name.trim(),
          number: editingPlayer.number.replace(/[^0-9]/g, ''),
          position: editingPlayer.position,
        },
      },
    });
    setEditingPlayer(null);
  }, [editingPlayer, selectedTeamKey]);

  const removePlayer = useCallback(
    (index) => {
      Alert.alert('Eliminar Jugador', '¿Estás seguro de que quieres eliminar a este jugador?', [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          onPress: () => dispatch({ type: 'REMOVE_PLAYER', payload: { teamKey: selectedTeamKey, index } }),
          style: 'destructive',
        },
      ]);
    },
    [selectedTeamKey]
  );

  const addCoach = useCallback(() => {
    if (newCoachName.trim()) {
      dispatch({ type: 'ADD_COACH', payload: { teamKey: selectedTeamKey, coach: newCoachName.trim() } });
      setNewCoachName('');
    }
  }, [newCoachName, selectedTeamKey]);

  const removeCoach = useCallback(
    (index) => {
      Alert.alert('Eliminar Entrenador', '¿Estás seguro de que quieres eliminar a este entrenador?', [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          onPress: () => dispatch({ type: 'REMOVE_COACH', payload: { teamKey: selectedTeamKey, index } }),
          style: 'destructive',
        },
      ]);
    },
    [selectedTeamKey]
  );

  const currentTeamData = state[selectedTeamKey] || { name: selectedTeamKey, players: [], coaches: [] };
  const activeColor = selectedTeamKey === team1Name ? team1Color : team2Color;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar style={isDarkMode ? 'light' : 'dark'} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} hitSlop={8}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Equipos y Planteles</Text>
      </View>

      {/* Selector de equipo */}
      <View style={styles.teamSelectorWrapper}>
        <View style={styles.teamSelector}>
          <TouchableOpacity
            style={[styles.teamButton, selectedTeamKey === team1Name && { backgroundColor: team1Color }]}
            onPress={() => setSelectedTeamKey(team1Name)}
            activeOpacity={0.8}
          >
            <Text
              style={[styles.teamButtonText, selectedTeamKey === team1Name && styles.selectedTeamButtonText]}
              numberOfLines={1}
            >
              {team1Name}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.teamButton, selectedTeamKey === team2Name && { backgroundColor: team2Color }]}
            onPress={() => setSelectedTeamKey(team2Name)}
            activeOpacity={0.8}
          >
            <Text
              style={[styles.teamButtonText, selectedTeamKey === team2Name && styles.selectedTeamButtonText]}
              numberOfLines={1}
            >
              {team2Name}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Sección Jugadores */}
        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="shirt-outline" size={18} color={activeColor} />
              <Text style={styles.sectionTitle}>Jugadores</Text>
            </View>
            <View style={[styles.countBadge, { backgroundColor: colors.elevatedBackground }]}>
              <Text style={styles.countText}>{currentTeamData.players.length}</Text>
            </View>
          </View>

          {/* Formulario de alta: Nombre + Número */}
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="Nombre del jugador..."
              placeholderTextColor={colors.placeholder}
              value={newPlayerName}
              onChangeText={setNewPlayerName}
              onSubmitEditing={addPlayer}
              returnKeyType="done"
            />
            <TextInput
              style={styles.numberInput}
              placeholder="N°"
              placeholderTextColor={colors.placeholder}
              value={newPlayerNumber}
              onChangeText={(txt) => setNewPlayerNumber(txt.replace(/[^0-9]/g, ''))}
              keyboardType="number-pad"
              maxLength={2}
            />
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: activeColor }]}
              onPress={addPlayer}
              activeOpacity={0.8}
            >
              <Ionicons name="add" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Selector rápido de posición */}
          <View style={styles.positionsRow}>
            {VOLLEY_POSITIONS.map((pos) => {
              const selected = newPlayerPosition === pos;
              return (
                <TouchableOpacity
                  key={pos}
                  style={[
                    styles.positionChip,
                    selected && { backgroundColor: activeColor, borderColor: activeColor },
                  ]}
                  onPress={() => setNewPlayerPosition(selected ? '' : pos)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.positionChipText, selected && styles.positionChipTextActive]}>
                    {pos}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {currentTeamData.players.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>Sin jugadores registrados</Text>
            </View>
          ) : (
            currentTeamData.players.map((rawPlayer, index) => {
              const player = normalizePlayer(rawPlayer);
              return (
                <View key={`player-${index}`} style={styles.listItem}>
                  <View style={styles.itemLeft}>
                    <View style={[styles.jerseyBadge, { backgroundColor: activeColor }]}>
                      <Text style={styles.jerseyText}>
                        {player.number ? `#${player.number}` : `${index + 1}`}
                      </Text>
                    </View>
                    <View style={styles.playerInfoCol}>
                      <Text style={styles.listItemText} numberOfLines={1}>
                        {player.name}
                      </Text>
                      {!!player.position && (
                        <View style={styles.playerPositionBadge}>
                          <Text style={styles.playerPositionText}>{player.position}</Text>
                        </View>
                      )}
                    </View>
                  </View>

                  <View style={styles.itemActions}>
                    <TouchableOpacity
                      onPress={() => setEditingPlayer({ index, ...player })}
                      style={styles.iconActionBtn}
                      hitSlop={8}
                    >
                      <Ionicons name="pencil-outline" size={18} color={colors.textSecondary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => removePlayer(index)}
                      style={styles.iconActionBtn}
                      hitSlop={8}
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.danger} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Sección Entrenadores */}
        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="clipboard-outline" size={18} color={activeColor} />
              <Text style={styles.sectionTitle}>Cuerpo Técnico</Text>
            </View>
            <View style={[styles.countBadge, { backgroundColor: colors.elevatedBackground }]}>
              <Text style={styles.countText}>{currentTeamData.coaches.length}</Text>
            </View>
          </View>

          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="Nombre del entrenador..."
              placeholderTextColor={colors.placeholder}
              value={newCoachName}
              onChangeText={setNewCoachName}
              onSubmitEditing={addCoach}
              returnKeyType="done"
            />
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: activeColor }]}
              onPress={addCoach}
              activeOpacity={0.8}
            >
              <Ionicons name="add" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {currentTeamData.coaches.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>Sin entrenadores registrados</Text>
            </View>
          ) : (
            currentTeamData.coaches.map((coach, index) => (
              <View key={`coach-${index}`} style={styles.listItem}>
                <View style={styles.itemLeft}>
                  <View style={[styles.jerseyBadge, { backgroundColor: colors.buttonSecondary }]}>
                    <Ionicons name="person" size={13} color="#FFFFFF" />
                  </View>
                  <Text style={styles.listItemText}>{coach}</Text>
                </View>
                <TouchableOpacity onPress={() => removeCoach(index)} hitSlop={8}>
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Modal de Edición de Jugador */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={!!editingPlayer}
        onRequestClose={() => setEditingPlayer(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Editar Jugador</Text>
              <TouchableOpacity onPress={() => setEditingPlayer(null)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                placeholder="Nombre"
                placeholderTextColor={colors.placeholder}
                value={editingPlayer?.name || ''}
                onChangeText={(txt) => setEditingPlayer((prev) => ({ ...prev, name: txt }))}
              />
              <TextInput
                style={styles.numberInput}
                placeholder="N°"
                placeholderTextColor={colors.placeholder}
                value={editingPlayer?.number || ''}
                onChangeText={(txt) =>
                  setEditingPlayer((prev) => ({ ...prev, number: txt.replace(/[^0-9]/g, '') }))
                }
                keyboardType="number-pad"
                maxLength={2}
              />
            </View>

            <Text style={styles.modalLabel}>Posición</Text>
            <View style={styles.positionsRow}>
              {VOLLEY_POSITIONS.map((pos) => {
                const selected = editingPlayer?.position === pos;
                return (
                  <TouchableOpacity
                    key={`edit-${pos}`}
                    style={[
                      styles.positionChip,
                      selected && { backgroundColor: activeColor, borderColor: activeColor },
                    ]}
                    onPress={() =>
                      setEditingPlayer((prev) => ({ ...prev, position: selected ? '' : pos }))
                    }
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.positionChipText, selected && styles.positionChipTextActive]}>
                      {pos}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setEditingPlayer(null)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, { backgroundColor: activeColor }]}
                onPress={handleSaveEditedPlayer}
                activeOpacity={0.85}
              >
                <Text style={styles.modalSaveText}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 14,
      backgroundColor: colors.headerBackground,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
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
    teamSelectorWrapper: {
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: colors.cardBackground,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    teamSelector: {
      flexDirection: 'row',
      backgroundColor: colors.elevatedBackground,
      borderRadius: 12,
      padding: 4,
      gap: 6,
    },
    teamButton: {
      flex: 1,
      paddingVertical: 10,
      paddingHorizontal: 10,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
    },
    teamButtonText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    selectedTeamButtonText: {
      color: '#FFFFFF',
    },
    scrollContent: {
      padding: 16,
      gap: 16,
    },
    card: {
      backgroundColor: colors.cardBackground,
      borderRadius: 18,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    sectionTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.text,
    },
    countBadge: {
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
    },
    countText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    inputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 10,
    },
    input: {
      flex: 1,
      backgroundColor: colors.inputBackground,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 15,
      color: colors.text,
    },
    numberInput: {
      width: 58,
      backgroundColor: colors.inputBackground,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      borderRadius: 12,
      paddingHorizontal: 8,
      paddingVertical: 10,
      fontSize: 15,
      fontWeight: '700',
      textAlign: 'center',
      color: colors.text,
      fontVariant: ['tabular-nums'],
    },
    addButton: {
      width: 44,
      height: 44,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    positionsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
      marginBottom: 14,
    },
    positionChip: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: colors.elevatedBackground,
      borderWidth: 1,
      borderColor: colors.border,
    },
    positionChipText: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    positionChipTextActive: {
      color: '#FFFFFF',
    },
    emptyBox: {
      paddingVertical: 16,
      alignItems: 'center',
    },
    emptyText: {
      fontSize: 14,
      color: colors.textTertiary,
    },
    listItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.elevatedBackground,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 12,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    itemLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      marginRight: 8,
    },
    jerseyBadge: {
      minWidth: 34,
      height: 30,
      paddingHorizontal: 6,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 10,
    },
    jerseyText: {
      fontSize: 13,
      fontWeight: '800',
      color: '#FFFFFF',
      fontVariant: ['tabular-nums'],
    },
    playerInfoCol: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 6,
    },
    listItemText: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.text,
    },
    playerPositionBadge: {
      backgroundColor: colors.cardBackground,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 999,
    },
    playerPositionText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    itemActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    iconActionBtn: {
      padding: 4,
    },
    modalBackdrop: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(2, 6, 23, 0.65)',
      paddingHorizontal: 20,
    },
    modalCard: {
      width: '100%',
      maxWidth: 380,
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
      fontSize: 18,
      fontWeight: '700',
      color: colors.text,
    },
    modalLabel: {
      fontSize: 12,
      fontWeight: '700',
      textTransform: 'uppercase',
      color: colors.textSecondary,
      marginTop: 4,
      marginBottom: 8,
    },
    modalActions: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 6,
    },
    modalCancelBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 12,
      backgroundColor: colors.elevatedBackground,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
    },
    modalCancelText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    modalSaveBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 12,
      alignItems: 'center',
    },
    modalSaveText: {
      fontSize: 14,
      fontWeight: '700',
      color: '#FFFFFF',
    },
  });

export default PlayersAndCoachesScreen;
