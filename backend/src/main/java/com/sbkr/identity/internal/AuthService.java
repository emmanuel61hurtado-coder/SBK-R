package com.sbkr.identity.internal;

import com.sbkr.identity.Accounts;
import com.sbkr.shared.ApiException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

@Service
class AuthService implements Accounts {

    static final Duration ACCESS = Duration.ofMinutes(15);
    private static final int REFRESH_DAYS = 30;

    record TokenPair(String accessToken, String refreshToken, long expiresInSeconds) {}

    record Me(UUID id, String email, boolean emailVerified, String displayName, String units, String locale) {}

    private record Credentials(UUID id, String passwordHash) {}

    private record Rotated(UUID userId, UUID familyId) {}

    private final JdbcClient db;
    private final TransactionTemplate transaction;
    private final PasswordEncoder passwords;
    private final JwtEncoder jwt;
    private final Mailer mailer;
    private final String issuer;
    private final SecureRandom random = new SecureRandom();
    /** Se compara con él cuando el correo no existe, para que ambos casos tarden lo mismo. */
    private final String dummyHash;

    AuthService(JdbcClient db, TransactionTemplate transaction, PasswordEncoder passwords, JwtEncoder jwt, Mailer mailer,
            @Value("${sbkr.jwt.issuer}") String issuer) {
        this.db = db;
        this.transaction = transaction;
        this.passwords = passwords;
        this.jwt = jwt;
        this.mailer = mailer;
        this.issuer = issuer;
        this.dummyHash = passwords.encode(UUID.randomUUID().toString());
    }

    void register(String email, String password, String displayName, String policyVersion) {
        String hash = passwords.encode(password);
        UUID id = UUID.randomUUID();
        String code = transaction.execute(status -> {
            int inserted = db.sql("""
                    insert into app_user (id, email, password_hash, display_name, policy_version)
                    values (:id, :email, :hash, :name, :policy)
                    on conflict ((lower(email))) do nothing""")
                    .param("id", id).param("email", email).param("hash", hash)
                    .param("name", displayName).param("policy", policyVersion)
                    .update();
            return inserted == 1 ? actionToken(id, "VERIFY_EMAIL", 24 * 60) : null;
        });
        if (code != null) {
            sendVerification(email, code);
        } else {
            mailer.send(email, "Ya tienes una cuenta en Trazada",
                    "Alguien intentó registrar este correo. Si fuiste tú, inicia sesión o recupera tu contraseña.");
        }
    }

    void resendVerification(String email) {
        db.sql("select id from app_user where lower(email) = lower(:email) and email_verified_at is null")
                .param("email", email).query(UUID.class).optional()
                .ifPresent(id -> sendVerification(email, actionToken(id, "VERIFY_EMAIL", 24 * 60)));
    }

    void verifyEmail(String code) {
        transaction.executeWithoutResult(status -> {
            UUID user = consume(code, "VERIFY_EMAIL");
            db.sql("update app_user set email_verified_at = coalesce(email_verified_at, now()) where id = :id")
                    .param("id", user).update();
        });
    }

