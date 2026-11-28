import React, { useEffect, useRef } from 'react';
import { Text, Animated, StyleSheet } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';

/**
 * Círculo individual de jugador en la grilla de rotación.
 * Usa React.memo y useNativeDriver: true para mantener 60fps sin re-renders.
 */
const PlayerCircle = React.memo(({ playerNumber, isServing, teamColor, colors }) => {
  const playerScale = useRef(new Animated.Value(1)).current;
  const ballRotation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isServing) {
      const scaleAnim = Animated.loop(
        Animated.sequence([
          Animated.timing(playerScale, {
            toValue: 1.09,
            duration: 750,
            useNativeDriver: true,
          }),
          Animated.timing(playerScale, {
            toValue: 1,
            duration: 750,
            useNativeDriver: true,
          }),
        ])
      );

      const rotateAnim = Animated.loop(
        Animated.timing(ballRotation, {
          toValue: 1,
          duration: 2400,
          useNativeDriver: true,
        })
      );

      scaleAnim.start();
      rotateAnim.start();

      return () => {
        scaleAnim.stop();
        rotateAnim.stop();
      };
    } else {
      Animated.timing(playerScale, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
      ballRotation.setValue(0);
    }
  }, [isServing, playerScale, ballRotation]);

  const spin = ballRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View
      style={[
        styles.circle,
        {
          backgroundColor: isServing ? colors.servingCircle : colors.playerCircle,
          borderColor: isServing ? colors.servingCircle : teamColor || colors.playerCircleBorder,
          transform: [{ scale: playerScale }],
        },
      ]}
    >
      <Text style={[styles.number, { color: isServing ? '#FFFFFF' : colors.text }]}>
        {playerNumber}
      </Text>
      {isServing && (
        <Animated.View style={[styles.ballBadge, { transform: [{ rotate: spin }] }]}>
          <FontAwesome5 name="volleyball-ball" size={14} color="#FFFFFF" />
        </Animated.View>
      )}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  circle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    position: 'relative',
  },
  number: {
    fontSize: 17,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  ballBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default PlayerCircle;
