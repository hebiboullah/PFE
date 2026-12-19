import 'dart:io';

import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:image_picker/image_picker.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:ftth/app/services/auth_service.dart';
import 'package:ftth/app/services/storage_service.dart';

class IncidentsController extends GetxController {
  final _supabase = Supabase.instance.client;

  final isLoading = false.obs;
  final isSubmitting = false.obs;

  final incidents = <Map<String, dynamic>>[].obs;
  final activeSubscriptions = <Map<String, dynamic>>[].obs;
  final selectedSubscription = Rxn<Map<String, dynamic>>();

  final category = 'autre'.obs;
  final priority = 'moyenne'.obs;
  final titleController = TextEditingController();
  final descriptionController = TextEditingController();

  final attachmentUrl = RxnString();

  @override
  void onInit() {
    super.onInit();
    fetchActiveSubscriptions();
    fetchIncidents();
  }

  @override
  void onClose() {
    titleController.dispose();
    descriptionController.dispose();
    super.onClose();
  }

  Future<void> fetchActiveSubscriptions() async {
    try {
      final authService = Get.find<AuthService>();
      if (!authService.isLoggedIn) return;

      final response = await _supabase
          .from('subscriptions')
          .select('id, code_client, package, full_name, status')
          .eq('user_id', authService.user!.id)
          .eq('status', 'active')
          .order('created_at', ascending: false);

      activeSubscriptions.value = List<Map<String, dynamic>>.from(response);
      if (selectedSubscription.value == null && activeSubscriptions.isNotEmpty) {
        selectedSubscription.value = activeSubscriptions.first;
      }
    } catch (e) {
      Get.snackbar(
        'Erreur',
        'Impossible de charger les abonnements: $e',
        snackPosition: SnackPosition.BOTTOM,
        backgroundColor: Colors.red,
        colorText: Colors.white,
      );
    }
  }

  Future<void> fetchIncidents() async {
    isLoading.value = true;
    try {
      final authService = Get.find<AuthService>();
      if (!authService.isLoggedIn) {
        incidents.clear();
        return;
      }

      final response = await _supabase
          .from('incidents')
          .select(
              'id, code_incident, category, priority, status, title, description, attachment_url, response_message, handled_by, resolved_at, created_at, updated_at, subscription_id, team_visit_status, client_confirmed_team_visit, client_team_arrived, client_team_confirmed_at')
          .eq('user_id', authService.user!.id)
          .order('created_at', ascending: false);

      incidents.value = List<Map<String, dynamic>>.from(response);
    } catch (e) {
      Get.snackbar(
        'Erreur',
        'Impossible de charger les incidents: $e',
        snackPosition: SnackPosition.BOTTOM,
        backgroundColor: Colors.red,
        colorText: Colors.white,
      );
    } finally {
      isLoading.value = false;
    }
  }

  Future<void> confirmIncidentTeamVisit({
    required String incidentId,
    required bool teamArrived,
  }) async {
    try {
      final authService = Get.find<AuthService>();
      if (!authService.isLoggedIn) {
        Get.snackbar(
          'Erreur',
          'Vous devez être connecté',
          snackPosition: SnackPosition.BOTTOM,
          backgroundColor: Colors.red,
          colorText: Colors.white,
        );
        return;
      }

      await _supabase.rpc('client_confirm_incident_team_visit', params: {
        'p_incident_id': incidentId,
        'p_team_arrived': teamArrived,
      });

      Get.snackbar(
        'Merci',
        teamArrived ? 'Confirmation reçue: l\'équipe est arrivée.' : 'Confirmation reçue: l\'équipe n\'est pas arrivée.',
        snackPosition: SnackPosition.BOTTOM,
        backgroundColor: Colors.green,
        colorText: Colors.white,
      );

      await fetchIncidents();
    } on PostgrestException catch (e) {
      Get.snackbar(
        'Erreur',
        'Erreur: ${e.message}',
        snackPosition: SnackPosition.BOTTOM,
        backgroundColor: Colors.red,
        colorText: Colors.white,
      );
    } catch (e) {
      Get.snackbar(
        'Erreur',
        'Erreur: $e',
        snackPosition: SnackPosition.BOTTOM,
        backgroundColor: Colors.red,
        colorText: Colors.white,
      );
    }
  }

  String getCategoryLabel(String value) {
    switch (value) {
      case 'coupure':
        return 'Coupure';
      case 'debit_faible':
        return 'Débit faible';
      case 'latence':
        return 'Latence';
      case 'panne_modem':
        return 'Panne modem';
      case 'facturation':
        return 'Facturation';
      case 'autre':
        return 'Autre';
      default:
        return value;
    }
  }

