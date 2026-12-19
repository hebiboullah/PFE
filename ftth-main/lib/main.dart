import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';

import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:ftth/app/routes/app_pages.dart';
import 'package:ftth/app/services/auth_service.dart';
import 'package:ftth/app/services/form_persistence_service.dart';
import 'package:ftth/app/services/notification_service.dart';
import 'package:get/get.dart';
import 'package:ftth/app/configs/dev.dart' as dev;
import 'package:logger/logger.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:toastification/toastification.dart';

import 'package:flutter_easyloading/flutter_easyloading.dart';
import 'package:loading_animation_widget/loading_animation_widget.dart';

late Logger logger;
late SharedPreferences pref;

late SupabaseClient supabase;

class AppColors {
  // Palette Moov Mauritel
  static const Color primaryColor = Color(0xFF005BAA); // Bleu Moov
  static const Color secondaryColor = Colors.white;
  static const Color accentColor = Color(0xFFF28C00); // Orange Moov
  static const Color backgroundColor = Color(0xFFF5F7FB);
  static const Color surfaceColor = Colors.white;
  static const Color errorColor = Color(0xFFD32F2F);
  static const Color successColor = Color(0xFF2E7D32);
  static const Color warningColor = Color(0xFFF28C00);
  static const Color textColor = Color(0xFF111827);
  static const Color mutedTextColor = Color(0xFF6B7280);
}

/// Thème global de l'application (Material 3, couleurs Moov).
ThemeData buildAppTheme() {
  final colorScheme = ColorScheme.fromSeed(
    seedColor: AppColors.primaryColor,
    primary: AppColors.primaryColor,
    secondary: AppColors.accentColor,
    error: AppColors.errorColor,
    surface: AppColors.surfaceColor,
  );
  final rounded = RoundedRectangleBorder(borderRadius: BorderRadius.circular(12));

  return ThemeData(
    useMaterial3: true,
    colorScheme: colorScheme,
    scaffoldBackgroundColor: AppColors.backgroundColor,
    appBarTheme: const AppBarTheme(
      backgroundColor: AppColors.primaryColor,
      foregroundColor: Colors.white,
      elevation: 0,
      centerTitle: true,
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: AppColors.primaryColor,
        foregroundColor: Colors.white,
        shape: rounded,
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: AppColors.primaryColor,
        side: const BorderSide(color: AppColors.primaryColor),
        shape: rounded,
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(foregroundColor: AppColors.primaryColor),
    ),
    floatingActionButtonTheme: const FloatingActionButtonThemeData(
      backgroundColor: AppColors.accentColor,
      foregroundColor: Colors.white,
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: Colors.white,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: Color(0xFFD1D5DB)),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: Color(0xFFD1D5DB)),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: AppColors.primaryColor, width: 2),
      ),
    ),
    snackBarTheme: const SnackBarThemeData(behavior: SnackBarBehavior.floating),
  );
}

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Initialize logger first so we can see all initialization logs
  logger = Logger(
    printer: PrettyPrinter(
      methodCount: 0,
      errorMethodCount: 8,
      lineLength: 120,
      colors: true,
      printEmojis: true,
    ),
  );

  _configureEasyLoading();

  // Set status bar to transparent with light icons globally
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.light,
      statusBarBrightness: Brightness.dark,
    ),
  );
  await Supabase.initialize(
    url: dev.Config.supabaseUrl,
    anonKey: dev.Config.supabaseAnonKey,
  );
  supabase = Supabase.instance.client;

  // Initialize GetX services
  Get.put(AuthService(), permanent: true);
  Get.put(FormPersistenceService(), permanent: true);
  Get.put(NotificationService(), permanent: true);

  // Keep preferred orientations
  SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitDown,
    DeviceOrientation.portraitUp,
  ]);

  pref = await SharedPreferences.getInstance();

  runApp(
    PhoneFrame(
      child: ScreenUtilInit(
      minTextAdapt: true,
      builder: (BuildContext context, Widget? child) {
        // Web : flutter_screenutil 5.9 lit toujours la taille de la fenêtre
        // entière. On recalcule l'échelle sur la largeur du cadre téléphone
        // fournie par PhoneFrame.
        if (kIsWeb) {
          final frame = MediaQuery.maybeOf(context);
          if (frame != null) {
            ScreenUtil.configure(data: frame, minTextAdapt: true);
          }
        }
        return GetMaterialApp(
          title: "Moov FTTH",
          theme: buildAppTheme(),
          initialRoute: AppPages.INITIAL,
          getPages: AppPages.routes,
          defaultTransition: Transition.cupertino,
          debugShowCheckedModeBanner: false,
          enableLog: true,
          localizationsDelegates: const [
            GlobalMaterialLocalizations.delegate,
            GlobalWidgetsLocalizations.delegate,
            GlobalCupertinoLocalizations.delegate,
          ],
          supportedLocales: const [Locale('fr'), Locale('ar'), Locale('en')],
          fallbackLocale: const Locale('fr'),
          builder: EasyLoading.init(
            builder: (BuildContext context, Widget? child) {
              return ToastificationWrapper(
                child: MediaQuery(
                  data: MediaQuery.of(context).copyWith(),
                  child: child ?? const SizedBox.shrink(),
                ),
              );
            },
          ),
        );
      },
    ),
    ),
  );
}

/// Sur le web (écran d'ordinateur ou tablette), l'application garde une
/// largeur de téléphone, centrée sur un fond bleu Moov. Sans cela,
/// flutter_screenutil agrandit toute l'interface à la largeur de l'écran.
/// Sur mobile, l'application occupe tout l'écran comme avant.
class PhoneFrame extends StatelessWidget {
  const PhoneFrame({super.key, required this.child});

  static const double maxWidth = 480;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    if (!kIsWeb) return child;
    final media = MediaQuery.maybeOf(context) ?? MediaQueryData.fromView(View.of(context));
    if (media.size.width <= maxWidth) return child;

    return ColoredBox(
      color: AppColors.primaryColor,
      child: Center(
        child: SizedBox(
          width: maxWidth,
          child: ClipRect(
            child: MediaQuery(
              data: media.copyWith(size: Size(maxWidth, media.size.height)),
              child: child,
            ),
          ),
        ),
      ),
    );
  }
}

void _configureEasyLoading() {
  EasyLoading.instance
    ..indicatorType = EasyLoadingIndicatorType.ring
    ..lineWidth = 4
    ..loadingStyle = EasyLoadingStyle.custom
    ..indicatorSize = 45.0
    ..radius = 10.0
    ..progressColor = AppColors.primaryColor
    ..backgroundColor = Colors.white
    ..indicatorColor = AppColors.primaryColor
    ..textColor = Colors.black
    ..maskColor = Colors.white.withValues(alpha: 1)
    ..indicatorWidget = (kIsWeb
        ? null
        : LoadingAnimationWidget.discreteCircle(
            color: AppColors.primaryColor,
            thirdRingColor: AppColors.primaryColor,
            size: 60.0,
          ))
    ..boxShadow = [
      BoxShadow(
        color: AppColors.primaryColor.withValues(alpha: 0),
        blurRadius: 20,
        offset: const Offset(5, 5),
      ),
    ]
    ..maskType = EasyLoadingMaskType.custom
    ..userInteractions = false
    ..dismissOnTap = false;
}
