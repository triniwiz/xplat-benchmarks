package org.xplatbench.nitroui

import android.content.Intent
import android.os.Bundle
import com.margelo.nitro.app.benchbridge.HybridBenchBridge
import com.margelo.nitroui.runtime.NitroActivity

class MainActivity : NitroActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    HybridBenchBridge.attach(this)
    HybridBenchBridge.onUrl(intent?.dataString)
    super.onCreate(savedInstanceState)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    HybridBenchBridge.onUrl(intent.dataString)
  }
}
