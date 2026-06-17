import { StyleSheet } from 'react-native';


export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
    // Note: horizontal padding is intentionally NOT set here.
    // Each screen controls its own left/right spacing.
    // Safe-area left/right insets are applied dynamically in SafeFlexView.js.
  },
});

