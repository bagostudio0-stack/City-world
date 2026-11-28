package com.example

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color as AndroidColor
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.example.ui.theme.MyApplicationTheme
import java.io.IOException

class MainActivity : ComponentActivity() {

  private var isFullscreen by mutableStateOf(false)

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

    setContent {
      MyApplicationTheme(darkTheme = true, dynamicColor = false) {
        MyanmarDriveScreen(
          isFullscreen = isFullscreen,
          onToggleFullscreen = { enable ->
            isFullscreen = enable
            applySystemBars(enable)
          },
          onExitApp = { finish() }
        )
      }
    }
  }

  private fun applySystemBars(fullscreen: Boolean) {
    val controller = WindowCompat.getInsetsController(window, window.decorView)
    controller.systemBarsBehavior =
      WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
    if (fullscreen) {
      controller.hide(WindowInsetsCompat.Type.systemBars())
    } else {
      controller.show(WindowInsetsCompat.Type.systemBars())
    }
  }
}

private class GameAssetWebViewClient(private val context: Context) : WebViewClient() {
  override fun shouldInterceptRequest(
    view: WebView?,
    request: WebResourceRequest?
  ): WebResourceResponse? {
    val uri = request?.url ?: return null
    if (uri.host != "appassets.local") return null

    val rawPath = (uri.path ?: "/index.html").removePrefix("/").ifEmpty { "index.html" }
    return try {
      val inputStream = context.assets.open(rawPath)
      val mimeType =
        when {
          rawPath.endsWith(".html") -> "text/html"
          rawPath.endsWith(".js") -> "application/javascript"
          rawPath.endsWith(".css") -> "text/css"
          rawPath.endsWith(".svg") -> "image/svg+xml"
          rawPath.endsWith(".png") -> "image/png"
          else -> "application/octet-stream"
        }
      WebResourceResponse(mimeType, "UTF-8", inputStream)
    } catch (_: IOException) {
      null
    }
  }
}

private class AndroidGameBridge(private val onFullscreen: (Boolean) -> Unit) {
  @JavascriptInterface
  fun toggleFullscreen(enable: Boolean) {
    onFullscreen(enable)
  }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun MyanmarDriveScreen(
  isFullscreen: Boolean,
  onToggleFullscreen: (Boolean) -> Unit,
  onExitApp: () -> Unit
) {
  var showExitDialog by remember { mutableStateOf(false) }

  BackHandler {
    showExitDialog = true
  }

  val containerModifier =
    if (isFullscreen) {
      Modifier.fillMaxSize().background(Color(0xFF0D121C))
    } else {
      Modifier.fillMaxSize()
        .background(Color(0xFF0D121C))
        .windowInsetsPadding(WindowInsets.safeDrawing)
    }

  Box(modifier = containerModifier) {
    AndroidView(
      modifier = Modifier.fillMaxSize().testTag("game_webview"),
      factory = { context ->
        WebView(context).apply {
          setBackgroundColor(AndroidColor.parseColor("#0D121C"))
          setLayerType(View.LAYER_TYPE_HARDWARE, null)
          isFocusable = true
          isFocusableInTouchMode = true

          settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            useWideViewPort = true
            loadWithOverviewMode = true
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            cacheMode = WebSettings.LOAD_DEFAULT
          }

          webViewClient = GameAssetWebViewClient(context)
          addJavascriptInterface(
            AndroidGameBridge { enable ->
              post { onToggleFullscreen(enable) }
            },
            "AndroidBridge"
          )
          loadUrl("https://appassets.local/index.html")
        }
      }
    )
  }

  if (showExitDialog) {
    AlertDialog(
      onDismissRequest = { showExitDialog = false },
      containerColor = Color(0xFF151C28),
      titleContentColor = Color(0xFFF5C249),
      textContentColor = Color(0xFFF4F7FB),
      title = { Text("Leave Myanmar Drive?") },
      text = { Text("Your Kyat balance and selected vehicle are saved automatically.") },
      confirmButton = {
        Button(
          onClick = onExitApp,
          colors = ButtonDefaults.buttonColors(
            containerColor = Color(0xFFF5C249),
            contentColor = Color(0xFF0D121C)
          ),
          modifier = Modifier.testTag("confirm_exit_button")
        ) {
          Text("Exit")
        }
      },
      dismissButton = {
        TextButton(
          onClick = { showExitDialog = false },
          modifier = Modifier.testTag("cancel_exit_button")
        ) {
          Text("Keep Driving", color = Color(0xFF44D9E8))
        }
      }
    )
  }
}
