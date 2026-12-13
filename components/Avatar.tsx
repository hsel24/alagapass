import Cat from 'lucide-react-native/icons/cat';
import Dog from 'lucide-react-native/icons/dog';
import PawPrint from 'lucide-react-native/icons/paw-print';
import { useState } from 'react';
import { Image, View } from 'react-native';

export function Avatar({ uri, species }: { uri?: string; species: string }) {
  const [failed, setFailed] = useState<string>();
  const Icon = species.toLowerCase() === 'cat' ? Cat : species.toLowerCase() === 'dog' ? Dog : PawPrint;
  return uri && failed !== uri
    ? <Image source={{ uri }} className="h-20 w-20 rounded-3xl" onError={() => setFailed(uri)} />
    : <View className="h-20 w-20 items-center justify-center rounded-3xl bg-amber-100">
        <Icon size={40} strokeWidth={1.7} color="#92400e" />
      </View>;
}
