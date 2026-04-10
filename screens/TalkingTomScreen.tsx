import { useEffect, useRef, useState } from "react";
import {
  Image,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import RiveWrapper, { isRiveSupported, type RiveHandle } from "../components/RiveWrapper";
import { APP_STATE, useVoiceProcessor } from "../hooks/useVoiceProcessor";
import { Colors } from "../theme/colors";

const TalkingTomScreen = () => {
  const { appState, permissionStatus, requestPermission, permissionResponse } =
    useVoiceProcessor();
  const riveRef = useRef<RiveHandle | null>(null);
  const [isRiveAvailable, setIsRiveAvailable] = useState(isRiveSupported);

  const handleRiveError = (error: unknown) => {
    setIsRiveAvailable(false);
  };

  const handleGrantPermission = async () => {
    const result = await requestPermission();
    if (
      result?.status !== "granted" &&
      permissionResponse &&
      !permissionResponse.canAskAgain
    ) {
      Linking.openSettings();
    }
  };

  useEffect(() => {
    if (!riveRef.current || !isRiveAvailable) return;

    try {
      riveRef.current.setInputState("State Machine 1", "Talk", false);
      riveRef.current.setInputState("State Machine 1", "Hear", false);
      riveRef.current.setInputState("State Machine 1", "Check", false);

      switch (appState) {
        case APP_STATE.HEARING:
        case APP_STATE.CHECKING:
          riveRef.current.setInputState("State Machine 1", "Hear", true);
          break;
        case APP_STATE.TALKING:
          riveRef.current.setInputState("State Machine 1", "Talk", true);
          break;
      }
    } catch {
      setIsRiveAvailable(false);
    }
  }, [appState, isRiveAvailable]);

  if (permissionStatus === "denied" || permissionStatus === "undetermined") {
    return (
      <View style={styles.container}>
        <View style={styles.centered}>
          <Text style={styles.text}>Microphone permission is required</Text>
          <TouchableOpacity style={styles.button} onPress={handleGrantPermission}>
            <Text style={styles.buttonText}>Grant Permission</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <RiveWrapper
        ref={riveRef}
        url={
          Image.resolveAssetSource(
            require("../assets/5628-11215-wave-hear-and-talk.riv"),
          ).uri
        }
        stateMachineName="State Machine 1"
        artboardName="Artboard"
        style={styles.rive}
        autoplay={true}
        onError={handleRiveError}
      />

      <View style={styles.statusIndicator}>
        <Text style={styles.statusText}>
          {appState === APP_STATE.HEARING || appState === APP_STATE.CHECKING
            ? "👂 Listening..."
            : appState === APP_STATE.TALKING
              ? "😺 Talking..."
              : "💤 Idle"}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  rive: {
    flex: 1,
  },
  placeholderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  warningText: {
    color: Colors.warning,
    marginBottom: 40,
    fontSize: 14,
    opacity: 0.8,
  },
  characterPlaceholder: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: Colors.placeholder,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 4,
    borderColor: Colors.borderDark,
  },
  characterHearing: {
    backgroundColor: Colors.hearing,
    transform: [{ scale: 1.1 }],
    borderColor: Colors.white,
  },
  characterTalking: {
    backgroundColor: Colors.talking,
    transform: [{ scale: 1.2 }],
    borderColor: Colors.white,
  },
  characterChecking: {
    backgroundColor: Colors.checking,
    opacity: 0.8,
  },
  eye: {
    fontSize: 30,
    marginBottom: 10,
  },
  mouth: {
    width: 60,
    height: 10,
    backgroundColor: Colors.borderDark,
    borderRadius: 5,
  },
  infoText: {
    color: Colors.textMuted,
    marginTop: 40,
    fontSize: 12,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  text: {
    color: Colors.accent,
    fontSize: 18,
    textAlign: "center",
    marginBottom: 20,
  },
  button: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  buttonText: {
    color: Colors.textOnAccent,
    fontWeight: "bold",
  },
  statusIndicator: {
    position: "absolute",
    top: 60,
    left: 20,
    right: 20,
    alignItems: "center",
    backgroundColor: Colors.overlay,
    padding: 10,
    borderRadius: 20,
  },
  statusText: {
    color: Colors.white,
    fontWeight: "bold",
  },
});

export default TalkingTomScreen;

