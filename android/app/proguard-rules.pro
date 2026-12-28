# The credential library finds Google Play services' part of itself by name.
-if class androidx.credentials.CredentialManager
-keep class androidx.credentials.playservices.** { *; }
# Readable line numbers in the crash reports of Play Console.
-keepattributes SourceFile,LineNumberTable
