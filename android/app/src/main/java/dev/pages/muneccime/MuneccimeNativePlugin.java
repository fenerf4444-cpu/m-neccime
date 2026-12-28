package dev.pages.muneccime;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.Environment;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import java.io.IOException;
import java.io.OutputStream;

/** What the web page cannot do inside the app. The web side is src/services/platform.ts. */
@CapacitorPlugin(name = "MuneccimeNative")
public class MuneccimeNativePlugin extends Plugin {

    /** Shows Google's own account window. Google refuses sign-in inside an app's web page. */
    @PluginMethod
    public void signInWithGoogle(PluginCall call) {
        String serverClientId = call.getString("serverClientId");
        if (serverClientId == null || serverClientId.isEmpty()) {
            call.reject("serverClientId is missing");
            return;
        }
        GetCredentialRequest request = new GetCredentialRequest.Builder()
            .addCredentialOption(new GetSignInWithGoogleOption.Builder(serverClientId).build())
            .build();
        CredentialManager.create(getContext()).getCredentialAsync(
            getActivity(),
            request,
            new CancellationSignal(),
            ContextCompat.getMainExecutor(getContext()),
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                @Override
                public void onResult(GetCredentialResponse response) {
                    Credential credential = response.getCredential();
                    if (!GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(credential.getType())) {
                        call.reject("Unexpected credential type");
                        return;
                    }
                    JSObject result = new JSObject();
                    result.put("idToken", GoogleIdTokenCredential.createFrom(credential.getData()).getIdToken());
                    call.resolve(result);
                }

                @Override
                public void onError(@NonNull GetCredentialException e) {
                    // The page already knows this Firebase code from the browser's sign-in window.
                    boolean cancelled = e instanceof GetCredentialCancellationException;
                    call.reject(e.getMessage(), cancelled ? "auth/popup-closed-by-user" : "auth/native-sign-in-failed", e);
                }
            }
        );
    }

    @PluginMethod
    public void signOutOfGoogle(PluginCall call) {
        CredentialManager.create(getContext()).clearCredentialStateAsync(
            new ClearCredentialStateRequest(),
            new CancellationSignal(),
            ContextCompat.getMainExecutor(getContext()),
            new CredentialManagerCallback<Void, ClearCredentialException>() {
                @Override
                public void onResult(Void unused) {
                    call.resolve();
                }

                @Override
                public void onError(@NonNull ClearCredentialException e) {
                    call.reject(e.getMessage(), e);
                }
            }
        );
    }

    /** Puts a picture in the gallery. Before Android 10 this needs a permission, so `saved` is false there. */
    @PluginMethod
    public void saveImage(PluginCall call) {
        String data = call.getString("data");
        String fileName = call.getString("fileName");
        String mimeType = call.getString("mimeType", "image/jpeg");
        if (data == null || fileName == null) {
            call.reject("data and fileName are required");
            return;
        }
        JSObject result = new JSObject();
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            result.put("saved", false);
            call.resolve(result);
            return;
        }

        ContentResolver resolver = getContext().getContentResolver();
        ContentValues values = new ContentValues();
        boolean isVideo = mimeType.startsWith("video/");
        values.put(MediaStore.MediaColumns.DISPLAY_NAME, fileName);
        values.put(MediaStore.MediaColumns.MIME_TYPE, mimeType);
        values.put(MediaStore.MediaColumns.RELATIVE_PATH, (isVideo ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_PICTURES) + "/Müneccime");
        values.put(MediaStore.MediaColumns.IS_PENDING, 1);
        String volume = MediaStore.VOLUME_EXTERNAL_PRIMARY;
        Uri gallery = isVideo ? MediaStore.Video.Media.getContentUri(volume) : MediaStore.Images.Media.getContentUri(volume);
        Uri uri = resolver.insert(gallery, values);
        if (uri == null) {
            call.reject("The gallery did not accept the picture");
            return;
        }
        try (OutputStream out = resolver.openOutputStream(uri)) {
            if (out == null) throw new IOException("The gallery did not open the picture");
            out.write(Base64.decode(data, Base64.DEFAULT));
        } catch (IOException | IllegalArgumentException e) {
            resolver.delete(uri, null, null);
            call.reject("The picture could not be written", e);
            return;
        }
        values.clear();
        values.put(MediaStore.MediaColumns.IS_PENDING, 0);
        resolver.update(uri, values, null, null);
        result.put("saved", true);
        call.resolve(result);
    }

    /** Opens Android's print window, which can also save a PDF. Resolves when the window has closed. */
    @PluginMethod
    public void print(PluginCall call) {
        String title = call.getString("title", "Müneccime");
        getActivity().runOnUiThread(() -> {
            PrintManager manager = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
            if (manager == null) {
                call.reject("Printing is not available");
                return;
            }
            PrintDocumentAdapter page = getBridge().getWebView().createPrintDocumentAdapter(title);
            manager.print(title, new ReportingPrintAdapter(page, call::resolve), new PrintAttributes.Builder().build());
        });
    }

    /** Hands everything to the web page's own printer and tells when it has finished. */
    private static class ReportingPrintAdapter extends PrintDocumentAdapter {

        private final PrintDocumentAdapter page;
        private final Runnable onFinished;

        ReportingPrintAdapter(PrintDocumentAdapter page, Runnable onFinished) {
            this.page = page;
            this.onFinished = onFinished;
        }

        @Override
        public void onStart() {
            page.onStart();
        }

        @Override
        public void onLayout(
            PrintAttributes oldAttributes,
            PrintAttributes newAttributes,
            CancellationSignal signal,
            LayoutResultCallback callback,
            Bundle extras
        ) {
            page.onLayout(oldAttributes, newAttributes, signal, callback, extras);
        }

        @Override
        public void onWrite(PageRange[] pages, ParcelFileDescriptor destination, CancellationSignal signal, WriteResultCallback callback) {
            page.onWrite(pages, destination, signal, callback);
        }

        @Override
        public void onFinish() {
            page.onFinish();
            onFinished.run();
        }
    }
}
