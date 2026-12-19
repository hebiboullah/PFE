import 'package:get/get.dart';

import '../controllers/pin_login_controller.dart';

class PinLoginBinding extends Bindings {
  @override
  void dependencies() {
    Get.lazyPut<PinLoginController>(() => PinLoginController());
  }
}
