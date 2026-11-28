package com.sbkr.identity.internal;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
class AuthController {

    record Register(@NotBlank @Email @Size(max = 254) String email, @NotBlank @Size(min = 10, max = 128) String password,
            @NotBlank @Size(max = 60) String displayName, @NotBlank @Size(max = 20) String policyVersion) {}

    record Login(@NotBlank @Size(max = 254) String email, @NotBlank @Size(max = 128) String password) {}

    record EmailOnly(@NotBlank @Email @Size(max = 254) String email) {}

    record Code(@NotBlank @Size(max = 200) String token) {}

    record Refresh(@NotBlank @Size(max = 200) String refreshToken) {}

    record Reset(@NotBlank @Size(max = 200) String token, @NotBlank @Size(min = 10, max = 128) String newPassword) {}

    record Password(@NotBlank @Size(max = 128) String password) {}

    record MeUpdate(@Size(min = 1, max = 60) String displayName, @Pattern(regexp = "METRIC|IMPERIAL") String units,
            @Size(min = 2, max = 20) String locale) {}

    private final AuthService auth;
    private final RateLimiter limiter;

    AuthController(AuthService auth, RateLimiter limiter) {
        this.auth = auth;
        this.limiter = limiter;
    }

    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.ACCEPTED)
    void register(@Valid @RequestBody Register body, HttpServletRequest request) {
        limiter.check("register", request.getRemoteAddr(), body.email());
        auth.register(body.email().trim(), body.password(), body.displayName().trim(), body.policyVersion());
    }

    @PostMapping("/auth/verify-email")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void verify(@Valid @RequestBody Code body, HttpServletRequest request) {
        limiter.check("verify", request.getRemoteAddr(), null);
        auth.verifyEmail(body.token().trim());
    }

    @PostMapping("/auth/verify-email/resend")
    @ResponseStatus(HttpStatus.ACCEPTED)
    void resend(@Valid @RequestBody EmailOnly body, HttpServletRequest request) {
        limiter.check("resend", request.getRemoteAddr(), body.email());
        auth.resendVerification(body.email().trim());
    }

    @PostMapping("/auth/login")
    AuthService.TokenPair login(@Valid @RequestBody Login body, HttpServletRequest request) {
        limiter.check("login", request.getRemoteAddr(), body.email());
        return auth.login(body.email().trim(), body.password());
    }

    @PostMapping("/auth/refresh")
    AuthService.TokenPair refresh(@Valid @RequestBody Refresh body, HttpServletRequest request) {
        limiter.check("refresh", request.getRemoteAddr(), null);
        return auth.refresh(body.refreshToken());
    }

    @PostMapping("/auth/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(@Valid @RequestBody Refresh body) {
        auth.logout(body.refreshToken());
    }

    @PostMapping("/auth/password/forgot")
    @ResponseStatus(HttpStatus.ACCEPTED)
    void forgot(@Valid @RequestBody EmailOnly body, HttpServletRequest request) {
        limiter.check("forgot", request.getRemoteAddr(), body.email());
        auth.forgotPassword(body.email().trim());
    }

    @PostMapping("/auth/password/reset")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void reset(@Valid @RequestBody Reset body, HttpServletRequest request) {
        limiter.check("reset", request.getRemoteAddr(), null);
        auth.resetPassword(body.token().trim(), body.newPassword());
    }

    @GetMapping("/me")
    AuthService.Me me(@AuthenticationPrincipal Jwt jwt) {
        return auth.me(user(jwt));
    }

    @PatchMapping("/me")
    AuthService.Me update(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody MeUpdate body) {
        return auth.updateMe(user(jwt), body.displayName(), body.units(), body.locale());
    }

    @PostMapping("/me/deletion")
    @ResponseStatus(HttpStatus.ACCEPTED)
    void delete(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody Password body, HttpServletRequest request) {
        limiter.check("delete", request.getRemoteAddr(), jwt.getSubject());
        auth.deleteAccount(user(jwt), body.password());
    }

    private static UUID user(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
