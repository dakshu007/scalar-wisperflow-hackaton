package in.gharbolo.app;

import com.getcapacitor.JSObject;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.io.IOException;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.HttpsURLConnection;

final class ProviderClient {
    static final String DEFAULT_MODEL = "claude-sonnet-4-6";

    static final class ProviderError extends IOException {
        ProviderError(String message) { super(message); }
    }

    private static JSONObject fetch(String url, String keyHeader, String key, JSONObject body) throws Exception {
        HttpsURLConnection conn = (HttpsURLConnection) new URL(url).openConnection();
        try {
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(12000);
            conn.setReadTimeout(45000);
            conn.setUseCaches(false);
            conn.setRequestProperty(keyHeader, key);
            if (body != null) {
                conn.setRequestMethod("POST");
                conn.setRequestProperty("anthropic-version", "2023-06-01");
                conn.setRequestProperty("Content-Type", "application/json");
                conn.setDoOutput(true);
                try (OutputStream out = conn.getOutputStream()) {
                    out.write(body.toString().getBytes(StandardCharsets.UTF_8));
                }
            }
            int code = conn.getResponseCode();
            if (code < 200 || code >= 300) {
                String hint;
                switch (code) {
                    case 401: case 403: hint = "Check the key and its permissions."; break;
                    case 404: hint = "Check your model or agent ID."; break;
                    case 402: case 400: hint = "Check your balance, model or agent settings."; break;
                    case 429: hint = "Check your quota or try again shortly."; break;
                    default: hint = "Try again in a moment.";
                }
                throw new ProviderError("Provider returned HTTP " + code + ". " + hint);
            }
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                StringBuilder result = new StringBuilder();
                String line;
                while ((line = reader.readLine()) != null) result.append(line);
                return new JSONObject(result.toString());
            }
        } finally {
            conn.disconnect();
        }
    }

    static JSObject voice(JSONObject credentials) throws Exception {
        String url = "https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id="
                + URLEncoder.encode(credentials.getString("detail"), "UTF-8");
        String signed = fetch(url, "xi-api-key", credentials.getString("key"), null).getString("signed_url");
        if (!signed.startsWith("wss://")) throw new ProviderError("ElevenLabs returned an invalid voice session.");
        return new JSObject().put("signedUrl", signed);
    }

    static JSObject chat(JSONObject credentials, JSONArray messages, String mode) throws Exception {
        String system = "You are GharBolo, a household assistant. Reply naturally in the user's language. Do not claim to have sent messages, made payments or changed records.";
        if ("studio".equals(mode)) system = "Produce the requested household draft in the requested language. Return the draft only.";
        if ("household".equals(mode)) system = "Prepare instructions for household review. Follow the requested JSON structure. Never guess missing money amounts.";
        boolean test = "test".equals(mode);
        JSONObject body = new JSONObject().put("model", credentials.getString("detail")).put("system", system)
            .put("max_tokens", test ? 32 : "household".equals(mode) ? 4096 : 1024).put("messages", messages);
        JSONArray parts = fetch("https://api.anthropic.com/v1/messages", "x-api-key", credentials.getString("key"), body).getJSONArray("content");
        StringBuilder reply = new StringBuilder();
        for (int i = 0; i < parts.length(); i++) {
            JSONObject part = parts.getJSONObject(i);
            if ("text".equals(part.optString("type"))) reply.append(part.getString("text")).append('\n');
        }
        if (reply.toString().trim().isEmpty()) throw new ProviderError("Claude returned an empty response.");
        return new JSObject().put("text", reply.toString().trim());
    }

    static void test(String provider, JSONObject credentials) throws Exception {
        if ("voice".equals(provider)) voice(credentials);
        else chat(credentials, new JSONArray().put(new JSONObject().put("role", "user").put("content", "Reply OK.")), "test");
    }
}