    TokenPair login(String email, String password) {
        Optional<Credentials> found = db
                .sql("select id, password_hash from app_user where lower(email) = lower(:email)")
                .param("email", email)
                .query((rs, n) -> new Credentials(rs.getObject("id", UUID.class), rs.getString("password_hash")))
                .optional();
        boolean ok = passwords.matches(password, found.map(Credentials::passwordHash).orElse(dummyHash));
        if (found.isEmpty() || !ok) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "bad_credentials", "Correo o contraseña incorrectos.");
        }
        return issue(found.get().id(), UUID.randomUUID());
    }

    TokenPair refresh(String token) {
        String hash = sha256(token);
        TokenPair pair = transaction.execute(status -> db.sql("""
                update refresh_token set rotated_at = now()
                where token_hash = :hash and rotated_at is null and revoked_at is null and expires_at > now()
                returning user_id, family_id""")
                .param("hash", hash)
                .query((rs, n) -> new Rotated(rs.getObject("user_id", UUID.class), rs.getObject("family_id", UUID.class)))
                .optional()
                .map(r -> issue(r.userId(), r.familyId()))
                .orElse(null));
        if (pair == null) {
            // Reutilizar un token ya rotado indica robo: se revoca toda la familia.
            db.sql("""
                    update refresh_token set revoked_at = now() where revoked_at is null and family_id =
                    (select family_id from refresh_token where token_hash = :hash and rotated_at is not null)""")
                    .param("hash", hash).update();
            throw new ApiException(HttpStatus.UNAUTHORIZED, "invalid_refresh", "La sesión caducó. Inicia sesión.");
        }
        return pair;
    }

    void logout(String token) {
        db.sql("""
                update refresh_token set revoked_at = now() where revoked_at is null and family_id =
                (select family_id from refresh_token where token_hash = :hash)""")
                .param("hash", sha256(token)).update();
    }

    void forgotPassword(String email) {
        db.sql("select id from app_user where lower(email) = lower(:email)")
                .param("email", email).query(UUID.class).optional()
                .ifPresent(id -> mailer.send(email, "Recupera tu contraseña de Trazada",
                        "Código para cambiar la contraseña (caduca en 30 minutos): "
                                + actionToken(id, "RESET_PASSWORD", 30)));
    }

    void resetPassword(String code, String newPassword) {
        String hash = passwords.encode(newPassword);
        transaction.executeWithoutResult(status -> {
            UUID user = consume(code, "RESET_PASSWORD");
            // Recibir el código demuestra que el correo es suyo.
            db.sql("""
                    update app_user set password_hash = :hash,
                    email_verified_at = coalesce(email_verified_at, now()) where id = :id""")
                    .param("hash", hash).param("id", user).update();
            db.sql("update refresh_token set revoked_at = now() where user_id = :id and revoked_at is null")
                    .param("id", user).update();
        });
    }

    Me me(UUID id) {
        return db.sql("""
                select id, email, email_verified_at is not null as verified, display_name, units, locale
                from app_user where id = :id""")
                .param("id", id)
                .query((rs, n) -> new Me(rs.getObject("id", UUID.class), rs.getString("email"), rs.getBoolean("verified"),
                        rs.getString("display_name"), rs.getString("units"), rs.getString("locale")))
                .optional()
                .orElseThrow(AuthService::gone);
    }

    Me updateMe(UUID id, String displayName, String units, String locale) {
        db.sql("""
                update app_user set display_name = coalesce(cast(:name as text), display_name),
                units = coalesce(cast(:units as text), units), locale = coalesce(cast(:locale as text), locale)
                where id = :id""")
                .param("name", displayName).param("units", units).param("locale", locale).param("id", id).update();
        return me(id);
    }

    /** Borrado inmediato: las claves foráneas eliminan tokens y datos sincronizados. */
    void deleteAccount(UUID id, String password) {
        String hash = db.sql("select password_hash from app_user where id = :id").param("id", id)
                .query(String.class).optional().orElseThrow(AuthService::gone);
        if (!passwords.matches(password, hash)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "bad_password", "La contraseña no es correcta.");
        }
        db.sql("delete from app_user where id = :id").param("id", id).update();
    }

    @Override
    public void requireVerified(UUID userId) {
        if (!me(userId).emailVerified()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "email_not_verified", "Verifica tu correo para sincronizar.");
        }
    }

    private static ApiException gone() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "account_gone", "La cuenta ya no existe.");
    }

    private TokenPair issue(UUID user, UUID family) {
        String refresh = randomToken();
        db.sql("""
                insert into refresh_token (token_hash, user_id, family_id, expires_at)
                values (:hash, :user, :family, now() + make_interval(days => :days))""")
                .param("hash", sha256(refresh)).param("user", user).param("family", family).param("days", REFRESH_DAYS)
                .update();
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(issuer).subject(user.toString()).audience(List.of(SecurityConfig.AUDIENCE))
                .issuedAt(now).expiresAt(now.plus(ACCESS)).id(UUID.randomUUID().toString())
                .build();
        String access = jwt.encode(JwtEncoderParameters.from(JwsHeader.with(SignatureAlgorithm.RS256).build(), claims))
                .getTokenValue();
        return new TokenPair(access, refresh, ACCESS.toSeconds());
    }

    private String actionToken(UUID user, String purpose, int minutes) {
        String code = randomToken();
        db.sql("""
                insert into action_token (token_hash, user_id, purpose, expires_at)
                values (:hash, :user, :purpose, now() + make_interval(mins => :minutes))""")
                .param("hash", sha256(code)).param("user", user).param("purpose", purpose).param("minutes", minutes)
                .update();
        return code;
    }

    private UUID consume(String code, String purpose) {
        return db.sql("""
                update action_token set used_at = now()
                where token_hash = :hash and purpose = :purpose and used_at is null and expires_at > now()
                returning user_id""")
                .param("hash", sha256(code)).param("purpose", purpose)
                .query(UUID.class).optional()
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "invalid_code",
                        "El código no es válido o ya caducó."));
    }

    private void sendVerification(String email, String code) {
        mailer.send(email, "Verifica tu correo en Trazada", "Código de verificación (caduca en 24 horas): " + code);
    }

    private String randomToken() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String sha256(String value) {
        try {
            return HexFormat.of()
                    .formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
