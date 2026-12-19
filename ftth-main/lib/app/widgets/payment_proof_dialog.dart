import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:get/get.dart';

import 'package:ftth/app/services/payment_service.dart';

/// Fenêtre « Envoyer une preuve de paiement », partagée par les écrans
/// Demandes (abonnement, services, débit) et Factures.
void showPaymentProofDialog({
  required String subscriptionId,
  required int defaultAmount,
  String referenceType = 'subscription',
  String? referenceId,
  String title = 'Envoyer une preuve de paiement',
  Future<void> Function()? onSubmitted,
}) {
  final amountController = TextEditingController(text: defaultAmount.toString());
  String method = 'mobile_money';

  Future<void> submit(bool fromCamera) async {
    final amount = int.tryParse(amountController.text.trim()) ?? defaultAmount;
    Get.back();
    final ok = await PaymentService.submitProof(
      subscriptionId: subscriptionId,
      amountMru: amount,
      method: method,
      fromCamera: fromCamera,
      referenceType: referenceType,
      referenceId: referenceId,
    );
    if (ok && onSubmitted != null) await onSubmitted();
  }

  Get.dialog(
    AlertDialog(
      title: Text(title),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          TextField(
            controller: amountController,
            keyboardType: TextInputType.number,
            decoration: const InputDecoration(labelText: 'Montant (MRU)'),
          ),
          SizedBox(height: 12.h),
          DropdownButtonFormField<String>(
            value: method,
            items: PaymentService.methods.entries
                .map((e) => DropdownMenuItem(value: e.key, child: Text(e.value)))
                .toList(),
            onChanged: (v) => method = v ?? 'mobile_money',
            decoration: const InputDecoration(labelText: 'Méthode'),
          ),
          SizedBox(height: 8.h),
          Text(
            'Joignez une photo ou une capture du reçu de paiement.',
            style: TextStyle(fontSize: 11.sp, color: Colors.grey.shade600),
          ),
        ],
      ),
      actions: [
        TextButton(onPressed: () => Get.back(), child: const Text('Annuler')),
        TextButton(onPressed: () => submit(false), child: const Text('Galerie')),
        TextButton(onPressed: () => submit(true), child: const Text('Caméra')),
      ],
    ),
  );
}

/// Bandeau d'état du dernier justificatif envoyé : en attente, validé ou
/// rejeté (avec le motif saisi par le personnel).
class PaymentStatusBanner extends StatelessWidget {
  const PaymentStatusBanner({super.key, required this.payment});

  final Map<String, dynamic>? payment;

  @override
  Widget build(BuildContext context) {
    final p = payment;
    if (p == null) return const SizedBox.shrink();

    final status = '${p['status']}';
    late final Color color;
    late final IconData icon;
    late final String text;

    switch (status) {
      case 'en_attente_validation':
        color = Colors.orange;
        icon = Icons.hourglass_top;
        text = 'Justificatif reçu (${p['amount_mru'] ?? '-'} MRU) : en cours de vérification par Moov.';
        break;
      case 'payee':
        color = Colors.green;
        icon = Icons.check_circle;
        text = 'Paiement validé.';
        break;
      case 'rejetee':
        color = Colors.red;
        icon = Icons.error_outline;
        final reason = '${p['rejection_reason'] ?? ''}'.trim();
        text = reason.isEmpty
            ? 'Justificatif refusé. Vous pouvez en envoyer un nouveau.'
            : 'Justificatif refusé : $reason. Vous pouvez en envoyer un nouveau.';
        break;
      default:
        return const SizedBox.shrink();
    }

    return Container(
      width: double.infinity,
      margin: EdgeInsets.only(bottom: 10.h),
      padding: EdgeInsets.all(10.r),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.08),
        border: Border.all(color: color.withValues(alpha: 0.35)),
        borderRadius: BorderRadius.circular(8.r),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: color, size: 18.sp),
          SizedBox(width: 8.w),
          Expanded(
            child: Text(text, style: TextStyle(fontSize: 12.sp, color: color.withValues(alpha: 0.9))),
          ),
        ],
      ),
    );
  }
}
