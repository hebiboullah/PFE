part of 'demandes_view.dart';

/// Cartes des demandes de changement de débit.
extension _DemandesSpeedCards on DemandesView {
  Widget _buildSpeedChangeCard(Map<String, dynamic> request) {
    final changeType = request['change_type'] ?? '';
    final status = request['status'] ?? '';
    final codeRequest = request['code_request'] ?? '';
    final requestId = request['id']?.toString() ?? '';
    final subscriptionId = request['subscription_id']?.toString() ?? '';
    final currentPackage = request['current_package'] ?? '';
    final newPackage = request['new_package'] ?? '';
    final currentPrice = request['current_monthly_price'] ?? 0;
    final newPrice = request['new_monthly_price'] ?? 0;
    final penaltyFee = request['penalty_fee'] ?? 0;
    final subscription = request['subscriptions'] as Map<String, dynamic>?;
    final codeClient = subscription?['code_client'] ?? '';
    final fullName = subscription?['full_name'] ?? '';
    final isDowngrade = changeType == 'downgrade';

    final typeColor = controller.getSpeedChangeTypeColor(changeType);
    final typeLabel = controller.getSpeedChangeTypeLabel(changeType);
    final typeIcon = controller.getSpeedChangeIcon(changeType);
    final statusColor = controller.getServiceRequestStatusColor(status);
    final statusLabel = controller.getServiceRequestStatusLabel(status);
    final isPaidDowngrade = isDowngrade && (penaltyFee is int ? penaltyFee > 0 : (int.tryParse(penaltyFee.toString()) ?? 0) > 0);
    final int resolvedPenaltyFee = penaltyFee is int ? penaltyFee : (int.tryParse(penaltyFee.toString()) ?? 0);
    final canSubmitPenaltyPayment = isPaidDowngrade && status == 'en_attente' && subscriptionId.isNotEmpty && requestId.isNotEmpty;

    return Container(
      margin: EdgeInsets.only(bottom: 16.h),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16.r),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.08),
            blurRadius: 12,
            offset: Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        children: [
          // Header with type and status
          Container(
            padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 12.h),
            decoration: BoxDecoration(
              color: typeColor.withOpacity(0.1),
              borderRadius: BorderRadius.only(
                topLeft: Radius.circular(16.r),
                topRight: Radius.circular(16.r),
              ),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Icon(typeIcon, color: typeColor, size: 20.sp),
                    SizedBox(width: 8.w),
                    Text(
                      'Changement de débit',
                      style: TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 14.sp,
                        color: typeColor,
                      ),
                    ),
                  ],
                ),
                Container(
                  padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 4.h),
                  decoration: BoxDecoration(
                    color: statusColor,
                    borderRadius: BorderRadius.circular(20.r),
                  ),
                  child: Text(
                    statusLabel,
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 12.sp,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Code Request Section
          if (codeRequest.isNotEmpty)
            Container(
              width: double.infinity,
              padding: EdgeInsets.all(12.r),
              margin: EdgeInsets.symmetric(horizontal: 16.w, vertical: 12.h),
              decoration: BoxDecoration(
                color: typeColor.withOpacity(0.05),
                borderRadius: BorderRadius.circular(12.r),
                border: Border.all(color: typeColor.withOpacity(0.2)),
              ),
              child: Row(
                children: [
                  Container(
                    padding: EdgeInsets.all(8.r),
                    decoration: BoxDecoration(
                      color: typeColor,
                      borderRadius: BorderRadius.circular(8.r),
                    ),
                    child: Icon(
                      Icons.confirmation_number,
                      color: Colors.white,
                      size: 20.sp,
                    ),
                  ),
                  SizedBox(width: 12.w),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'N° Demande',
                          style: TextStyle(
                            fontSize: 11.sp,
                            color: Colors.grey[600],
                          ),
                        ),
                        SizedBox(height: 2.h),
                        Text(
                          codeRequest,
                          style: TextStyle(
                            fontSize: 16.sp,
                            fontWeight: FontWeight.bold,
                            color: typeColor,
                            letterSpacing: 1.2,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () => controller.copyCodeClient(codeRequest),
                    icon: Icon(Icons.copy, color: typeColor, size: 22.sp),
                    tooltip: 'Copier',
                  ),
                ],
              ),
            ),

          // Subscription info
          Padding(
            padding: EdgeInsets.fromLTRB(16.r, 0, 16.r, 16.r),
            child: Column(
              children: [
                _buildInfoRow(Icons.qr_code, 'Code Client', codeClient),
                SizedBox(height: 8.h),
                _buildInfoRow(Icons.person, 'Nom', fullName),
                SizedBox(height: 8.h),
                _buildInfoRow(
                  Icons.calendar_today,
                  'Date',
                  controller.formatDate(request['created_at'] ?? ''),
                ),
              ],
            ),
          ),

          // Speed change details
          Container(
            margin: EdgeInsets.symmetric(horizontal: 16.w),
            padding: EdgeInsets.all(16.r),
            decoration: BoxDecoration(
              color: Colors.grey.shade50,
              borderRadius: BorderRadius.circular(12.r),
              border: Border.all(color: Colors.grey.shade200),
            ),
            child: Column(
              children: [
                // Current vs New package
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        children: [
                          Text(
                            'Actuel',
                            style: TextStyle(
                              fontSize: 11.sp,
                              color: Colors.grey[600],
                            ),
                          ),
                          SizedBox(height: 4.h),
                          Text(
                            currentPackage,
                            style: TextStyle(
                              fontSize: 14.sp,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          Text(
                            '$currentPrice MRU/mois',
                            style: TextStyle(
                              fontSize: 12.sp,
                              color: Colors.grey[600],
                            ),
                          ),
                        ],
                      ),
                    ),
                    Container(
                      padding: EdgeInsets.all(8.r),
                      decoration: BoxDecoration(
                        color: typeColor,
                        shape: BoxShape.circle,
                      ),
                      child: Icon(
                        isDowngrade ? Icons.arrow_downward : Icons.arrow_upward,
                        color: Colors.white,
                        size: 20.sp,
                      ),
                    ),
                    Expanded(
                      child: Column(
                        children: [
                          Text(
                            'Nouveau',
                            style: TextStyle(
                              fontSize: 11.sp,
                              color: Colors.grey[600],
                            ),
                          ),
                          SizedBox(height: 4.h),
                          Text(
                            newPackage,
                            style: TextStyle(
                              fontSize: 14.sp,
                              fontWeight: FontWeight.bold,
                              color: typeColor,
                            ),
                          ),
                          Text(
                            '$newPrice MRU/mois',
                            style: TextStyle(
                              fontSize: 12.sp,
                              color: typeColor,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),

                // Penalty fee for downgrade
                if (isDowngrade && penaltyFee > 0) ...[
                  SizedBox(height: 12.h),
                  Container(
                    width: double.infinity,
                    padding: EdgeInsets.all(12.r),
                    decoration: BoxDecoration(
                      color: Colors.red.shade50,
                      borderRadius: BorderRadius.circular(8.r),
                      border: Border.all(color: Colors.red.shade200),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.warning_amber_rounded, color: Colors.red, size: 20.sp),
                        SizedBox(width: 8.w),
                        Text(
                          'Pénalité: $penaltyFee MRU',
                          style: TextStyle(
                            fontSize: 14.sp,
                            fontWeight: FontWeight.bold,
                            color: Colors.red.shade700,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],

                // No fee for upgrade
                if (!isDowngrade) ...[
                  SizedBox(height: 12.h),
                  Container(
                    width: double.infinity,
                    padding: EdgeInsets.all(12.r),
                    decoration: BoxDecoration(
                      color: Colors.green.shade50,
                      borderRadius: BorderRadius.circular(8.r),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.check_circle, color: Colors.green, size: 20.sp),
                        SizedBox(width: 8.w),
                        Text(
                          'Aucun frais supplémentaire',
                          style: TextStyle(
                            fontSize: 14.sp,
                            fontWeight: FontWeight.bold,
                            color: Colors.green.shade700,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),

          SizedBox(height: 16.h),

          Padding(
            padding: EdgeInsets.symmetric(horizontal: 16.r),
            child: PaymentStatusBanner(payment: controller.paymentFor('speed_change', requestId)),
          ),
          if (canSubmitPenaltyPayment)
            Padding(
              padding: EdgeInsets.fromLTRB(16.r, 0, 16.r, 16.r),
              child: SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  onPressed: () {
                    showPaymentProofDialog(
                      subscriptionId: subscriptionId,
                      referenceType: 'speed_change',
                      referenceId: requestId,
                      defaultAmount: resolvedPenaltyFee,
                      onSubmitted: controller.fetchDemandes,
                    );
                  },
                  icon: const Icon(Icons.upload_file),
                  label: Text('Envoyer preuve de paiement ($resolvedPenaltyFee MRU)'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.orange,
                    foregroundColor: Colors.white,
                    padding: EdgeInsets.symmetric(vertical: 12.h),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10.r),
                    ),
                  ),
                ),
              ),
            ),

          // Support call button
          Padding(
            padding: EdgeInsets.fromLTRB(16.r, 0, 16.r, 16.r),
            child: _buildSupportCallButton(),
          ),
        ],
      ),
    );
  }
}
