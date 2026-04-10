import React from "react";

type RiveProps = Record<string, any> & {
  onError?: (error: unknown) => void;
};

export type RiveHandle = {
  setInputState: (
    stateMachineName: string,
    inputName: string,
    value: boolean | number,
  ) => void;
};

let RiveComponent: React.ComponentType<any> | null = null;
export let isRiveSupported = false;

try {
  // `rive-react-native` isn't available in Expo Go (dev-client/native build only)
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  RiveComponent = require("rive-react-native").default;
  isRiveSupported = true;
} catch {
  // ignore
}

const RiveWrapper = React.forwardRef<RiveHandle, RiveProps>((props, ref) => {
  if (!isRiveSupported || !RiveComponent) {
    if (props.onError) {
      setTimeout(() => props.onError("Rive not supported"), 100);
    }
    return null;
  }

  return <RiveComponent ref={ref} {...props} />;
});

RiveWrapper.displayName = "RiveWrapper";

export default RiveWrapper;

