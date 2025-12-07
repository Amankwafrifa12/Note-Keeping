import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, typography } from '@theme';

export default function NoteEditorScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Note Editor Screen - Coming Soon!</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontSize: typography.xl,
    color: colors.text,
  },
});
