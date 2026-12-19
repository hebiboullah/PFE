import 'package:get/get.dart';

import '../controllers/presentation_controller.dart';
import '../views/presentation_view.dart';

class PresentationBinding extends Bindings {
  @override
  void dependencies() {
    Get.lazyPut<PresentationController>(
      () => PresentationController(),
    );
  }
}
