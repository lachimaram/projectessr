/**
 * PAGE : scan.tsx — Scanner de code-barres
 *
 * RÔLE :
 *   Scanner un produit via la caméra (EAN13/EAN8/UPC) ou utiliser un code démo.
 *
 * FLUX PRINCIPAL :
 *   1. Appui sur "Scanner" → demande permission caméra
 *   2. CameraView lit le code-barres
 *   3. addScan(barcode) → POST /api/scan/barcode
 *      - Produit trouvé   → navigation vers product/[id]
 *      - Produit inconnu  → modal de soumission s'ouvre
 *
 * CODES DÉMO (pour tester) :
 *   12345678         → Lait Candia
 *   87654321         → Chips Lay's
 *   6130760001482    → Bnina Yaourt
 *   6130760001611    → Jnina Yaourt
 *
 * APPELS API :
 *   POST /api/scan/barcode               → recherche produit + enregistre historique
 *   POST /api/submissions/upload-images  → upload photos (max 5) si produit inconnu
 *   POST /api/submissions                → soumettre un produit inconnu
 *
 * RELATIONS :
 *   - HistoryContext.addScan()           → enregistre le scan
 *   - submissionService                 → gère l'upload et la soumission
 *   - Navigue vers product/[id]         → après scan réussi
 *   - admin/submissions.tsx             → reçoit la soumission côté admin
 *   - notifications.tsx                 → l'utilisateur reçoit la réponse de l'admin
 */
import { useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Vibration,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { CameraView, useCameraPermissions } from "expo-camera";
import {
  ScanLine,
  Camera,
  X,
  AlertCircle,
  ImagePlus,
  Send,
} from "lucide-react-native";
import { router } from "expo-router";

import { Colors } from "@/constants/colors";
import { useHistory } from "@/context/HistoryContext";
import { useAllergens } from "@/context/AllergenContext";
import {
  uploadSubmissionImages,
  createSubmission,
} from "@/services/submissionService";

export default function ScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const { addScan } = useHistory();
  const { availableAllergens, selectedAllergens } = useAllergens();
  const processingScanRef = useRef(false);
  const navigationLockRef = useRef(false);
  const lastScannedCodeRef = useRef<string | null>(null);

  // Submission modal state
  const [submissionBarcode, setSubmissionBarcode] = useState<string | null>(
    null,
  );
  const [submissionName, setSubmissionName] = useState("");
  const [submissionImageUris, setSubmissionImageUris] = useState<string[]>([]);
  const [submissionAllergenIds, setSubmissionAllergenIds] = useState<string[]>(
    [],
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const closeSubmissionModal = useCallback(() => {
    setSubmissionBarcode(null);
    setSubmissionAllergenIds([]);
  }, []);

  const toggleSubmissionAllergen = useCallback((allergenId: string) => {
    setSubmissionAllergenIds((prev) =>
      prev.includes(allergenId)
        ? prev.filter((id) => id !== allergenId)
        : [...prev, allergenId],
    );
  }, []);

  const clearScanState = useCallback(() => {
    processingScanRef.current = false;
    navigationLockRef.current = false;
    lastScannedCodeRef.current = null;
    setScanned(false);
  }, []);

  const openProductDetails = useCallback((productId: string) => {
    if (navigationLockRef.current) {
      return;
    }

    navigationLockRef.current = true;
    setIsScanning(false);
    router.navigate(`/product/${productId}`);
  }, []);

  const handleBarCodeScanned = useCallback(
    async ({ data }: { data: string }) => {
      if (
        scanned ||
        processingScanRef.current ||
        lastScannedCodeRef.current === data
      ) {
        return;
      }

      processingScanRef.current = true;
      lastScannedCodeRef.current = data;
      setScanned(true);
      setIsScanning(false);
      Vibration.vibrate(100);

      try {
        const scannedItem = await addScan(data);
        const { product } = scannedItem;

        openProductDetails(product.id);
      } catch (error) {
        clearScanState();
        const message =
          error instanceof Error
            ? error.message
            : "Ce produit n'est pas encore dans la base de données.";
        const normalizedMessage = message.toLowerCase();

        if (normalizedMessage.includes("token")) {
          Alert.alert("Session expirée", "Veuillez vous reconnecter.", [
            {
              text: "OK",
              onPress: () => router.replace("/login"),
            },
          ]);
          return;
        }

        if (
          normalizedMessage.includes("produit") ||
          normalizedMessage.includes("introuvable") ||
          normalizedMessage.includes("not found")
        ) {
          // Open submission modal with the scanned barcode
          setSubmissionBarcode(data);
          setSubmissionName("");
          setSubmissionImageUris([]);
          setSubmissionAllergenIds(selectedAllergens);
          return;
        }

        Alert.alert(
          normalizedMessage.includes("network")
            ? "Connexion impossible"
            : "Erreur de scan",
          message,
        );
      }
    },
    [scanned, addScan, clearScanState, openProductDetails, selectedAllergens],
  );

  const startScanning = useCallback(async () => {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) {
        Alert.alert(
          "Permission caméra requise",
          "Veuillez autoriser l'accès à la caméra pour scanner les codes-barres.",
        );
        return;
      }
    }
    clearScanState();
    setIsScanning(true);
  }, [clearScanState, permission, requestPermission]);

  const stopScanning = useCallback(() => {
    clearScanState();
    setIsScanning(false);
  }, [clearScanState]);

  const pickSubmissionImage = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission requise",
        "Veuillez autoriser l'accès à la galerie.",
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: "images",
      allowsMultipleSelection: true,
      selectionLimit: 5,
      quality: 0.8,
    });
    if (!result.canceled && result.assets.length > 0) {
      setSubmissionImageUris((prev) => {
        const combined = [...prev, ...result.assets.map((a) => a.uri)];
        return combined.slice(0, 5); // max 5
      });
    }
  }, []);

  const handleSubmitProduct = useCallback(async () => {
    if (!submissionName.trim()) {
      Alert.alert("Champ requis", "Veuillez saisir le nom du produit.");
      return;
    }
    if (submissionImageUris.length === 0) {
      Alert.alert("Photo requise", "Veuillez ajouter au moins une photo.");
      return;
    }
    if (!submissionBarcode) return;

    setIsSubmitting(true);
    try {
      const imageUrls = await uploadSubmissionImages(submissionImageUris);
      const submissionResult = await createSubmission({
        name: submissionName.trim(),
        barcode: submissionBarcode,
        imageUrls,
        allergens: submissionAllergenIds.map((id) => ({
          allergenId: Number(id),
          level: "present",
        })),
      });

      if (!submissionResult.ok) {
        if (
          submissionResult.code === "product_exists" &&
          submissionResult.productId
        ) {
          Alert.alert(
            "Produit déjà existant",
            "Ce produit existe déjà dans la base. Voulez-vous ouvrir sa fiche ?",
            [
              { text: "Annuler", style: "cancel" },
              {
                text: "Voir le produit",
                onPress: () => {
                  closeSubmissionModal();
                  openProductDetails(String(submissionResult.productId));
                },
              },
            ],
          );
          return;
        }

        Alert.alert(
          "Soumission déjà envoyée",
          "Vous avez déjà une demande en attente pour ce produit.",
        );
        return;
      }

      closeSubmissionModal();
      Alert.alert(
        "Demande envoyée ✅",
        "Votre produit a été soumis. Un administrateur l'examinera prochainement.",
      );
    } catch (error) {
      Alert.alert(
        "Erreur",
        error instanceof Error
          ? error.message
          : "Impossible d'envoyer la demande. Réessayez.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [
    closeSubmissionModal,
    openProductDetails,
    submissionAllergenIds,
    submissionBarcode,
    submissionName,
    submissionImageUris,
  ]);

  if (isScanning) {
    return (
      <View style={styles.cameraContainer}>
        <CameraView
          style={styles.camera}
          barcodeScannerSettings={{
            barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e"],
          }}
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        >
          <View style={styles.overlay}>
            <View style={styles.scanArea}>
              <View style={[styles.corner, styles.topLeft]} />
              <View style={[styles.corner, styles.topRight]} />
              <View style={[styles.corner, styles.bottomLeft]} />
              <View style={[styles.corner, styles.bottomRight]} />
            </View>
            <Text style={styles.scanText}>
              Alignez le code-barres dans le cadre
            </Text>
          </View>

          <TouchableOpacity style={styles.closeButton} onPress={stopScanning}>
            <X size={28} color={Colors.surface} />
          </TouchableOpacity>
        </CameraView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Submission Modal */}
      <Modal
        visible={submissionBarcode !== null}
        animationType="slide"
        transparent
        onRequestClose={closeSubmissionModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalOverlay}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Produit introuvable</Text>
              <TouchableOpacity onPress={closeSubmissionModal}>
                <X size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>
              Code-barres :{" "}
              <Text style={styles.barcodeText}>{submissionBarcode}</Text>
            </Text>
            <Text style={styles.modalDesc}>
              Ce produit n'est pas encore dans notre base. Aidez la communauté
              en le soumettant — un administrateur le validera.
            </Text>

            <Text style={styles.fieldLabel}>Nom du produit *</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Ex: Yaourt Activia Nature"
              placeholderTextColor={Colors.textMuted}
              value={submissionName}
              onChangeText={setSubmissionName}
            />

            <Text style={styles.fieldLabel}>
              Photos du produit * ({submissionImageUris.length}/5)
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.photoRow}
              contentContainerStyle={styles.photoRowContent}
            >
              {submissionImageUris.map((uri, idx) => (
                <View key={uri} style={styles.photoThumb}>
                  <Image
                    source={{ uri }}
                    style={styles.thumbImage}
                    contentFit="cover"
                  />
                  <TouchableOpacity
                    style={styles.thumbRemove}
                    onPress={() =>
                      setSubmissionImageUris((prev) =>
                        prev.filter((_, i) => i !== idx),
                      )
                    }
                  >
                    <X size={12} color="#fff" />
                  </TouchableOpacity>
                </View>
              ))}
              {submissionImageUris.length < 5 && (
                <TouchableOpacity
                  style={styles.addPhotoBtn}
                  onPress={() => void pickSubmissionImage()}
                >
                  <ImagePlus size={28} color={Colors.primary} />
                  <Text style={styles.addPhotoText}>Ajouter</Text>
                </TouchableOpacity>
              )}
            </ScrollView>

            <Text style={styles.fieldLabel}>
              Allergènes du produit (optionnel)
            </Text>
            <Text style={styles.fieldHint}>
              Sélectionnez les allergènes que ce produit peut contenir.
            </Text>
            <View style={styles.allergenChipsContainer}>
              {availableAllergens.map((allergen) => {
                const isSelected = submissionAllergenIds.includes(allergen.id);
                return (
                  <TouchableOpacity
                    key={allergen.id}
                    style={[
                      styles.allergenChip,
                      isSelected && styles.allergenChipSelected,
                    ]}
                    onPress={() => toggleSubmissionAllergen(allergen.id)}
                  >
                    <Text
                      style={[
                        styles.allergenChipText,
                        isSelected && styles.allergenChipTextSelected,
                      ]}
                    >
                      {allergen.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={closeSubmissionModal}
              >
                <Text style={styles.cancelButtonText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.submitButton,
                  isSubmitting && styles.submitButtonDisabled,
                ]}
                onPress={() => void handleSubmitProduct()}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color={Colors.surface} size="small" />
                ) : (
                  <>
                    <Send size={18} color={Colors.surface} />
                    <Text style={styles.submitButtonText}>Soumettre</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Camera size={32} color={Colors.primary} />
          <Text style={styles.title}>Scanner un produit</Text>
        </View>
        <Text style={styles.subtitle}>
          Scannez des produits alimentaires algériens pour vérifier les
          allergènes
        </Text>
      </View>

      <View style={styles.scannerCard}>
        <View style={styles.iconContainer}>
          <ScanLine size={64} color={Colors.primary} />
        </View>

        <Text style={styles.instruction}>
          Positionnez le code-barres dans le cadre de la caméra
        </Text>

        <TouchableOpacity style={styles.scanButton} onPress={startScanning}>
          <Camera size={24} color={Colors.surface} />
          <Text style={styles.scanButtonText}>Commencer le scan</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tipsContainer}>
        <View style={styles.tipsHeader}>
          <AlertCircle size={18} color={Colors.warning} />
          <Text style={styles.tipsTitle}>Conseils de scan</Text>
        </View>
        <View style={styles.tipItem}>
          <AlertCircle size={20} color={Colors.textMuted} />
          <Text style={styles.tipText}>
            Assurez-vous que le code-barres est clairement visible et bien
            éclairé
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: 20,
  },
  header: {
    marginTop: 40,
    marginBottom: 32,
  },
  headerTop: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 12,
    marginBottom: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold" as const,
    color: Colors.text,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    lineHeight: 22,
  },
  scannerCard: {
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 32,
    alignItems: "center",
    shadowColor: Colors.shadowDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: `${Colors.primary}15`,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  instruction: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 22,
  },
  scanButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primary,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 16,
    gap: 12,
  },
  scanButtonText: {
    color: Colors.surface,
    fontSize: 18,
    fontWeight: "600" as const,
  },
  tipsContainer: {
    backgroundColor: `${Colors.warning}10`,
    borderRadius: 12,
    padding: 16,
    marginVertical: 24,
  },
  tipsHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
    marginBottom: 12,
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: Colors.warning,
  },
  tipItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: Colors.textSecondary,
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: Colors.text,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  scanArea: {
    width: 250,
    height: 200,
    backgroundColor: "transparent",
    position: "relative",
  },
  corner: {
    position: "absolute",
    width: 40,
    height: 40,
    borderColor: Colors.primary,
    borderWidth: 4,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderTopLeftRadius: 12,
  },
  topRight: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
    borderTopRightRadius: 12,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
    borderBottomLeftRadius: 12,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderBottomRightRadius: 12,
  },
  scanText: {
    color: Colors.surface,
    fontSize: 16,
    marginTop: 24,
    fontWeight: "500" as const,
  },
  closeButton: {
    position: "absolute",
    top: 50,
    right: 20,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },

  // ── Submission Modal ──
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: Colors.text,
  },
  modalSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 10,
  },
  barcodeText: {
    fontWeight: "700" as const,
    color: Colors.primary,
    fontFamily: "monospace",
  },
  modalDesc: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: 20,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: Colors.text,
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.text,
    backgroundColor: Colors.background,
    marginBottom: 16,
  },
  imagePicker: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    overflow: "hidden" as const,
    marginBottom: 20,
    height: 140,
  },
  imagePlaceholder: {
    flex: 1,
    justifyContent: "center" as const,
    alignItems: "center" as const,
    gap: 8,
    backgroundColor: `${Colors.primary}08`,
  },
  imagePickerText: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: "600" as const,
  },
  previewImage: {
    width: "100%",
    height: "100%",
  },
  photoRow: {
    marginBottom: 16,
  },
  photoRowContent: {
    gap: 10,
    paddingRight: 8,
  },
  fieldHint: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 10,
  },
  allergenChipsContainer: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 8,
    marginBottom: 12,
  },
  allergenChip: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: Colors.surface,
  },
  allergenChipSelected: {
    borderColor: Colors.primary,
    backgroundColor: `${Colors.primary}1A`,
  },
  allergenChipText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: "600" as const,
  },
  allergenChipTextSelected: {
    color: Colors.primary,
  },
  photoThumb: {
    width: 80,
    height: 80,
    borderRadius: 10,
    overflow: "hidden" as const,
    position: "relative" as const,
  },
  thumbImage: {
    width: 80,
    height: 80,
  },
  thumbRemove: {
    position: "absolute" as const,
    top: 3,
    right: 3,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 8,
    padding: 2,
  },
  addPhotoBtn: {
    width: 80,
    height: 80,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderStyle: "dashed" as const,
    justifyContent: "center" as const,
    alignItems: "center" as const,
    backgroundColor: `${Colors.primary}08`,
    gap: 4,
  },
  addPhotoText: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: "600" as const,
  },
  modalActions: {
    flexDirection: "row" as const,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center" as const,
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: Colors.textSecondary,
  },
  submitButton: {
    flex: 2,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 8,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: Colors.surface,
    fontSize: 15,
    fontWeight: "700" as const,
  },
});
