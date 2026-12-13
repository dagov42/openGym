package ch.duartesantos.opengym;

import android.app.DownloadManager;
import android.content.Context;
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
    private volatile long activeId = -1;

    @PluginMethod
    public void download(PluginCall call) {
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
        if (activeId >= 0) {
            call.reject("an update download is already running");
            return;
        }

        DownloadManager dm = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
        if (dm == null) {
            call.reject("the Android download service is not available");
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
        activeId = id;
        new Thread(() -> watch(call, dm, id, file, fileName, expected), "opengym-update-download").start();
    }

    /** Delete every update APK this app may have left in cache or external files. */
    @PluginMethod
    public void discard(PluginCall call) {
        deleteMatching(updateDir());
        deleteMatching(getContext().getCacheDir());
        call.resolve();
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
        try {
            // DownloadManager may report -1/0 for the total after it already knew it, and a resumed
            // transfer may briefly report fewer bytes. Keep a known total and a high-water mark so
            // the page never sees the percentage go backwards or switch back to a bare MB line.
            long lastBytes = 0;
            long lastTotal = 0;
            while (true) {
                DownloadManager.Query query = new DownloadManager.Query().setFilterById(id);
                try (Cursor c = dm.query(query)) {
                    if (c == null || !c.moveToFirst()) {
                        fail(call, "the Android download service lost the update request");
                        return;
                    }
                    int status = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                    long bytes = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
                    long total = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                    if (total > 0) lastTotal = total;
                    long done = Math.max(lastBytes, Math.max(0, bytes));
                    if (lastTotal > 0) done = Math.min(done, lastTotal);
                    lastBytes = done;
                    if (status == DownloadManager.STATUS_SUCCESSFUL) {
                        activeId = -1;
                        String got = sha256(file);
                        if (!expected.equalsIgnoreCase(got)) {
                            file.delete();
                            fail(call, "SHA-256 mismatch: the download may be corrupted or tampered with");
                            return;
                        }
                        JSObject out = fileResult(file, fileName);
                        out.put("bytes", done);
                        getActivity().runOnUiThread(() -> call.resolve(out));
                        return;
                    }
                    if (status == DownloadManager.STATUS_FAILED) {
                        activeId = -1;
                        int reason = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON));
                        file.delete();
                        fail(call, "the Android download service failed (" + reason + ")");
                        return;
                    }
                    JSObject p = new JSObject();
                    p.put("bytes", done);
                    p.put("contentLength", lastTotal);
                    getActivity().runOnUiThread(() -> notifyListeners("progress", p));
                }
                Thread.sleep(500);
            }
        } catch (Exception e) {
            activeId = -1;
            file.delete();
            fail(call, "could not finish the update download: " + e.getMessage());
        }
    }

    private void fail(PluginCall call, String message) {
        getActivity().runOnUiThread(() -> call.reject(message));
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
