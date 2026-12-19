import 'package:flutter/foundation.dart';
import 'package:image_picker/image_picker.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:uuid/uuid.dart';

class StorageService {
  static final SupabaseClient _supabase = Supabase.instance.client;
  static const _uuid = Uuid();

  /// Envoie un fichier (photo choisie avec image_picker) dans un bucket.
  /// Fonctionne sur mobile et sur le web : le contenu est lu en mémoire
  /// (`readAsBytes`) au lieu de passer par dart:io, absent du navigateur.
  /// Renvoie l'URL publique du fichier, ou null en cas d'échec.
  static Future<String?> uploadFile({
    required String bucketName,
    required XFile file,
    String? folder,
  }) async {
    try {
      final userId = _supabase.auth.currentUser?.id;
      if (userId == null) {
        throw Exception('User not authenticated');
      }

      // Extension : depuis le nom du fichier (sur le web, `path` est une URL blob).
      final name = file.name.isNotEmpty ? file.name : file.path;
      final dot = name.lastIndexOf('.');
      final fileExtension =
          dot >= 0 && dot < name.length - 1 ? name.substring(dot + 1).toLowerCase() : 'jpg';
      final uniqueFileName = '${_uuid.v4()}.$fileExtension';

      // Chemin : userId/dossier/nom ou userId/nom
      final filePath = folder != null
          ? '$userId/$folder/$uniqueFileName'
          : '$userId/$uniqueFileName';

      final bytes = await file.readAsBytes();
      final contentType = file.mimeType ?? _mimeFromExtension(fileExtension);

      await _supabase.storage.from(bucketName).uploadBinary(
            filePath,
            bytes,
            fileOptions: FileOptions(
              cacheControl: '3600',
              upsert: false,
              contentType: contentType,
            ),
          );

      return _supabase.storage.from(bucketName).getPublicUrl(filePath);
    } catch (e) {
      debugPrint('Storage upload error: $e');
      return null;
    }
  }

  static String _mimeFromExtension(String ext) {
    switch (ext) {
      case 'png':
        return 'image/png';
      case 'webp':
        return 'image/webp';
      case 'gif':
        return 'image/gif';
      case 'heic':
        return 'image/heic';
      case 'pdf':
        return 'application/pdf';
      default:
        return 'image/jpeg';
    }
  }

  /// Delete a file from a specified bucket
  static Future<bool> deleteFile({
    required String bucketName,
    required String filePath,
  }) async {
    try {
      await _supabase.storage.from(bucketName).remove([filePath]);
      return true;
    } catch (e) {
      debugPrint('Storage delete error: $e');
      return false;
    }
  }

  /// Get signed URL for private files
  static Future<String?> getSignedUrl({
    required String bucketName,
    required String filePath,
    int expiresIn = 3600,
  }) async {
    try {
      final signedUrl = await _supabase.storage
          .from(bucketName)
          .createSignedUrl(filePath, expiresIn);
      return signedUrl;
    } catch (e) {
      debugPrint('Storage signed URL error: $e');
      return null;
    }
  }
}
