// API interna do React Native usada para saber qual campo tem o foco (ver ScreenContainer).
declare module "react-native/Libraries/Components/TextInput/TextInputState" {
  const TextInputState: {
    currentlyFocusedInput(): unknown;
  };
  export default TextInputState;
}
