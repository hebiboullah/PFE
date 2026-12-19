import 'package:get/get.dart';

import '../controllers/reset_pin_controller.dart';

class ResetPinBinding extends Bindings {
  @override
  void dependencies() {
    Get.lazyPut<ResetPinController>(() => ResetPinController());
  }
}
