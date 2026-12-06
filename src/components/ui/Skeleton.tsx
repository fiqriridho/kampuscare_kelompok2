import React from "react";
import { Animated, View } from "react-native";
import { colors } from "../../theme/colors";
import { spacing } from "../../theme/spacing";

export function Skeleton() {
  const [opacity] = React.useState(() => new Animated.Value(0.45));
  React.useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0.45, duration: 700, useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [opacity]);
  return (
    <View style={{ gap: spacing.sm }}>
      {[0, 1, 2].map((item) => (
        <Animated.View key={item} style={{ height: 64, borderRadius: spacing.radiusControl, backgroundColor: colors.border, opacity }} />
      ))}
    </View>
  );
}
