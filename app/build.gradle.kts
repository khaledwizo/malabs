plugins {
    id("com.android.application")
}

val buildNum = (project.findProperty("vCode") as String?)?.toIntOrNull() ?: 0

android {
    namespace = "com.rafidain.front"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.rafidain.front"
        minSdk = 24
        targetSdk = 34
        versionCode = 100 + buildNum
        versionName = "1.0." + buildNum
        // الإعلانات الحقيقية فقط عند البناء بـ -PadsReal=true (نسخة النشر)؛ غير ذلك وحدات Google الاختبارية
        buildConfigField("boolean", "ADS_REAL", if (project.findProperty("adsReal") == "true") "true" else "false")
        manifestPlaceholders["admobAppId"] = if (project.findProperty("adsReal") == "true") "ca-app-pub-5772143835741279~4846662132" else "ca-app-pub-3940256099942544~3347511713"
    }
    // مفتاح توقيع ثابت (من ذاكرة GitHub المؤقتة) كي تُثبَّت كل نسخة جديدة فوق القديمة دون حذف
    signingConfigs {
        create("stable") {
            storeFile = file(System.getProperty("user.home") + "/.android/debug.keystore")
            storePassword = "android"
            keyAlias = "androiddebugkey"
            keyPassword = "android"
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("stable")
        }
    }
    buildFeatures { buildConfig = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    androidResources { noCompress += listOf("html", "woff2", "glb", "ktx2", "ogg", "wasm") }
}

dependencies {
    implementation("com.google.android.gms:play-services-ads:23.3.0")
    implementation("com.google.android.ump:user-messaging-platform:3.0.0")
}
