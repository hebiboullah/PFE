import 'package:get/get.dart';

import '../modules/home/bindings/home_binding.dart';
import '../modules/home/views/home_view.dart';
import '../modules/services/bindings/services_binding.dart';
import '../modules/services/views/services_view.dart';
import '../modules/more/bindings/more_binding.dart';
import '../modules/more/views/more_view.dart';
import '../modules/subscription/bindings/subscription_binding.dart';
import '../modules/subscription/views/subscription_view.dart';
import '../modules/pin_login/bindings/pin_login_binding.dart';
import '../modules/pin_login/views/pin_login_view.dart';
import '../modules/account/bindings/account_binding.dart';
import '../modules/account/views/account_view.dart';
import '../modules/reset_pin/bindings/reset_pin_binding.dart';
import '../modules/reset_pin/views/reset_pin_view.dart';
import '../modules/demandes/bindings/demandes_binding.dart';
import '../modules/demandes/views/demandes_view.dart';
import '../modules/service_request/bindings/service_request_binding.dart';
import '../modules/service_request/views/service_request_view.dart';
import '../modules/speed_change/bindings/speed_change_binding.dart';
import '../modules/speed_change/views/speed_change_view.dart';
import '../modules/facture/bindings/facture_binding.dart';
import '../modules/facture/views/facture_view.dart';
import '../modules/incidents/bindings/incidents_binding.dart';
import '../modules/incidents/views/incidents_view.dart';
import '../modules/presentation/bindings/presentation_binding.dart';
import '../modules/presentation/views/presentation_view.dart';

part 'app_routes.dart';

class AppPages {
  AppPages._();

  static const INITIAL = Routes.PIN_LOGIN;

  static final routes = [
    GetPage(
      name: _Paths.HOME,
      page: () => const HomeView(),
      binding: HomeBinding(),
    ),
    GetPage(
      name: _Paths.SERVICES,
      page: () => const ServicesView(),
      binding: ServicesBinding(),
    ),
    GetPage(
      name: _Paths.MORE,
      page: () => const MoreView(),
      binding: MoreBinding(),
    ),
    GetPage(
      name: _Paths.SUBSCRIPTION,
      page: () => const SubscriptionView(),
      binding: SubscriptionBinding(),
    ),
    GetPage(
      name: _Paths.PIN_LOGIN,
      page: () => const PinLoginView(),
      binding: PinLoginBinding(),
    ),
    GetPage(
      name: _Paths.ACCOUNT,
      page: () => const AccountView(),
      binding: AccountBinding(),
    ),
    GetPage(
      name: _Paths.RESET_PIN,
      page: () => const ResetPinView(),
      binding: ResetPinBinding(),
    ),
    GetPage(
      name: _Paths.DEMANDES,
      page: () => const DemandesView(),
      binding: DemandesBinding(),
    ),
    GetPage(
      name: _Paths.SERVICE_REQUEST,
      page: () => const ServiceRequestView(),
      binding: ServiceRequestBinding(),
    ),
    GetPage(
      name: _Paths.SPEED_CHANGE,
      page: () => const SpeedChangeView(),
      binding: SpeedChangeBinding(),
    ),
    GetPage(
      name: _Paths.FACTURE,
      page: () => const FactureView(),
      binding: FactureBinding(),
    ),
    GetPage(
      name: _Paths.INCIDENTS,
      page: () => const IncidentsView(),
      binding: IncidentsBinding(),
    ),
    GetPage(
      name: _Paths.PRESENTATION,
      page: () => const PresentationView(),
      binding: PresentationBinding(),
    ),
  ];
}
