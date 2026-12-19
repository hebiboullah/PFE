import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:get/get.dart';

import '../../../../main.dart';
import '../controllers/reset_pin_controller.dart';

class ResetPinView extends GetView<ResetPinController> {
  const ResetPinView({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.secondaryColor,
      appBar: AppBar(
        title: const Text('Réinitialiser PIN'),
        backgroundColor: AppColors.primaryColor,
        foregroundColor: AppColors.secondaryColor,
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: EdgeInsets.all(24.r),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Obx(() {
                if (controller.errorMessage.value.isEmpty) return const SizedBox.shrink();
                return Container(
                  padding: EdgeInsets.all(12.r),
                  margin: EdgeInsets.only(bottom: 12.h),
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
              Text(
                'Numéro de téléphone',
                style: TextStyle(fontSize: 14.sp, fontWeight: FontWeight.w600),
              ),
              SizedBox(height: 8.h),
              TextFormField(
                controller: controller.phoneController,
                keyboardType: TextInputType.number,
                maxLength: 8,
                inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                decoration: InputDecoration(
                  counterText: '',
                  prefixText: '+222 ',
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12.r)),
                  filled: true,
                  fillColor: Colors.white,
                ),
              ),
              SizedBox(height: 12.h),
              Obx(() {
                if (controller.step.value != 2) return const SizedBox.shrink();
                return Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text('OTP', style: TextStyle(fontSize: 14.sp, fontWeight: FontWeight.w600)),
                    SizedBox(height: 8.h),
                    TextFormField(
                      controller: controller.otpController,
                      keyboardType: TextInputType.number,
                      maxLength: 6,
                      inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                      decoration: InputDecoration(
                        counterText: '',
                        hintText: '123456',
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12.r)),
                        filled: true,
                        fillColor: Colors.white,
                      ),
                    ),
                    SizedBox(height: 12.h),
                    Text('Nouveau PIN',
                        style: TextStyle(fontSize: 14.sp, fontWeight: FontWeight.w600)),
                    SizedBox(height: 8.h),
                    TextFormField(
                      controller: controller.newPinController,
                      keyboardType: TextInputType.number,
                      obscureText: true,
                      maxLength: 6,
                      inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                      decoration: InputDecoration(
                        counterText: '',
                        hintText: '******',
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12.r)),
                        filled: true,
                        fillColor: Colors.white,
                      ),
                    ),
                    SizedBox(height: 16.h),
                  ],
                );
              }),
              Obx(() {
                final isStep1 = controller.step.value == 1;
                return SizedBox(
                  height: 50.h,
                  child: ElevatedButton(
                    onPressed: controller.isLoading.value
                        ? null
                        : (isStep1 ? controller.sendOtp : controller.verifyAndReset),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.primaryColor,
                      foregroundColor: AppColors.secondaryColor,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12.r)),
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
                        : Text(
                            isStep1 ? 'Envoyer OTP' : 'Valider et réinitialiser',
                            style: TextStyle(fontSize: 16.sp, fontWeight: FontWeight.bold),
                          ),
                  ),
                );
              }),
              SizedBox(height: 12.h),
              TextButton(
                onPressed: () => Get.offAllNamed('/pin-login'),
                child: Text(
                  'Retour connexion',
                  style: TextStyle(color: Colors.grey[700], fontSize: 14.sp),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
