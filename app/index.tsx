import { Text, View } from 'react-native';

export default function HomeScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-teal-50 px-6">
      <Text accessibilityRole="header" className="text-4xl font-bold tracking-tight text-teal-900">
        AlagaPass
      </Text>
    </View>
  );
}
