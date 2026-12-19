import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:get/get.dart';
import 'package:ftth/main.dart';
import 'package:ftth/app/widgets/app_layout.dart';
import 'package:ftth/app/widgets/notification_badge.dart';
import 'package:ftth/app/services/auth_service.dart';

import '../controllers/more_controller.dart';

class MoreView extends GetView<MoreController> {
  const MoreView({super.key});

  @override
  Widget build(BuildContext context) {
    return AppLayout(
      currentIndex: 2,
      appBar: _buildAppBar(),
      child: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            const SizedBox(height: 24),
            Text(
              'Paramètres du compte',
              style: TextStyle(
                fontSize: 18.sp,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 12),

            _buildOptionItem(
              icon: Icons.person_outline,
              title: 'Profil',
              color: Colors.blue,
              onTap: () => _showNotImplemented(),
            ),
            _buildOptionItem(
              icon: Icons.settings,
              title: 'Paramètres',
              color: Colors.teal,
              onTap: () => _showNotImplemented(),
            ),
            _buildOptionItem(
              icon: Icons.language,
              title: 'Changer la langue',
              color: Colors.green,
              onTap: () => _showNotImplemented(),
            ),

            const SizedBox(height: 24),
            Text(
              'Support',
              style: TextStyle(
                fontSize: 18.sp,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 12),

            _buildOptionItem(
              icon: Icons.info_outline,
              title: 'À propos',
              color: Colors.indigo,
              onTap: () => _showAboutAppDialog(context),
            ),
            _buildOptionItem(
              icon: Icons.support_agent,
              title: 'Contactez-nous',
              color: Colors.deepPurple,
              onTap: () => _showNotImplemented(),
            ),
            _buildOptionItem(
              icon: Icons.logout,
              title: 'Déconnexion',
              color: Colors.red,
              onTap: () => _confirmLogout(context),
            ),
          ],
        ),
      ),
    );
  }

  PreferredSizeWidget _buildAppBar() {
    return AppBar(
      backgroundColor: AppColors.primaryColor,
      elevation: 0,
      title: Text(
        'Plus',
        style: TextStyle(
          color: AppColors.secondaryColor,
          fontWeight: FontWeight.bold,
          fontSize: 16.sp,
        ),
      ),
      actions: [
        NotificationBadge(
          onTap: () => Get.toNamed('/demandes'),
        ),
        Padding(
          padding: EdgeInsets.only(right: 16.w),
          child: Image.asset(
            'assets/images/moov_ftth_logo.png',
            height: 40.h,
            fit: BoxFit.contain,
          ),
        ),
      ],
    );
  }

  Widget _buildOptionItem({
    required IconData icon,
    required String title,
    required Color color,
    VoidCallback? onTap,
  }) {
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 12),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: color.withAlpha(25),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(icon, color: color),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Text(
                title,
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ),
            const Icon(Icons.arrow_forward_ios, size: 16, color: Colors.grey),
          ],
        ),
      ),
    );
  }

  void _showNotImplemented() {
    Get.snackbar(
      'Info',
      'Écran non disponible pour le moment.',
      snackPosition: SnackPosition.BOTTOM,
      backgroundColor: Colors.orange,
      colorText: Colors.white,
    );
  }

  void _showAboutAppDialog(BuildContext context) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('À propos'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Image.asset(
                'assets/images/moov_ftth_logo.png',
                height: 60,
                fit: BoxFit.contain,
              ),
            ),
            const SizedBox(height: 16),
            const Text(
              'FTTH',
              style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
            ),
            const SizedBox(height: 8),
            const Text('Version: 1.0.0'),
            const SizedBox(height: 8),
            const Text('Développé par: Moov Africa'),
            const SizedBox(height: 16),
            const Text('Application de gestion des demandes FTTH.'),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: const Text('Fermer'),
          ),
        ],
      ),
    );
  }

  void _confirmLogout(BuildContext context) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Déconnexion'),
        content: const Text('Voulez-vous vraiment vous déconnecter ?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: const Text('Annuler'),
          ),
          TextButton(
            onPressed: () async {
              Navigator.of(context).pop();
              try {
                await Get.find<AuthService>().signOut();
              } catch (_) {}
              Get.offAllNamed('/pin-login');
            },
            child: const Text('Déconnexion', style: TextStyle(color: Colors.red)),
          ),
        ],
      ),
    );
  }
}
