import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:get/get.dart';

import '../../../../main.dart';
import '../controllers/account_controller.dart';

class AccountView extends GetView<AccountController> {
  const AccountView({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.secondaryColor,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: EdgeInsets.all(24.r),
          child: Form(
            key: controller.formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SizedBox(height: 40.h),
                Center(
                  child: Image.asset(
                    'assets/images/moov_ftth_logo.png',
                    height: 90.h,
                    fit: BoxFit.contain,
                  ),
                ),
                SizedBox(height: 24.h),
                Obx(() => Text(
                      controller.isSignUp.value ? 'Créer un compte' : 'Se connecter',
                      style: TextStyle(
                        fontSize: 24.sp,
                        fontWeight: FontWeight.bold,
                        color: AppColors.primaryColor,
                      ),
                      textAlign: TextAlign.center,
                    )),
                SizedBox(height: 8.h),
                Text(
                  'Email + mot de passe',
                  style: TextStyle(fontSize: 13.sp, color: Colors.grey[600]),
                  textAlign: TextAlign.center,
                ),
                SizedBox(height: 24.h),
                Obx(() {
                  if (controller.errorMessage.value.isEmpty) return const SizedBox.shrink();
                  return Container(
                    padding: EdgeInsets.all(12.r),
                    decoration: BoxDecoration(
                      color: Colors.red.shade50,
                      borderRadius: BorderRadius.circular(12.r),
                      border: Border.all(color: Colors.red.shade200),
                    ),
                    child: Text(
                      controller.errorMessage.value,
                      style: TextStyle(color: Colors.red, fontSize: 12.sp),
                      textAlign: TextAlign.center,
                    ),
                  );
                }),
                SizedBox(height: 16.h),
                Obx(() {
                  if (!controller.isSignUp.value) return const SizedBox.shrink();
                  return TextFormField(
                    controller: controller.fullNameController,
                    validator: controller.validateFullName,
                    decoration: InputDecoration(
                      labelText: 'Nom complet',
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12.r)),
                      filled: true,
                      fillColor: Colors.white,
                    ),
                  );
                }),
                Obx(() => controller.isSignUp.value ? SizedBox(height: 12.h) : const SizedBox.shrink()),
                TextFormField(
                  controller: controller.emailController,
                  validator: controller.validateEmail,
                  keyboardType: TextInputType.emailAddress,
                  decoration: InputDecoration(
                    labelText: 'Email',
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12.r)),
                    filled: true,
                    fillColor: Colors.white,
                  ),
                ),
                SizedBox(height: 12.h),
                TextFormField(
                  controller: controller.passwordController,
                  validator: controller.validatePassword,
                  obscureText: true,
                  decoration: InputDecoration(
                    labelText: 'Mot de passe',
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12.r)),
                    filled: true,
                    fillColor: Colors.white,
                  ),
                ),
                SizedBox(height: 16.h),
                Obx(() => SizedBox(
                      height: 50.h,
                      child: ElevatedButton(
                        onPressed: controller.isLoading.value ? null : controller.submit,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppColors.primaryColor,
                          foregroundColor: AppColors.secondaryColor,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12.r),
                          ),
                          disabledBackgroundColor: AppColors.primaryColor.withOpacity(0.5),
                        ),
                        child: controller.isLoading.value
                            ? SizedBox(
                                height: 24.h,
                                width: 24.h,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: AppColors.secondaryColor,
                                ),
                              )
                            : Obx(() => Text(
                                  controller.isSignUp.value ? 'Créer' : 'Connexion',
                                  style: TextStyle(fontSize: 16.sp, fontWeight: FontWeight.bold),
                                )),
                      ),
                    )),
                SizedBox(height: 12.h),
                TextButton(
                  onPressed: controller.isLoading.value ? null : controller.toggleMode,
                  child: Obx(() => Text(
                        controller.isSignUp.value
                            ? 'J\'ai déjà un compte'
                            : 'Créer un nouveau compte',
                        style: TextStyle(color: AppColors.primaryColor, fontSize: 14.sp),
                      )),
                ),
                TextButton(
                  onPressed: controller.isLoading.value ? null : () => Get.offAllNamed('/pin-login'),
                  child: Text(
                    'Retour PIN',
                    style: TextStyle(color: Colors.grey[700], fontSize: 14.sp),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
