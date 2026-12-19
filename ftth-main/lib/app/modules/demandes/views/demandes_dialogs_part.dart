part of 'demandes_view.dart';

/// Fenêtres : signalement d'équipe absente, avis sur le service.
extension _DemandesDialogs on DemandesView {
  void _showTeamNotArrivedDialog(String subscriptionId) {
    final messageController = TextEditingController();

    Get.dialog(
      AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16.r)),
        title: Row(
          children: [
            Icon(Icons.report_problem, color: Colors.orange, size: 28.sp),
            SizedBox(width: 12.w),
            Text('Signaler un problème', style: TextStyle(fontSize: 18.sp)),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'L\'équipe n\'est pas encore arrivée?',
              style: TextStyle(fontSize: 14.sp, color: Colors.grey[700]),
            ),
            SizedBox(height: 16.h),
            TextField(
              controller: messageController,
              maxLines: 3,
              decoration: InputDecoration(
                hintText: 'Message optionnel...',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8.r),
                ),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Get.back(),
            child: Text('Annuler'),
          ),
          ElevatedButton(
            onPressed: () {
              Get.back();
              controller.reportTeamNotArrived(
                subscriptionId,
                message: messageController.text.isNotEmpty ? messageController.text : null,
              );
            },
            style: ElevatedButton.styleFrom(backgroundColor: Colors.orange),
            child: Text('Signaler'),
          ),
        ],
      ),
    );
  }

  void _showFeedbackDialog(String subscriptionId) {
    Get.dialog(
      Dialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16.r)),
        child: SingleChildScrollView(
          child: Padding(
            padding: EdgeInsets.all(20.r),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Header
                Row(
                  children: [
                    Icon(Icons.star, color: Colors.amber, size: 28.sp),
                    SizedBox(width: 12.w),
                    Text(
                      'Évaluez notre service',
                      style: TextStyle(fontSize: 18.sp, fontWeight: FontWeight.bold),
                    ),
                  ],
                ),
                SizedBox(height: 20.h),

                // Overall rating
                Text(
                  'Note globale *',
                  style: TextStyle(fontSize: 14.sp, fontWeight: FontWeight.w600),
                ),
                SizedBox(height: 8.h),
                Obx(() => _buildRatingStars(
                      controller.feedbackRating.value,
                      (rating) => controller.feedbackRating.value = rating,
                    )),
                SizedBox(height: 16.h),

                // Team professionalism
                Text(
                  'Professionnalisme de l\'équipe',
                  style: TextStyle(fontSize: 13.sp, color: Colors.grey[700]),
                ),
                SizedBox(height: 8.h),
                Obx(() => _buildRatingStars(
                      controller.teamProfessionalismRating.value,
                      (rating) => controller.teamProfessionalismRating.value = rating,
                      size: 28,
                    )),
                SizedBox(height: 12.h),

                // Installation quality
                Text(
                  'Qualité de l\'installation',
                  style: TextStyle(fontSize: 13.sp, color: Colors.grey[700]),
                ),
                SizedBox(height: 8.h),
                Obx(() => _buildRatingStars(
                      controller.installationQualityRating.value,
                      (rating) => controller.installationQualityRating.value = rating,
                      size: 28,
                    )),
                SizedBox(height: 12.h),

                // Response time
                Text(
                  'Rapidité du service',
                  style: TextStyle(fontSize: 13.sp, color: Colors.grey[700]),
                ),
                SizedBox(height: 8.h),
                Obx(() => _buildRatingStars(
                      controller.responseTimeRating.value,
                      (rating) => controller.responseTimeRating.value = rating,
                      size: 28,
                    )),
                SizedBox(height: 16.h),

                // Would recommend
                Obx(() => CheckboxListTile(
                      value: controller.wouldRecommend.value,
                      onChanged: (value) => controller.wouldRecommend.value = value ?? true,
                      title: Text('Je recommande ce service', style: TextStyle(fontSize: 13.sp)),
                      controlAffinity: ListTileControlAffinity.leading,
                      contentPadding: EdgeInsets.zero,
                    )),
                SizedBox(height: 12.h),

                // Comments
                Text(
                  'Commentaires (optionnel)',
                  style: TextStyle(fontSize: 13.sp, color: Colors.grey[700]),
                ),
                SizedBox(height: 8.h),
                TextField(
                  controller: controller.feedbackCommentsController,
                  maxLines: 3,
                  decoration: InputDecoration(
                    hintText: 'Partagez votre expérience...',
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8.r),
                    ),
                  ),
                ),
                SizedBox(height: 20.h),

                // Buttons
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed: () => Get.back(),
                        child: Text('Annuler'),
                      ),
                    ),
                    SizedBox(width: 12.w),
                    Expanded(
                      child: ElevatedButton(
                        onPressed: () => controller.submitFeedback(subscriptionId),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.teal,
                        ),
                        child: Text('Envoyer'),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildRatingStars(int currentRating, Function(int) onRating, {double size = 36}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: List.generate(5, (index) {
        return GestureDetector(
          onTap: () => onRating(index + 1),
          child: Padding(
            padding: EdgeInsets.symmetric(horizontal: 4.w),
            child: Icon(
              index < currentRating ? Icons.star : Icons.star_border,
              color: Colors.amber,
              size: size.sp,
            ),
          ),
        );
      }),
    );
  }
}
