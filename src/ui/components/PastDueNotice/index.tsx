import { useAccount } from '@/app/hooks/queries/useAccount';
import { AppStackNavigatorProps } from '@/app/navigation/AppStack';
import { AppText } from '@/ui/components/AppText';
import { styles } from '@/ui/components/PastDueNotice/styles';
import { theme } from '@/ui/styles/theme';
import { useNavigation } from '@react-navigation/native';
import { Pressable, View } from 'react-native';

export function PastDueNotice() {
  const { subscription } = useAccount();
  const { navigate } = useNavigation<AppStackNavigatorProps>();

  if (subscription?.status !== 'PAST_DUE' || subscription.plan !== 'PRO' || subscription.planId !== 'PRO_MONTHLY') {
    return null;
  }

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole='link'
        onPress={() => navigate('Plans')}
        style={({ pressed }) => [styles.link, pressed && { opacity: 0.7 }]}
      >
        <AppText size='sm' color={theme.colors.black[700]} style={styles.message}>
          Não conseguimos cobrar a mensalidade no seu cartão.
        </AppText>
        <AppText
          size='sm'
          weight='medium'
          color={theme.colors.lime[700]}
          style={{ textDecorationLine: 'underline' }}
        >
          Pagar agora
        </AppText>
      </Pressable>
    </View>
  );
}
