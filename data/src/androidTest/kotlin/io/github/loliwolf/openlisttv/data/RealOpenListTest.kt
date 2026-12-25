package io.github.loliwolf.openlisttv.data

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import io.github.loliwolf.openlisttv.core.*
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File

@RunWith(AndroidJUnit4::class)
class RealOpenListTest {
    private fun fixtureUrl(): String {
        val url = InstrumentationRegistry.getArguments().getString("realOpenListUrl")
        assumeTrue("Optional isolated integration fixture", url == "http://10.0.2.2:18766/")
        return url!!
    }

    @Test fun loginRestrictedRootPasswordAndSignedProxy() = runBlocking {
        val url = fixtureUrl()
        val api = OpenListApi()
        val session = api.login(Site("real-fixture", "local fixture", url, "tv-fixture", true), "demo-fixture-only")
        assertEquals("/Test", session.basePath)
        val files = api.list(session, "/", "", 1, 100)
        assertTrue(files.entries.any { it.name == "2.png" })
        assertFalse(files.entries.any { it.path.startsWith("/Test/") })
        try { api.list(session, "/Locked", "", 1, 100); fail("Password directory must be protected") }
        catch (e: ClientFailure) { assertEquals(FailureKind.ACCESS, e.kind) }
        val secret = api.list(session, "/Locked", "1234", 1, 100).entries.single()
        val media = api.resolve(session, secret, "1234")
        assertTrue(media.url.contains("sign="))
        HttpClients.media(true).newCall(okhttp3.Request.Builder().url(media.url).build()).execute().use {
            assertTrue(it.isSuccessful)
            assertTrue(it.body.bytes().isNotEmpty())
        }
        api.logout(session)
        try { api.validate(session); fail("Revoked token must not be accepted") } catch (e: ClientFailure) { assertEquals(FailureKind.AUTH, e.kind) }
    }

    /** Paging, wrong-password mapping and conditional resume against the real server's Range handling. */
    @Test fun pagingWrongPasswordAndRangeResume() = runBlocking {
        val site = Site("real-fixture", "local fixture", fixtureUrl(), "tv-fixture", true)
        val api = OpenListApi()
        try { api.login(site, "not-the-fixture-password"); fail("Wrong password must be rejected") }
        catch (e: ClientFailure) { assertEquals(FailureKind.AUTH, e.kind) }
        val session = api.login(site, "demo-fixture-only")
        val all = api.list(session, "/", "", 1, 100)
        val first = api.list(session, "/", "", 1, 2)
        val second = api.list(session, "/", "", 2, 2)
        assertTrue(all.total >= 4)
        assertEquals(all.total, first.total)
        assertEquals(all.total, second.total)
        assertEquals(all.entries.take(4).map { it.path }, (first.entries + second.entries).map { it.path })
        assertEquals(listOf(2, 3), second.entries.map { it.ordinal })

        val tone = all.entries.single { it.name == "Tone.wav" }
        val source = api.resolve(session, tone, "")
        val codes = mutableListOf<Int>()
        val http = HttpClients.media(true).newBuilder().addNetworkInterceptor { chain -> chain.proceed(chain.request()).also { codes += it.code } }.build()
        val directory = InstrumentationRegistry.getInstrumentation().targetContext.cacheDir.resolve("real-openlist-resume").apply { deleteRecursively(); mkdirs() }
        try {
            val full = File(directory, "full")
            var resume = FileDownloader.Resume()
            val total = FileDownloader(http).download(source.url, full, metadata = { size, etag, key -> resume = FileDownloader.Resume(etag, size, key) })
            assertEquals(tone.size, total)
            assertTrue("Real server must send a strong validator for safe resume", resume.etag.startsWith("\""))
            val partial = File(directory, "partial").apply { writeBytes(full.readBytes().copyOf((total / 2).toInt())) }
            codes.clear()
            // Resolve afresh, as DownloadController does; the signed URL identity must stay stable.
            val again = api.resolve(session, tone, "")
            assertEquals(total, FileDownloader(http).download(again.url, partial, resume))
            assertEquals(listOf(206), codes)
            assertArrayEquals(full.readBytes(), partial.readBytes())
        } finally { directory.deleteRecursively(); api.logout(session) }
    }
}
