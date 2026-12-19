import 'package:get/get.dart';

import '../controllers/incidents_controller.dart';

class IncidentsBinding extends Bindings {
  @override
  void dependencies() {
    Get.lazyPut<IncidentsController>(() => IncidentsController());
  }
}
