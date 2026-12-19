part of 'app_pages.dart';

abstract class Routes {
  Routes._();
  static const HOME = _Paths.HOME;
  static const SERVICES = _Paths.SERVICES;
  static const MORE = _Paths.MORE;
  static const SUBSCRIPTION = _Paths.SUBSCRIPTION;
  static const PIN_LOGIN = _Paths.PIN_LOGIN;
  static const ACCOUNT = _Paths.ACCOUNT;
  static const RESET_PIN = _Paths.RESET_PIN;
  static const DEMANDES = _Paths.DEMANDES;
  static const SERVICE_REQUEST = _Paths.SERVICE_REQUEST;
  static const SPEED_CHANGE = _Paths.SPEED_CHANGE;
  static const FACTURE = _Paths.FACTURE;
  static const INCIDENTS = _Paths.INCIDENTS;
  static const PRESENTATION = _Paths.PRESENTATION;
}

abstract class _Paths {
  _Paths._();
  static const HOME = '/home';
  static const SERVICES = '/services';
  static const MORE = '/more';
  static const SUBSCRIPTION = '/subscription';
  static const PIN_LOGIN = '/pin-login';
  static const ACCOUNT = '/account';
  static const RESET_PIN = '/reset-pin';
  static const DEMANDES = '/demandes';
  static const SERVICE_REQUEST = '/service-request';
  static const SPEED_CHANGE = '/speed-change';
  static const FACTURE = '/facture';
  static const INCIDENTS = '/incidents';
  static const PRESENTATION = '/presentation';
}
