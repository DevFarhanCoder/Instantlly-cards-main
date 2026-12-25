import { Alert, Platform, ToastAndroid } from "react-native";

type ToastInput =
  | string
  | {
      title: string;
      description?: string;
    };

// Confirmations show briefly without blocking on Android; errors still need a tap.
const notify = (title: string, message: string) => {
  if (Platform.OS === "android") ToastAndroid.show(message, ToastAndroid.SHORT);
  else Alert.alert(title, message);
};

export const toast = (input: ToastInput) => {
  if (typeof input === "string") {
    Alert.alert(input);
    return;
  }
  Alert.alert(input.title, input.description);
};

toast.success = (message: string) => {
  notify("Success", message);
};

toast.error = (message: string) => {
  Alert.alert("Error", message);
};

toast.info = (message: string) => {
  notify("Info", message);
};
