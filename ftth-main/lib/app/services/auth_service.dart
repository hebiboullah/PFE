import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:get/get.dart';

class AuthService extends GetxService {
  static final SupabaseClient _supabase = Supabase.instance.client;

  final Rxn<User> currentUser = Rxn<User>();
  final isAuthenticated = false.obs;

  @override
  void onInit() {
    super.onInit();
    // Listen to auth state changes
    _supabase.auth.onAuthStateChange.listen((data) {
      currentUser.value = data.session?.user;
      isAuthenticated.value = data.session != null;
    });

    // Check initial auth state
    currentUser.value = _supabase.auth.currentUser;
    isAuthenticated.value = _supabase.auth.currentUser != null;
  }

  Future<void> sendPhoneOtp(String phoneE164) async {
    try {
      await _supabase.auth.signInWithOtp(phone: phoneE164);
    } catch (e) {
      debugPrint('Send OTP error: $e');
      rethrow;
    }
  }

  Future<void> resetPinByOtp({
    required String phoneE164,
    required String otp,
    required String newPin,
  }) async {
    try {
      final response = await _supabase.functions.invoke(
        'reset-pin',
        body: {
          'phone': phoneE164,
          'otp': otp,
          'new_pin': newPin,
        },
      );

      if (response.status != 200) {
        throw AuthException('reset_failed');
      }

      final data = response.data;
      if (data is Map && data['ok'] != true) {
        throw AuthException(data['error']?.toString() ?? 'reset_failed');
      }
    } catch (e) {
      debugPrint('Reset PIN by OTP error: $e');
      rethrow;
    }
  }

  /// Get current user
  User? get user => _supabase.auth.currentUser;

  /// Check if user is logged in
  bool get isLoggedIn => _supabase.auth.currentUser != null;

  static String normalizeMauritanianPhone(String phone) {
    return phone.replaceAll(RegExp(r'[\s\-]'), '').trim();
  }

  static String toE164Mauritania(String phone) {
    final clean = normalizeMauritanianPhone(phone);
    return '+222$clean';
  }

  // Supabase requires email+password for password auth.
  // We emulate "phone + PIN" by converting the phone to a deterministic pseudo-email.
  static String phoneToPseudoEmail(String phoneE164) {
    final normalized = phoneE164.replaceAll('+', '').replaceAll(RegExp(r'\D'), '');
    return 'phone$normalized@ftth.com';
  }

  Future<AuthResponse> signUpWithPhonePin({
    required String phone,
    required String pin,
    String? fullName,
  }) async {
    try {
      if (pin.length < 6) {
        throw const AuthException('PIN trop court (6 chiffres minimum)');
      }
      final cleanPhone = normalizeMauritanianPhone(phone);
      if (!isValidMauritanianPhone(cleanPhone)) {
        throw const AuthException('Numéro de téléphone invalide');
      }

      final phoneE164 = toE164Mauritania(cleanPhone);
      final email = phoneToPseudoEmail(phoneE164);

      final response = await _supabase.auth.signUp(
        email: email,
        password: pin,
        data: {
          'phone': phoneE164,
          if (fullName != null && fullName.trim().isNotEmpty) 'full_name': fullName.trim(),
        },
      );
      return response;
    } catch (e) {
      debugPrint('Sign up phone+pin error: $e');
      rethrow;
    }
  }

  Future<AuthResponse> signInWithPhonePin({
    required String phone,
    required String pin,
  }) async {
    try {
      if (pin.length < 6) {
        throw const AuthException('PIN trop court (6 chiffres minimum)');
      }
      final cleanPhone = normalizeMauritanianPhone(phone);
      if (!isValidMauritanianPhone(cleanPhone)) {
        throw const AuthException('Numéro de téléphone invalide');
      }

      final phoneE164 = toE164Mauritania(cleanPhone);
      final email = phoneToPseudoEmail(phoneE164);

      final response = await _supabase.auth.signInWithPassword(
        email: email,
        password: pin,
      );
      return response;
    } catch (e) {
      debugPrint('Sign in phone+pin error: $e');
      rethrow;
    }
  }

  Future<AuthResponse> signUpWithEmailPassword({
    required String email,
    required String password,
    String? fullName,
  }) async {
    try {
      final response = await _supabase.auth.signUp(
        email: email,
        password: password,
        data: {
          if (fullName != null && fullName.trim().isNotEmpty) 'full_name': fullName.trim(),
        },
      );
      return response;
    } catch (e) {
      debugPrint('Sign up error: $e');
      rethrow;
    }
  }

  Future<AuthResponse> signInWithEmailPassword({
    required String email,
    required String password,
  }) async {
    try {
      final response = await _supabase.auth.signInWithPassword(
        email: email,
        password: password,
      );
      return response;
    } catch (e) {
      debugPrint('Sign in error: $e');
      rethrow;
    }
  }

  /// Validate Mauritanian phone number
  /// Must start with 2, 3, or 4 and be exactly 8 digits
  static bool isValidMauritanianPhone(String phone) {
    // Remove any spaces or dashes
    final cleanPhone = phone.replaceAll(RegExp(r'[\s\-]'), '');
    final phoneRegex = RegExp(r'^[234]\d{7}$');
    return phoneRegex.hasMatch(cleanPhone);
  }

  /// Format phone number with country code
  static String formatPhoneWithCountryCode(String phone) {
    final cleanPhone = phone.replaceAll(RegExp(r'[\s\-]'), '');
    return '+222$cleanPhone';
  }

  /// Sign in with phone (OTP)
  Future<AuthResponse?> signInWithPhone(String phone) async {
    try {
      final formattedPhone = formatPhoneWithCountryCode(phone);

      await _supabase.auth.signInWithOtp(
        phone: formattedPhone,
      );

      return null; // OTP sent, waiting for verification
    } catch (e) {
      debugPrint('Auth error: $e');
      rethrow;
    }
  }

  /// Verify OTP
  Future<AuthResponse> verifyOTP(String phone, String otp) async {
    try {
      final formattedPhone = formatPhoneWithCountryCode(phone);

      final response = await _supabase.auth.verifyOTP(
        phone: formattedPhone,
        token: otp,
        type: OtpType.sms,
      );

      return response;
    } catch (e) {
      debugPrint('OTP verification error: $e');
      rethrow;
    }
  }

  /// Sign out
  Future<void> signOut() async {
    try {
      await _supabase.auth.signOut();
    } catch (e) {
      debugPrint('Sign out error: $e');
      rethrow;
    }
  }
}