  String getPriorityLabel(String value) {
    switch (value) {
      case 'basse':
        return 'Basse';
      case 'moyenne':
        return 'Moyenne';
      case 'haute':
        return 'Haute';
      default:
        return value;
    }
  }

  String getStatusLabel(String value) {
    switch (value) {
      case 'ouvert':
        return 'Ouvert';
      case 'en_cours':
        return 'En cours';
      case 'resolu':
        return 'Résolu';
      case 'ferme':
        return 'Fermé';
      default:
        return value;
    }
  }

  Future<void> pickAttachment({required bool fromCamera}) async {
    try {
      final picker = ImagePicker();
      final XFile? image = await picker.pickImage(
        source: fromCamera ? ImageSource.camera : ImageSource.gallery,
        imageQuality: 75,
      );

      if (image == null) return;

      final url = await StorageService.uploadFile(
        bucketName: 'subscription-documents',
        file: File(image.path),
        folder: 'incident-attachments',
      );

      if (url == null) {
        Get.snackbar(
          'Erreur',
          'Impossible d\'uploader la pièce jointe.',
          snackPosition: SnackPosition.BOTTOM,
          backgroundColor: Colors.red,
          colorText: Colors.white,
        );
        return;
      }

      attachmentUrl.value = url;
      Get.snackbar(
        'Succès',
        'Pièce jointe ajoutée',
        snackPosition: SnackPosition.BOTTOM,
        backgroundColor: Colors.green,
        colorText: Colors.white,
      );
    } catch (e) {
      Get.snackbar(
        'Erreur',
        'Erreur: $e',
        snackPosition: SnackPosition.BOTTOM,
        backgroundColor: Colors.red,
        colorText: Colors.white,
      );
    }
  }

  void clearAttachment() {
    attachmentUrl.value = null;
  }

  Future<void> submitIncident() async {
    if (selectedSubscription.value == null) {
      Get.snackbar(
        'Erreur',
        'Veuillez sélectionner un abonnement',
        snackPosition: SnackPosition.BOTTOM,
        backgroundColor: Colors.red,
        colorText: Colors.white,
      );
      return;
    }

    if (descriptionController.text.trim().isEmpty) {
      Get.snackbar(
        'Erreur',
        'Veuillez décrire le problème',
        snackPosition: SnackPosition.BOTTOM,
        backgroundColor: Colors.red,
        colorText: Colors.white,
      );
      return;
    }

    isSubmitting.value = true;
    try {
      final authService = Get.find<AuthService>();
      if (!authService.isLoggedIn) {
        Get.snackbar(
          'Erreur',
          'Vous devez être connecté',
          snackPosition: SnackPosition.BOTTOM,
          backgroundColor: Colors.red,
          colorText: Colors.white,
        );
        return;
      }

      await _supabase.from('incidents').insert({
        'user_id': authService.user!.id,
        'subscription_id': selectedSubscription.value!['id'],
        'category': category.value,
        'priority': priority.value,
        'title': titleController.text.trim().isNotEmpty ? titleController.text.trim() : null,
        'description': descriptionController.text.trim(),
        'attachment_url': attachmentUrl.value,
      });

      titleController.clear();
      descriptionController.clear();
      attachmentUrl.value = null;
      category.value = 'autre';
      priority.value = 'moyenne';

      Get.snackbar(
        'Succès',
        'Incident envoyé. Notre équipe vous répondra bientôt.',
        snackPosition: SnackPosition.BOTTOM,
        backgroundColor: Colors.green,
        colorText: Colors.white,
        duration: const Duration(seconds: 4),
      );

      await fetchIncidents();
    } on PostgrestException catch (e) {
      Get.snackbar(
        'Erreur',
        'Erreur: ${e.message}',
        snackPosition: SnackPosition.BOTTOM,
        backgroundColor: Colors.red,
        colorText: Colors.white,
      );
    } catch (e) {
      Get.snackbar(
        'Erreur',
        'Erreur: $e',
        snackPosition: SnackPosition.BOTTOM,
        backgroundColor: Colors.red,
        colorText: Colors.white,
      );
    } finally {
      isSubmitting.value = false;
    }
  }

  String formatDateTime(String? dateString) {
    if (dateString == null || dateString.isEmpty) return '-';
    try {
      final date = DateTime.parse(dateString);
      return '${date.day.toString().padLeft(2, '0')}/${date.month.toString().padLeft(2, '0')}/${date.year} ${date.hour.toString().padLeft(2, '0')}:${date.minute.toString().padLeft(2, '0')}';
    } catch (_) {
      return dateString;
    }
  }
}
