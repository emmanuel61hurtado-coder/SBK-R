package com.sbkr.identity.internal;

import com.sbkr.shared.ApiException;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/** Límite por minuto en memoria. Sirve para una sola instancia; con varias hará falta un almacén compartido. */
@Component
class RateLimiter {

    private static final long WINDOW_MS = 60_000;
    private static final int MAX_KEYS = 50_000;

    private final Map<String, Deque<Long>> hits = new ConcurrentHashMap<>();
    private final int perAccount;
    private final int perIp;

    RateLimiter(@Value("${sbkr.rate-limit.per-minute-per-account}") int perAccount,
            @Value("${sbkr.rate-limit.per-minute-per-ip}") int perIp) {
        this.perAccount = perAccount;
        this.perIp = perIp;
    }

    void check(String action, String ip, String account) {
        hit("ip:" + ip, perIp);
        if (account != null) {
            hit(action + ":" + account.toLowerCase(Locale.ROOT), perAccount);
        }
    }

    private void hit(String key, int limit) {
        long now = System.currentTimeMillis();
        if (hits.size() > MAX_KEYS) {
            hits.values().removeIf(q -> {
                synchronized (q) {
                    return q.isEmpty() || now - q.peekLast() > WINDOW_MS;
                }
            });
        }
        Deque<Long> queue = hits.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (queue) {
            while (!queue.isEmpty() && now - queue.peekFirst() > WINDOW_MS) {
                queue.removeFirst();
            }
            if (queue.size() >= limit) {
                throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "too_many_requests",
                        "Demasiados intentos. Espera un minuto.");
            }
            queue.addLast(now);
        }
    }
}
