import type { AlertButton } from 'react-native';

// React Native Web's Alert.alert is a no-op. Only run a destructive action after consent.
export const Alert = {
  alert(title: string, message: string, buttons?: AlertButton[]) {
    const text = [title, message].join('\n\n');
    const action = buttons?.find(button => button.style === 'destructive');
    if (!action) window.alert(text);
    else if (window.confirm(text)) action.onPress?.();
  },
};
