# Capacitor & AndroidX R8 / ProGuard optimization keep rules for Google Play AAB release
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod <methods>;
}
-keep class com.getcapacitor.** { *; }
-keepclassmembers class * extends com.getcapacitor.Plugin { *; }
-keep class com.worklife.app.** { *; }
-dontwarn com.getcapacitor.**
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
