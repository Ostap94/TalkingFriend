import { useEffect, useRef, useState } from "react";
import { Audio } from "expo-av";

const SILENCE_THRESHOLD = -30;
const SILENCE_DURATION = 700;
const POLLING_INTERVAL = 120;
const SPEAK_THRESHOLD = -20;

export const APP_STATE = {
  IDLE: "IDLE",
  HEARING: "HEARING",
  CHECKING: "CHECKING",
  TALKING: "TALKING",
} as const;

export type AppState = (typeof APP_STATE)[keyof typeof APP_STATE];

export const useVoiceProcessor = () => {
  const [appState, setAppState] = useState<AppState>(APP_STATE.IDLE);
  const appStateRef = useRef<AppState>(APP_STATE.IDLE);
  const [permissionResponse, requestPermission] = Audio.usePermissions();

  const recordingRef = useRef<Audio.Recording | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speechStartOffsetRef = useRef<number>(0);

  const updateState = (newState: AppState) => {
    appStateRef.current = newState;
    setAppState(newState);
  };

  const safeUnloadRecording = async () => {
    if (recordingRef.current) {
      const rec = recordingRef.current;
      recordingRef.current = null;
      await rec.stopAndUnloadAsync();
    }
  };

  const safeUnloadSound = async () => {
    if (soundRef.current) {
      const snd = soundRef.current;
      soundRef.current = null;
      await snd.unloadAsync();
    }
  };

  const clearSilenceTimer = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  };

  useEffect(() => {
    const setupAudio = async () => {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
          interruptionModeIOS: 1,
          shouldDuckAndroid: true,
          playThroughEarpieceAndroid: false,
        });
    };

    setupAudio();

    return () => {
      safeUnloadRecording();
      safeUnloadSound();
      clearSilenceTimer();
    };
  }, []);

  const stopAndPlayback = async () => {
    if (!recordingRef.current || appStateRef.current !== APP_STATE.CHECKING) return;

    try {
      updateState(APP_STATE.TALKING);
      clearSilenceTimer();

      const uri = recordingRef.current.getURI();
      await safeUnloadRecording();

      if (!uri) {
        updateState(APP_STATE.IDLE);
        startMonitoring();
        return;
      }

      await new Promise<void>((resolve) => setTimeout(resolve, 300));

      const { sound } = await Audio.Sound.createAsync(
        { uri },
        {
          shouldPlay: false,
          positionMillis: speechStartOffsetRef.current,
          volume: 1.0,
        },
      );

      soundRef.current = sound;

      await sound.setRateAsync(1.5, false);
      await sound.playAsync();

      sound.setOnPlaybackStatusUpdate((status) => {
        if ("didJustFinish" in status && status.didJustFinish) {
          safeUnloadSound().then(() => {
            setTimeout(startMonitoring, 300);
          });
        }
      });
    } catch {
      updateState(APP_STATE.IDLE);
      startMonitoring();
    }
  };

  const onRecordingStatusUpdate = (status: Audio.RecordingStatus) => {
    if (!status.canRecord) return;

    const metering = status.metering ?? -160;
    const currentState = appStateRef.current;

    if (metering > SPEAK_THRESHOLD) {
      if (currentState === APP_STATE.IDLE || currentState === APP_STATE.CHECKING) {
        if (currentState === APP_STATE.IDLE) {
          speechStartOffsetRef.current = Math.max(0, status.durationMillis - 300);
        }
        updateState(APP_STATE.HEARING);
      }
      clearSilenceTimer();
    } else if (metering < SILENCE_THRESHOLD && currentState === APP_STATE.HEARING) {
      updateState(APP_STATE.CHECKING);
      silenceTimerRef.current = setTimeout(stopAndPlayback, SILENCE_DURATION);
    }
  };

  const startMonitoring = async () => {
    if (permissionResponse?.status !== "granted") {
      const resp = await requestPermission();
      if (resp.status !== "granted") return;
    }

      await safeUnloadRecording();
      await new Promise<void>((resolve) => setTimeout(resolve, 300));

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY,
        onRecordingStatusUpdate,
        POLLING_INTERVAL,
      );

      recordingRef.current = recording;
      updateState(APP_STATE.IDLE);
  };

  useEffect(() => {
    if (permissionResponse?.status === "granted") {
      startMonitoring();
    }
  }, [permissionResponse]);

  return {
    appState,
    requestPermission,
    permissionStatus: permissionResponse?.status,
    permissionResponse,
  };
};

