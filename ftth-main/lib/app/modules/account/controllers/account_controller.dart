import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../services/auth_service.dart';

class AccountController extends GetxController {
  final formKey = GlobalKey<FormState>();

  final fullNameController = TextEditingController();
  final emailController = TextEditingController();
  final passwordController = TextEditingController();

  final isLoading = false.obs;
  final isSignUp = true.obs;
  final errorMessage = ''.obs;

  String? redirectPath;
  Map<String, dynamic>? redirectArguments;

  @override
  void onInit() {
    super.onInit();
    if (Get.arguments != null) {
      isSignUp.value = (Get.arguments['mode'] ?? 'signup') == 'signup';
      redirectPath = Get.arguments['redirectPath'];
      redirectArguments = Get.arguments['redirectArguments'];
    }
  }

  @override
  void onClose() {
    fullNameController.dispose();
    emailController.dispose();
    passwordController.dispose();
    super.onClose();
  }

  String? validateEmail(String? value) {
    if (value == null || value.trim().isEmpty) {
      return 'Email requis';
    }
    final email = value.trim();
    final regex = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$');
    if (!regex.hasMatch(email)) {
      return 'Email invalide';
    }
    return null;
  }

  String? validatePassword(String? value) {
    if (value == null || value.isEmpty) {
      return 'Mot de passe requis';
    }
    if (value.length < 6) {
      return 'Min 6 caractères';
    }
    return null;
  }

  String? validateFullName(String? value) {
    if (!isSignUp.value) return null;
    if (value == null || value.trim().isEmpty) {
      return 'Nom complet requis';
    }
    return null;
  }

  Future<void> submit() async {
    errorMessage.value = '';
    if (!(formKey.currentState?.validate() ?? false)) {
      return;
    }

    isLoading.value = true;
    try {
      final authService = Get.find<AuthService>();
      if (isSignUp.value) {
        await authService.signUpWithEmailPassword(
          email: emailController.text.trim(),
          password: passwordController.text,
          fullName: fullNameController.text.trim(),
        );
      } else {
        await authService.signInWithEmailPassword(
          email: emailController.text.trim(),
          password: passwordController.text,
        );
      }

      Get.offAllNamed('/pin-login', arguments: {
        'redirectPath': redirectPath,
        'redirectArguments': redirectArguments,
      });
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
