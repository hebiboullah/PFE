import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../services/auth_service.dart';

class PinLoginController extends GetxController {
  final fullNameController = TextEditingController();
  final phoneController = TextEditingController();
  final pinController = TextEditingController();

  final isLoading = false.obs;
  final isSignUp = false.obs;
  final errorMessage = ''.obs;

  String? redirectPath;
  Map<String, dynamic>? redirectArguments;

  @override
  void onInit() {
    super.onInit();
    if (Get.arguments != null) {
      redirectPath = Get.arguments['redirectPath'];
      redirectArguments = Get.arguments['redirectArguments'];
    }
  }

  void _navigateAfterUnlock() {
    if (redirectPath != null) {
      Get.offNamed(redirectPath!, arguments: redirectArguments);
      return;
    }

    Get.offAllNamed('/home');
  }

  @override
  void onClose() {
    fullNameController.dispose();
    phoneController.dispose();
    pinController.dispose();
    super.onClose();
  }

  Future<void> submit() async {
    errorMessage.value = '';

    final phone = phoneController.text.trim();
    final pin = pinController.text.trim();

    if (!AuthService.isValidMauritanianPhone(AuthService.normalizeMauritanianPhone(phone))) {
      errorMessage.value = 'Numéro invalide (8 chiffres, commence par 2/3/4)';
      return;
    }

    if (!RegExp(r'^\d{6}$').hasMatch(pin)) {
      errorMessage.value = 'PIN invalide (6 chiffres)';
      return;
    }

    isLoading.value = true;
    try {
      final authService = Get.find<AuthService>();
      if (isSignUp.value) {
        await authService.signUpWithPhonePin(
          phone: phone,
          pin: pin,
          fullName: fullNameController.text.trim(),
        );
      } else {
        await authService.signInWithPhonePin(
          phone: phone,
          pin: pin,
        );
      }

      _navigateAfterUnlock();
    } catch (e) {
      errorMessage.value = '$e';
    } finally {
      isLoading.value = false;
    }
  }

  void toggleMode() {
    isSignUp.value = !isSignUp.value;
    errorMessage.value = '';
  }
}
