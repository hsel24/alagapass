import { View, type ViewProps } from 'react-native';

const stages = {
  brand: 'ap-intro-brand',
  copy: 'ap-intro-copy',
  art: 'ap-intro-art',
  preview: 'ap-intro-preview',
};

export type IntroProps = ViewProps & { stage: keyof typeof stages };

export function Intro({ stage, className, ...props }: IntroProps) {
  return <View className={`${stages[stage]} ${className ?? ''}`} {...props} />;
}
