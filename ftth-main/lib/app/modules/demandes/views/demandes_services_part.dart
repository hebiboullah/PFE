part of 'demandes_view.dart';

/// Cartes des demandes de services (achat modem, transfert, IP, VoIP).
extension _DemandesServiceCards on DemandesView {
  Widget _buildServiceRequestCard(Map<String, dynamic> request) {
    final requestType = request['request_type'] ?? '';
    final status = request['status'] ?? '';
    final codeRequest = request['code_request'] ?? '';
    final requestId = request['id']?.toString() ?? '';
    final subscriptionId = request['subscription_id']?.toString() ?? '';
    final subscription = request['subscriptions'] as Map<String, dynamic>?;
    final codeClient = subscription?['code_client'] ?? '';
    final package = subscription?['package'] ?? '';
    final fullName = subscription?['full_name'] ?? '';
    final newAddress = request['new_address'];
    final newGpsCoordinates = request['new_gps_coordinates'];
    final teamArrivedAt = request['team_arrived_at'];
    final teamNotArrivedReportedAt = request['team_not_arrived_reported_at'];
    final monthlyFee = request['monthly_fee'] ?? 0;
    final voipNumber = request['voip_number'];
    final ipAddress = request['ip_address'];
    final isTransfert = requestType == 'transfert_ligne';
    final isIpPublique = requestType == 'ip_publique';
    final isVoip = requestType == 'voip';
    final isPaidService = requestType == 'achat_modem' || requestType == 'transfert_ligne';
    final int paidAmount = requestType == 'achat_modem' ? 1000 : (requestType == 'transfert_ligne' ? 420 : 0);
    final canSubmitPayment = isPaidService && status == 'en_attente' && subscriptionId.isNotEmpty && requestId.isNotEmpty;
    final canConfirmTeamVisit = isPaidService && status == 'en_cours' && requestId.isNotEmpty;
    final hasConfirmedArrival = teamArrivedAt != null;
    final hasReportedNotArrived = teamNotArrivedReportedAt != null;

    final statusColor = controller.getServiceRequestStatusColor(status);
    final statusLabel = controller.getServiceRequestStatusLabel(status);
    final typeLabel = controller.getServiceRequestTypeLabel(requestType);
    final typeIcon = controller.getServiceRequestIcon(requestType);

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
              color: statusColor.withOpacity(0.1),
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
                    Icon(typeIcon, color: statusColor, size: 20.sp),
                    SizedBox(width: 8.w),
                    Text(
                      typeLabel,
                      style: TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 14.sp,
                        color: statusColor,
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
                color: statusColor.withOpacity(0.05),
                borderRadius: BorderRadius.circular(12.r),
                border: Border.all(
                  color: statusColor.withOpacity(0.2),
                ),
              ),
              child: Row(
                children: [
                  Container(
                    padding: EdgeInsets.all(8.r),
                    decoration: BoxDecoration(
                      color: statusColor,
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
                            color: statusColor,
                            letterSpacing: 1.2,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () => controller.copyCodeClient(codeRequest),
                    icon: Icon(
                      Icons.copy,
                      color: statusColor,
                      size: 22.sp,
                    ),
                    tooltip: 'Copier',
                  ),
                ],
              ),
            ),

          // Linked subscription info
          Padding(
            padding: EdgeInsets.fromLTRB(16.r, 0, 16.r, 16.r),
            child: Column(
              children: [
                _buildInfoRow(Icons.qr_code, 'Code Client', codeClient),
                SizedBox(height: 8.h),
                _buildInfoRow(Icons.person, 'Nom', fullName),
                SizedBox(height: 8.h),
                _buildInfoRow(Icons.speed, 'Forfait', package),
                SizedBox(height: 8.h),
                _buildInfoRow(
                  Icons.calendar_today,
                  'Date',
                  controller.formatDate(request['created_at'] ?? ''),
                ),
                // Show new location for transfert ligne
                if (isTransfert && newGpsCoordinates != null) ...[
                  SizedBox(height: 8.h),
                  _buildInfoRow(Icons.location_on, 'Nouvelle position', newGpsCoordinates),
                ],
                if (isTransfert && newAddress != null && newAddress.toString().isNotEmpty) ...[
                  SizedBox(height: 8.h),
                  _buildInfoRow(Icons.home, 'Nouvelle adresse', newAddress),
                ],
                if (isTransfert && teamArrivedAt != null) ...[
                  SizedBox(height: 8.h),
                  _buildInfoRow(
                    Icons.verified,
                    'Confirmation client',
                    'Équipe arrivée (${controller.formatDate(teamArrivedAt.toString())})',
                  ),
                ],
                // Show VoIP number if available
                if (isVoip && voipNumber != null && voipNumber.toString().isNotEmpty) ...[
                  SizedBox(height: 8.h),
                  _buildInfoRow(Icons.phone, 'N° Fixe', voipNumber),
                ],
                // Show IP address if available
                if (isIpPublique && ipAddress != null && ipAddress.toString().isNotEmpty) ...[
                  SizedBox(height: 8.h),
                  _buildInfoRow(Icons.language, 'IP Publique', ipAddress),
                ],
              ],
            ),
          ),

          // Monthly fee info for IP Publique and VoIP
          if ((isIpPublique || isVoip) && monthlyFee > 0)
            Container(
              width: double.infinity,
              padding: EdgeInsets.all(12.r),
              margin: EdgeInsets.fromLTRB(16.r, 0, 16.r, 12.r),
              decoration: BoxDecoration(
                color: Colors.orange.shade50,
                borderRadius: BorderRadius.circular(10.r),
                border: Border.all(color: Colors.orange.shade200),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.monetization_on, color: Colors.orange, size: 20.sp),
                  SizedBox(width: 8.w),
                  Flexible(
                    child: Text(
                      '+$monthlyFee MRU/mois ajouté à votre facture',
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 13.sp,
                        fontWeight: FontWeight.bold,
                        color: Colors.orange.shade700,
                      ),
                    ),
                  ),
                ],
              ),
            ),

          // Status info box
          Container(
            width: double.infinity,
            padding: EdgeInsets.all(12.r),
            margin: EdgeInsets.fromLTRB(16.r, 0, 16.r, 16.r),
            decoration: BoxDecoration(
              color: Colors.blue.shade50,
              borderRadius: BorderRadius.circular(10.r),
            ),
            child: Row(
              children: [
                Icon(Icons.info_outline, color: Colors.blue, size: 20.sp),
                SizedBox(width: 10.w),
                Expanded(
                  child: Text(
                    _getServiceRequestStatusMessage(status, requestType),
                    style: TextStyle(
                      fontSize: 12.sp,
                      color: Colors.blue.shade700,
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Payment button for paid services
          Padding(
            padding: EdgeInsets.symmetric(horizontal: 16.r),
            child: PaymentStatusBanner(payment: controller.paymentFor('service_request', requestId)),
          ),
          if (canSubmitPayment)
            Padding(
              padding: EdgeInsets.fromLTRB(16.r, 0, 16.r, 16.r),
              child: SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  onPressed: () {
                    showPaymentProofDialog(
                      subscriptionId: subscriptionId,
                      referenceType: 'service_request',
                      referenceId: requestId,
                      defaultAmount: paidAmount,
                      onSubmitted: controller.fetchDemandes,
                    );
                  },
                  icon: const Icon(Icons.upload_file),
                  label: Text('Envoyer preuve de paiement ($paidAmount MRU)'),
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

          // Client confirmation: team arrived / not arrived (transfert & paid services)
          if (canConfirmTeamVisit && !hasConfirmedArrival)
            Padding(
              padding: EdgeInsets.fromLTRB(16.r, 0, 16.r, 16.r),
              child: Column(
                children: [
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton.icon(
                      onPressed: () => controller.confirmServiceRequestTeamArrival(serviceRequestId: requestId),
                      icon: const Icon(Icons.check_circle),
                      label: const Text('L\'équipe est venue'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.teal,
                        foregroundColor: Colors.white,
                        padding: EdgeInsets.symmetric(vertical: 12.h),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10.r),
                        ),
                      ),
                    ),
                  ),
                  SizedBox(height: 10.h),
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton.icon(
                      onPressed: hasReportedNotArrived
                          ? null
                          : () => controller.reportServiceRequestTeamNotArrived(serviceRequestId: requestId),
                      icon: const Icon(Icons.report_problem),
                      label: Text(hasReportedNotArrived ? 'Signalement déjà envoyé' : 'L\'équipe n\'est pas venue'),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: Colors.orange.shade800,
                        side: BorderSide(color: Colors.orange.shade300),
                        padding: EdgeInsets.symmetric(vertical: 12.h),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10.r),
                        ),
                      ),
                    ),
                  ),
                ],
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

  String _getServiceRequestStatusMessage(String status, String type) {
    String typeLabel;
    switch (type) {
      case 'achat_modem':
        typeLabel = 'modem';
        break;
      case 'transfert_ligne':
        typeLabel = 'transfert de ligne';
        break;
      case 'ip_publique':
        typeLabel = 'IP Publique';
        break;
      case 'voip':
        typeLabel = 'Service VoIP';
        break;
      default:
        typeLabel = type;
    }

    switch (status) {
      case 'en_attente':
        if (type == 'ip_publique') {
          return 'Votre demande d\'IP Publique est en attente. Une fois activée, 700 MRU/mois seront ajoutés à votre facture.';
        } else if (type == 'voip') {
          return 'Votre demande de Service VoIP est en attente. Un numéro fixe vous sera attribué depuis notre back-office.';
        }
        return 'Votre demande de $typeLabel est en attente de traitement. Nous vous contacterons bientôt.';
      case 'en_cours':
        if (type == 'ip_publique') {
          return 'Votre IP Publique est en cours d\'activation.';
        } else if (type == 'voip') {
          return 'Votre Service VoIP est en cours d\'activation. Un numéro vous sera attribué.';
        }
        return 'Votre demande de $typeLabel est en cours de traitement.';
      case 'termine':
        if (type == 'ip_publique') {
          return 'Votre IP Publique a été activée. 700 MRU/mois sont ajoutés à votre facture.';
        } else if (type == 'voip') {
          return 'Votre Service VoIP est actif. 300 MRU/mois sont ajoutés à votre facture.';
        }
        return 'Votre demande de $typeLabel a été traitée avec succès.';
      case 'annule':
        return 'Votre demande de $typeLabel a été annulée.';
      default:
        return 'Statut inconnu.';
    }
  }
}
