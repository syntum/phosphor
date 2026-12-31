// react-native-web implements no accessibilityState, so Web reads the same state from aria-pressed.
export const buildSelectionAttributes = (selected: boolean) => ({
  accessibilityState: { selected },
  'aria-pressed': selected,
});
