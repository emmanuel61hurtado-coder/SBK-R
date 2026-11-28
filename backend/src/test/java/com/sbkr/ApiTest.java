package com.sbkr;

import static org.assertj.core.api.Assertions.assertThat;

import com.sbkr.identity.internal.Mailer;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Pruebas de la API contra un PostgreSQL real (variables SBKR_DB_URL, SBKR_DB_USER y SBKR_DB_PASSWORD).
 * La base debe ser de pruebas: se escriben datos en ella.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "sbkr.rate-limit.per-minute-per-ip=100000")
@ActiveProfiles("dev")
@Import(ApiTest.Mails.class)
class ApiTest {

    record Mail(String to, String body) {}

    static final List<Mail> INBOX = new CopyOnWriteArrayList<>();
    static final String PASSWORD = "contraseña-de-prueba-1";

    @TestConfiguration
    static class Mails {

        @Bean
        @Primary
        Mailer testMailer() {
            return (to, subject, body) -> INBOX.add(new Mail(to, body));
        }
    }

    record Reply(int status, JsonNode body) {}

    record Session(String email, String access, String refresh) {}

    @LocalServerPort
    int port;

    @Autowired
    JsonMapper json;

    @Autowired
    JdbcClient db;

    private final HttpClient http = HttpClient.newHttpClient();

