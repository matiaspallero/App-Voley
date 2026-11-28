import React, { useReducer, useEffect, useCallback, useState, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, TextInput, Modal, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { ActionTypes } from './Constants';
import { useTimer } from '../../hooks/useTimer';
import { useCountdown } from '../../hooks/useCountdown';
import { useSound } from '../../hooks/useSound';
import { useAppTheme } from '../../context/ThemeContext';
import Reloj from '../../components/common/Reloj';
import Config from '../../components/common/Config';
import PlayerCircle from '../../components/common/PlayerCircle';

const DEFAULT_ROTATION = [1, 2, 3, 4, 5, 6];

/**
 * Construye los 6 números de rotación a partir de los jugadores registrados.
 * Si no hay jugadores o faltan dorsales, completa con números del 1 al 6 sin repetir.
 */
const buildRotationFromPlayers = (players) => {
  if (!Array.isArray(players) || players.length === 0) {
    return DEFAULT_ROTATION;
  }

  const assigned = [];
  for (let i = 0; i < players.length && assigned.length < 6; i++) {
    const p = players[i];
    const numStr = typeof p === 'object' && p !== null ? String(p.number || '').trim() : '';
    const parsed = parseInt(numStr, 10);
    if (numStr && !Number.isNaN(parsed) && !assigned.includes(parsed)) {
      assigned.push(parsed);
    }
  }

  if (assigned.length === 0) {
    return DEFAULT_ROTATION;
  }

  const result = [...assigned];
  for (const fallback of DEFAULT_ROTATION) {
    if (result.length >= 6) break;
    if (!result.includes(fallback)) {
      result.push(fallback);
    }
  }
  return result;
};

const hasSameRotationSet = (rotA, rotB) => {
  if (!Array.isArray(rotA) || !Array.isArray(rotB) || rotA.length !== rotB.length) return false;
  const sortedA = [...rotA].sort((a, b) => a - b);
  const sortedB = [...rotB].sort((a, b) => a - b);
  return sortedA.every((val, idx) => val === sortedB[idx]);
};

const initialState = {
  scoreTeam1: 0,
  scoreTeam2: 0,
  setsTeam1: 0,
  setsTeam2: 0,
  team1Name: 'EQUIPO 1',
  team2Name: 'EQUIPO 2',
  team1Color: '#2563EB',
  team2Color: '#DC2626',
  setScoresHistory: [],
  servingTeam: 1,
  timeoutsTeam1: 2,
  timeoutsTeam2: 2,
  setsToWin: 3, // Por defecto: al mejor de 5 (gana 3)
  isSettingsModalVisible: false,
  team1BaseRotation: DEFAULT_ROTATION,
  team2BaseRotation: DEFAULT_ROTATION,
  team1Rotation: DEFAULT_ROTATION,
  team2Rotation: DEFAULT_ROTATION,
  team1CurrentServePosition: 1,
  team2CurrentServePosition: 1,
};

function gameReducer(state, action) {
  switch (action.type) {
    case ActionTypes.ADD_POINT: {
      const { team } = action.payload;
      let newState = {
        ...state,
        scoreTeam1: team === 1 ? state.scoreTeam1 + 1 : state.scoreTeam1,
        scoreTeam2: team === 2 ? state.scoreTeam2 + 1 : state.scoreTeam2,
      };

      const previousServingTeam = state.servingTeam;
      const newServingTeam = previousServingTeam === team ? previousServingTeam : team;

      if (newServingTeam !== previousServingTeam) {
        newState.servingTeam = newServingTeam;
        if (newServingTeam === 1) {
          const rotatedTeam1 = [...newState.team1Rotation];
          const playerToMove = rotatedTeam1.pop();
          rotatedTeam1.unshift(playerToMove);
          newState.team1Rotation = rotatedTeam1;
        } else if (newServingTeam === 2) {
          const rotatedTeam2 = [...newState.team2Rotation];
          const playerToMove = rotatedTeam2.pop();
          rotatedTeam2.unshift(playerToMove);
          newState.team2Rotation = rotatedTeam2;
        }
        newState.team1CurrentServePosition = newState.team1Rotation[0];
        newState.team2CurrentServePosition = newState.team2Rotation[0];
      }

      const setsBeforeTieBreak = state.setsToWin * 2 - 2;
      const isTieBreak = newState.setsTeam1 + newState.setsTeam2 === setsBeforeTieBreak;
      const pointsToWin = isTieBreak ? 15 : 25;
      const winByTwo = Math.abs(newState.scoreTeam1 - newState.scoreTeam2) >= 2;

      let setWon = false;
      let winningTeam = null;

      if (newState.scoreTeam1 >= pointsToWin && winByTwo && newState.scoreTeam1 > newState.scoreTeam2) {
        setWon = true;
        winningTeam = 1;
      } else if (newState.scoreTeam2 >= pointsToWin && winByTwo && newState.scoreTeam2 > newState.scoreTeam1) {
        setWon = true;
        winningTeam = 2;
      }

      if (setWon) {
        const currentSetScore = { team1: newState.scoreTeam1, team2: newState.scoreTeam2 };
        const newSetsTeam1 = winningTeam === 1 ? newState.setsTeam1 + 1 : newState.setsTeam1;
        const newSetsTeam2 = winningTeam === 2 ? newState.setsTeam2 + 1 : newState.setsTeam2;

        newState = {
          ...newState,
          setScoresHistory: [...newState.setScoresHistory, currentSetScore],
          setsTeam1: newSetsTeam1,
          setsTeam2: newSetsTeam2,
          timeoutsTeam1: initialState.timeoutsTeam1,
          timeoutsTeam2: initialState.timeoutsTeam2,
          team1Rotation: state.team1BaseRotation,
          team2Rotation: state.team2BaseRotation,
          team1CurrentServePosition: state.team1BaseRotation[0],
          team2CurrentServePosition: state.team2BaseRotation[0],
        };

        if (newSetsTeam1 !== state.setsToWin && newSetsTeam2 !== state.setsToWin) {
          newState.scoreTeam1 = 0;
          newState.scoreTeam2 = 0;
        }
      }
      return newState;
    }
    case ActionTypes.REMOVE_POINT:
      return {
        ...state,
        scoreTeam1: action.payload.team === 1 ? Math.max(0, state.scoreTeam1 - 1) : state.scoreTeam1,
        scoreTeam2: action.payload.team === 2 ? Math.max(0, state.scoreTeam2 - 1) : state.scoreTeam2,
      };
    case ActionTypes.SWAP_SIDES:
      return {
        ...state,
        scoreTeam1: state.scoreTeam2,
        scoreTeam2: state.scoreTeam1,
        setsTeam1: state.setsTeam2,
        setsTeam2: state.setsTeam1,
        team1Name: state.team2Name,
        team2Name: state.team1Name,
        team1Color: state.team2Color,
        team2Color: state.team1Color,
        timeoutsTeam1: state.timeoutsTeam2,
        timeoutsTeam2: state.timeoutsTeam1,
        servingTeam: state.servingTeam === 1 ? 2 : 1,
        team1BaseRotation: state.team2BaseRotation,
        team2BaseRotation: state.team1BaseRotation,
        team1Rotation: state.team2Rotation,
        team2Rotation: state.team1Rotation,
        team1CurrentServePosition: state.team2CurrentServePosition,
        team2CurrentServePosition: state.team1CurrentServePosition,
      };
    case ActionTypes.RESET_SCORES:
      return {
        ...state,
        scoreTeam1: 0,
        scoreTeam2: 0,
        timeoutsTeam1: initialState.timeoutsTeam1,
        timeoutsTeam2: initialState.timeoutsTeam2,
        team1Rotation: state.team1BaseRotation,
        team2Rotation: state.team2BaseRotation,
        team1CurrentServePosition: state.team1BaseRotation[0],
        team2CurrentServePosition: state.team2BaseRotation[0],
      };
    case ActionTypes.SET_TEAM_NAME:
      return action.payload.team === 1
        ? { ...state, team1Name: action.payload.name }
        : { ...state, team2Name: action.payload.name };
    case ActionTypes.RESET_MATCH:
      return {
        ...initialState,
        setsToWin: action.payload.numSetsToWin !== undefined ? action.payload.numSetsToWin : state.setsToWin,
        team1Name: action.payload.keepNames ? state.team1Name : initialState.team1Name,
        team2Name: action.payload.keepNames ? state.team2Name : initialState.team2Name,
        team1Color: action.payload.keepNames ? state.team1Color : initialState.team1Color,
        team2Color: action.payload.keepNames ? state.team2Color : initialState.team2Color,
        team1BaseRotation: state.team1BaseRotation,
        team2BaseRotation: state.team2BaseRotation,
        team1Rotation: state.team1BaseRotation,
        team2Rotation: state.team2BaseRotation,
        team1CurrentServePosition: state.team1BaseRotation[0],
        team2CurrentServePosition: state.team2BaseRotation[0],
      };
    case ActionTypes.SET_SETTINGS_MODAL_VISIBLE:
      return { ...state, isSettingsModalVisible: action.payload.visible };
    case ActionTypes.SET_SETS_TO_WIN:
      return { ...state, setsToWin: action.payload.numSets };
    case ActionTypes.DECREMENT_TIMEOUT:
      return action.payload.team === 1
        ? { ...state, timeoutsTeam1: Math.max(0, state.timeoutsTeam1 - 1) }
        : { ...state, timeoutsTeam2: Math.max(0, state.timeoutsTeam2 - 1) };
    case ActionTypes.LOAD_STATE:
      return {
        ...state,
        ...action.payload.savedState,
        setsToWin: action.payload.savedFormat?.setsToWin || state.setsToWin,
        team1Rotation: action.payload.savedState.team1Rotation || initialState.team1Rotation,
        team2Rotation: action.payload.savedState.team2Rotation || initialState.team2Rotation,
        team1CurrentServePosition:
          action.payload.savedState.team1CurrentServePosition || initialState.team1CurrentServePosition,
        team2CurrentServePosition:
          action.payload.savedState.team2CurrentServePosition || initialState.team2CurrentServePosition,
        team1Color: action.payload.savedState.team1Color || initialState.team1Color,
        team2Color: action.payload.savedState.team2Color || initialState.team2Color,
      };
    case ActionTypes.SET_TEAM_ROTATION:
      return action.payload.team === 1
        ? {
            ...state,
            team1BaseRotation: action.payload.rotation,
            team1Rotation: action.payload.rotation,
            team1CurrentServePosition: action.payload.rotation[0],
          }
        : {
            ...state,
            team2BaseRotation: action.payload.rotation,
            team2Rotation: action.payload.rotation,
            team2CurrentServePosition: action.payload.rotation[0],
          };
    case ActionTypes.SET_TEAM_COLOR:
      return action.payload.team === 1
        ? { ...state, team1Color: action.payload.color }
        : { ...state, team2Color: action.payload.color };
    case ActionTypes.TOGGLE_SERVE:
      return { ...state, servingTeam: state.servingTeam === 1 ? 2 : 1 };
    default:
      return state;
  }
}

const VolleyballScoreApp = ({ navigation }) => {
  const [gameState, dispatch] = useReducer(gameReducer, initialState);
  const { time, isActive, toggleTimer, resetTimer, setTime, formatTime, startTimer, pauseTimer } = useTimer(0);
  const { isDarkMode, toggleTheme, colors } = useAppTheme();

  const styles = useMemo(() => createStyles(colors), [colors]);

  // Ref para evitar guardar en AsyncStorage cada segundo cuando corre el cronómetro
  const timeRef = useRef(time);
  timeRef.current = time;

  // Valores animados (useNativeDriver: true)
  const scoreTeam1Scale = useRef(new Animated.Value(1)).current;
  const scoreTeam2Scale = useRef(new Animated.Value(1)).current;
  const timerPulse = useRef(new Animated.Value(1)).current;
  const rotationOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isActive) {
      const pulseAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(timerPulse, {
            toValue: 1.03,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(timerPulse, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );
      pulseAnimation.start();
      return () => pulseAnimation.stop();
    } else {
      Animated.timing(timerPulse, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }).start();
    }
  }, [isActive, timerPulse]);

  useEffect(() => {
    Animated.timing(rotationOpacity, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, [rotationOpacity]);

  const [timeoutTeamInfo, setTimeoutTeamInfo] = useState({ name: '', remaining: 0 });
  const { playSound } = useSound(require('./../../assets/sounds/alerta.mp3'));

  const handleTimeoutFinish = useCallback(() => {
    playSound();
    if (isActive) {
      pauseTimer();
    }
    Alert.alert('Tiempo Fuera Terminado', `El tiempo fuera para ${timeoutTeamInfo.name} ha finalizado.`);
  }, [timeoutTeamInfo.name, isActive, pauseTimer, playSound]);

  const {
    countdown: timeoutCountdown,
    isActive: isTimeoutModalVisible,
    startCountdown,
    stopCountdown,
  } = useCountdown(handleTimeoutFinish);

  const {
    scoreTeam1,
    scoreTeam2,
    setsTeam1,
    setsTeam2,
    team1Name,
    team2Name,
    setScoresHistory,
    servingTeam,
    timeoutsTeam1,
    timeoutsTeam2,
    setsToWin,
    isSettingsModalVisible,
    team1Rotation,
    team2Rotation,
    team1CurrentServePosition,
    team2CurrentServePosition,
    team1Color,
    team2Color,
  } = gameState;

  const animatedScoreTeam1Style = useMemo(
    () => ({ transform: [{ scale: scoreTeam1Scale }] }),
    [scoreTeam1Scale]
  );
  const animatedScoreTeam2Style = useMemo(
    () => ({ transform: [{ scale: scoreTeam2Scale }] }),
    [scoreTeam2Scale]
  );
  const animatedTimerStyle = useMemo(() => ({ transform: [{ scale: timerPulse }] }), [timerPulse]);
  const animatedRotationStyle = useMemo(
    () => ({
      opacity: rotationOpacity,
      transform: [
        {
          translateY: rotationOpacity.interpolate({
            inputRange: [0, 1],
            outputRange: [14, 0],
          }),
        },
      ],
    }),
    [rotationOpacity]
  );

  const addPoint = useCallback(
    (team) => {
      const targetScale = team === 1 ? scoreTeam1Scale : scoreTeam2Scale;
      Animated.sequence([
        Animated.timing(targetScale, {
          toValue: 1.07,
          duration: 110,
          useNativeDriver: true,
        }),
        Animated.spring(targetScale, {
          toValue: 1,
          useNativeDriver: true,
          tension: 140,
          friction: 7,
        }),
      ]).start();

      dispatch({ type: ActionTypes.ADD_POINT, payload: { team } });
    },
    [scoreTeam1Scale, scoreTeam2Scale]
  );

  const removePoint = useCallback((team) => {
    dispatch({ type: ActionTypes.REMOVE_POINT, payload: { team } });
  }, []);

  const swapSides = useCallback(() => {
    dispatch({ type: ActionTypes.SWAP_SIDES });
  }, []);

  const toggleServe = useCallback(() => {
    dispatch({ type: ActionTypes.TOGGLE_SERVE });
  }, []);

  const handleResetTimer = useCallback(() => {
    Alert.alert('Reiniciar Cronómetro', '¿Estás seguro de que quieres reiniciar el cronómetro?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sí, Reiniciar', onPress: resetTimer, style: 'destructive' },
    ]);
  }, [resetTimer]);

  const resetMatch = useCallback(
    async (numSetsToWin = setsToWin, keepNames = false) => {
      dispatch({ type: ActionTypes.RESET_MATCH, payload: { numSetsToWin, keepNames } });
      resetTimer();
      try {
        await AsyncStorage.removeItem('gameState');
        await AsyncStorage.setItem('matchFormat', JSON.stringify({ setsToWin: numSetsToWin }));
      } catch (error) {
        console.error('Failed to clear the async storage.', error);
      }
    },
    [setsToWin, resetTimer]
  );

  const handleResetMatch = useCallback(() => {
    Alert.alert(
      'Reiniciar Partido',
      'Se borrarán los puntos, sets, nombres y el cronómetro. ¿Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Sí, Reiniciar', onPress: () => resetMatch(setsToWin, false), style: 'destructive' },
      ]
    );
  }, [resetMatch, setsToWin]);

  const handleOpenSettings = useCallback(() => {
    dispatch({ type: ActionTypes.SET_SETTINGS_MODAL_VISIBLE, payload: { visible: true } });
  }, []);

  const handleCloseSettings = useCallback(() => {
    dispatch({ type: ActionTypes.SET_SETTINGS_MODAL_VISIBLE, payload: { visible: false } });
  }, []);

  const handleSelectTeamColor = useCallback((team, color) => {
    dispatch({ type: ActionTypes.SET_TEAM_COLOR, payload: { team, color } });
  }, []);

  const handleFormatChange = useCallback(
    async (numSets) => {
      dispatch({ type: ActionTypes.SET_SETTINGS_MODAL_VISIBLE, payload: { visible: false } });
      if (setsTeam1 > 0 || setsTeam2 > 0 || scoreTeam1 > 0 || scoreTeam2 > 0) {
        Alert.alert(
          'Confirmar cambio',
          'Cambiar el formato del partido reiniciará el marcador actual. ¿Deseas continuar?',
          [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Sí, reiniciar', onPress: () => resetMatch(numSets, true) },
          ]
        );
      } else {
        dispatch({ type: ActionTypes.SET_SETS_TO_WIN, payload: { numSets } });
        try {
          await AsyncStorage.setItem('matchFormat', JSON.stringify({ setsToWin: numSets }));
        } catch (e) {
          console.error('Failed to save match format', e);
        }
      }
    },
    [setsTeam1, setsTeam2, scoreTeam1, scoreTeam2, resetMatch]
  );

  const handleTimeout = useCallback(
    (team) => {
      const remainingTimeouts = team === 1 ? gameState.timeoutsTeam1 : gameState.timeoutsTeam2;
      const teamName = team === 1 ? gameState.team1Name : gameState.team2Name;

      if (remainingTimeouts > 0) {
        if (!isActive) {
          startTimer();
        }
        dispatch({ type: ActionTypes.DECREMENT_TIMEOUT, payload: { team } });
        setTimeoutTeamInfo({ name: teamName, remaining: remainingTimeouts - 1 });
        startCountdown(30);
      } else {
        Alert.alert('No hay tiempos fuera', 'No quedan tiempos fuera disponibles para este equipo en este set.');
      }
    },
    [
      gameState.timeoutsTeam1,
      gameState.timeoutsTeam2,
      gameState.team1Name,
      gameState.team2Name,
      startCountdown,
      isActive,
      startTimer,
    ]
  );

  const saveMatchToHistory = useCallback(
    async (winnerName, finalSets1, finalSets2, finalSetScores) => {
      const matchResult = {
        id: Date.now(),
        team1Name,
        team2Name,
        setsTeam1: finalSets1,
        setsTeam2: finalSets2,
        setScores: finalSetScores,
        winner: winnerName,
        date: new Date().toISOString(),
      };

      try {
        const existingHistoryJSON = await AsyncStorage.getItem('matchHistory');
        const history = existingHistoryJSON ? JSON.parse(existingHistoryJSON) : [];
        const updatedHistory = [matchResult, ...history];
        await AsyncStorage.setItem('matchHistory', JSON.stringify(updatedHistory));

        Alert.alert(
          '¡Partido Terminado!',
          `${winnerName} ha ganado el partido. El resultado se guardó en el historial.`,
          [{ text: 'OK', onPress: () => resetMatch(setsToWin, true) }]
        );
      } catch (error) {
        console.error('Failed to save match to history', error);
        Alert.alert('Error', 'No se pudo guardar el partido en el historial.');
      }
    },
    [team1Name, team2Name, resetMatch, setsToWin]
  );

  useEffect(() => {
    const loadState = async () => {
      try {
        const savedStateJSON = await AsyncStorage.getItem('gameState');
        const savedFormatJSON = await AsyncStorage.getItem('matchFormat');
        let savedState = {};
        let savedFormat = {};

        if (savedFormatJSON !== null) {
          savedFormat = JSON.parse(savedFormatJSON);
        }
        if (savedStateJSON !== null) {
          savedState = JSON.parse(savedStateJSON);
        }
        dispatch({ type: ActionTypes.LOAD_STATE, payload: { savedState, savedFormat } });
        if (savedState.time) {
          setTime(savedState.time);
        }
      } catch (error) {
        console.error('Failed to load state from async storage', error);
      }
    };

    loadState();
  }, [setTime]);

  // Sincronizar dorsales de rotación con los jugadores cargados en la pestaña Equipos
  useFocusEffect(
    useCallback(() => {
      const syncRosterNumbers = async () => {
        try {
          const dataJSON = await AsyncStorage.getItem('playersCoachesData');
          const data = dataJSON ? JSON.parse(dataJSON) : {};

          const nextRot1 = buildRotationFromPlayers(data?.[team1Name]?.players);
          if (!hasSameRotationSet(gameState.team1Rotation, nextRot1)) {
            dispatch({ type: ActionTypes.SET_TEAM_ROTATION, payload: { team: 1, rotation: nextRot1 } });
          }

          const nextRot2 = buildRotationFromPlayers(data?.[team2Name]?.players);
          if (!hasSameRotationSet(gameState.team2Rotation, nextRot2)) {
            dispatch({ type: ActionTypes.SET_TEAM_ROTATION, payload: { team: 2, rotation: nextRot2 } });
          }
        } catch (error) {
          console.error('Error al sincronizar dorsales de jugadores:', error);
        }
      };
      syncRosterNumbers();
    }, [team1Name, team2Name, gameState.team1Rotation, gameState.team2Rotation])
  );

  // Persistir estado cuando cambian datos del partido o se pausa/inicia el reloj (no en cada tick de 1s)
  useEffect(() => {
    const saveState = async () => {
      try {
        const stateToSave = {
          scoreTeam1,
          scoreTeam2,
          setsTeam1,
          setsTeam2,
          team1Name,
          team2Name,
          time: timeRef.current,
          setScoresHistory,
          servingTeam,
          timeoutsTeam1,
          timeoutsTeam2,
          team1Rotation,
          team2Rotation,
          team1CurrentServePosition,
          team2CurrentServePosition,
          team1Color,
          team2Color,
        };
        await AsyncStorage.setItem('gameState', JSON.stringify(stateToSave));
      } catch (error) {
        console.error('Failed to save state to async storage', error);
      }
    };
    saveState();
  }, [
    scoreTeam1,
    scoreTeam2,
    setsTeam1,
    setsTeam2,
    team1Name,
    team2Name,
    isActive,
    setScoresHistory,
    servingTeam,
    timeoutsTeam1,
    timeoutsTeam2,
    team1Rotation,
    team2Rotation,
    team1CurrentServePosition,
    team2CurrentServePosition,
    team1Color,
    team2Color,
  ]);

  useEffect(() => {
    const totalSetHistory = setScoresHistory.length;

    if (totalSetHistory > 0 && setsTeam1 < setsToWin && setsTeam2 < setsToWin) {
      const lastSetScore = setScoresHistory[totalSetHistory - 1];
      if (lastSetScore && (lastSetScore.team1 !== 0 || lastSetScore.team2 !== 0)) {
        const winnerName = lastSetScore.team1 > lastSetScore.team2 ? team1Name : team2Name;
        Alert.alert(
          `¡Set para ${winnerName}!`,
          `Puntaje del set: ${lastSetScore.team1} - ${lastSetScore.team2}.\nMarcador de sets: ${setsTeam1} a ${setsTeam2}.`,
          [{ text: 'OK' }]
        );
      }
    }

    if (setsTeam1 === setsToWin) {
      saveMatchToHistory(team1Name, setsTeam1, setsTeam2, setScoresHistory);
    } else if (setsTeam2 === setsToWin) {
      saveMatchToHistory(team2Name, setsTeam1, setsTeam2, setScoresHistory);
    }
  }, [setsTeam1, setsTeam2, setsToWin, team1Name, team2Name, setScoresHistory, saveMatchToHistory]);

  const currentSetNumber = Math.min(setsTeam1 + setsTeam2 + 1, setsToWin * 2 - 1);

  const renderSetDots = (wonSets, color) => {
    const dots = [];
    for (let i = 0; i < setsToWin; i++) {
      const filled = i < wonSets;
      dots.push(
        <View
          key={i}
          style={[
            styles.setDot,
            {
              backgroundColor: filled ? color : 'transparent',
              borderColor: filled ? color : colors.border,
            },
          ]}
        />
      );
    }
    return dots;
  };

  const renderTimeoutDots = (remaining) => (
    <View style={styles.timeoutDotsRow}>
      {[0, 1].map((idx) => (
        <View
          key={idx}
          style={[
            styles.timeoutDot,
            {
              backgroundColor: idx < remaining ? colors.warning : colors.border,
            },
          ]}
        />
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar style={isDarkMode ? 'light' : 'dark'} />

      <Reloj
        formattedTime={formatTime(time)}
        isActive={isActive}
        setsToWin={setsToWin}
        currentSetNumber={currentSetNumber}
        onToggle={toggleTimer}
        onReset={handleResetTimer}
        animatedStyle={animatedTimerStyle}
        colors={colors}
      />

      {/* Sección de Marcador */}
      <View style={styles.scoreSection}>
        {/* Equipo 1 */}
        <View style={styles.teamCard}>
          <View style={[styles.teamAccentBar, { backgroundColor: team1Color }]} />

          <View style={styles.teamHeaderRow}>
            <TextInput
              style={styles.teamNameInput}
              value={team1Name}
              onChangeText={(name) => dispatch({ type: ActionTypes.SET_TEAM_NAME, payload: { team: 1, name } })}
              maxLength={15}
              placeholderTextColor={colors.textSubtle}
              selectTextOnFocus
            />
          </View>

          <View style={styles.setsRow}>
            <Text style={styles.setsLabel}>SETS {setsTeam1}</Text>
            <View style={styles.setDotsContainer}>{renderSetDots(setsTeam1, team1Color)}</View>
          </View>

          <Animated.View style={[styles.scoreBoxWrapper, animatedScoreTeam1Style]}>
            <TouchableOpacity
              style={[
                styles.scoreBox,
                { borderColor: servingTeam === 1 ? team1Color : colors.border },
              ]}
              onPress={() => addPoint(1)}
              onLongPress={() => removePoint(1)}
              activeOpacity={0.75}
            >
              {servingTeam === 1 && (
                <View style={[styles.serveBadge, { backgroundColor: colors.servingCircle }]}>
                  <FontAwesome5 name="volleyball-ball" size={10} color="#FFFFFF" />
                  <Text style={styles.serveBadgeText}>SAQUE</Text>
                </View>
              )}
              <Text style={[styles.scoreText, { color: team1Color }]}>
                {scoreTeam1.toString().padStart(2, '0')}
              </Text>
            </TouchableOpacity>
          </Animated.View>

          <View style={styles.cardFooterRow}>
            <TouchableOpacity
              style={styles.minusButton}
              onPress={() => removePoint(1)}
              activeOpacity={0.7}
              accessibilityLabel="Restar punto equipo 1"
            >
              <Ionicons name="remove" size={18} color={colors.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.timeoutButton}
              onPress={() => handleTimeout(1)}
              activeOpacity={0.75}
            >
              <Text style={styles.timeoutText}>T.O.</Text>
              {renderTimeoutDots(timeoutsTeam1)}
            </TouchableOpacity>
          </View>
        </View>

        {/* Equipo 2 */}
        <View style={styles.teamCard}>
          <View style={[styles.teamAccentBar, { backgroundColor: team2Color }]} />

          <View style={styles.teamHeaderRow}>
            <TextInput
              style={styles.teamNameInput}
              value={team2Name}
              onChangeText={(name) => dispatch({ type: ActionTypes.SET_TEAM_NAME, payload: { team: 2, name } })}
              maxLength={15}
              placeholderTextColor={colors.textSubtle}
              selectTextOnFocus
            />
          </View>

          <View style={styles.setsRow}>
            <Text style={styles.setsLabel}>SETS {setsTeam2}</Text>
            <View style={styles.setDotsContainer}>{renderSetDots(setsTeam2, team2Color)}</View>
          </View>

          <Animated.View style={[styles.scoreBoxWrapper, animatedScoreTeam2Style]}>
            <TouchableOpacity
              style={[
                styles.scoreBox,
                { borderColor: servingTeam === 2 ? team2Color : colors.border },
              ]}
              onPress={() => addPoint(2)}
              onLongPress={() => removePoint(2)}
              activeOpacity={0.75}
            >
              {servingTeam === 2 && (
                <View style={[styles.serveBadge, { backgroundColor: colors.servingCircle }]}>
                  <FontAwesome5 name="volleyball-ball" size={10} color="#FFFFFF" />
                  <Text style={styles.serveBadgeText}>SAQUE</Text>
                </View>
              )}
              <Text style={[styles.scoreText, { color: team2Color }]}>
                {scoreTeam2.toString().padStart(2, '0')}
              </Text>
            </TouchableOpacity>
          </Animated.View>

          <View style={styles.cardFooterRow}>
            <TouchableOpacity
              style={styles.minusButton}
              onPress={() => removePoint(2)}
              activeOpacity={0.7}
              accessibilityLabel="Restar punto equipo 2"
            >
              <Ionicons name="remove" size={18} color={colors.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.timeoutButton}
              onPress={() => handleTimeout(2)}
              activeOpacity={0.75}
            >
              <Text style={styles.timeoutText}>T.O.</Text>
              {renderTimeoutDots(timeoutsTeam2)}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Barra de Acciones Rápidas */}
      <View style={styles.controlsSection}>
        <TouchableOpacity style={styles.controlPill} onPress={swapSides} activeOpacity={0.75}>
          <Ionicons name="swap-horizontal-outline" size={20} color={colors.buttonPrimary} />
          <Text style={styles.controlLabel}>Lados</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.controlPill} onPress={toggleServe} activeOpacity={0.75}>
          <FontAwesome5 name="volleyball-ball" size={17} color={colors.servingCircle} />
          <Text style={styles.controlLabel}>Saque</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.controlPill}
          onPress={() => navigation.navigate('Equipos')}
          activeOpacity={0.75}
        >
          <Ionicons name="people-outline" size={20} color={colors.buttonPrimary} />
          <Text style={styles.controlLabel}>Equipos</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.controlPill} onPress={handleOpenSettings} activeOpacity={0.75}>
          <Ionicons name="settings-outline" size={20} color={colors.buttonPrimary} />
          <Text style={styles.controlLabel}>Ajustes</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlPill, styles.resetPill]}
          onPress={handleResetMatch}
          activeOpacity={0.75}
        >
          <Ionicons name="refresh-outline" size={20} color={colors.buttonDanger} />
          <Text style={[styles.controlLabel, { color: colors.buttonDanger }]}>Reiniciar</Text>
        </TouchableOpacity>
      </View>

      {/* Cancha y Rotaciones */}
      <Animated.View style={[styles.courtCard, animatedRotationStyle]}>
        <View style={styles.teamRotationColumn}>
          <Text style={[styles.rotationTitle, { color: team1Color }]} numberOfLines={1}>
            {team1Name}
          </Text>
          <View style={styles.rotationGrid}>
            <View style={styles.rotationRow}>
              <PlayerCircle
                playerNumber={team1Rotation[3]}
                isServing={servingTeam === 1 && team1Rotation[3] === team1CurrentServePosition}
                teamColor={team1Color}
                colors={colors}
              />
              <PlayerCircle
                playerNumber={team1Rotation[2]}
                isServing={servingTeam === 1 && team1Rotation[2] === team1CurrentServePosition}
                teamColor={team1Color}
                colors={colors}
              />
              <PlayerCircle
                playerNumber={team1Rotation[1]}
                isServing={servingTeam === 1 && team1Rotation[1] === team1CurrentServePosition}
                teamColor={team1Color}
                colors={colors}
              />
            </View>
            <View style={styles.rotationRow}>
              <PlayerCircle
                playerNumber={team1Rotation[4]}
                isServing={servingTeam === 1 && team1Rotation[4] === team1CurrentServePosition}
                teamColor={team1Color}
                colors={colors}
              />
              <PlayerCircle
                playerNumber={team1Rotation[5]}
                isServing={servingTeam === 1 && team1Rotation[5] === team1CurrentServePosition}
                teamColor={team1Color}
                colors={colors}
              />
              <PlayerCircle
                playerNumber={team1Rotation[0]}
                isServing={servingTeam === 1 && team1Rotation[0] === team1CurrentServePosition}
                teamColor={team1Color}
                colors={colors}
              />
            </View>
          </View>
        </View>

        <View style={styles.courtNetContainer}>
          <View style={styles.courtNetLine} />
          <View style={styles.courtNetBadge}>
            <Text style={styles.courtNetText}>RED</Text>
          </View>
          <View style={styles.courtNetLine} />
        </View>

        <View style={styles.teamRotationColumn}>
          <Text style={[styles.rotationTitle, { color: team2Color }]} numberOfLines={1}>
            {team2Name}
          </Text>
          <View style={styles.rotationGrid}>
            <View style={styles.rotationRow}>
              <PlayerCircle
                playerNumber={team2Rotation[3]}
                isServing={servingTeam === 2 && team2Rotation[3] === team2CurrentServePosition}
                teamColor={team2Color}
                colors={colors}
              />
              <PlayerCircle
                playerNumber={team2Rotation[2]}
                isServing={servingTeam === 2 && team2Rotation[2] === team2CurrentServePosition}
                teamColor={team2Color}
                colors={colors}
              />
              <PlayerCircle
                playerNumber={team2Rotation[1]}
                isServing={servingTeam === 2 && team2Rotation[1] === team2CurrentServePosition}
                teamColor={team2Color}
                colors={colors}
              />
            </View>
            <View style={styles.rotationRow}>
              <PlayerCircle
                playerNumber={team2Rotation[4]}
                isServing={servingTeam === 2 && team2Rotation[4] === team2CurrentServePosition}
                teamColor={team2Color}
                colors={colors}
              />
              <PlayerCircle
                playerNumber={team2Rotation[5]}
                isServing={servingTeam === 2 && team2Rotation[5] === team2CurrentServePosition}
                teamColor={team2Color}
                colors={colors}
              />
              <PlayerCircle
                playerNumber={team2Rotation[0]}
                isServing={servingTeam === 2 && team2Rotation[0] === team2CurrentServePosition}
                teamColor={team2Color}
                colors={colors}
              />
            </View>
          </View>
        </View>
      </Animated.View>

      <Config
        visible={isSettingsModalVisible}
        onClose={handleCloseSettings}
        setsToWin={setsToWin}
        onFormatChange={handleFormatChange}
        isDarkMode={isDarkMode}
        onToggleTheme={toggleTheme}
        team1Name={team1Name}
        team2Name={team2Name}
        team1Color={team1Color}
        team2Color={team2Color}
        onSelectTeamColor={handleSelectTeamColor}
        colors={colors}
      />

      {/* Modal de Tiempo Fuera */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={isTimeoutModalVisible}
        onRequestClose={stopCountdown}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.timeoutModalCard}>
            <View style={styles.timeoutBadge}>
              <Ionicons name="timer-outline" size={16} color={colors.buttonDanger} />
              <Text style={styles.timeoutBadgeText}>TIEMPO FUERA</Text>
            </View>
            <Text style={styles.timeoutTeamName}>{timeoutTeamInfo.name}</Text>
            <Text style={styles.timeoutCountdownText}>{timeoutCountdown}s</Text>
            <Text style={styles.timeoutInfoText}>
              Tiempos restantes en este set: {timeoutTeamInfo.remaining}
            </Text>
            <TouchableOpacity style={styles.timeoutCloseButton} onPress={stopCountdown} activeOpacity={0.85}>
              <Text style={styles.timeoutCloseText}>Finalizar</Text>
            </TouchableOpacity>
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
    scoreSection: {
      flexDirection: 'row',
      flex: 2.1,
      paddingHorizontal: 12,
      paddingTop: 12,
      paddingBottom: 8,
      gap: 10,
    },
    teamCard: {
      flex: 1,
      backgroundColor: colors.cardBackground,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingBottom: 12,
      overflow: 'hidden',
    },
    teamAccentBar: {
      width: '100%',
      height: 5,
    },
    teamHeaderRow: {
      width: '100%',
      paddingHorizontal: 10,
      marginTop: 6,
    },
    teamNameInput: {
      fontSize: 17,
      fontWeight: '700',
      color: colors.text,
      textAlign: 'center',
      paddingVertical: 5,
      paddingHorizontal: 8,
      backgroundColor: colors.inputBackground,
      borderRadius: 10,
    },
    setsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginVertical: 4,
    },
    setsLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
      letterSpacing: 0.5,
    },
    setDotsContainer: {
      flexDirection: 'row',
      gap: 5,
    },
    setDot: {
      width: 9,
      height: 9,
      borderRadius: 5,
      borderWidth: 1.5,
    },
    scoreBoxWrapper: {
      width: '86%',
      flex: 1,
      maxHeight: 135,
      justifyContent: 'center',
    },
    scoreBox: {
      flex: 1,
      borderWidth: 2,
      borderRadius: 16,
      backgroundColor: colors.elevatedBackground,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
    },
    serveBadge: {
      position: 'absolute',
      top: 7,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 999,
    },
    serveBadgeText: {
      color: '#FFFFFF',
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 0.6,
    },
    scoreText: {
      fontSize: 58,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
      includeFontPadding: false,
    },
    cardFooterRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      width: '86%',
      marginTop: 8,
      gap: 8,
    },
    minusButton: {
      width: 36,
      height: 34,
      borderRadius: 10,
      backgroundColor: colors.elevatedBackground,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    timeoutButton: {
      flex: 1,
      height: 34,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: colors.elevatedBackground,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 10,
    },
    timeoutText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.text,
    },
    timeoutDotsRow: {
      flexDirection: 'row',
      gap: 4,
    },
    timeoutDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
    },
    controlsSection: {
      flexDirection: 'row',
      paddingHorizontal: 12,
      paddingVertical: 6,
      gap: 8,
    },
    controlPill: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.cardBackground,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: 8,
      borderRadius: 12,
      gap: 3,
    },
    resetPill: {
      backgroundColor: colors.buttonDangerSoft,
      borderColor: 'transparent',
    },
    controlLabel: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    courtCard: {
      flex: 1.45,
      flexDirection: 'row',
      marginHorizontal: 12,
      marginTop: 6,
      marginBottom: 10,
      backgroundColor: colors.courtBackground,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: 10,
      paddingHorizontal: 8,
    },
    teamRotationColumn: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    rotationTitle: {
      fontSize: 13,
      fontWeight: '700',
      letterSpacing: 0.3,
      paddingHorizontal: 4,
    },
    rotationGrid: {
      width: '100%',
      flex: 1,
      justifyContent: 'space-evenly',
      paddingHorizontal: 4,
    },
    rotationRow: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      alignItems: 'center',
    },
    courtNetContainer: {
      width: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    courtNetLine: {
      flex: 1,
      width: 2,
      backgroundColor: colors.courtNet,
    },
    courtNetBadge: {
      backgroundColor: colors.cardBackground,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 3,
      paddingVertical: 4,
      borderRadius: 6,
      marginVertical: 4,
    },
    courtNetText: {
      fontSize: 8,
      fontWeight: '800',
      color: colors.textTertiary,
      letterSpacing: 0.4,
    },
    modalBackdrop: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(2, 6, 23, 0.65)',
      paddingHorizontal: 24,
    },
    timeoutModalCard: {
      width: '100%',
      maxWidth: 340,
      backgroundColor: colors.modalBackground,
      borderRadius: 22,
      padding: 24,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    timeoutBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.buttonDangerSoft,
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: 999,
      marginBottom: 12,
    },
    timeoutBadgeText: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.buttonDanger,
      letterSpacing: 0.6,
    },
    timeoutTeamName: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.text,
      marginBottom: 6,
    },
    timeoutCountdownText: {
      fontSize: 72,
      fontWeight: '800',
      color: colors.buttonDanger,
      fontVariant: ['tabular-nums'],
      marginVertical: 4,
    },
    timeoutInfoText: {
      fontSize: 13,
      color: colors.textSecondary,
      marginBottom: 20,
    },
    timeoutCloseButton: {
      width: '100%',
      backgroundColor: colors.buttonSecondary,
      borderRadius: 12,
      paddingVertical: 12,
      alignItems: 'center',
    },
    timeoutCloseText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '700',
    },
  });

export default VolleyballScoreApp;
