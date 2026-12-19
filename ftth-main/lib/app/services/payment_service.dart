import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:image_picker/image_picker.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'package:ftth/app/services/auth_service.dart';
import 'package:ftth/app/services/storage_service.dart';

/// Justificatifs de paiement envoyés par le client (abonnement, service,
/// changement de débit, facture). Le personnel les valide dans le
/// backoffice ; la validation fait avancer le dossier ou règle la facture.
class PaymentService {
  static final SupabaseClient _supabase = Supabase.instance.client;

  static const methods = <String, String>{
    'mobile_money': 'Mobile Money',
    'transfert': 'Transfert',
    'cash': 'Espèces',
    'autre': 'Autre',
  };

  static String _key(String type, String id) => '$type:$id';

  /// Dernier paiement de l'utilisateur pour chaque référence
  /// (clé « type:id »), avec son statut et l'éventuel motif de rejet.
  static Future<Map<String, Map<String, dynamic>>> latestByReference() async {
    final user = _supabase.auth.currentUser;
    if (user == null) return {};
    try {
      final rows = await _supabase
          .from('payments')
          .select('id, reference_type, reference_id, status, rejection_reason, amount_mru, created_at')
          .eq('user_id', user.id)
          .order('created_at', ascending: false);
      final result = <String, Map<String, dynamic>>{};
      for (final row in List<Map<String, dynamic>>.from(rows)) {
        final key = _key('${row['reference_type']}', '${row['reference_id']}');
        result.putIfAbsent(key, () => row);
      }
      return result;
    } catch (e) {
      debugPrint('Payments fetch error: $e');
      return {};
    }
  }

  static Map<String, dynamic>? pick(
    Map<String, Map<String, dynamic>> payments,
    String type,
    String? id,
  ) =>
      id == null ? null : payments[_key(type, id)];

  /// Choisit une photo, l'envoie dans le stockage privé et crée le paiement
  /// « en attente de validation ». Renvoie true si tout s'est bien passé.
  static Future<bool> submitProof({
    required String subscriptionId,
    required int amountMru,
    required String method,
    required bool fromCamera,
    String referenceType = 'subscription',
    String? referenceId,
  }) async {
    try {
      final authService = Get.find<AuthService>();
      if (!authService.isLoggedIn) {
        _snack('Erreur', 'Vous devez être connecté', Colors.red);
        return false;
      }

      final resolvedReferenceId =
          referenceType == 'subscription' ? (referenceId ?? subscriptionId) : referenceId;
      if (resolvedReferenceId == null || resolvedReferenceId.isEmpty) {
        _snack('Erreur', 'Référence de paiement manquante', Colors.red);
        return false;
      }

      final existing = await _supabase
          .from('payments')
          .select('id')
          .eq('user_id', authService.user!.id)
          .eq('reference_type', referenceType)
          .eq('reference_id', resolvedReferenceId)
          .eq('status', 'en_attente_validation')
          .maybeSingle();
      if (existing != null) {
        _snack('Info', 'Une preuve de paiement est déjà en attente de validation.', Colors.orange);
        return false;
      }

      final image = await ImagePicker().pickImage(
        source: fromCamera ? ImageSource.camera : ImageSource.gallery,
        imageQuality: 75,
      );
      if (image == null) return false;

      final proofUrl = await StorageService.uploadFile(
        bucketName: 'subscription-documents',
        file: image,
        folder: 'payment-proofs',
      );
      if (proofUrl == null) {
        _snack('Erreur', 'Impossible d\'envoyer la preuve. Veuillez réessayer.', Colors.red);
        return false;
      }

      await _supabase.from('payments').insert({
        'subscription_id': subscriptionId,
        'user_id': authService.user!.id,
        'amount_mru': amountMru,
        'method': method,
        'status': 'en_attente_validation',
        'proof_url': proofUrl,
        'reference_type': referenceType,
        'reference_id': resolvedReferenceId,
      });

      _snack('Succès', 'Preuve de paiement envoyée. Validation en cours.', Colors.green);
      return true;
    } catch (e) {
      _snack('Erreur', 'Impossible d\'envoyer la preuve : $e', Colors.red);
      return false;
    }
  }

  static void _snack(String title, String message, Color color) {
    Get.snackbar(
      title,
      message,
      snackPosition: SnackPosition.BOTTOM,
      backgroundColor: color,
      colorText: Colors.white,
      duration: const Duration(seconds: 4),
    );
  }
}
