import { Colors } from "./colors";
import { Allergen } from "@/types";

export const PREDEFINED_ALLERGENS: Allergen[] = [
  {
    id: "gluten",
    name: "Gluten",
    icon: "Wheat",
    description:
      "Found in wheat, barley, rye, and oats. Common in bread, pasta, and baked goods.",
    color: Colors.allergenColors.gluten,
  },
  {
    id: "peanuts",
    name: "Peanuts",
    icon: "Bean",
    description:
      "Peanuts and peanut oil. Often hidden in sauces and processed foods.",
    color: Colors.allergenColors.peanuts,
  },
  {
    id: "eggs",
    name: "Eggs",
    icon: "Egg",
    description:
      "Whole eggs, egg whites, and egg-based products like mayonnaise.",
    color: Colors.allergenColors.eggs,
  },
  {
    id: "treeNuts",
    name: "Tree Nuts",
    icon: "Trees",
    description: "Almonds, walnuts, cashews, pistachios, and other tree nuts.",
    color: Colors.allergenColors.treeNuts,
  },
];

export const EMERGENCY_CONTACTS = [
  {
    name: "SAMU",
    number: "15",
    description: "Services d'urgence médicale",
  },
  {
    name: "Police",
    number: "15 48",
    description: "Urgence police",
  },
  {
    name: "Pompiers",
    number: "14",
    description: "Incendie et secours",
  },
  {
    name: "Centre antipoison",
    number: "0540 230 203",
    description: "Urgence intoxication",
  },
];

export const SAFETY_TIPS = [
  {
    id: "1",
    title: "Lisez toujours les étiquettes",
    content:
      "Les ingrédients peuvent changer sans préavis. Vérifiez toujours l'emballage, même pour les produits habituels.",
    icon: "BookOpen",
  },
  {
    id: "2",
    title: "Emportez vos médicaments d'urgence",
    content:
      "Si prescrit, ayez toujours votre auto-injecteur d'adrénaline sur vous et sachez comment l'utiliser.",
    icon: "BriefcaseMedical",
  },
  {
    id: "3",
    title: "Informez votre entourage",
    content:
      "Assurez-vous que vos proches, famille et collègues connaissent vos allergies et savent comment réagir.",
    icon: "Users",
  },
  {
    id: "4",
    title: "Attention aux contaminations croisées",
    content:
      "Même de petites traces peuvent déclencher une réaction. Soyez vigilant avec les équipements partagés.",
    icon: "AlertTriangle",
  },
];

export const DISCLAIMER_WARNINGS = [
  "AllergyGuard is a support tool and does not replace professional medical advice.",
  "Always read product labels carefully, even when using this app.",
  "Ingredients and manufacturing processes can change without notice.",
  "In case of severe allergic reaction, seek immediate medical attention and call emergency services.",
];
