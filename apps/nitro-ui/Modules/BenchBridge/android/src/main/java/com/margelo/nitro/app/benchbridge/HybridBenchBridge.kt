package com.margelo.nitro.app.benchbridge

import android.app.Activity
import android.content.Context
import android.os.Build
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callSync
import java.lang.ref.WeakReference

class HybridBenchBridge : HybridBenchBridgeSpec() {
  companion object : HybridBenchBridgeSpec.Companion {
    private var appContext: Context? = null
    private var activityRef: WeakReference<Activity>? = null
    private var initialUrl: String? = null
    private var listener: Callback<(String) -> Unit>? = null

    fun attach(activity: Activity) {
      appContext = activity.applicationContext
      activityRef = WeakReference(activity)
    }

    fun onUrl(url: String?) {
      if (url.isNullOrEmpty()) return
      initialUrl = url
      listener?.callSync(url)
    }

    override fun getInitialUrl(): String? = initialUrl

    override fun setUrlListener(callback: Callback<(String) -> Unit>) {
      listener = callback
    }

    override fun getDeviceInfo(): DeviceInfo {
      val resources = activityRef?.get()?.resources ?: appContext?.resources
      val screenWidth = if (resources != null) {
        val dm = resources.displayMetrics
        dm.widthPixels / dm.density.toDouble()
      } else {
        0.0
      }
      return DeviceInfo(
        osVersion = Build.VERSION.RELEASE,
        deviceModel = "${Build.MANUFACTURER} ${Build.MODEL}",
        screenWidth = screenWidth,
      )
    }

    override fun gc() {
      Runtime.getRuntime().gc()
    }
  }
}
