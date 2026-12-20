package ch.duartesantos.opengym;

import android.app.DownloadManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.os.Environment;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.security.MessageDigest;
import java.util.Iterator;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Downloads the update APK through Android's DownloadManager.
 *
 * The web Filesystem plugin downloads on a thread owned by the app process. When openGym is
 * backgrounded, Android may freeze that process, the thread stops with the file half written and
 * a retry can overwrite it. DownloadManager is a system service: it keeps running with the phone
 * in the pocket, shows its own progress notification, and survives the app being killed.
 *
 * The destination is one file per release hash, so a retried download can never interleave with
 * an earlier one. The native side verifies SHA-256 after success; InstallPlugin verifies it again
 * immediately before opening the package installer.
 */
@CapacitorPlugin(name = "UpdateDownload")
public class UpdateDownloadPlugin extends Plugin {

    private static final String PREFIX = "opengym-update";
    private static final String STATE = "opengym_update_download";
    private static final String KEY_ID = "id";
    private static final String KEY_FILE = "fileName";
    private static final String KEY_SHA = "sha256";
    // A new observer replaces the old one (a page reload or a re-created Activity). The old
    // thread stops quietly instead of resolving a dead PluginCall or sending stale progress.
    private static final AtomicLong WATCH_GENERATION = new AtomicLong();

    @PluginMethod
    public synchronized void download(PluginCall call) {
        String url = call.getString("url");
        String fileName = call.getString("fileName");
        String expected = call.getString("sha256");
        if (!UpdateFile.nameOk(fileName)) {
            call.reject("not an update file name");
            return;
        }
        if (!UpdateFile.hashOk(expected)) {
            call.reject("sha256 is required");
            return;
        }
        Uri uri;
        try {
            uri = Uri.parse(url);
            String scheme = uri.getScheme();
            if (!"https".equalsIgnoreCase(scheme) && !"http".equalsIgnoreCase(scheme)) {
                call.reject("not an http(s) update url");
                return;
            }
        } catch (Exception e) {
            call.reject("bad update url");
            return;
        }
        File dir = updateDir();
        if (dir == null) {
            call.reject("update storage is not available");
            return;
        }
        File file = new File(dir, fileName);

        DownloadManager dm = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
        if (dm == null) {
            call.reject("the Android download service is not available");
            return;
        }

        // DownloadManager belongs to Android, not to this process. Remember its id: after the
        // WebView or the whole app is re-created the system transfer may still be running, and
        // the same download() call must attach another observer rather than enqueue a second APK
        // or delete a file Android is still writing into.
        SharedPreferences saved = state();
        long oldId = saved.getLong(KEY_ID, -1L);
        String oldFile = saved.getString(KEY_FILE, null);
        String oldSha = saved.getString(KEY_SHA, null);
        if (oldId >= 0) {
            if (oldFile != null && oldSha != null) {
                int oldStatus = statusOf(dm, oldId);
                if (isActive(oldStatus)) {
                    if (!oldFile.equals(fileName) || !oldSha.equalsIgnoreCase(expected)) {
                        call.reject("another update download is already running");
                        return;
                    }
                    watch(call, dm, oldId, file, fileName, expected);
                    return;
                }
                if (oldStatus == DownloadManager.STATUS_SUCCESSFUL && oldFile.equals(fileName)
                        && oldSha.equalsIgnoreCase(expected) && file.exists()) {
                    try {
                        if (expected.equalsIgnoreCase(sha256(file))) {
                            forget(oldId);
                            call.resolve(fileResult(file, fileName));
                            return;
                        }
                    } catch (Exception ignored) {
                        // The observer below will try the same file again and report a real error.
                    }
                }
            }
            forget(oldId);
        }

        try {
            if (file.exists()) {
                if (expected.equalsIgnoreCase(sha256(file))) {
                    call.resolve(fileResult(file, fileName));
                    return;
                }
                if (!file.delete()) {
                    call.reject("could not remove the old update file");
                    return;
                }
            }
        } catch (Exception e) {
            call.reject("could not check the old update file: " + e.getMessage());
            return;
        }
        DownloadManager.Request request = new DownloadManager.Request(uri)
                .setTitle("openGym update")
                .setDescription("Downloading the new openGym APK")
                .setMimeType("application/vnd.android.package-archive")
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .setDestinationInExternalFilesDir(getContext(), Environment.DIRECTORY_DOWNLOADS, fileName)
                .setAllowedOverMetered(true)
                .setAllowedOverRoaming(true);
        JSObject headers = call.getObject("headers");
        if (headers != null) {
            Iterator<String> keys = headers.keys();
            while (keys.hasNext()) {
                String key = keys.next();
                String value = headers.getString(key);
                if (key != null && value != null) request.addRequestHeader(key, value);
            }
        }

        final long id;
        try {
            id = dm.enqueue(request);
        } catch (Exception e) {
            call.reject("could not start the update download: " + e.getMessage());
            return;
        }
        remember(id, fileName, expected);
        watch(call, dm, id, file, fileName, expected);
    }

    /** Delete every update APK this app may have left in cache or external files. */
    @PluginMethod
    public void discard(PluginCall call) {
        long savedId = state().getLong(KEY_ID, -1L);
        DownloadManager dm = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
        if (savedId >= 0 && dm != null && isActive(statusOf(dm, savedId))) {
            // The system may still be writing this file. Asking to forget the update must not
            // delete it underneath DownloadManager; the owner of the active transfer settles it.
            call.resolve();
            return;
        }
        forget(savedId);
        deleteMatching(updateDir());
        deleteMatching(getContext().getCacheDir());
        call.resolve();
    }

    private SharedPreferences state() {
        return getContext().getSharedPreferences(STATE, Context.MODE_PRIVATE);
    }

