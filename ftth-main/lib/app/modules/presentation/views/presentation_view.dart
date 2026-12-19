import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:get/get.dart';

import '../controllers/presentation_controller.dart';

class PresentationView extends GetView<PresentationController> {
  const PresentationView({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8F9FA),
      body: SafeArea(
        child: SingleChildScrollView(
          child: Column(
            children: [
              _buildHeader(),
              _buildProblemSection(),
              _buildSolutionSection(),
              _buildArchitectureSection(),
              _buildFeaturesSection(),
              _buildBenefitsSection(),
              _buildDemoSection(),
              _buildContactSection(),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildHeader() {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(24.r),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            Colors.blue.shade800,
            Colors.blue.shade600,
          ],
        ),
      ),
      child: Column(
        children: [
          SizedBox(height: 40.h),
          Hero(
            tag: 'logo_presentation',
            child: Container(
              width: 120.w,
              height: 120.w,
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(24.r),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withOpacity(0.2),
                    blurRadius: 20,
                    offset: const Offset(0, 10),
                  ),
                ],
              ),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(24.r),
                child: Image.asset(
                  'assets/images/moov_ftth_logo.png',
                  fit: BoxFit.contain,
                ),
              ),
            ),
          ),
          SizedBox(height: 24.h),
          Text(
            'FTTH MOOV Mauritanie',
            style: GoogleFonts.poppins(
              fontSize: 32.sp,
              fontWeight: FontWeight.bold,
              color: Colors.white,
              letterSpacing: -0.5,
            ),
            textAlign: TextAlign.center,
          ),
          SizedBox(height: 12.h),
          Text(
            'Solution digitale de vérification\nde couverture réseau',
            style: GoogleFonts.poppins(
              fontSize: 18.sp,
              color: Colors.white.withOpacity(0.9),
              height: 1.5,
            ),
            textAlign: TextAlign.center,
          ),
          SizedBox(height: 32.h),
          Container(
            padding: EdgeInsets.symmetric(horizontal: 24.w, vertical: 16.h),
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.2),
              borderRadius: BorderRadius.circular(16.r),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.calendar_today, color: Colors.white, size: 20.sp),
                SizedBox(width: 8.w),
                Text(
                  'Présentation Direction Mauritel',
                  style: GoogleFonts.poppins(
                    color: Colors.white,
                    fontWeight: FontWeight.w600,
                    fontSize: 16.sp,
                  ),
                ),
              ],
            ),
          ),
          SizedBox(height: 40.h),
        ],
      ),
    );
  }

  Widget _buildProblemSection() {
    return Container(
      padding: EdgeInsets.all(24.r),
      child: Column(
        children: [
          Text(
            'Problématique',
            style: GoogleFonts.poppins(
              fontSize: 28.sp,
              fontWeight: FontWeight.bold,
              color: Colors.black87,
              letterSpacing: -0.5,
            ),
          ),
          SizedBox(height: 16.h),
          Container(
            padding: EdgeInsets.all(20.r),
            decoration: BoxDecoration(
              color: Colors.red.shade50,
              borderRadius: BorderRadius.circular(16.r),
              border: Border.all(color: Colors.red.shade200),
            ),
            child: Column(
              children: [
                _buildProblemItem('❌ Processus manuel de vérification'),
                _buildProblemItem('❌ Pertes de temps pour les équipes'),
                _buildProblemItem('❌ Mauvaise expérience client'),
                _buildProblemItem('❌ Absence de suivi en temps réel'),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildProblemItem(String text) {
    return Padding(
      padding: EdgeInsets.only(bottom: 12.h),
      child: Row(
        children: [
          Expanded(
            child: Text(
              text,
              style: GoogleFonts.poppins(
                fontSize: 16.sp,
                color: Colors.black87,
                height: 1.4,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSolutionSection() {
    return Container(
      padding: EdgeInsets.all(24.r),
      color: Colors.white,
      child: Column(
        children: [
          Text(
            'Notre Solution',
            style: GoogleFonts.poppins(
              fontSize: 28.sp,
              fontWeight: FontWeight.bold,
              color: Colors.black87,
              letterSpacing: -0.5,
            ),
          ),
          SizedBox(height: 24.h),
          Row(
            children: [
              Expanded(child: _buildSolutionCard('📱', 'Application Mobile', 'Vérification instantanée de couverture')),
              SizedBox(width: 12.w),
              Expanded(child: _buildSolutionCard('💻', 'Interface Admin', 'Gestion des zones et statistiques')),
            ],
          ),
          SizedBox(height: 12.h),
          Row(
            children: [
              Expanded(child: _buildSolutionCard('☁️', 'Backend Cloud', 'Base de données et API sécurisée')),
              SizedBox(width: 12.w),
              Expanded(child: _buildSolutionCard('🔄', 'Temps Réel', 'Synchronisation instantanée')),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildSolutionCard(String emoji, String title, String description) {
    return Container(
      padding: EdgeInsets.all(16.r),
      decoration: BoxDecoration(
        color: Colors.blue.shade50,
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(color: Colors.blue.shade200),
      ),
      child: Column(
        children: [
          Text(
            emoji,
            style: TextStyle(fontSize: 32.sp),
          ),
          SizedBox(height: 8.h),
          Text(
            title,
            style: GoogleFonts.poppins(
              fontSize: 16.sp,
              fontWeight: FontWeight.bold,
              color: Colors.black87,
            ),
            textAlign: TextAlign.center,
          ),
          SizedBox(height: 8.h),
          Text(
            description,
            style: GoogleFonts.poppins(
              fontSize: 12.sp,
              color: Colors.black54,
            ),
            textAlign: TextAlign.center,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
          ),
        ],
      ),
    );
  }

  Widget _buildArchitectureSection() {
    return Container(
      padding: EdgeInsets.all(24.r),
      child: Column(
        children: [
          Text(
            'Architecture Technique',
            style: GoogleFonts.poppins(
              fontSize: 28.sp,
              fontWeight: FontWeight.bold,
              color: Colors.black87,
              letterSpacing: -0.5,
            ),
          ),
          SizedBox(height: 24.h),
          Container(
            padding: EdgeInsets.all(20.r),
            decoration: BoxDecoration(
              color: Colors.grey.shade100,
              borderRadius: BorderRadius.circular(16.r),
            ),
            child: Column(
              children: [
                _buildArchitectureRow('Client Mobile', 'Flutter', '📱'),
                _buildArchitectureRow('Admin Web', 'React', '💻'),
                _buildArchitectureRow('Backend API', 'Supabase', '☁️'),
                _buildArchitectureRow('Base de Données', 'PostgreSQL', '🗄️'),
                _buildArchitectureRow('Services', 'Google Maps + Auth', '🔧'),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildArchitectureRow(String title, String tech, String emoji) {
    return Padding(
      padding: EdgeInsets.symmetric(vertical: 8.h),
      child: Row(
        children: [
          Text(emoji, style: TextStyle(fontSize: 24.sp)),
          SizedBox(width: 12.w),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: GoogleFonts.poppins(
                    fontSize: 16.sp,
                    fontWeight: FontWeight.w600,
                    color: Colors.black87,
                  ),
                ),
                Text(
                  tech,
                  style: GoogleFonts.poppins(
                    fontSize: 14.sp,
                    color: Colors.blue.shade600,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFeaturesSection() {
    return Container(
      padding: EdgeInsets.all(24.r),
      color: Colors.white,
      child: Column(
        children: [
          Text(
            'Fonctionnalités Clés',
            style: GoogleFonts.poppins(
              fontSize: 28.sp,
              fontWeight: FontWeight.bold,
              color: Colors.black87,
              letterSpacing: -0.5,
            ),
          ),
          SizedBox(height: 24.h),
          _buildFeatureCategory('Pour les Clients', [
            '📱 Vérification couverture GPS',
            '🗺️ Carte interactive',
            '📋 Demande d\'installation',
            '🔔 Suivi en temps réel',
          ]),
          SizedBox(height: 16.h),
          _buildFeatureCategory('Pour les Administrateurs', [
            '💻 Dashboard statistiques',
            '📥 Import zones GeoJSON',
            '👥 Gestion utilisateurs',
            '📊 Rapports détaillés',
          ]),
        ],
      ),
    );
  }

  Widget _buildFeatureCategory(String title, List<String> features) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: GoogleFonts.poppins(
            fontSize: 20.sp,
            fontWeight: FontWeight.bold,
            color: Colors.black87,
          ),
        ),
        SizedBox(height: 12.h),
        ...features.map((feature) => Padding(
          padding: EdgeInsets.only(bottom: 8.h),
          child: Row(
            children: [
              Text(
                feature,
                style: GoogleFonts.poppins(
                  fontSize: 16.sp,
                  color: Colors.black87,
                ),
              ),
            ],
          ),
        )),
      ],
    );
  }

  Widget _buildBenefitsSection() {
    return Container(
      padding: EdgeInsets.all(24.r),
      child: Column(
        children: [
          Text(
            'Bénéfices pour Mauritel',
            style: GoogleFonts.poppins(
              fontSize: 28.sp,
              fontWeight: FontWeight.bold,
              color: Colors.black87,
              letterSpacing: -0.5,
            ),
          ),
          SizedBox(height: 24.h),
          Container(
            padding: EdgeInsets.all(20.r),
            decoration: BoxDecoration(
              color: Colors.green.shade50,
              borderRadius: BorderRadius.circular(16.r),
              border: Border.all(color: Colors.green.shade200),
            ),
            child: Column(
              children: [
                _buildBenefitItem('⚡', '50% de gain de temps', 'Vérification automatisée'),
                _buildBenefitItem('💰', 'Réduction des coûts', 'Moins d\'interventions inutiles'),
                _buildBenefitItem('😊', '95% satisfaction', 'Expérience client moderne'),
                _buildBenefitItem('🚀', 'Position leader', 'Innovation digitale'),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBenefitItem(String emoji, String title, String description) {
    return Padding(
      padding: EdgeInsets.only(bottom: 16.h),
      child: Row(
        children: [
          Text(emoji, style: TextStyle(fontSize: 24.sp)),
          SizedBox(width: 12.w),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: GoogleFonts.poppins(
                    fontSize: 16.sp,
                    fontWeight: FontWeight.bold,
                    color: Colors.black87,
                  ),
                ),
                Text(
                  description,
                  style: GoogleFonts.poppins(
                    fontSize: 14.sp,
                    color: Colors.black54,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDemoSection() {
    return Container(
      padding: EdgeInsets.all(24.r),
      color: Colors.white,
      child: Column(
        children: [
          Text(
            'Démonstration',
            style: GoogleFonts.poppins(
              fontSize: 28.sp,
              fontWeight: FontWeight.bold,
              color: Colors.black87,
              letterSpacing: -0.5,
            ),
          ),
          SizedBox(height: 24.h),
          Container(
            width: double.infinity,
            height: 200.h,
            decoration: BoxDecoration(
              color: Colors.grey.shade100,
              borderRadius: BorderRadius.circular(16.r),
              border: Border.all(color: Colors.grey.shade300),
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.play_circle_outline, size: 48.sp, color: Colors.blue.shade600),
                SizedBox(height: 16.h),
                Text(
                  'Démonstration Live',
                  style: GoogleFonts.poppins(
                    fontSize: 18.sp,
                    fontWeight: FontWeight.w600,
                    color: Colors.black87,
                  ),
                ),
                SizedBox(height: 8.h),
                Text(
                  'Scénario client + admin',
                  style: GoogleFonts.poppins(
                    fontSize: 14.sp,
                    color: Colors.black54,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildContactSection() {
    return Container(
      padding: EdgeInsets.all(24.r),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            Colors.blue.shade800,
            Colors.blue.shade600,
          ],
        ),
      ),
      child: Column(
        children: [
          Text(
            'Merci de votre attention',
            style: GoogleFonts.poppins(
              fontSize: 24.sp,
              fontWeight: FontWeight.bold,
              color: Colors.white,
            ),
            textAlign: TextAlign.center,
          ),
          SizedBox(height: 16.h),
          Text(
            'Ce projet positionne Mauritel comme leader de l\'innovation\ndigitale en Mauritanie',
            style: GoogleFonts.poppins(
              fontSize: 16.sp,
              color: Colors.white.withOpacity(0.9),
              height: 1.5,
            ),
            textAlign: TextAlign.center,
          ),
          SizedBox(height: 32.h),
          Container(
            padding: EdgeInsets.all(16.r),
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.2),
              borderRadius: BorderRadius.circular(16.r),
            ),
            child: Column(
              children: [
                Text(
                  'Questions & Discussion',
                  style: GoogleFonts.poppins(
                    fontSize: 18.sp,
                    fontWeight: FontWeight.w600,
                    color: Colors.white,
                  ),
                ),
                SizedBox(height: 8.h),
                Text(
                  'Prêt pour déploiement',
                  style: GoogleFonts.poppins(
                    fontSize: 14.sp,
                    color: Colors.white.withOpacity(0.9),
                  ),
                ),
              ],
            ),
          ),
          SizedBox(height: 32.h),
        ],
      ),
    );
  }
}
