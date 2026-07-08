export const Colors = {
  primary: "#10B981",
  primaryDark: "#059669",
  primaryLight: "#6EE7B7",
  danger: "#EF4444",
  dangerDark: "#DC2626",
  warning: "#F59E0B",
  warningDark: "#D97706",
  success: "#22C55E",
  info: "#3B82F6",

  background: "#F8FAFC",
  surface: "#FFFFFF",
  surfaceHighlight: "#F1F5F9",

  text: "#1E293B",
  textSecondary: "#64748B",
  textMuted: "#94A3B8",

  border: "#E2E8F0",
  borderLight: "#F1F5F9",

  shadow: "rgba(0, 0, 0, 0.05)",
  shadowDark: "rgba(0, 0, 0, 0.1)",

  allergenColors: {
    gluten: "#F59E0B", // amber
    peanuts: "#8B5CF6", // violet
    eggs: "#F97316", // orange
    treeNuts: "#10B981", // emerald
    // French slugs (backend)
    arachides: "#8B5CF6", // violet
    "fruits-a-coque": "#10B981", // emerald
    oeufs: "#F97316", // orange
    soja: "#06B6D4", // cyan
    lactose: "#EC4899", // pink
  },
} as const;

export default Colors;
