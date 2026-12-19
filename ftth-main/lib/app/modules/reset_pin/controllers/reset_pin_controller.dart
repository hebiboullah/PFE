import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../services/auth_service.dart';

class ResetPinController extends GetxController {
  final phoneController = TextEditingController();
  final otpController = TextEditingController();
  final newPinController = TextEditingController();

  final isLoading = false.obs;
  final step = 1.obs; // 1=send otp, 2=verify+reset
  final errorMessage = ''.obs;

  @override
  void onClose() {
    phoneController.dispose();
    otpController.dispose();
    newPinController.dispose();
    super.onClose();
  }

  Future<void> sendOtp() async {
    errorMessage.value = '';
    final phone = phoneController.text.trim();
    if (!AuthService.isValidMauritanianPhone(AuthService.normalizeMauritanianPhone(phone))) {
      errorMessage.value = 'Numéro invalide (8 chiffres, commence par 2/3/4)';
      return;
    }

    isLoading.value = true;
    try {
      final authService = Get.find<AuthService>();
      final e164 = AuthService.toE164Mauritania(phone);
      await authService.sendPhoneOtp(e164);
      step.value = 2;
      Get.snackbar(
        'Succès',
        'OTP envoyé au $e164',
        snackPosition: SnackPosition.BOTTOM,
        backgroundColor: Colors.green,
        colorText: Colors.white,
      );
    } catch (e) {
      errorMessage.value = '$e';
    } finally {
      isLoading.value = false;
    }
  }

  Future<void> verifyAndReset() async {
    errorMessage.value = '';
    final phone = phoneController.text.trim();
    final otp = otpController.text.trim();
    final newPin = newPinController.text.trim();

    if (!AuthService.isValidMauritanianPhone(AuthService.normalizeMauritanianPhone(phone))) {
      errorMessage.value = 'Numéro invalide';
      return;
    }
    if (otp.length != 6) {
      errorMessage.value = 'OTP invalide (6 chiffres)';
      return;
    }
    if (!RegExp(r'^\d{6}$').hasMatch(newPin)) {
      errorMessage.value = 'Nouveau PIN invalide (6 chiffres)';
      return;
    }

    isLoading.value = true;
    try {
      final authService = Get.find<AuthService>();
      final e164 = AuthService.toE164Mauritania(phone);
      await authService.resetPinByOtp(phoneE164: e164, otp: otp, newPin: newPin);

      Get.snackbar(
        'Succès',
        'PIN réinitialisé. Vous pouvez vous connecter.',
        snackPosition: SnackPosition.BOTTOM,
        backgroundColor: Colors.green,
        colorText: Colors.white,
      );

      Get.offNamed('/pin-login');
    } on AuthException catch (e) {
      errorMessage.value = e.message;
    } catch (e) {
      errorMessage.value = '$e';
    } finally {
      isLoading.value = false;
    }
  }
}
