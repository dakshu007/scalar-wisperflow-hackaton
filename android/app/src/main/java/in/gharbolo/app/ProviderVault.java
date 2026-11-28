package in.gharbolo.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import org.json.JSONObject;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

final class ProviderVault {
    private static final String ALIAS = "gharbolo.provider.keys.v1";
    private final SharedPreferences prefs;

    ProviderVault(Context context) {
        prefs = context.getSharedPreferences("house-providers", Context.MODE_PRIVATE);
    }

    private synchronized SecretKey key() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        if (store.containsAlias(ALIAS)) return (SecretKey) store.getKey(ALIAS, null);
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return generator.generateKey();
    }

    boolean has(String provider) { return prefs.contains(provider); }

    void remove(String provider) throws Exception {
        if (!prefs.edit().remove(provider).commit()) throw new java.io.IOException("Could not remove key.");
    }

    JSONObject load(String provider) throws Exception {
        String entry = prefs.getString(provider, null);
        if (entry == null) return new JSONObject();
        JSONObject encrypted = new JSONObject(entry);
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, Base64.decode(encrypted.getString("iv"), Base64.NO_WRAP)));
        cipher.updateAAD(provider.getBytes(StandardCharsets.UTF_8));
        return new JSONObject(new String(cipher.doFinal(Base64.decode(encrypted.getString("body"), Base64.NO_WRAP)), StandardCharsets.UTF_8));
    }

    void save(String provider, JSONObject credentials) throws Exception {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, key());
        cipher.updateAAD(provider.getBytes(StandardCharsets.UTF_8));
        JSONObject entry = new JSONObject()
            .put("iv", Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP))
            .put("body", Base64.encodeToString(cipher.doFinal(credentials.toString().getBytes(StandardCharsets.UTF_8)), Base64.NO_WRAP));
        if (!prefs.edit().putString(provider, entry.toString()).commit()) throw new java.io.IOException("Could not save key.");
    }
}
