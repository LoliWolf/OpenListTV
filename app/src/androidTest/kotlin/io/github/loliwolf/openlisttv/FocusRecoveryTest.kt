package io.github.loliwolf.openlisttv

import android.content.Intent
import android.os.SystemClock
import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import androidx.media3.common.util.UnstableApi
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith

/** Touch (or an air mouse) followed by the remote must never strand focus on a full-screen container. */
@UnstableApi
@RunWith(AndroidJUnit4::class)
class FocusRecoveryTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private fun main(block: () -> Unit) = instrumentation.runOnMainSync(block)
    private fun views(v: View): List<View> = listOf(v) + if (v is ViewGroup) (0 until v.childCount).flatMap { views(v.getChildAt(it)) } else emptyList()
    // Real input injection: synthetic touch-mode toggles do not reproduce how a tap followed by a
    // D-pad press leaves touch mode on Android 14.
    private fun shell(command: String) { instrumentation.uiAutomation.executeShellCommand(command).use { android.os.ParcelFileDescriptor.AutoCloseInputStream(it).readBytes() } }
    private fun clickable(v: View): Boolean = v.isClickable || (v.parent as? View)?.let(::clickable) == true

    @Test fun remoteKeyAfterTouchModeLeavesTheRootForARealControl() {
        val activity = instrumentation.startActivitySync(Intent(instrumentation.targetContext, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)) as MainActivity
        try {
            lateinit var root: ViewGroup
            main { root = activity.findViewById<ViewGroup>(android.R.id.content).getChildAt(0) as ViewGroup }
            val end = SystemClock.elapsedRealtime() + 10_000
            var ready = false
            while (!ready && SystemClock.elapsedRealtime() < end) {
                main { ready = views(root).any { it !== root && it.isShown && it.isFocusable } }
                if (!ready) SystemClock.sleep(50)
            }
            assertTrue("No focusable screen content", ready)
            // Tap inert text: touch mode parks focus on the root because remote-only controls cannot hold it.
            var point = IntArray(2)
            main {
                val label = views(root).first { it is TextView && it.isShown && it.text.isNotBlank() && !clickable(it) }
                label.getLocationOnScreen(point); point = intArrayOf(point[0] + label.width / 2, point[1] + label.height / 2)
            }
            shell("input tap ${point[0]} ${point[1]}")
            instrumentation.waitForIdleSync()
            main { assertTrue(root.isInTouchMode) }
            shell("input dpad keyevent 20")
            instrumentation.waitForIdleSync()
            main {
                val focused = activity.currentFocus
                assertNotNull(focused); assertNotSame(root, focused)
                assertTrue(focused!!.isShown && focused.isFocusable)
            }
        } finally { main { activity.finish() } }
    }
}