    private Reply call(String method, String path, String token, Object body) throws IOException, InterruptedException {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path));
        request.method(method, body == null ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)));
        request.header("Content-Type", "application/json");
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        HttpResponse<String> response = http.send(request.build(), HttpResponse.BodyHandlers.ofString());
        return new Reply(response.statusCode(),
                response.body().isEmpty() ? json.createObjectNode() : json.readTree(response.body()));
    }

    private static String email() {
        return "prueba-" + UUID.randomUUID() + "@example.test";
    }

    private static String lastCode(String to) {
        String body = INBOX.stream().filter(m -> m.to().equals(to)).reduce((a, b) -> b).orElseThrow().body();
        return body.substring(body.lastIndexOf(' ') + 1);
    }

    private void register(String email) throws Exception {
        assertThat(call("POST", "/api/v1/auth/register", null,
                Map.of("email", email, "password", PASSWORD, "displayName", "Prueba", "policyVersion", "1")).status())
                .isEqualTo(202);
    }

    private Session login(String email, String password) throws Exception {
        Reply reply = call("POST", "/api/v1/auth/login", null, Map.of("email", email, "password", password));
        assertThat(reply.status()).isEqualTo(200);
        return new Session(email, reply.body().path("accessToken").asString(), reply.body().path("refreshToken").asString());
    }

    private Session verifiedUser() throws Exception {
        String email = email();
        register(email);
        assertThat(call("POST", "/api/v1/auth/verify-email", null, Map.of("token", lastCode(email))).status())
                .isEqualTo(204);
        return login(email, PASSWORD);
    }

    private static Map<String, Object> change(String type, String id, long base, boolean deleted, Object data) {
        return deleted ? Map.of("type", type, "id", id, "baseVersion", base, "deleted", true)
                : Map.of("type", type, "id", id, "baseVersion", base, "deleted", false, "data", data);
    }

    private Reply push(Session session, Map<String, Object> change) throws Exception {
        return call("POST", "/api/v1/sync/changes", session.access(), Map.of("changes", List.of(change)));
    }

    @Test
    void registroVerificacionYPerfil() throws Exception {
        String email = email();
        register(email);
        Session session = login(email.toUpperCase(), PASSWORD);
        assertThat(call("GET", "/api/v1/me", session.access(), null).body().path("emailVerified").asBoolean()).isFalse();
        Reply blocked = call("GET", "/api/v1/sync/changes", session.access(), null);
        assertThat(blocked.status()).isEqualTo(403);
        assertThat(blocked.body().path("code").asString()).isEqualTo("email_not_verified");

        String code = lastCode(email);
        assertThat(call("POST", "/api/v1/auth/verify-email", null, Map.of("token", code)).status()).isEqualTo(204);
        assertThat(call("POST", "/api/v1/auth/verify-email", null, Map.of("token", code)).status()).isEqualTo(400);
        assertThat(call("GET", "/api/v1/sync/changes", session.access(), null).status()).isEqualTo(200);

        Reply updated = call("PATCH", "/api/v1/me", session.access(), Map.of("units", "IMPERIAL"));
        assertThat(updated.body().path("units").asString()).isEqualTo("IMPERIAL");
        assertThat(updated.body().path("displayName").asString()).isEqualTo("Prueba");
    }

    @Test
    void elRegistroNoRevelaSiElCorreoExisteYGuardaArgon2() throws Exception {
        String email = email();
        register(email);
        register(email);
        assertThat(db.sql("select count(*) from app_user where email = :e").param("e", email).query(Long.class).single())
                .isEqualTo(1);
        assertThat(db.sql("select password_hash from app_user where email = :e").param("e", email).query(String.class)
                .single()).startsWith("$argon2id$").doesNotContain(PASSWORD);
    }

    @Test
    void validaLaEntrada() throws Exception {
        Reply reply = call("POST", "/api/v1/auth/register", null,
                Map.of("email", "no-es-correo", "password", "corta", "displayName", "", "policyVersion", "1"));
        assertThat(reply.status()).isEqualTo(400);
    }

    @Test
    void credencialesErroneasYLimiteDeIntentos() throws Exception {
        String email = email();
        register(email);
        Map<String, String> bad = Map.of("email", email, "password", "incorrecta-incorrecta");
        Reply unknown = call("POST", "/api/v1/auth/login", null,
                Map.of("email", email(), "password", "incorrecta-incorrecta"));
        Reply wrong = call("POST", "/api/v1/auth/login", null, bad);
        assertThat(wrong.status()).isEqualTo(401);
        assertThat(unknown.status()).isEqualTo(401);
        assertThat(unknown.body().path("detail").asString()).isEqualTo(wrong.body().path("detail").asString());
        int last = 0;
        for (int i = 0; i < 10; i++) {
            last = call("POST", "/api/v1/auth/login", null, bad).status();
        }
        assertThat(last).isEqualTo(429);
    }

    @Test
    void elTokenDeRenovacionRotaYReutilizarloRevocaLaSesion() throws Exception {
        Session session = verifiedUser();
        Reply first = call("POST", "/api/v1/auth/refresh", null, Map.of("refreshToken", session.refresh()));
        assertThat(first.status()).isEqualTo(200);
        String rotated = first.body().path("refreshToken").asString();
        assertThat(rotated).isNotEqualTo(session.refresh());

        assertThat(call("POST", "/api/v1/auth/refresh", null, Map.of("refreshToken", session.refresh())).status())
                .isEqualTo(401);
        // El token nuevo también queda revocado.
        assertThat(call("POST", "/api/v1/auth/refresh", null, Map.of("refreshToken", rotated)).status()).isEqualTo(401);
    }

    @Test
    void cerrarSesionRevocaLaRenovacion() throws Exception {
        Session session = verifiedUser();
        assertThat(call("POST", "/api/v1/auth/logout", null, Map.of("refreshToken", session.refresh())).status())
                .isEqualTo(204);
        assertThat(call("POST", "/api/v1/auth/refresh", null, Map.of("refreshToken", session.refresh())).status())
                .isEqualTo(401);
    }

    @Test
    void recuperarLaContrasenaCierraLasSesiones() throws Exception {
        Session session = verifiedUser();
        assertThat(call("POST", "/api/v1/auth/password/forgot", null, Map.of("email", session.email())).status())
                .isEqualTo(202);
        String code = lastCode(session.email());
        String next = "otra-contraseña-de-prueba";
        assertThat(call("POST", "/api/v1/auth/password/reset", null, Map.of("token", code, "newPassword", next)).status())
                .isEqualTo(204);
        assertThat(call("POST", "/api/v1/auth/refresh", null, Map.of("refreshToken", session.refresh())).status())
                .isEqualTo(401);
        login(session.email(), next);
        assertThat(call("POST", "/api/v1/auth/password/reset", null, Map.of("token", code, "newPassword", next)).status())
                .isEqualTo(400);
    }

    @Test
    void sinTokenOConTokenAlteradoNoHayAcceso() throws Exception {
        Session session = verifiedUser();
        assertThat(call("GET", "/api/v1/me", null, null).status()).isEqualTo(401);
        String[] parts = session.access().split("\\.");
        String forged = parts[0] + "." + parts[1] + "." + new StringBuilder(parts[2]).reverse();
        assertThat(call("GET", "/api/v1/me", forged, null).status()).isEqualTo(401);
    }

    @Test
    void sincronizaConVersionesYDetectaConflictos() throws Exception {
        Session session = verifiedUser();
        Map<String, Object> bike = Map.of("id", "moto-1", "brand", "A");
        JsonNode created = push(session, change("motorcycle", "moto-1", 0, false, bike)).body().path("results").get(0);
        assertThat(created.path("status").asString()).isEqualTo("APPLIED");
        assertThat(created.path("version").asLong()).isEqualTo(1);

        // Repetir el mismo envío no duplica ni sube la versión.
        JsonNode again = push(session, change("motorcycle", "moto-1", 0, false, bike)).body().path("results").get(0);
        assertThat(again.path("status").asString()).isEqualTo("APPLIED");
        assertThat(again.path("version").asLong()).isEqualTo(1);

        JsonNode conflict = push(session,
                change("motorcycle", "moto-1", 0, false, Map.of("id", "moto-1", "brand", "B")))
                .body().path("results").get(0);
        assertThat(conflict.path("status").asString()).isEqualTo("CONFLICT");
        assertThat(conflict.path("current").path("data").path("brand").asString()).isEqualTo("A");

        Reply page = call("GET", "/api/v1/sync/changes?since=0", session.access(), null);
        assertThat(page.body().path("changes").size()).isEqualTo(1);
        long next = page.body().path("next").asLong();

        push(session, change("motorcycle", "moto-1", 1, true, null));
        Reply after = call("GET", "/api/v1/sync/changes?since=" + next, session.access(), null);
        assertThat(after.body().path("changes").get(0).path("deleted").asBoolean()).isTrue();
    }

    @Test
    void paginaLosCambios() throws Exception {
        Session session = verifiedUser();
        for (int i = 0; i < 3; i++) {
            push(session, change("zone", "z" + i, 0, false, Map.of("id", "z" + i)));
        }
        Reply first = call("GET", "/api/v1/sync/changes?since=0&limit=2", session.access(), null);
        assertThat(first.body().path("more").asBoolean()).isTrue();
        Reply second = call("GET",
                "/api/v1/sync/changes?limit=2&since=" + first.body().path("next").asLong(), session.access(), null);
        assertThat(second.body().path("changes").size()).isEqualTo(1);
        assertThat(second.body().path("more").asBoolean()).isFalse();
    }

    @Test
    void rechazaCambiosNoValidosSinAplicarNinguno() throws Exception {
        Session session = verifiedUser();
        Reply reply = call("POST", "/api/v1/sync/changes", session.access(), Map.of("changes", List.of(
                change("zone", "ok", 0, false, Map.of("id", "ok")),
                change("usuario", "x", 0, false, Map.of("id", "x")))));
        assertThat(reply.status()).isEqualTo(400);
        assertThat(call("GET", "/api/v1/sync/changes", session.access(), null).body().path("changes").size()).isZero();
        assertThat(push(session, change("zone", "a", 0, false, Map.of("id", "otro"))).status()).isEqualTo(400);
        assertThat(call("GET", "/api/v1/sync/changes?limit=9999", session.access(), null).status()).isEqualTo(400);
    }

    @Test
    void nadiePuedeLeerLosDatosDeOtraPersona() throws Exception {
        Session owner = verifiedUser();
        Session other = verifiedUser();
        push(owner, change("ride", "r1", 0, false, Map.of("id", "r1")));
        Object samples = List.of(Map.of("t", 1, "lat", 4.6, "lon", -74.1, "segment", 0));
        assertThat(call("PUT", "/api/v1/sync/rides/r1/samples/0", owner.access(), samples).status()).isEqualTo(204);

        assertThat(call("GET", "/api/v1/sync/rides/r1/samples/0", owner.access(), null).status()).isEqualTo(200);
        assertThat(call("GET", "/api/v1/sync/rides/r1/samples/0", other.access(), null).status()).isEqualTo(404);
        assertThat(call("GET", "/api/v1/sync/changes", other.access(), null).body().path("changes").size()).isZero();
    }

    @Test
    void validaPosicionesYLasBorraConElRecorrido() throws Exception {
        Session session = verifiedUser();
        Object bad = List.of(Map.of("t", 1, "lat", 400, "lon", 0, "segment", 0));
        assertThat(call("PUT", "/api/v1/sync/rides/r2/samples/0", session.access(), bad).status()).isEqualTo(400);
        Object good = List.of(Map.of("t", 1, "lat", 4, "lon", 0, "segment", 0));
        call("PUT", "/api/v1/sync/rides/r2/samples/0", session.access(), good);
        push(session, change("ride", "r2", 0, false, Map.of("id", "r2")));
        push(session, change("ride", "r2", 1, true, null));
        assertThat(call("GET", "/api/v1/sync/rides/r2/samples/0", session.access(), null).status()).isEqualTo(404);
    }

    @Test
    void rechazaPeticionesDemasiadoGrandes() throws Exception {
        Session session = verifiedUser();
        Reply reply = push(session,
                change("zone", "g", 0, false, Map.of("id", "g", "x", "a".repeat(1_100_000))));
        assertThat(reply.status()).isEqualTo(413);
    }

    @Test
    void exportaYEliminaLaCuenta() throws Exception {
        Session session = verifiedUser();
        push(session, change("zone", "z", 0, false, Map.of("id", "z", "name", "casa")));
        Reply export = call("GET", "/api/v1/me/export", session.access(), null);
        assertThat(export.body().path("records").get(0).path("data").path("name").asString()).isEqualTo("casa");
        assertThat(export.body().toString()).doesNotContain("password", "user_id");

        assertThat(call("POST", "/api/v1/me/deletion", session.access(), Map.of("password", "no-es-la-mia")).status())
                .isEqualTo(403);
        assertThat(call("POST", "/api/v1/me/deletion", session.access(), Map.of("password", PASSWORD)).status())
                .isEqualTo(202);
        assertThat(call("GET", "/api/v1/me", session.access(), null).status()).isEqualTo(401);
        assertThat(call("GET", "/api/v1/sync/changes", session.access(), null).status()).isEqualTo(401);
        assertThat(call("POST", "/api/v1/auth/refresh", null, Map.of("refreshToken", session.refresh())).status())
                .isEqualTo(401);
    }

    @Test
    void soloLaSaludEsPublicaEnActuator() throws Exception {
        assertThat(call("GET", "/actuator/health", null, null).status()).isEqualTo(200);
        assertThat(call("GET", "/actuator/env", null, null).status()).isEqualTo(401);
    }
}
