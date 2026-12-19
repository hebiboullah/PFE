import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:get/get.dart';
import 'package:ftth/main.dart';

import '../controllers/incidents_controller.dart';

class IncidentsView extends GetView<IncidentsController> {
  const IncidentsView({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.secondaryColor,
      appBar: AppBar(
        backgroundColor: AppColors.primaryColor,
        elevation: 0,
        leading: IconButton(
          icon: Icon(Icons.arrow_back, color: AppColors.secondaryColor),
          onPressed: () => Get.back(),
        ),
        title: Text(
          'Dérangement',
          style: TextStyle(
            color: AppColors.secondaryColor,
            fontWeight: FontWeight.bold,
            fontSize: 18.sp,
          ),
        ),
        actions: [
          IconButton(
            onPressed: controller.fetchIncidents,
            icon: Icon(Icons.refresh, color: AppColors.secondaryColor),
          ),
        ],
      ),
      body: DefaultTabController(
        length: 2,
        child: Column(
          children: [
            Container(
              color: AppColors.primaryColor,
              child: TabBar(
                labelColor: AppColors.secondaryColor,
                unselectedLabelColor: AppColors.secondaryColor.withOpacity(0.7),
                indicatorColor: AppColors.secondaryColor,
                tabs: const [
                  Tab(text: 'Mes incidents'),
                  Tab(text: 'Nouveau'),
                ],
              ),
            ),
            Expanded(
              child: TabBarView(
                children: [
                  _buildMyIncidents(),
                  _buildCreateIncident(),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildMyIncidents() {
    return Obx(() {
      if (controller.isLoading.value) {
        return Center(child: CircularProgressIndicator(color: AppColors.primaryColor));
      }

      if (controller.incidents.isEmpty) {
        return Center(
          child: Padding(
            padding: EdgeInsets.all(24.r),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.report_problem, size: 80.sp, color: Colors.orange),
                SizedBox(height: 12.h),
                Text(
                  'Aucun incident',
                  style: TextStyle(fontSize: 18.sp, fontWeight: FontWeight.bold, color: Colors.grey[700]),
                ),
                SizedBox(height: 6.h),
                Text(
                  'Créez un incident depuis l\'onglet Nouveau.',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 13.sp, color: Colors.grey[600]),
                ),
              ],
            ),
          ),
        );
      }

      return ListView.builder(
        padding: EdgeInsets.all(12.r),
        itemCount: controller.incidents.length,
        itemBuilder: (context, index) {
          final inc = controller.incidents[index];
          final code = inc['code_incident'] ?? '';
          final status = inc['status'] ?? '';
          final category = inc['category'] ?? '';
          final priority = inc['priority'] ?? '';
          final createdAt = inc['created_at']?.toString();
          final response = inc['response_message'];
          final teamVisitStatus = inc['team_visit_status']?.toString();
          final confirmed = inc['client_confirmed_team_visit'] == true;
          final incidentId = inc['id']?.toString() ?? '';
          final canConfirm = !confirmed && incidentId.isNotEmpty && teamVisitStatus == 'planifie_24h';

          return Container(
            margin: EdgeInsets.only(bottom: 12.h),
            padding: EdgeInsets.all(14.r),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(14.r),
              boxShadow: [
                BoxShadow(color: Colors.black.withOpacity(0.06), blurRadius: 10, offset: const Offset(0, 4)),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Text(
                        code.isNotEmpty ? code : (inc['id']?.toString() ?? ''),
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14.sp),
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    Container(
                      padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
                      decoration: BoxDecoration(
                        color: Colors.blueGrey,
                        borderRadius: BorderRadius.circular(20.r),
                      ),
                      child: Text(
                        controller.getStatusLabel(status),
                        style: TextStyle(color: Colors.white, fontSize: 11.sp, fontWeight: FontWeight.w600),
                      ),
                    )
                  ],
                ),
                SizedBox(height: 8.h),
                Text(
                  '${controller.getCategoryLabel(category)} • ${controller.getPriorityLabel(priority)}',
                  style: TextStyle(fontSize: 12.sp, color: Colors.grey[700]),
                ),
                SizedBox(height: 6.h),
                Text(
                  controller.formatDateTime(createdAt),
                  style: TextStyle(fontSize: 11.sp, color: Colors.grey[600]),
                ),
                if (response != null && response.toString().trim().isNotEmpty) ...[
                  SizedBox(height: 10.h),
                  Container(
                    width: double.infinity,
                    padding: EdgeInsets.all(12.r),
                    decoration: BoxDecoration(
                      color: Colors.green.shade50,
                      borderRadius: BorderRadius.circular(10.r),
                      border: Border.all(color: Colors.green.shade200),
                    ),
                    child: Text(
                      response.toString(),
                      style: TextStyle(fontSize: 12.sp, color: Colors.green.shade800),
                    ),
                  ),
                ],

                if (canConfirm) ...[
                  SizedBox(height: 12.h),
                  Text(
                    'Confirmez la visite de l\'équipe:',
                    style: TextStyle(fontSize: 12.sp, fontWeight: FontWeight.bold, color: Colors.black87),
                  ),
                  SizedBox(height: 8.h),
                  Row(
                    children: [
                      Expanded(
                        child: ElevatedButton.icon(
                          onPressed: () => controller.confirmIncidentTeamVisit(
                            incidentId: incidentId,
                            teamArrived: true,
                          ),
                          icon: const Icon(Icons.check),
                          label: const Text('Équipe arrivée'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: Colors.green,
                            foregroundColor: Colors.white,
                          ),
                        ),
                      ),
                      SizedBox(width: 12.w),
                      Expanded(
                        child: ElevatedButton.icon(
                          onPressed: () => controller.confirmIncidentTeamVisit(
                            incidentId: incidentId,
                            teamArrived: false,
                          ),
                          icon: const Icon(Icons.close),
                          label: const Text('Pas arrivée'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: Colors.red,
                            foregroundColor: Colors.white,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ],
            ),
          );
        },
      );
    });
  }

  Widget _buildCreateIncident() {
    return SingleChildScrollView(
      padding: EdgeInsets.all(16.r),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Créer un incident',
            style: TextStyle(fontSize: 16.sp, fontWeight: FontWeight.bold, color: Colors.black87),
          ),
          SizedBox(height: 12.h),

          Obx(() => Container(
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(12.r),
                  border: Border.all(color: Colors.grey.shade300),
                ),
                child: DropdownButtonFormField<Map<String, dynamic>>(
                  value: controller.selectedSubscription.value,
                  items: controller.activeSubscriptions.map((subscription) {
                    final codeClient = subscription['code_client'] ?? '';
                    final package = subscription['package'] ?? '';
                    return DropdownMenuItem(
                      value: subscription,
                      child: Text(
                        '$codeClient - $package',
                        overflow: TextOverflow.ellipsis,
                      ),
                    );
                  }).toList(),
                  onChanged: (v) => controller.selectedSubscription.value = v,
                  decoration: InputDecoration(
                    hintText: 'Choisir un abonnement',
                    prefixIcon: Icon(Icons.wifi, color: AppColors.primaryColor),
                    border: InputBorder.none,
                    contentPadding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 14.h),
                  ),
                  isExpanded: true,
                ),
              )),

          SizedBox(height: 12.h),

          Obx(() => DropdownButtonFormField<String>(
                value: controller.category.value,
                items: const [
                  DropdownMenuItem(value: 'coupure', child: Text('Coupure')),
                  DropdownMenuItem(value: 'debit_faible', child: Text('Débit faible')),
                  DropdownMenuItem(value: 'latence', child: Text('Latence')),
                  DropdownMenuItem(value: 'panne_modem', child: Text('Panne modem')),
                  DropdownMenuItem(value: 'facturation', child: Text('Facturation')),
                  DropdownMenuItem(value: 'autre', child: Text('Autre')),
                ],
                onChanged: (v) => controller.category.value = v ?? 'autre',
                decoration: const InputDecoration(labelText: 'Catégorie'),
              )),

          SizedBox(height: 12.h),

          Obx(() => DropdownButtonFormField<String>(
                value: controller.priority.value,
                items: const [
                  DropdownMenuItem(value: 'basse', child: Text('Basse')),
                  DropdownMenuItem(value: 'moyenne', child: Text('Moyenne')),
                  DropdownMenuItem(value: 'haute', child: Text('Haute')),
                ],
                onChanged: (v) => controller.priority.value = v ?? 'moyenne',
                decoration: const InputDecoration(labelText: 'Priorité'),
              )),

          SizedBox(height: 12.h),

          TextField(
            controller: controller.titleController,
            decoration: const InputDecoration(
              labelText: 'Titre (optionnel)',
            ),
          ),

          SizedBox(height: 12.h),

          TextField(
            controller: controller.descriptionController,
            maxLines: 5,
            decoration: const InputDecoration(
              labelText: 'Description *',
            ),
          ),

          SizedBox(height: 12.h),

          Obx(() {
            final url = controller.attachmentUrl.value;
            return Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (url != null) ...[
                  Container(
                    width: double.infinity,
                    padding: EdgeInsets.all(12.r),
                    decoration: BoxDecoration(
                      color: Colors.blue.shade50,
                      borderRadius: BorderRadius.circular(10.r),
                      border: Border.all(color: Colors.blue.shade200),
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.attachment, color: Colors.blue, size: 20.sp),
                        SizedBox(width: 8.w),
                        Expanded(
                          child: Text(
                            'Pièce jointe ajoutée',
                            style: TextStyle(fontSize: 12.sp, color: Colors.blue.shade800),
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        IconButton(
                          onPressed: controller.clearAttachment,
                          icon: Icon(Icons.close, color: Colors.blue.shade800),
                        ),
                      ],
                    ),
                  ),
                  SizedBox(height: 10.h),
                ],
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => controller.pickAttachment(fromCamera: false),
                        icon: const Icon(Icons.photo_library),
                        label: const Text('Galerie'),
                      ),
                    ),
                    SizedBox(width: 12.w),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => controller.pickAttachment(fromCamera: true),
                        icon: const Icon(Icons.photo_camera),
                        label: const Text('Caméra'),
                      ),
                    ),
                  ],
                ),
              ],
            );
          }),

          SizedBox(height: 20.h),

          Obx(() => SizedBox(
                width: double.infinity,
                height: 50.h,
                child: ElevatedButton(
                  onPressed: controller.isSubmitting.value ? null : controller.submitIncident,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.primaryColor,
                    foregroundColor: AppColors.secondaryColor,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12.r),
                    ),
                  ),
                  child: controller.isSubmitting.value
                      ? SizedBox(
                          height: 24.sp,
                          width: 24.sp,
                          child: const CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                        )
                      : const Text('Envoyer'),
                ),
              )),
        ],
      ),
    );
  }
}