    private void remember(long id, String fileName, String expected) {
        // commit(), not apply(): the id has to outlive the process that just enqueued the download.
        state().edit().putLong(KEY_ID, id).putString(KEY_FILE, fileName)
                .putString(KEY_SHA, expected).commit();
    }

    private void forget(long id) {
        if (id >= 0 && state().getLong(KEY_ID, -1L) == id) {
            state().edit().remove(KEY_ID).remove(KEY_FILE).remove(KEY_SHA).apply();
        }
    }

    private static boolean isActive(int status) {
        return status == DownloadManager.STATUS_PENDING || status == DownloadManager.STATUS_RUNNING
                || status == DownloadManager.STATUS_PAUSED;
    }

    private static int statusOf(DownloadManager dm, long id) {
        try (Cursor c = dm.query(new DownloadManager.Query().setFilterById(id))) {
            if (c == null || !c.moveToFirst()) return -1;
            return c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
        }
    }

    private File updateDir() {
        File dir = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
        if (dir == null) return null;
        if (!dir.exists() && !dir.mkdirs()) return null;
        return dir;
    }

    private static void deleteMatching(File dir) {
        if (dir == null) return;
        File[] files = dir.listFiles();
        if (files == null) return;
        for (File f : files) {
            String name = f.getName();
            if (name.startsWith(PREFIX) && name.endsWith(".apk")) f.delete();
        }
    }

    private void watch(PluginCall call, DownloadManager dm, long id, File file, String fileName, String expected) {
        final long generation = WATCH_GENERATION.incrementAndGet();
        new Thread(() -> follow(call, dm, id, file, fileName, expected, generation),
                "opengym-update-download").start();
    }

    private void follow(PluginCall call, DownloadManager dm, long id, File file, String fileName,
                        String expected, long generation) {
        try {
            // DownloadManager may report -1/0 for the total after it already knew it, and a resumed
            // transfer may briefly report fewer bytes. Keep a known total and a high-water mark so
            // the page never sees the percentage go backwards or switch back to a bare MB line.
            long lastBytes = 0;
            long lastTotal = 0;
            while (WATCH_GENERATION.get() == generation) {
                DownloadManager.Query query = new DownloadManager.Query().setFilterById(id);
                try (Cursor c = dm.query(query)) {
                    if (c == null || !c.moveToFirst()) {
                        if (WATCH_GENERATION.get() != generation) return;
                        forget(id);
                        fail(call, generation, "the Android download service lost the update request");
                        return;
                    }
                    int status = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                    if (WATCH_GENERATION.get() != generation) return;
                    long bytes = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
                    long total = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                    if (total > 0) lastTotal = total;
                    long done = Math.max(lastBytes, Math.max(0, bytes));
                    if (lastTotal > 0) done = Math.min(done, lastTotal);
                    lastBytes = done;
                    if (status == DownloadManager.STATUS_SUCCESSFUL) {
                        String got = sha256(file);
                        if (WATCH_GENERATION.get() != generation) return;
                        if (!expected.equalsIgnoreCase(got)) {
                            forget(id);
                            file.delete();
                            fail(call, generation, "SHA-256 mismatch: the download may be corrupted or tampered with");
                            return;
                        }
                        forget(id);
                        JSObject out = fileResult(file, fileName);
                        out.put("bytes", done);
                        resolve(call, generation, out);
                        return;
                    }
                    if (status == DownloadManager.STATUS_FAILED) {
                        if (WATCH_GENERATION.get() != generation) return;
                        forget(id);
                        int reason = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON));
                        file.delete();
                        fail(call, generation, "the Android download service failed (" + reason + ")");
                        return;
                    }
                    JSObject p = new JSObject();
                    p.put("bytes", done);
                    p.put("contentLength", lastTotal);
                    progress(generation, p);
                }
                Thread.sleep(500);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (Exception e) {
            // Do not delete the partial file or forget the DownloadManager id here. The observer
            // can fail because its old Activity is gone, while the system transfer is still fine.
            // The next download() call for this APK attaches a fresh observer to the same id.
            fail(call, generation, "could not finish the update download: " + e.getMessage());
        }
    }

    private void progress(long generation, JSObject payload) {
        if (WATCH_GENERATION.get() != generation) return;
        deliver(() -> {
            if (WATCH_GENERATION.get() != generation) return;
            try {
                notifyListeners("progress", payload);
            } catch (Exception ignored) {
                // The WebView can be gone while Android's download keeps running.
            }
        });
    }

    private void resolve(PluginCall call, long generation, JSObject result) {
        if (WATCH_GENERATION.get() != generation) return;
        deliver(() -> call.resolve(result));
    }

    private void fail(PluginCall call, long generation, String message) {
        if (WATCH_GENERATION.get() != generation) return;
        deliver(() -> call.reject(message));
    }

    private void deliver(Runnable action) {
        try {
            if (getActivity() != null) getActivity().runOnUiThread(action);
            else action.run();
        } catch (Exception ignored) {
            // The bridge may already be detached. The saved DownloadManager id is what lets a
            // re-created app attach to the transfer again.
        }
    }

    private static JSObject fileResult(File file, String fileName) {
        JSObject out = new JSObject();
        out.put("path", file.getAbsolutePath());
        out.put("fileName", fileName);
        return out;
    }

    private static String sha256(File file) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        byte[] buf = new byte[1 << 16];
        try (InputStream in = new FileInputStream(file)) {
            for (int n; (n = in.read(buf)) > 0; ) md.update(buf, 0, n);
        }
        StringBuilder hex = new StringBuilder();
        for (byte b : md.digest()) hex.append(String.format("%02x", b));
        return hex.toString();
    }
}
