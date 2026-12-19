import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';

import 'package:ftth/main.dart' show AppColors;

/// Suivi du dossier d'abonnement en 4 étapes :
/// Demande → Paiement validé → Intervention → Ligne active.
///
/// [paymentStatus] : statut du dernier justificatif envoyé (facultatif),
/// pour distinguer « paiement à envoyer » et « paiement en vérification ».
class SubscriptionProgress extends StatelessWidget {
  const SubscriptionProgress({super.key, required this.status, this.paymentStatus});

  final String status;
  final String? paymentStatus;

  static const _steps = ['Demande', 'Paiement', 'Intervention', 'Active'];

  int get _current {
    switch (status) {
      case 'en_cours_de_traitement':
        return 1;
      case 'equipe_en_route':
        return 2;
      case 'active':
        return 4;
      default:
        return 0;
    }
  }

  String get _hint {
    switch (status) {
      case 'en_cours_de_traitement':
        if (paymentStatus == 'en_attente_validation') {
          return 'Justificatif reçu : Moov vérifie votre paiement.';
        }
        if (paymentStatus == 'rejetee') {
          return 'Justificatif refusé : envoyez-en un nouveau.';
        }
        return 'Prochaine étape : payer les frais et envoyer le reçu.';
      case 'equipe_en_route':
        return 'Paiement validé : une équipe vient installer la fibre.';
      case 'active':
        return 'Votre ligne fibre est active.';
      case 'inactive':
        return 'Ligne désactivée. Contactez le support si besoin.';
      default:
        return '';
    }
  }

  @override
  Widget build(BuildContext context) {
    if (status == 'inactive') {
      return _hintText(Colors.grey.shade600);
    }
    final current = _current;

    return Padding(
      padding: EdgeInsets.fromLTRB(16.r, 12.r, 16.r, 4.r),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: List.generate(_steps.length * 2 - 1, (i) {
              if (i.isOdd) {
                final done = (i ~/ 2) + 1 < current || current == 4;
                return Expanded(
                  child: Container(
                    height: 3,
                    margin: EdgeInsets.only(bottom: 16.h),
                    color: done ? AppColors.primaryColor : Colors.grey.shade300,
                  ),
                );
              }
              final index = i ~/ 2;
              final done = index < current;
              final active = index == current && current < 4;
              final color = done
                  ? AppColors.primaryColor
                  : active
                      ? AppColors.accentColor
                      : Colors.grey.shade400;
              return Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 22.r,
                    height: 22.r,
                    decoration: BoxDecoration(
                      color: done ? color : Colors.white,
                      border: Border.all(color: color, width: 2),
                      shape: BoxShape.circle,
                    ),
                    child: done
                        ? Icon(Icons.check, size: 13.r, color: Colors.white)
                        : active
                            ? Center(
                                child: Container(
                                  width: 8.r,
                                  height: 8.r,
                                  decoration: BoxDecoration(color: color, shape: BoxShape.circle),
                                ),
                              )
                            : null,
                  ),
                  SizedBox(height: 4.h),
                  Text(
                    _steps[index],
                    style: TextStyle(
                      fontSize: 10.sp,
                      fontWeight: active ? FontWeight.w700 : FontWeight.w500,
                      color: active ? AppColors.accentColor : Colors.grey.shade700,
                    ),
                  ),
                ],
              );
            }),
          ),
          if (_hint.isNotEmpty) ...[
            SizedBox(height: 6.h),
            _hintText(current == 4 ? Colors.green.shade700 : Colors.grey.shade700),
          ],
        ],
      ),
    );
  }

  Widget _hintText(Color color) => Padding(
        padding: EdgeInsets.symmetric(horizontal: status == 'inactive' ? 16.r : 0),
        child: Text(_hint, style: TextStyle(fontSize: 11.sp, color: color)),
      );
}
