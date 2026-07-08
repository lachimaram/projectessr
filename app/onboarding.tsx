import { useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  FlatList,
  Animated,
  ViewToken,
} from "react-native";
import { ScanLine, Shield, Heart, ChevronRight } from "lucide-react-native";
import { Redirect, router } from "expo-router";

import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";

const { width } = Dimensions.get("window");

const slides = [
  {
    id: "1",
    title: "Scanner des produits",
    description:
      "Utilisez votre caméra pour scanner les codes-barres des produits alimentaires algériens instantanément.",
    icon: ScanLine,
    color: Colors.primary,
  },
  {
    id: "2",
    title: "Détecter les allergènes",
    description:
      "Notre système intelligent identifie automatiquement les allergènes dans la liste des ingrédients.",
    icon: Shield,
    color: Colors.info,
  },
  {
    id: "3",
    title: "Rester en sécurité",
    description:
      "Recevez des alertes instantanées lorsque les produits contiennent des allergènes auxquels vous êtes sensible.",
    icon: Heart,
    color: Colors.danger,
  },
];

export default function OnboardingScreen() {
  const {
    completeOnboarding,
    isLoading: authLoading,
    isAuthenticated,
    hasCompletedOnboarding,
    hasAcceptedDisclaimer,
  } = useAuth();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const scrollX = useRef(new Animated.Value(0)).current;

  const viewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems[0]) {
        setCurrentIndex(viewableItems[0].index || 0);
      }
    },
    [],
  );

  const viewConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const scrollTo = useCallback(() => {
    if (currentIndex < slides.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
    } else {
      void completeOnboarding();
      router.replace("/login");
    }
  }, [currentIndex, completeOnboarding]);

  const skip = useCallback(() => {
    void completeOnboarding();
    router.replace("/login");
  }, [completeOnboarding]);

  if (authLoading) {
    return null;
  }

  if (hasCompletedOnboarding) {
    return <Redirect href="/login" />;
  }

  const renderSlide = ({ item }: { item: (typeof slides)[0] }) => {
    const Icon = item.icon;
    return (
      <View style={styles.slide}>
        <View
          style={[styles.iconContainer, { backgroundColor: `${item.color}15` }]}
        >
          <Icon size={80} color={item.color} />
        </View>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.description}>{item.description}</Text>
      </View>
    );
  };

  const renderDots = () => {
    return (
      <View style={styles.dotsContainer}>
        {slides.map((_, index) => {
          const inputRange = [
            (index - 1) * width,
            index * width,
            (index + 1) * width,
          ];

          const dotWidth = scrollX.interpolate({
            inputRange,
            outputRange: [10, 20, 10],
            extrapolate: "clamp",
          });

          const opacity = scrollX.interpolate({
            inputRange,
            outputRange: [0.3, 1, 0.3],
            extrapolate: "clamp",
          });

          return (
            <Animated.View
              key={index}
              style={[
                styles.dot,
                {
                  width: dotWidth,
                  opacity,
                  backgroundColor:
                    index === currentIndex ? Colors.primary : Colors.textMuted,
                },
              ]}
            />
          );
        })}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.skipButton} onPress={skip}>
        <Text style={styles.skipText}>Passer</Text>
      </TouchableOpacity>

      <FlatList
        ref={flatListRef}
        data={slides}
        renderItem={renderSlide}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        pagingEnabled
        bounces={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false },
        )}
        onViewableItemsChanged={viewableItemsChanged}
        viewabilityConfig={viewConfig}
        scrollEventThrottle={32}
      />

      {renderDots()}

      <View style={styles.footer}>
        <TouchableOpacity style={styles.button} onPress={scrollTo}>
          <Text style={styles.buttonText}>
            {currentIndex === slides.length - 1 ? "Commencer" : "Suivant"}
          </Text>
          <ChevronRight size={20} color={Colors.surface} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  skipButton: {
    position: "absolute",
    top: 60,
    right: 24,
    zIndex: 10,
  },
  skipText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: Colors.textSecondary,
  },
  slide: {
    width,
    alignItems: "center",
    paddingTop: 120,
    paddingHorizontal: 40,
  },
  iconContainer: {
    width: 160,
    height: 160,
    borderRadius: 80,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 48,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold" as const,
    color: Colors.text,
    marginBottom: 16,
    textAlign: "center",
  },
  description: {
    fontSize: 17,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 26,
    maxWidth: 300,
  },
  dotsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    marginBottom: 32,
  },
  dot: {
    height: 10,
    borderRadius: 5,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 48,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.primary,
    paddingVertical: 18,
    borderRadius: 16,
    gap: 8,
  },
  buttonText: {
    color: Colors.surface,
    fontSize: 18,
    fontWeight: "600" as const,
  },
});
